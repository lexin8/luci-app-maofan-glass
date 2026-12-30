/*
 * maofan-url-tap - lightweight userspace HTTP Host / TLS SNI collector
 *
 * Captures incoming LAN traffic on a bridge interface (default br-lan),
 * parses the first HTTP request or TLS ClientHello of each TCP connection
 * on ports 80/443, and publishes recent (host, client) pairs as JSON.
 *
 * No kernel module, no external libraries, no dependency on proxy/DNS daemons.
 */
#define _GNU_SOURCE
#include <arpa/inet.h>
#include <ctype.h>
#include <errno.h>
#include <fcntl.h>
#include <linux/filter.h>
#include <linux/if_ether.h>
#include <linux/if_packet.h>
#include <net/if.h>
#include <poll.h>
#include <signal.h>
#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <sys/socket.h>
#include <sys/stat.h>
#include <sys/time.h>
#include <time.h>
#include <unistd.h>

#ifndef PACKET_IGNORE_OUTGOING
#define PACKET_IGNORE_OUTGOING 23
#endif

#define TAP_VERSION "1.0.0"
#define DEFAULT_IFACE "br-lan"
#define DEFAULT_OUT "/tmp/maofan-url-tap.json"

#define MAX_FLOWS 2048
#define MAX_RECORDS 128
#define MAX_OUTPUT 24
#define MAX_HOST 256
#define MAX_FLOW_BUF 16384
#define MAX_HTTP_HEADER 8192
#define HASH_BUCKETS 1024
#define FLOW_TTL_MS 5000
#define RECORD_TTL 180

struct flow {
	int used;
	int next; /* bucket chain index */
	uint8_t is6;
	uint8_t src[16];
	uint8_t dst[16];
	uint16_t sport;
	uint16_t dport;
	uint32_t next_seq;
	unsigned char *buf;
	size_t len;
	size_t cap;
	int64_t last_ms;
};

struct record {
	int used;
	char host[MAX_HOST];
	char mac[18];
	char ip[64];
	uint8_t proto; /* 1 http, 2 https */
	int64_t first;
	int64_t last;
	uint64_t count;
};

static struct flow g_flows[MAX_FLOWS];
static int g_buckets[HASH_BUCKETS];
static struct record g_records[MAX_RECORDS];
static volatile sig_atomic_t g_stop = 0;
static const char *g_iface = DEFAULT_IFACE;
static const char *g_out = DEFAULT_OUT;

static int64_t mono_ms(void)
{
	struct timespec ts;
	clock_gettime(CLOCK_MONOTONIC, &ts);
	return (int64_t)ts.tv_sec * 1000 + ts.tv_nsec / 1000000;
}

static int64_t real_sec(void)
{
	struct timespec ts;
	clock_gettime(CLOCK_REALTIME, &ts);
	return (int64_t)ts.tv_sec;
}

static void on_signal(int sig)
{
	(void)sig;
	g_stop = 1;
}

/* RFC1918 / loopback / link-local / CGNAT / multicast / reserved */
static int ipv4_is_local(uint32_t ip)
{
	if (ip == 0) return 1;
	if ((ip & 0xff000000U) == 0x0a000000U) return 1;
	if ((ip & 0xff000000U) == 0x7f000000U) return 1;
	if ((ip & 0xffff0000U) == 0xa9fe0000U) return 1;
	if ((ip & 0xffff0000U) == 0xc0a80000U) return 1;
	if ((ip & 0xfff00000U) == 0xac100000U) return 1;
	if ((ip & 0xffc00000U) == 0x64400000U) return 1;
	if ((ip & 0xf0000000U) == 0xe0000000U) return 1;
	if ((ip & 0xf0000000U) == 0xf0000000U) return 1;
	return 0;
}

