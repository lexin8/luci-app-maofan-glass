'use strict';
import * as fs from 'fs';

const WG_ONLINE_WINDOW = 360;

function run_cmd(cmd) {
	let out = '';
	try {
		let p = fs.popen(cmd, 'r');
		if (!p)
			return '';
		while (true) {
			let chunk = p.read(32768);
			if (chunk == null) {
				if (fs.error() == 'Interrupted system call')
					continue;
				break;
			}
			if (!length(chunk))
				break;
			out += chunk;
			if (length(out) > 524288)
				break;
		}
		p.close();
	} catch (e) {}
	return out;
}

function parse_json(s) {
	try { return json(s); } catch (e) { return null; }
}

function synth_mac(seed) {
	let h1 = 5381;
	let h2 = 2166136261;
	for (let i = 0; i < length(seed); i++) {
		let b = ord(seed, i);
		h1 = ((h1 * 33) ^ b) & 0xffffffff;
		h2 = ((h2 * 16777619) ^ (b + i)) & 0xffffffff;
	}
	function oct(v, shift) {
		return sprintf('%02x', (v >> shift) & 0xff);
	}
	return '02:56:' + oct(h1, 24) + ':' + oct(h1, 16) + ':' + oct(h2, 24) + ':' + oct(h2, 16);
}

function endpoint_host(ep) {
	let s = trim('' + (ep ?? ''));
	if (!length(s) || s == '(none)')
		return null;
	if (substr(s, 0, 1) == '[') {
		let end = index(s, ']');
		return end > 0 ? substr(s, 1, end - 1) : s;
	}
	let colons = length(split(s, ':'));
	if (colons == 2)
		return split(s, ':')[0];
	return s;
}

function strip_cidr(item) {
	let s = trim('' + (item ?? ''));
	let slash = index(s, '/');
	if (slash >= 0)
		s = substr(s, 0, slash);
	return trim(s);
}

function is_usable_ip(ip) {
	if (!length(ip))
		return false;
	if (ip == '0.0.0.0' || ip == '::' || ip == '::0')
		return false;
	return !!match(lc(ip), /^[0-9a-f:.]+$/);
}

function is_outbound_allowed(allowed) {
	let has_v4_default = false, has_v4_half_a = false, has_v4_half_b = false;
	for (let part in split('' + (allowed ?? ''), ',')) {
		let c = trim(part);
		if (c == '0.0.0.0/0' || c == '::/0')
			return true;
		if (c == '0.0.0.0/1')
			has_v4_half_a = true;
		if (c == '128.0.0.0/1')
			has_v4_half_b = true;
	}
	return has_v4_half_a && has_v4_half_b;
}

function pick_allowed_ip(allowed) {
	let v4 = null, v6 = null;
	for (let part in split('' + (allowed ?? ''), ',')) {
		let raw = trim(part);
		if (!length(raw))
			continue;
		if (raw == '0.0.0.0/0' || raw == '::/0')
			continue;
		let ip = strip_cidr(raw);
		if (!is_usable_ip(ip))
			continue;
		if (index(ip, ':') >= 0) {
			if (!v6)
				v6 = ip;
		} else if (!v4) {
			v4 = ip;
		}
	}
	return v4 ?? v6;
}

function collect_wireguard(now_ts) {
	let raw = run_cmd('wg show all dump 2>/dev/null');
	if (!length(trim(raw)))
		return [];
	let peers = {};
	let order = [];
	let outbound = {};
	for (let line in split(raw, '\n')) {
		if (!length(trim(line)))
			continue;
		let f = split(line, '\t');
		if (length(f) < 8)
			continue;
		let iface = trim(f[0]);
		let pub = trim(f[1]);
		if (!length(iface) || !match(pub, /^[A-Za-z0-9+/]{20,}={0,2}$/))
			continue;
		if (!peers[iface]) {
			peers[iface] = [];
			push(order, iface);
		}
		let endpoint = trim(f[3] ?? '');
		let allowed = trim(f[4] ?? '');
		let handshake = +f[5] || 0;
		let rx = +f[6] || 0;
		let tx = +f[7] || 0;
		if (is_outbound_allowed(allowed))
			outbound[iface] = true;
		push(peers[iface], {
			iface: iface,
			pub: pub,
			endpoint: endpoint,
			allowed: allowed,
			handshake: handshake,
			rx: rx,
			tx: tx
		});
	}
	let out = [];
	for (let iface in order) {
		if (outbound[iface])
			continue;
		for (let p in peers[iface]) {
			if (p.handshake <= 0 || (now_ts - p.handshake) > WG_ONLINE_WINDOW)
				continue;
			let ip = pick_allowed_ip(p.allowed);
			if (!ip)
				continue;
			let host = endpoint_host(p.endpoint);
			let label = host || ip;
			let name = 'WireGuard · ' + label;
			push(out, {
				mac: synth_mac('wg:' + p.iface + ':' + p.pub),
				name: name,
				hostname: name,
				ip: ip,
				ipv6: (index(ip, ':') >= 0) ? ip : null,
				access: 'VPN · WireGuard',
				device: p.iface,
				vpn: 'wireguard',
				state: 'REACHABLE',
				online: true,
				last_seen: p.handshake,
				conns: 0
			});
		}
	}
	return out;
}

