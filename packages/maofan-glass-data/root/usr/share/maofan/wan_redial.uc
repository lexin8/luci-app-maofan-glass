'use strict';
import * as fs from 'fs';
import { connect } from 'ubus';
import { cursor } from 'uci';
import { discover_wans, select_wan_redial_targets } from './wan.uc';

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

function respond(obj) {
	print(sprintf('%J\n', obj));
	exit(0);
}

function run_cmd(cmd) {
	try {
		let p = fs.popen(cmd, 'r');
		if (!p)
			return '';
		let out = p.read('all') ?? '';
		p.close();
		return out;
	} catch (e) {
		return '';
	}
}

function redial_command(iface, action) {
	return 'ubus call network.interface.' + iface + ' ' + action + ' >/dev/null 2>&1';
}

let req = read_req();
let bus = connect();
let cfg = cursor();

function call(obj, method, args) {
	try {
		return bus.call(obj, method, args ?? {}) ?? {};
	} catch (e) {
		return {};
	}
}

let wan_info = discover_wans(cfg, call);
let targets = select_wan_redial_targets(wan_info, req.names);
if (!length(targets)) {
	let is_bypass = wan_info?.role == 'lan' || !!wan_info?.bypass;
	respond({
		ok: false,
		error: is_bypass ? '当前为旁路由/桥接模式，无 WAN 拨号接口' : '未找到可重新拨号/重连的 WAN 接口',
		redialed: []
	});
}

let ifaces = [];
for (let t in targets) {
	push(ifaces, t.name);
	for (let c in (t.companions ?? []))
		push(ifaces, c);
}

for (let name in ifaces)
	run_cmd(redial_command(name, 'down'));
run_cmd('sleep 1');
for (let name in ifaces)
	run_cmd(redial_command(name, 'up'));

let redialed = [];
for (let t in targets) {
	push(redialed, {
		name: t.name,
		label: t.label,
		proto: t.proto,
		mode: t.mode,
		companions: t.companions
	});
}

respond({ ok: true, redialed: redialed, count: length(redialed) });