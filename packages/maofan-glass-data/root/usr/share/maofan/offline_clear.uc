'use strict';
import * as fs from 'fs';

const DAILY_RAM = '/tmp/maofan-daily.json';
const DAILY_FLASH = '/etc/maofan/daily-stats.json';
const NAMES_PATH = '/etc/maofan/client-names.json';
const LIMITS_PATH = '/etc/maofan/device_limits.json';
const HIDDEN_PATH = '/etc/maofan/hidden_clients.json';
const HIDDEN_KEEP_SECONDS = 90 * 86400;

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
			let raw = fs.stdin.read(65536);
			if (raw && length(trim(raw)))
				req = parse_json(raw) ?? {};
		}
	} catch (e) {}
	return (type(req) == 'object') ? req : {};
}

function valid_mac(v) {
	return type(v) == 'string' && !!match(lc(trim(v)), /^([0-9a-f]{2}:){5}[0-9a-f]{2}$/);
}

function save_json(path, data) {
	try {
		if (!fs.access('/etc/maofan'))
			fs.mkdir('/etc/maofan', 0o755);
	} catch (e) {}
	let tmp = path + '.tmp';
	if (!fs.writefile(tmp, sprintf('%J', data)))
		return false;
	try {
		return fs.rename(tmp, path);
	} catch (e) {
		try { fs.unlink(tmp); } catch (e2) {}
		return false;
	}
}

function is_hidden_key(key, mac_set) {
	let m = lc(trim('' + key));
	return !!mac_set[m];
}

let req = read_req();
let raw_macs = type(req.macs) == 'array' ? req.macs : [];
let macs = [];
let mac_set = {};
for (let m in raw_macs) {
	if (!valid_mac(m) || length(macs) >= 512)
		continue;
	let lm = lc(trim(m));
	if (mac_set[lm])
		continue;
	mac_set[lm] = true;
	push(macs, lm);
}
if (!length(macs))
	respond({ ok: false, error: '没有可删除的离线设备' });

let now_ts = time();
let cleared = 0;

for (let path in [DAILY_RAM, DAILY_FLASH]) {
	let data = parse_json(fs.readfile(path) ?? '');
	if (type(data?.known_clients) != 'object')
		continue;
	let changed = false;
	for (let k in keys(data.known_clients)) {
		if (is_hidden_key(k, mac_set)) {
			delete data.known_clients[k];
			changed = true;
		}
	}
	if (changed)
		save_json(path, data);
}

let names_data = parse_json(fs.readfile(NAMES_PATH) ?? '');
if (type(names_data?.names) == 'object') {
	let changed = false;
	for (let k in keys(names_data.names)) {
		if (is_hidden_key(k, mac_set)) {
			delete names_data.names[k];
			changed = true;
		}
	}
	if (changed)
		save_json(NAMES_PATH, names_data);
}

let limits_data = parse_json(fs.readfile(LIMITS_PATH) ?? '');
if (type(limits_data?.limits) == 'object') {
	let changed = false;
	for (let k in keys(limits_data.limits)) {
		if (is_hidden_key(k, mac_set)) {
			delete limits_data.limits[k];
			changed = true;
		}
	}
	if (changed) {
		limits_data.version = limits_data.version ?? 1;
		limits_data.updated = now_ts;
		save_json(LIMITS_PATH, limits_data);
	}
}

let hidden_data = parse_json(fs.readfile(HIDDEN_PATH) ?? '');
let hidden = (type(hidden_data?.hidden) == 'object') ? hidden_data.hidden : {};
for (let k in keys(hidden)) {
	let ts = +hidden[k] || 0;
	if (ts <= 0 || (now_ts - ts) > HIDDEN_KEEP_SECONDS)
		delete hidden[k];
}
for (let m in macs) {
	hidden[m] = now_ts;
	cleared++;
}
if (!save_json(HIDDEN_PATH, { version: 1, updated: now_ts, hidden: hidden }))
	respond({ ok: false, error: '写入离线设备记录失败' });

respond({ ok: true, cleared: cleared, count: cleared });