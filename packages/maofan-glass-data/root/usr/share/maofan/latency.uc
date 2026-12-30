'use strict';
import * as fs from 'fs';
import { record_latency_alerts } from './alerts_lib.uc';

const CONFIG_PATH = '/etc/maofan/latency.json';
const CACHE_PATH = '/tmp/maofan-latency.json';
const CACHE_TTL = 12;
const MAX_DOMAINS = 6;
const DEFAULT_DOMAINS = ['baidu.com', 'github.com', 'www.google.com'];
const DEFAULT_THRESHOLD_MS = 300;
const MIN_THRESHOLD_MS = 20;
const MAX_THRESHOLD_MS = 60000;
const DOMESTIC_GREEN_MS = 200;
const FOREIGN_GREEN_MS = 500;

const ACTION = ARGV[0] || 'get';

function respond(obj) {
	print(sprintf('%J\n', obj));
	exit(0);
}

function parse_json(s) {
	try { return json(s); } catch (e) { return null; }
}

function read_req() {
	let req = {};
	try {
		if (fs.stdin && !fs.stdin.isatty()) {
			let raw = fs.stdin.read(8192);
			if (raw && length(trim(raw)))
				req = parse_json(raw) ?? {};
		}
	} catch (e) {}
	return (type(req) == 'object') ? req : {};
}

