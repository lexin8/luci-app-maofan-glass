'use strict';
import * as fs from 'fs';

const TAP_LIVE_PATH = '/tmp/maofan-url-tap.json';
const TAP_STALE_SEC = 15;
const TAP_ENGINE = '用户态抓包 · HTTP Host / TLS SNI / 设备指纹';

function read_file(path) {
	try { return fs.readfile(path) ?? ''; } catch (e) { return ''; }
}

function parse_json(s) {
	if (!s || !length(trim(s)))
		return null;
	try { return json(s); } catch (e) { return null; }
}

function empty_live(now, running) {
	return {
		time: now,
		source: 'tap',
		engine: TAP_ENGINE,
		mode: 'tap',
		running: running ? 1 : 0,
		interface: '',
		total_connections: 0,
		hosts: [],
		clients: []
	};
}

function collect_live_urls() {
	let now = time();
	let raw = parse_json(read_file(TAP_LIVE_PATH));
	if (!raw || type(raw) != 'object' || type(raw.hosts) != 'array')
		return empty_live(now, false);

	let fresh = (now - (+raw.time || 0)) <= TAP_STALE_SEC;
	let hosts = [];
	for (let h in raw.hosts) {
		if (!h || !h.host)
			continue;
		let macs = [];
		for (let m in (h.macs ?? [])) {
			if (!m)
				continue;
			push(macs, {
				mac: m.mac ?? '',
				ip: m.ip ?? '',
				first: +m.first || 0,
				last: +m.last || 0,
				last_activity: +m.last_activity || +m.last || 0,
				count: +m.count || 0,
				source: 'tap'
			});
		}
		push(hosts, {
			host: h.host,
			first: +h.first || 0,
			last: +h.last || 0,
			last_activity: +h.last_activity || +h.last || 0,
			source: 'tap',
			proto: h.proto ?? '',
			count: +h.count || 1,
			macs: macs
		});
	}
	let clients = [];
	for (let c in (raw.clients ?? [])) {
		if (!c || !c.mac)
			continue;
		push(clients, {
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
	return {
		time: +raw.time || now,
		source: 'tap',
		engine: raw.engine || TAP_ENGINE,
		mode: 'tap',
		running: fresh ? 1 : 0,
		interface: raw.interface ?? '',
		total_connections: +raw.total_connections || 0,
		hosts: hosts,
		clients: clients
	};
}

export { collect_live_urls };