static int ipv6_is_local(const uint8_t *a)
{
	if (memcmp(a, "\0\0\0\0\0\0\0\0\0\0\0\0\0\0\0\1", 16) == 0) return 1;
	if (memcmp(a, "\0\0\0\0\0\0\0\0\0\0\0\0\0\0\0\0", 16) == 0) return 1;
	if (a[0] == 0xfe && (a[1] & 0xc0) == 0x80) return 1; /* fe80::/10 */
	if (a[0] == 0xfe && (a[1] & 0xc0) == 0xc0) return 1; /* fec0::/10 */
	if ((a[0] & 0xfe) == 0xfc) return 1;                 /* fc00::/7 */
	if (a[0] == 0xff) return 1;                          /* multicast */
	if (a[0] == 0x20 && a[1] == 0x01 && a[2] == 0x0d && a[3] == 0xb8) return 1; /* doc */
	return 0;
}

static void fmt_mac(const uint8_t *m, char out[18])
{
	snprintf(out, 18, "%02x:%02x:%02x:%02x:%02x:%02x",
		m[0], m[1], m[2], m[3], m[4], m[5]);
}

static void fmt_ip4(const uint8_t *ip, char *out, size_t outsz)
{
	if (!inet_ntop(AF_INET, ip, out, (socklen_t)outsz))
		snprintf(out, outsz, "0.0.0.0");
}

static void fmt_ip6(const uint8_t *ip, char *out, size_t outsz)
{
	if (!inet_ntop(AF_INET6, ip, out, (socklen_t)outsz))
		snprintf(out, outsz, "::");
}

/* Validate and normalise a hostname (lowercase). Returns 1 on success. */
static int normalise_host(const char *raw, size_t rawlen, char *out, size_t outsz)
{
	char tmp[MAX_HOST];
	size_t len = rawlen;
	if (len == 0 || len >= sizeof(tmp))
		return 0;
	while (len > 0 && (raw[len - 1] == '\r' || raw[len - 1] == '\n' ||
	                   raw[len - 1] == ' ' || raw[len - 1] == '\t'))
		len--;
	if (len > 0 && raw[len - 1] == '.')
		len--;
	if (len == 0 || len >= outsz)
		return 0;
	for (size_t i = 0; i < len; i++) {
		unsigned char c = (unsigned char)raw[i];
		if (c >= 'A' && c <= 'Z')
			c = (unsigned char)(c - 'A' + 'a');
		if (!((c >= 'a' && c <= 'z') || (c >= '0' && c <= '9') ||
		      c == '-' || c == '_' || c == '.'))
			return 0;
		tmp[i] = (char)c;
	}
	tmp[len] = 0;
	/* reject IPv4 literals and single labels */
	if (strchr(tmp, '.') == NULL)
		return 0;
	int all_digits_dots = 1;
	for (size_t i = 0; i < len; i++) {
		if (!(tmp[i] == '.' || (tmp[i] >= '0' && tmp[i] <= '9'))) {
			all_digits_dots = 0;
			break;
		}
	}
	if (all_digits_dots)
		return 0;
	/* label checks */
	size_t start = 0;
	for (size_t i = 0; i <= len; i++) {
		if (i == len || tmp[i] == '.') {
			size_t ll = i - start;
			if (ll == 0 || ll > 63)
				return 0;
			if (tmp[start] == '-' || tmp[i - 1] == '-')
				return 0;
			start = i + 1;
		}
	}
	if (len >= outsz)
		return 0;
	memcpy(out, tmp, len + 1);
	return 1;
}

static int parse_client_hello(const uint8_t *p, size_t n, char *host, size_t hostsz)
{
	size_t off = 0;
	if (n < 38)
		return -1;
	off += 2 + 32;
	if (off >= n)
		return -1;
	size_t sidlen = p[off++];
	if (off + sidlen > n)
		return -1;
	off += sidlen;
	if (off + 2 > n)
		return -1;
	size_t cslen = ((size_t)p[off] << 8) | p[off + 1];
	off += 2;
	if (off + cslen > n)
		return -1;
	off += cslen;
	if (off + 1 > n)
		return -1;
	size_t complen = p[off++];
	if (off + complen > n)
		return -1;
	off += complen;
	if (off == n)
		return -1;
	if (off + 2 > n)
		return -1;
	size_t extlen = ((size_t)p[off] << 8) | p[off + 1];
	off += 2;
	size_t end = off + extlen;
	if (end > n)
		end = n;
	while (off + 4 <= end) {
		uint16_t etype = (uint16_t)(((size_t)p[off] << 8) | p[off + 1]);
		size_t elen = ((size_t)p[off + 2] << 8) | p[off + 3];
		off += 4;
		if (off + elen > end)
			break;
		if (etype == 0) { /* server_name */
			const uint8_t *q = p + off;
			size_t qn = elen;
			if (qn < 2)
				return -1;
			size_t listlen = ((size_t)q[0] << 8) | q[1];
			size_t qo = 2;
			if (qo + listlen > qn)
				listlen = qn - qo;
			while (qo + 3 <= 2 + listlen) {
				uint8_t ntype = q[qo];
				size_t nlen = ((size_t)q[qo + 1] << 8) | q[qo + 2];
				qo += 3;
				if (qo + nlen > qn)
					break;
				if (ntype == 0) {
					if (!normalise_host((const char *)(q + qo), nlen, host, hostsz))
						return -1;
					return 1;
				}
				qo += nlen;
			}
			return -1;
		}
		off += elen;
	}
	return -1;
}