function basename(p) {
	let parts = split(p, '/');
	return parts[length(parts) - 1] ?? p;
}

function ovpn_iface_name(path) {
	let b = basename(path);
	b = replace(b, /\.status$/, '');
	b = replace(b, /\.log$/, '');
	b = replace(b, /^openvpn[-_]?/, '');
	return length(b) ? b : 'openvpn';
}

function parse_ovpn_v2_fields(f, cols) {
	function get(name) {
		let idx = cols[name];
		return idx != null && idx < length(f) ? trim('' + (f[idx] ?? '')) : '';
	}
	return {
		cn: get('Common Name'),
		real: get('Real Address'),
		vip: get('Virtual Address'),
		vip6: get('Virtual IPv6 Address'),
		since: get('Connected Since (time_t)')
	};
}

function collect_openvpn(now_ts) {
	let files = [];
	let seen_path = {};
	for (let pat in ['/tmp/openvpn/*.status', '/tmp/openvpn*.status', '/var/etc/openvpn*.status', '/var/run/openvpn/*.status', '/etc/openvpn/*.status', '/tmp/openvpn-status*.log']) {
		for (let p in (fs.glob(pat) ?? [])) {
			if (!seen_path[p]) {
				seen_path[p] = true;
				push(files, p);
			}
		}
	}
	let out = [];
	let seen_key = {};
	for (let path in files) {
		let raw = fs.readfile(path) ?? '';
		if (!length(trim(raw)))
			continue;
		let iface = ovpn_iface_name(path);
		let rows = [];
		let v2_cols = null;
		let v1_cols = null;
		let v1_delim = ',';
		let v1_clients = [];
		let v1_routes = {};
		let mode = null;
		for (let line in split(raw, '\n')) {
			let t = trim(line);
			if (!length(t))
				continue;
			let f = split(t, '\t');
			if (f[0] == 'CLIENT_LIST') {
				if (index(t, 'Common Name') >= 0) {
					v2_cols = {};
					for (let i = 0; i < length(f); i++)
						v2_cols[trim(f[i])] = i;
					continue;
				}
				if (v2_cols) {
					let r = parse_ovpn_v2_fields(f, v2_cols);
					if (length(r.cn) && r.cn != 'UNDEF')
						push(rows, r);
				}
				continue;
			}
			if (f[0] == 'CLIENT_LIST_LEGACY')
				continue;
			if (substr(t, 0, 13) == 'OpenVPN CLIENT') {
				mode = 'v1_client';
				continue;
			}
			if (substr(t, 0, 11) == 'Common Name' && (index(t, '\t') >= 0 || index(t, ',') >= 0)) {
				v1_delim = index(t, '\t') >= 0 ? '\t' : ',';
				v1_cols = split(t, v1_delim);
				mode = 'v1_client';
				continue;
			}
			if (t == 'ROUTING TABLE' || substr(t, 0, 13) == 'ROUTING TABLE') {
				mode = 'v1_route';
				continue;
			}
			if (substr(t, 0, 12) == 'GLOBAL STATS' || t == 'END') {
				mode = null;
				continue;
			}
			if (mode == 'v1_client' && v1_cols) {
				if (substr(t, 0, 8) == 'Updated,' || index(t, 'Common Name') >= 0)
					continue;
				let cf = split(t, v1_delim);
				if (length(cf) >= 5 && index(cf[1] ?? '', ':') >= 0) {
					push(v1_clients, {
						cn: trim(cf[0] ?? ''),
						real: trim(cf[1] ?? ''),
						since: trim(cf[4] ?? '')
					});
				}
			} else if (mode == 'v1_route') {
				let rf = split(t, ',');
				if (length(rf) >= 3 && is_usable_ip(strip_cidr(rf[0])) && length(trim(rf[1] ?? '')))
					v1_routes[trim(rf[1])] = strip_cidr(rf[0]);
			}
		}
		for (let r in rows) {
			let key = iface + '|' + r.cn;
			if (seen_key[key])
				continue;
			seen_key[key] = true;
			let ip = strip_cidr(r.vip) || strip_cidr(r.vip6) || endpoint_host(r.real);
			if (!is_usable_ip(ip))
				continue;
			let since = +r.since || 0;
			let last_seen = (since > 1600000000 && since <= now_ts + 60) ? since : now_ts;
			let name = r.cn;
			push(out, {
				mac: synth_mac('ovpn:' + iface + ':' + r.cn),
				name: name,
				hostname: name,
				ip: ip,
				ipv6: index(ip, ':') >= 0 ? ip : null,
				access: 'VPN · OpenVPN',
				device: iface,
				vpn: 'openvpn',
				state: 'REACHABLE',
				online: true,
				last_seen: last_seen,
				conns: 0
			});
		}
		for (let r in v1_clients) {
			if (!length(r.cn) || r.cn == 'UNDEF')
				continue;
			let key = iface + '|' + r.cn;
			if (seen_key[key])
				continue;
			seen_key[key] = true;
			let ip = v1_routes[r.cn] || endpoint_host(r.real);
			if (!is_usable_ip(ip))
				continue;
			let name = r.cn;
			push(out, {
				mac: synth_mac('ovpn:' + iface + ':' + r.cn),
				name: name,
				hostname: name,
				ip: ip,
				ipv6: index(ip, ':') >= 0 ? ip : null,
				access: 'VPN · OpenVPN',
				device: iface,
				vpn: 'openvpn',
				state: 'REACHABLE',
				online: true,
				last_seen: now_ts,
				conns: 0
			});
		}
	}
	return out;
}

