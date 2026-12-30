'use strict';
import * as fs from 'fs';
import { load_alerts, dismiss_alerts } from './alerts_lib.uc';

const ACTION = ARGV[0] || 'list';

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

if (ACTION == 'dismiss' || ACTION == 'ack') {
	let req = read_req();
	let res = dismiss_alerts(req.ids, !!req.all);
	respond(res);
}

respond({ ok: true, alerts: load_alerts() });