/* Returns 1 host found, 0 need more bytes, -1 invalid/not TLS ClientHello */
static int parse_tls(const uint8_t *buf, size_t len, char *host, size_t hostsz)
{
	uint8_t hs[16384];
	size_t hslen = 0;
	size_t off = 0;
	while (off + 5 <= len) {
		uint8_t type = buf[off];
		size_t rlen = ((size_t)buf[off + 3] << 8) | buf[off + 4];
		if (off + 5 + rlen > len)
			break;
		if (type == 0x16) {
			if (hslen + rlen > sizeof(hs))
				return -1;
			memcpy(hs + hslen, buf + off + 5, rlen);
			hslen += rlen;
		}
		off += 5 + rlen;
		if (hslen >= 4) {
			if (hs[0] != 1)
				return -1;
			size_t hlen = ((size_t)hs[1] << 16) | ((size_t)hs[2] << 8) | hs[3];
			if (hlen > sizeof(hs) - 4)
				return -1;
			if (hslen >= 4 + hlen)
				return parse_client_hello(hs + 4, hlen, host, hostsz);
		}
	}
	if (off == 0 && len >= 1 && buf[0] != 0x16)
		return -1;
	if (len > 5 && buf[0] != 0x16)
		return -1;
	return 0;
}

static int starts_http_method(const uint8_t *b, size_t n)
{
	static const char *methods[] = {
		"GET ", "POST ", "HEAD ", "PUT ", "DELETE ", "OPTIONS ",
		"PATCH ", "CONNECT ", "TRACE "
	};
	for (size_t i = 0; i < sizeof(methods) / sizeof(methods[0]); i++) {
		size_t mlen = strlen(methods[i]);
		if (n >= mlen && memcmp(b, methods[i], mlen) == 0)
			return 1;
	}
	/* Maybe partial method in the first packet; allow waiting a bit */
	if (n < 8) {
		for (size_t i = 0; i < sizeof(methods) / sizeof(methods[0]); i++) {
			size_t mlen = strlen(methods[i]);
			size_t cmp = n < mlen ? n : mlen;
			if (memcmp(b, methods[i], cmp) == 0)
				return 2; /* likely HTTP, need more */
		}
	}
	return 0;
}

