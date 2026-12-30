'use strict';
import * as fs from 'fs';

function parse_json(s) {
	try { return json(s); } catch (e) { return null; }
}

let req = null;
try {
	if (fs.stdin && !fs.stdin.isatty()) {
		let raw = fs.stdin.read(4096);
		if (raw && length(trim(raw)))
			req = parse_json(raw);
	}
} catch (e) {}

let mac = lc(trim('' + (req?.mac ?? '')));
mac = replace(mac, /-/g, ':');
let resp = { time: time(), mac: mac, keep_days: 7, days: [], apps: {} };

let APP_RULES = [];
let KB_RAW = fs.readfile('/usr/share/maofan/app-domains.json');
if (KB_RAW) {
	let kb = parse_json(KB_RAW);
	if (type(kb?.apps) == 'object') {
		for (let app, v in kb.apps) {
			if (type(v?.domains) != 'array')
				continue;
			for (let d in v.domains) {
				let sfx = lc(trim('' + d));
				if (length(sfx))
					push(APP_RULES, { suffix: sfx, app: app, cat: (v.cat ?? '') });
			}
		}
		sort(APP_RULES, (a, b) => length(b.suffix) - length(a.suffix));
	}
}

function url_app_of(host) {
	for (let r in APP_RULES) {
		let s = r.suffix;
		if (host == s)
			return r;
		let tail = '.' + s;
		if (length(host) > length(tail) && substr(host, length(host) - length(tail)) == tail)
			return r;
	}
	return null;
}

function url_is_login(host) {
	let segs = split(host, '.');
	for (let i = 0; i < length(segs) - 1; i++) {
		let s = segs[i];
		if (s == 'passport' || s == 'login' || s == 'signin' || s == 'sign-in' || s == 'sso' ||
		    s == 'oauth' || s == 'oauth2' || s == 'auth' || s == 'account' || s == 'accounts' || s == 'usercenter')
			return 1;
	}
	return 0;
}

if (match(mac, /^[0-9a-f]{2}(:[0-9a-f]{2}){5}$/)) {
	let data = null;
	for (let p in ['/tmp/maofan-url.json', '/etc/maofan/url-history.json']) {
		let raw = fs.readfile(p);
		if (!raw)
			continue;
		let parsed = parse_json(raw);
		if (type(parsed) == 'object' && type(parsed.days) == 'object') {
			data = parsed;
			break;
		}
	}
	if (data) {
		let dates = keys(data.days);
		sort(dates, (a, b) => a < b ? 1 : (a > b ? -1 : 0));
		for (let d in dates) {
			let day = data.days[d];
			let m = type(day) == 'object' ? day[mac] : null;
			if (type(m) != 'object')
				continue;
			let hosts = [];
			for (let h in keys(m)) {
				let rec = m[h];
				if (type(rec) != 'array' || length(rec) < 2)
					continue;
				let rule = url_app_of(h);
				push(hosts, {
					host: h,
					first: +rec[0] || 0,
					last: +rec[1] || 0,
					count: +rec[2] || 1,
					app: rule ? rule.app : '',
					cat: rule ? rule.cat : '',
					login: url_is_login(h)
				});
				if (rule) {
					let a = resp.apps[rule.app] ?? [0, rule.cat];
					a[0]++;
					resp.apps[rule.app] = a;
				}
			}
			if (!length(hosts))
				continue;
			sort(hosts, (a, b) => (b.last - a.last) || (b.count - a.count));
			push(resp.days, { date: d, hosts: hosts });
		}
	}
}

print(resp, '\n');
