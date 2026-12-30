'use strict';
import * as fs from 'fs';
import { collect_live_urls } from './url_live.uc';

function parse_json(s) {
	try { return json(s); } catch (e) { return null; }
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

let APP_MAP = {};
let KB_FILES = ['/etc/maofan/app-domains.online.json', '/usr/share/maofan/app-domains.json'];
let KB_RAW = null;
for (let kf in KB_FILES) {
	let v = fs.readfile(kf);
	if (!v || !length(trim(v)))
		continue;
	let parsed = parse_json(v);
	if (type(parsed?.apps) == 'object' && length(keys(parsed.apps)) > 0) {
		KB_RAW = v;
		break;
	}
}
if (KB_RAW) {
	let kb = parse_json(KB_RAW);
	if (type(kb?.apps) == 'object') {
		for (let app, v in kb.apps) {
			if (type(v?.domains) != 'array')
				continue;
			for (let d in v.domains) {
				let sfx = lc(trim('' + d));
				if (length(sfx) && !APP_MAP[sfx])
					APP_MAP[sfx] = { suffix: sfx, app: app, cat: (v.cat ?? '') };
			}
		}
	}
}

function url_app_of(host, rules) {
	let h = lc(trim('' + (host ?? '')));
	while (length(h)) {
		let r = APP_MAP[h];
		if (r)
			return r;
		let dot = index(h, '.');
		if (dot < 0)
			break;
		h = substr(h, dot + 1);
	}
	return null;
}

let MAX_DAYS = 7;
let MAX_HOSTS_PER_DAY = 200;
let MAX_MACS_PER_HOST = 6;

function url_date_key(ts) {
	let lt = localtime(ts);
	return sprintf('%04d-%02d-%02d', lt.year, lt.mon, lt.mday);
}

let resp = { time: time(), keep_days: MAX_DAYS, cap: MAX_HOSTS_PER_DAY, total: 0, days: [], app_time: {}, app_time_7d: {},
	live: { time: time(), source: 'tap', engine: '', mode: 'tap', running: 0, interface: '', total_connections: 0, hosts: [] } };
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
	let app_time = data.app_time;
	if (type(app_time) == 'object') {
		let now_ts = time();
		let today_key = url_date_key(now_ts);
		let week_keys = {};
		for (let i = 0; i < 7; i++)
			week_keys[url_date_key(now_ts - i * 86400)] = true;
		for (let dk in keys(app_time)) {
			if (!week_keys[dk] || type(app_time[dk]) != 'object')
				continue;
			let day_bucket = app_time[dk];
			for (let cat in keys(day_bucket)) {
				let secs = +day_bucket[cat] || 0;
				if (secs <= 0)
					continue;
				resp.app_time_7d[cat] = (+resp.app_time_7d[cat] || 0) + secs;
				if (dk == today_key)
					resp.app_time[cat] = secs;
			}
		}
	}
	let dates = keys(data.days);
	sort(dates, (a, b) => a < b ? 1 : (a > b ? -1 : 0));
	for (let di = 0; di < length(dates) && length(resp.days) < MAX_DAYS; di++) {
		let d = dates[di];
		let day = data.days[d];
		if (type(day) != 'object')
			continue;
		let hmap = {};
		for (let mac in keys(day)) {
			let m = day[mac];
			if (type(m) != 'object')
				continue;
			let lmac = lc(mac);
			for (let h in keys(m)) {
				let rec = m[h];
				if (type(rec) != 'array' || length(rec) < 2)
					continue;
				let f = +rec[0] || 0;
				let l = +rec[1] || 0;
				let c = +rec[2] || 1;
				let e = hmap[h];
				if (!e) {
					e = { host: h, first: f, last: l, count: 0, macs: {} };
					hmap[h] = e;
				}
				if (f && (!e.first || f < e.first))
					e.first = f;
				if (l > e.last)
					e.last = l;
				e.count += c;
				let mm = e.macs[lmac] ?? { mac: lmac, count: 0, last: 0 };
				mm.count += c;
				if (l > mm.last)
					mm.last = l;
				e.macs[lmac] = mm;
			}
		}
		let hosts = [];
		for (let h in keys(hmap)) {
			let e = hmap[h];
			let rule = url_app_of(h);
			let allm = [];
			for (let mk in keys(e.macs))
				push(allm, e.macs[mk]);
			sort(allm, (a, b) => (b.last - a.last) || (b.count - a.count));
			let macs = length(allm) > MAX_MACS_PER_HOST ? slice(allm, 0, MAX_MACS_PER_HOST) : allm;
			push(hosts, {
				host: h,
				first: e.first,
				last: e.last,
				count: e.count,
				app: rule ? rule.app : '',
				cat: rule ? rule.cat : '',
				login: url_is_login(h),
				macs: macs
			});
		}
		if (!length(hosts))
			continue;
		sort(hosts, (a, b) => (b.last - a.last) || (b.count - a.count) || (a.host < b.host ? -1 : (a.host > b.host ? 1 : 0)));
		resp.total += length(hosts);
		let day_total = length(hosts);
		if (length(hosts) > MAX_HOSTS_PER_DAY)
			hosts = slice(hosts, 0, MAX_HOSTS_PER_DAY);
		push(resp.days, { date: d, total: day_total, hosts: hosts });
	}
}

try {
	let live = collect_live_urls();
	if (live) {
		let lhosts = [];
		for (let h in (live.hosts ?? [])) {
			let rule = url_app_of(h.host);
			let macs = [];
			for (let m in (h.macs ?? []))
				push(macs, { mac: m.mac ?? '', ip: m.ip ?? '', count: m.count ?? 0, last: m.last ?? 0, last_activity: m.last_activity ?? m.last ?? 0, source: m.source ?? 'tap' });
			push(lhosts, {
				host: h.host,
				first: h.first ?? 0,
				last: h.last ?? 0,
				last_activity: h.last_activity ?? h.last ?? 0,
				latest_start: h.latest_start ?? 0,
				source: h.source ?? 'tap',
				proto: h.proto ?? '',
				count: h.count ?? 1,
				up: h.up ?? 0,
				down: h.down ?? 0,
				app: rule ? rule.app : '',
				cat: rule ? rule.cat : '',
				login: url_is_login(h.host),
				macs: macs
			});
		}
		let lclients = [];
		for (let c in (live.clients ?? [])) {
			if (!c || !c.mac)
				continue;
			push(lclients, {
				mac: lc(trim('' + c.mac)),
				hostname: c.hostname ?? '',
				vendor: c.vendor ?? '',
				model: c.model ?? '',
				os: c.os ?? '',
				ua: c.ua ?? '',
				sources: +c.sources || 0,
				first: +c.first || 0,
				last: +c.last || 0
			});
		}
		resp.live = {
			time: live.time ?? time(),
			source: live.source ?? 'tap',
			engine: live.engine ?? '',
			mode: live.mode ?? 'tap',
			running: live.running ?? 1,
			interface: live.interface ?? '',
			total_connections: live.total_connections ?? 0,
			hosts: lhosts,
			clients: lclients
		};
	}
} catch (e) {
	resp.live = { time: time(), source: 'tap', engine: '', mode: 'tap', running: 0, interface: '', total_connections: 0, hosts: [], clients: [] };
}
resp.time = time();
print(resp, '\n');