/* Returns 1 host found, 0 need more bytes, -1 invalid/not HTTP */
static int parse_http(const uint8_t *buf, size_t len, char *host, size_t hostsz)
{
	int m = starts_http_method(buf, len);
	if (m == 0)
		return -1;
	if (m == 2)
		return 0;
	size_t hdr_end = 0;
	for (size_t i = 0; i + 3 < len && i < MAX_HTTP_HEADER; i++) {
		if (buf[i] == '\r' && buf[i + 1] == '\n' && buf[i + 2] == '\r' && buf[i + 3] == '\n') {
			hdr_end = i + 4;
			break;
		}
		if (i + 1 < len && buf[i] == '\n' && buf[i + 1] == '\n') {
			hdr_end = i + 2;
			break;
		}
	}
	if (hdr_end == 0) {
		if (len > MAX_HTTP_HEADER)
			return -1;
		return 0;
	}
	size_t pos = 0;
	while (pos < hdr_end) {
		size_t line_start = pos;
		size_t line_end = pos;
		while (line_end < hdr_end && buf[line_end] != '\n')
			line_end++;
		size_t le = line_end;
		while (le > line_start && buf[le - 1] == '\r')
			le--;
		if (line_start > 0) {
			size_t p = line_start;
			while (p < le && (buf[p] == ' ' || buf[p] == '\t'))
				p++;
			if (le - p >= 5 &&
			    (buf[p] | 0x20) == 'h' && (buf[p + 1] | 0x20) == 'o' &&
			    (buf[p + 2] | 0x20) == 's' && (buf[p + 3] | 0x20) == 't' &&
			    buf[p + 4] == ':') {
				p += 5;
				while (p < le && (buf[p] == ' ' || buf[p] == '\t'))
					p++;
				size_t v = p;
				while (v < le && buf[v] != ' ' && buf[v] != '\t')
					v++;
				size_t vlen = v - p;
				/* strip :port for hostname:port, keep bracket IPv6 to reject */
				for (size_t k = 0; k < vlen; k++) {
					if (buf[p + k] == ':') {
						vlen = k;
						break;
					}
				}
				if (normalise_host((const char *)(buf + p), vlen, host, hostsz))
					return 1;
				return -1;
			}
		}
		pos = line_end + 1;
	}
	return -1;
}

static int flow_try_parse(struct flow *f, char *host, size_t hostsz, uint8_t *proto)
{
	if (f->len == 0)
		return 0;
	if (f->buf[0] == 0x16) {
		int r = parse_tls(f->buf, f->len, host, hostsz);
		if (r == 1)
			*proto = 2;
		return r;
	}
	int r = parse_http(f->buf, f->len, host, hostsz);
	if (r == 1)
		*proto = 1;
	return r;
}

static void record_event(const char *host, const char *mac, const char *ip, uint8_t proto)
{
	int64_t now = real_sec();
	int slot = -1;
	int oldest = -1;
	for (int i = 0; i < MAX_RECORDS; i++) {
		struct record *r = &g_records[i];
		if (r->used && strcmp(r->host, host) == 0 && strcmp(r->mac, mac) == 0) {
			r->last = now;
			r->count++;
			r->proto = proto;
			if (ip[0])
				snprintf(r->ip, sizeof(r->ip), "%s", ip);
			return;
		}
		if (!r->used && slot < 0)
			slot = i;
		if (r->used && (oldest < 0 || r->last < g_records[oldest].last))
			oldest = i;
	}
	if (now > 0) {
		for (int i = 0; i < MAX_RECORDS; i++) {
			if (g_records[i].used && now - g_records[i].last > RECORD_TTL) {
				g_records[i].used = 0;
				if (slot < 0)
					slot = i;
			}
		}
	}
	if (slot < 0)
		slot = oldest;
	if (slot < 0)
		return;
	struct record *r = &g_records[slot];
	memset(r, 0, sizeof(*r));
	r->used = 1;
	snprintf(r->host, sizeof(r->host), "%s", host);
	snprintf(r->mac, sizeof(r->mac), "%s", mac);
	snprintf(r->ip, sizeof(r->ip), "%s", ip);
	r->proto = proto;
	r->first = now;
	r->last = now;
	r->count = 1;
}