function valid_host(raw) {
	let s = lc(trim('' + (raw ?? '')));
	if (!length(s))
		return '';
	s = replace(s, /^[a-z][a-z0-9+.-]*:\/\//, '');
	let slash = index(s, '/');
	if (slash >= 0)
		s = substr(s, 0, slash);
	let colon = index(s, ':');
	if (colon >= 0)
		s = substr(s, 0, colon);
	if (length(s) > 253 || !match(s, /^[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?(\.[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?)+$/))
		return '';
	return s;
}

function normalize_domains(raw) {
	let tokens = [];
	if (type(raw) == 'array')
		tokens = raw;
	else if (type(raw) == 'string')
		tokens = split(raw, /[ \t\r\n,;]+/);
	let out = [];
	let seen = {};
	for (let t in tokens) {
		let h = valid_host(t);
		if (!length(h) || seen[h])
			continue;
		seen[h] = true;
		push(out, h);
		if (length(out) >= MAX_DOMAINS)
			break;
	}
	return out;
}

function ensure_dir() {
	try {
		if (!fs.access('/etc/maofan'))
			fs.mkdir('/etc/maofan', 0o755);
	} catch (e) {}
}

function normalize_threshold(raw) {
	if (raw == null || raw === '')
		return null;
	let n = +raw;
	if (n != n)
		return null;
	n = int(n + (n >= 0 ? 0.5 : -0.5));
	if (n < MIN_THRESHOLD_MS || n > MAX_THRESHOLD_MS)
		return null;
	return n;
}

function load_config() {
	let saved = parse_json(fs.readfile(CONFIG_PATH) ?? '');
	let domains = [];
	if (type(saved?.domains) == 'array')
		domains = normalize_domains(saved.domains);
	if (!length(domains))
		domains = slice(DEFAULT_DOMAINS, 0);
	let threshold = normalize_threshold(saved?.threshold_ms);
	if (threshold == null)
		threshold = DEFAULT_THRESHOLD_MS;
	return { domains: domains, threshold_ms: threshold };
}

function save_config(list, threshold) {
	ensure_dir();
	let tmp = CONFIG_PATH + '.tmp';
	let ok = fs.writefile(tmp, sprintf('%J', { domains: list, threshold_ms: threshold, updated: time() }));
	if (!ok)
		return false;
	fs.rename(tmp, CONFIG_PATH);
	return true;
}

function load_cache() {
	let c = parse_json(fs.readfile(CACHE_PATH) ?? '');
	return (type(c) == 'object' && type(c.results) == 'array') ? c : null;
}

function save_cache(list, ts) {
	try {
		fs.writefile(CACHE_PATH, sprintf('%J', { updated: ts, results: list }));
	} catch (e) {}
}

function ping_cmd() {
	for (let p in ['/bin/ping', '/usr/bin/ping', '/sbin/ping', '/usr/sbin/ping'])
		if (fs.access(p))
			return p;
	for (let b in ['/bin/busybox', '/usr/bin/busybox'])
		if (fs.access(b))
			return b + ' ping';
	return null;
}

function ping_host(host) {
	let bin = ping_cmd();
	if (!bin)
		return { host: host, ok: false, ms: null, error: '系统未安装 ping 命令' };
	let out = '';
	try {
		let p = fs.popen(bin + " -c 1 -W 1 -q '" + host + "' 2>/dev/null", 'r');
		if (p) {
			while (true) {
				let chunk = p.read(65536);
				if (chunk == null) {
					if (fs.error() == 'Interrupted system call')
						continue;
					break;
				}
				if (!length(chunk))
					break;
				out += chunk;
				if (length(out) > 65536)
					break;
			}
			p.close();
		}
	} catch (e) {}
	let ms = null;
	let m = match(out, /round-trip[^=]*=[^/]*\/([0-9.]+)\//);
	if (!m)
		m = match(out, /time[=<]([0-9.]+)\s*ms/);
	if (m) {
		let v = +m[1];
		if (v == v && v >= 0)
			ms = v;
	}
	if (ms == null)
		return { host: host, ok: false, ms: null, error: '请求超时或域名无法解析' };
	return { host: host, ok: true, ms: ms };
}

function curl_cmd() {
	for (let p in ['/usr/bin/curl', '/bin/curl', '/usr/sbin/curl', '/sbin/curl'])
		if (fs.access(p))
			return p;
	return null;
}

function read_cmd(cmd) {
	let out = '';
	try {
		let p = fs.popen(cmd + ' 2>/dev/null', 'r');
		if (p) {
			while (true) {
				let chunk = p.read(65536);
				if (chunk == null) {
					if (fs.error() == 'Interrupted system call')
						continue;
					break;
				}
				if (!length(chunk))
					break;
				out += chunk;
				if (length(out) > 65536)
					break;
			}
			p.close();
		}
	} catch (e) {}
	return trim(out);
}

function http_host(host) {
	let bin = curl_cmd();
	if (!bin)
		return { host: host, ok: false, ms: null, error: '系统未安装 curl 命令' };
	let out = read_cmd(bin + " -k -sS -I -o /dev/null --connect-timeout 3 --max-time 5 -w '%{http_code} %{time_total}' 'https://" + host + "/'");
	let m = match(out, /^([1-9][0-9][0-9])[ \t]+([0-9.]+)$/);
	if (m) {
		let v = +m[2];
		if (v == v && v >= 0)
			return { host: host, ok: true, ms: v * 1000 };
	}
	return { host: host, ok: false, ms: null, error: '请求超时或域名无法解析' };
}

function resolve_ipv4(host) {
	let out = read_cmd("nslookup '" + host + "' 127.0.0.1");
	let lines = split(out, /[\r\n]+/);
	for (let line in lines) {
		let m = match(trim(line), /^Address[0-9 ]*:[ \t]*([0-9]+\.[0-9]+\.[0-9]+\.[0-9]+)/);
		if (!m)
			continue;
		let ip = m[1];
		if (ip == '127.0.0.1' || ip == '0.0.0.0')
			continue;
		return ip;
	}
	return '';
}

function is_fake_ip(ip) {
	// OpenClash Fake-IP 198.18.0.0/15 以及私网地址都按需要代理/本地处理，保持 HTTPS 探测
	let m = match(ip, /^([0-9]+)\.([0-9]+)\./);
	if (!m)
		return false;
	let a = +m[1];
	let b = +m[2];
	if (a == 198 && (b == 18 || b == 19))
		return true;
	if (a == 10 || a == 127 || (a == 192 && b == 168) || (a == 172 && b >= 16 && b <= 31))
		return true;
	return false;
}

function probe_host(host) {
	let ip = resolve_ipv4(host);
	let needs_proxy = length(ip) ? is_fake_ip(ip) : true;
	if (!needs_proxy) {
		// 国内直连地址使用 PING 延迟显示，避免 HTTPS/TLS 建连放大延迟
		let p = ping_host(host);
		if (p.ok) {
			p.method = 'ping';
			p.domestic = true;
			p.green_ms = DOMESTIC_GREEN_MS;
			return p;
		}
		let r = http_host(host);
		if (r.ok) {
			r.method = 'https';
			r.domestic = true;
			r.green_ms = DOMESTIC_GREEN_MS;
			return r;
		}
		return { host: host, ok: false, ms: null, method: 'ping', domestic: true, green_ms: DOMESTIC_GREEN_MS, error: p.error || r.error || '请求超时或域名无法解析' };
	}
	// 需要走代理的外网地址保持原有 HTTPS 探测方式
	let r = http_host(host);
	if (r.ok) {
		r.method = 'https';
		r.domestic = false;
		r.green_ms = FOREIGN_GREEN_MS;
		return r;
	}
	let p = ping_host(host);
	if (p.ok) {
		p.method = 'ping';
		p.domestic = false;
		p.green_ms = FOREIGN_GREEN_MS;
		return p;
	}
	return { host: host, ok: false, ms: null, method: 'https', domestic: false, green_ms: FOREIGN_GREEN_MS, error: r.error || p.error || '请求超时或域名无法解析' };
}

function probe(domains, ts) {
	let out = [];
	for (let h in domains)
		push(out, probe_host(h));
	return out;
}

function current_payload(domains, results, updated, cached, threshold) {
	return {
		ok: true,
		domains: domains,
		results: results,
		updated: updated,
		cached: !!cached,
		max_domains: MAX_DOMAINS,
		threshold_ms: threshold,
		min_threshold_ms: MIN_THRESHOLD_MS,
		max_threshold_ms: MAX_THRESHOLD_MS
	};
}

if (ACTION == 'get') {
	let cfg = load_config();
	let domains = cfg.domains;
	let cache = load_cache();
	if (cache && length(cache.results)) {
		let cacheHosts = map(cache.results, r => r.host);
		if (join(',', cacheHosts) == join(',', domains))
			respond(current_payload(domains, cache.results, cache.updated ?? 0, true, cfg.threshold_ms));
	}
	respond(current_payload(domains, map(domains, h => ({ host: h, ok: false, ms: null, error: '尚未探测' })), 0, false, cfg.threshold_ms));
}

if (ACTION == 'save') {
	let req = read_req();
	let cfg = load_config();
	let domains = normalize_domains(req.domains);
	if (!length(domains))
		respond({ ok: false, error: '请至少填写一个有效域名，例如 github.com' });
	let threshold = cfg.threshold_ms;
	if (req.threshold_ms != null && req.threshold_ms !== '') {
		threshold = normalize_threshold(req.threshold_ms);
		if (threshold == null)
			respond({ ok: false, error: sprintf('延迟阈值请填写 %d–%d 之间的整数（毫秒）', MIN_THRESHOLD_MS, MAX_THRESHOLD_MS) });
	}
	if (!save_config(domains, threshold))
		respond({ ok: false, error: '保存外网延迟配置失败' });
	try { fs.unlink(CACHE_PATH); } catch (e) {}
	try { fs.unlink('/tmp/maofan-latency-alerts.json'); } catch (e) {}
	respond({ ok: true, domains: domains, threshold_ms: threshold });
}

if (ACTION == 'probe') {
	let req = read_req();
	let force = (req.force === true || req.force === 1 || req.force === '1');
	let cfg = load_config();
	let domains = cfg.domains;
	let now = time();
	let cache = load_cache();
	if (!force && cache && (now - (+cache.updated || 0)) < CACHE_TTL && length(cache.results)) {
		let cacheHosts = map(cache.results, r => r.host);
		if (join(',', cacheHosts) == join(',', domains))
			respond(current_payload(domains, cache.results, cache.updated, true, cfg.threshold_ms));
	}
	let results = probe(domains, now);
	save_cache(results, now);
	try { record_latency_alerts(results, now, cfg.threshold_ms); } catch (e) {}
	respond(current_payload(domains, results, now, false, cfg.threshold_ms));
}

respond({ ok: false, error: '未知操作' });