function collect_tailscale(now_ts) {
	let raw = run_cmd('tailscale status --json 2>/dev/null');
	if (!length(trim(raw)))
		return [];
	let st = parse_json(raw);
	if (type(st?.Peer) != 'object')
		return [];
	let out = [];
	for (let id, p in st.Peer) {
		if (type(p) != 'object' || !p.Online)
			continue;
		let ips = type(p.TailscaleIPs) == 'array' ? p.TailscaleIPs : [];
		let ip4 = null, ip6 = null;
		for (let v in ips) {
			if (type(v) != 'string' || !length(v))
				continue;
			if (index(v, ':') >= 0) {
				if (!ip6) ip6 = v;
			} else if (!ip4) {
				ip4 = v;
			}
		}
		let ip = ip4 ?? ip6;
		if (!ip)
			continue;
		let dns = (type(p.DNSName) == 'string') ? trim(p.DNSName) : '';
		if (length(dns) && substr(dns, length(dns) - 1) == '.')
			dns = substr(dns, 0, length(dns) - 1);
		let short = dns;
		let dot = index(dns, '.');
		if (dot > 0)
			short = substr(dns, 0, dot);
		if (!length(short) && type(p.HostName) == 'string')
			short = trim(p.HostName);
		let name = length(short) ? short : ip;
		let seed = (type(p.PublicKey) == 'string' && length(p.PublicKey)) ? p.PublicKey : ((type(p.ID) == 'string' && length(p.ID)) ? p.ID : id);
		push(out, {
			mac: synth_mac('ts:' + seed),
			name: name,
			hostname: name,
			ip: ip,
			ipv6: ip6,
			access: 'VPN · Tailscale',
			device: 'tailscale0',
			vpn: 'tailscale',
			state: 'REACHABLE',
			online: true,
			last_seen: now_ts,
			conns: 0
		});
	}
	return out;
}

function collect_vpn_clients(now_ts) {
	let out = [];
	let seen_mac = {};
	let seen_ip = {};
	function append(item) {
		let mac = lc(item.mac);
		let ip = lc(item.ip ?? '');
		if (seen_mac[mac] || (length(ip) && seen_ip[ip]))
			return;
		seen_mac[mac] = true;
		if (length(ip))
			seen_ip[ip] = true;
		push(out, item);
	}
	for (let item in collect_wireguard(now_ts))
		append(item);
	for (let item in collect_openvpn(now_ts))
		append(item);
	for (let item in collect_tailscale(now_ts))
		append(item);
	return out;
}

export { collect_vpn_clients };