static void write_output(void)
{
	int64_t now = real_sec();
	int idx[MAX_RECORDS];
	int n = 0;
	uint64_t total = 0;
	for (int i = 0; i < MAX_RECORDS; i++) {
		struct record *r = &g_records[i];
		if (!r->used)
			continue;
		if (now - r->last > RECORD_TTL) {
			r->used = 0;
			continue;
		}
		idx[n++] = i;
		total += r->count;
	}
	/* sort by last desc, then host asc */
	for (int i = 0; i < n; i++) {
		for (int j = i + 1; j < n; j++) {
			struct record *a = &g_records[idx[i]];
			struct record *b = &g_records[idx[j]];
			int swap = (b->last > a->last) ||
			           (b->last == a->last && strcmp(b->host, a->host) < 0);
			if (swap) {
				int t = idx[i];
				idx[i] = idx[j];
				idx[j] = t;
			}
		}
	}
	if (n > MAX_OUTPUT)
		n = MAX_OUTPUT;
	char tmp[256];
	snprintf(tmp, sizeof(tmp), "%s.tmp", g_out);
	FILE *fp = fopen(tmp, "w");
	if (!fp)
		return;
	fprintf(fp, "{\"time\":%lld,\"source\":\"tap\",\"engine\":\"用户态抓包 · HTTP Host / TLS SNI\","
	            "\"mode\":\"tap\",\"interface\":\"%s\",\"running\":1,\"total_hosts\":%d,"
	            "\"total_connections\":%llu,\"hosts\":[",
	        (long long)now, g_iface, n, (unsigned long long)total);
	for (int i = 0; i < n; i++) {
		struct record *r = &g_records[idx[i]];
		if (i)
			fputc(',', fp);
		fprintf(fp, "{\"host\":\"%s\",\"first\":%lld,\"last\":%lld,\"last_activity\":%lld,"
		            "\"source\":\"tap\",\"proto\":\"%s\",\"count\":%llu,\"macs\":[{\"mac\":\"%s\","
		            "\"ip\":\"%s\",\"first\":%lld,\"last\":%lld,\"last_activity\":%lld,"
		            "\"count\":%llu,\"source\":\"tap\"}]}",
		        r->host, (long long)r->first, (long long)r->last, (long long)r->last,
		        r->proto == 2 ? "https" : "http", (unsigned long long)r->count,
		        r->mac, r->ip, (long long)r->first, (long long)r->last,
		        (long long)r->last, (unsigned long long)r->count);
	}
	fprintf(fp, "]}\n");
	fclose(fp);
	rename(tmp, g_out);
}

static uint32_t flow_hash(int is6, const uint8_t *src, const uint8_t *dst, uint16_t sport, uint16_t dport)
{
	uint32_t h = 2166136261u;
	int n = is6 ? 16 : 4;
	for (int i = 0; i < n; i++) h = (h ^ src[i]) * 16777619u;
	for (int i = 0; i < n; i++) h = (h ^ dst[i]) * 16777619u;
	h = (h ^ (sport & 0xff)) * 16777619u;
	h = (h ^ (sport >> 8)) * 16777619u;
	h = (h ^ (dport & 0xff)) * 16777619u;
	h = (h ^ (dport >> 8)) * 16777619u;
	return h & (HASH_BUCKETS - 1);
}

static void flow_free(int fi)
{
	struct flow *f = &g_flows[fi];
	uint32_t h = flow_hash(f->is6, f->src, f->dst, f->sport, f->dport);
	int *pp = &g_buckets[h];
	while (*pp >= 0) {
		if (*pp == fi) {
			*pp = f->next;
			break;
		}
		pp = &g_flows[*pp].next;
	}
	if (f->buf)
		free(f->buf);
	memset(f, 0, sizeof(*f));
	f->next = -1;
}

static void cleanup_flows(int64_t now_ms)
{
	for (int i = 0; i < MAX_FLOWS; i++) {
		if (g_flows[i].used && now_ms - g_flows[i].last_ms > FLOW_TTL_MS)
			flow_free(i);
	}
}

static int flow_get_or_create(int is6, const uint8_t *src, const uint8_t *dst,
                              uint16_t sport, uint16_t dport, uint32_t seq, int64_t now_ms)
{
	uint32_t h = flow_hash(is6, src, dst, sport, dport);
	for (int i = g_buckets[h]; i >= 0; i = g_flows[i].next) {
		struct flow *f = &g_flows[i];
		if (f->is6 == (uint8_t)is6 && f->sport == sport && f->dport == dport &&
		    memcmp(f->src, src, is6 ? 16 : 4) == 0 &&
		    memcmp(f->dst, dst, is6 ? 16 : 4) == 0) {
			f->last_ms = now_ms;
			return i;
		}
	}
	int slot = -1;
	for (int i = 0; i < MAX_FLOWS; i++) {
		if (!g_flows[i].used) {
			slot = i;
			break;
		}
	}
	if (slot < 0)
		return -1;
	struct flow *f = &g_flows[slot];
	memset(f, 0, sizeof(*f));
	f->used = 1;
	f->is6 = (uint8_t)is6;
	memcpy(f->src, src, is6 ? 16 : 4);
	memcpy(f->dst, dst, is6 ? 16 : 4);
	f->sport = sport;
	f->dport = dport;
	f->next_seq = seq;
	f->last_ms = now_ms;
	f->next = g_buckets[h];
	g_buckets[h] = slot;
	return slot;
}

static void flow_feed(struct flow *f, uint32_t seq, const uint8_t *payload, size_t plen,
                      const char *mac, const char *ip)
{
	if (!f->buf) {
		f->cap = 1024;
		f->buf = malloc(f->cap);
		if (!f->buf)
			return;
		f->len = 0;
	}
	int32_t diff = (int32_t)(seq - f->next_seq);
	if (diff > 0)
		return; /* out-of-order gap: ignore segment until missing part arrives; rare on LAN */
	if (diff < 0) {
		size_t skip = (size_t)(-diff);
		if (skip >= plen)
			return;
		payload += skip;
		plen -= skip;
		seq += (uint32_t)skip;
	}
	size_t need = f->len + plen;
	if (need > MAX_FLOW_BUF)
		plen = MAX_FLOW_BUF - f->len;
	if (f->len + plen + 1 > f->cap) {
		size_t ncap = f->cap;
		while (ncap < f->len + plen + 1)
			ncap *= 2;
		if (ncap > MAX_FLOW_BUF + 1)
			ncap = MAX_FLOW_BUF + 1;
		unsigned char *nb = realloc(f->buf, ncap);
		if (!nb)
			return;
		f->buf = nb;
		f->cap = ncap;
	}
	if (plen > 0) {
		memcpy(f->buf + f->len, payload, plen);
		f->len += plen;
		f->next_seq = seq + (uint32_t)plen;
	}
	char host[MAX_HOST];
	uint8_t proto = 0;
	int r = flow_try_parse(f, host, sizeof(host), &proto);
	if (r == 1) {
		record_event(host, mac, ip, proto);
		flow_free((int)(f - g_flows));
	} else if (r < 0 || f->len >= MAX_FLOW_BUF) {
		flow_free((int)(f - g_flows));
	}
}

static void process_packet(const uint8_t *pkt, size_t n, int64_t now_ms)
{
	if (n < 14)
		return;
	uint16_t eth = (uint16_t)((pkt[12] << 8) | pkt[13]);
	size_t l3 = 14;
	if (eth == 0x8100 || eth == 0x88a8) {
		if (n < 18)
			return;
		eth = (uint16_t)((pkt[16] << 8) | pkt[17]);
		l3 = 18;
	}
	if (pkt[6] & 1) /* multicast/broadcast source */
		return;
	char mac[18];
	fmt_mac(pkt + 6, mac);

	int is6 = 0;
	uint8_t src[16], dst[16];
	uint16_t sport, dport;
	const uint8_t *tcp;
	size_t tlen;

	if (eth == 0x0800) {
		if (n < l3 + 20)
			return;
		const uint8_t *ip = pkt + l3;
		if ((ip[0] >> 4) != 4)
			return;
		size_t ihl = (size_t)(ip[0] & 0x0f) * 4;
		if (ihl < 20 || n < l3 + ihl + 20)
			return;
		if (ip[9] != 6) /* TCP */
			return;
		uint32_t d = ((uint32_t)ip[16] << 24) | ((uint32_t)ip[17] << 16) |
		             ((uint32_t)ip[18] << 8) | ip[19];
		if (ipv4_is_local(d))
			return;
		memset(src, 0, sizeof(src));
		memset(dst, 0, sizeof(dst));
		memcpy(src, ip + 12, 4);
		memcpy(dst, ip + 16, 4);
		tcp = ip + ihl;
		tlen = n - l3 - ihl;
	} else if (eth == 0x86dd) {
		if (n < l3 + 40)
			return;
		const uint8_t *ip = pkt + l3;
		if ((ip[0] >> 4) != 6)
			return;
		memcpy(src, ip + 8, 16);
		memcpy(dst, ip + 24, 16);
		if (ipv6_is_local(dst))
			return;
		uint8_t nh = ip[6];
		size_t off = l3 + 40;
		while (nh == 0 || nh == 43 || nh == 60) {
			if (n < off + 2)
				return;
			size_t hl = (size_t)(ip[off + 1] + 1) * 8;
			if (n < off + hl)
				return;
			nh = ip[off];
			off += hl;
		}
		if (nh == 44) { /* fragment: skip non-first fragments; no ext parsing */
			return;
		}
		if (nh != 6)
			return;
		if (n < off + 20)
			return;
		is6 = 1;
		tcp = pkt + off;
		tlen = n - off;
	} else {
		return;
	}

	if (tlen < 20)
		return;
	sport = (uint16_t)((tcp[0] << 8) | tcp[1]);
	dport = (uint16_t)((tcp[2] << 8) | tcp[3]);
	if (dport != 80 && dport != 443)
		return;
	size_t doff = (size_t)(tcp[12] >> 4) * 4;
	if (doff < 20 || tlen < doff)
		return;
	uint8_t flags = tcp[13];
	if (flags & 0x04) /* RST */
		return;
	size_t plen = tlen - doff;
	if (plen == 0)
		return;
	uint32_t seq = ((uint32_t)tcp[4] << 24) | ((uint32_t)tcp[5] << 16) |
	               ((uint32_t)tcp[6] << 8) | tcp[7];
	int fi = flow_get_or_create(is6, src, dst, sport, dport, seq, now_ms);
	if (fi < 0)
		return;
	char ipstr[64];
	if (is6)
		fmt_ip6(src, ipstr, sizeof(ipstr));
	else
		fmt_ip4(src, ipstr, sizeof(ipstr));
	flow_feed(&g_flows[fi], seq, tcp + doff, plen, mac, ipstr);
}

static int attach_bpf(int fd)
{
	/*
	 * Ethernet + optional nothing:
	 * accept IPv4 TCP with dport 80/443, and IPv6 (next-header TCP) dport 80/443.
	 */
	struct sock_filter code[] = {
		BPF_STMT(BPF_LD | BPF_H | BPF_ABS, 12),                   /* 0: ethertype */
		BPF_JUMP(BPF_JMP | BPF_JEQ | BPF_K, 0x0800, 0, 8),        /* 1: -> IPv4(2) or IPv6(10) */
		BPF_STMT(BPF_LD | BPF_B | BPF_ABS, 23),                   /* 2: IPv4 proto */
		BPF_JUMP(BPF_JMP | BPF_JEQ | BPF_K, 6, 0, 4),             /* 3: TCP -> 4 or reject(8) */
		BPF_STMT(BPF_LDX | BPF_B | BPF_MSH, 14),                  /* 4: X = IPv4 header len */
		BPF_STMT(BPF_LD | BPF_H | BPF_IND, 16),                   /* 5: dport */
		BPF_JUMP(BPF_JMP | BPF_JEQ | BPF_K, 80, 2, 0),            /* 6: -> accept(9) */
		BPF_JUMP(BPF_JMP | BPF_JEQ | BPF_K, 443, 1, 0),           /* 7: -> accept(9) */
		BPF_STMT(BPF_RET | BPF_K, 0),                             /* 8: reject */
		BPF_STMT(BPF_RET | BPF_K, 0xffff),                        /* 9: accept */
		BPF_STMT(BPF_LD | BPF_B | BPF_ABS, 20),                   /* 10: IPv6 next header */
		BPF_JUMP(BPF_JMP | BPF_JEQ | BPF_K, 6, 0, 3),             /* 11: TCP -> 12 or reject(15) */
		BPF_STMT(BPF_LD | BPF_H | BPF_ABS, 56),                   /* 12: dport */
		BPF_JUMP(BPF_JMP | BPF_JEQ | BPF_K, 80, 2, 0),            /* 13: -> accept(16) */
		BPF_JUMP(BPF_JMP | BPF_JEQ | BPF_K, 443, 1, 0),           /* 14: -> accept(16) */
		BPF_STMT(BPF_RET | BPF_K, 0),                             /* 15: reject */
		BPF_STMT(BPF_RET | BPF_K, 0xffff),                        /* 16: accept */
	};
	struct sock_fprog prog;
	prog.len = (unsigned short)(sizeof(code) / sizeof(code[0]));
	prog.filter = code;
	return setsockopt(fd, SOL_SOCKET, SO_ATTACH_FILTER, &prog, sizeof(prog));
}

int main(int argc, char **argv)
{
	int opt;
	while ((opt = getopt(argc, argv, "i:o:Vh")) != -1) {
		switch (opt) {
		case 'i': g_iface = optarg; break;
		case 'o': g_out = optarg; break;
		case 'V':
			printf("maofan-url-tap %s\n", TAP_VERSION);
			return 0;
		case 'h':
			printf("Usage: %s [-i iface] [-o output.json] [-V]\n", argv[0]);
			return 0;
		default:
			return 2;
		}
	}
	for (int i = 0; i < MAX_FLOWS; i++) {
		g_flows[i].used = 0;
		g_flows[i].next = -1;
	}
	for (int i = 0; i < HASH_BUCKETS; i++)
		g_buckets[i] = -1;
	memset(g_records, 0, sizeof(g_records));

	unsigned int ifindex = if_nametoindex(g_iface);
	if (!ifindex) {
		fprintf(stderr, "maofan-url-tap: interface %s not found: %s\n", g_iface, strerror(errno));
		return 1;
	}
	int fd = socket(AF_PACKET, SOCK_RAW | SOCK_CLOEXEC, htons(ETH_P_ALL));
	if (fd < 0) {
		fprintf(stderr, "maofan-url-tap: socket: %s\n", strerror(errno));
		return 1;
	}
	int one = 1;
	setsockopt(fd, SOL_PACKET, PACKET_IGNORE_OUTGOING, &one, sizeof(one));
	int rcvbuf = 4 * 1024 * 1024;
	setsockopt(fd, SOL_SOCKET, SO_RCVBUF, &rcvbuf, sizeof(rcvbuf));
	struct sockaddr_ll sll;
	memset(&sll, 0, sizeof(sll));
	sll.sll_family = AF_PACKET;
	sll.sll_protocol = htons(ETH_P_ALL);
	sll.sll_ifindex = (int)ifindex;
	if (bind(fd, (struct sockaddr *)&sll, sizeof(sll)) < 0) {
		fprintf(stderr, "maofan-url-tap: bind %s: %s\n", g_iface, strerror(errno));
		close(fd);
		return 1;
	}
	if (attach_bpf(fd) < 0)
		fprintf(stderr, "maofan-url-tap: warning: BPF attach failed: %s\n", strerror(errno));
	if (fcntl(fd, F_SETFL, fcntl(fd, F_GETFL, 0) | O_NONBLOCK) < 0) {
		fprintf(stderr, "maofan-url-tap: fcntl: %s\n", strerror(errno));
		close(fd);
		return 1;
	}
	struct sigaction sa;
	memset(&sa, 0, sizeof(sa));
	sa.sa_handler = on_signal;
	sigaction(SIGTERM, &sa, NULL);
	sigaction(SIGINT, &sa, NULL);
	sigaction(SIGHUP, &sa, NULL);

	uint8_t pkt[2048];
	int64_t last_tick = 0;
	while (!g_stop) {
		struct pollfd pfd;
		pfd.fd = fd;
		pfd.events = POLLIN;
		int pr = poll(&pfd, 1, 200);
		if (pr > 0) {
			for (;;) {
				struct sockaddr_ll from;
				socklen_t fromlen = sizeof(from);
				ssize_t r = recvfrom(fd, pkt, sizeof(pkt), 0, (struct sockaddr *)&from, &fromlen);
				if (r <= 0)
					break;
				if (from.sll_pkttype == PACKET_OUTGOING)
					continue;
				process_packet(pkt, (size_t)r, mono_ms());
			}
		}
		int64_t now = mono_ms();
		if (now - last_tick >= 1000) {
			last_tick = now;
			cleanup_flows(now);
			write_output();
		}
	}
	close(fd);
	unlink(g_out);
	return 0;
}