'use strict';
import * as fs from 'fs';
import { parse_hex_flags } from '../packages/maofan-glass-data/root/usr/share/maofan/wifi.uc';
import { pick_wan_counter, resolve_wans, sample_wan_counters } from '../packages/maofan-glass-data/root/usr/share/maofan/wan.uc';

function assert(cond, msg) {
	if (!cond) {
		warn('FAIL: ' + msg + '\n');
		exit(1);
	}
}

function assert_eq(actual, expected, msg) {
	if (actual !== expected) {
		warn(sprintf('FAIL: %s (expected %J, got %J)\n', msg, expected, actual));
		exit(1);
	}
}

assert_eq(parse_hex_flags('0x1003\n') & 1, 1, '#47 UP wireless interface 0x1003 has IFF_UP');
assert_eq(parse_hex_flags('0x1002\n') & 1, 0, '#47 DOWN mtwifi rai1 0x1002 lacks IFF_UP');
assert_eq(parse_hex_flags('0x1') & 1, 1, '#47 0x1 has IFF_UP');
assert_eq(parse_hex_flags('0x0') & 1, 0, '#47 0x0 lacks IFF_UP');
assert_eq(parse_hex_flags(''), null, '#47 empty flags returns null');
assert_eq(parse_hex_flags(null), null, '#47 null flags returns null');

function run_wan_case(name, fn) {
	let prev = {};
	let sum = 0;
	for (let i = 0; i <= 4; i++) {
		let cands = fn(i);
		let best = pick_wan_counter(cands[0], cands[1]);
		let item = { wan: 'wan', dev: best.dev, rx: best.rx, tx: best.tx, candidates: cands };
		let r = sample_wan_counters(prev, [item], 300 + i * 3, 3);
		prev = r.next_prev;
		sum += r.total_drx;
	}
	assert_eq(sum, 12000, 'P1 ' + name + ' total_drx');
}

run_wan_case('vlan_reconnect', i => [
	{ dev: 'eth0.2', rx: 1000000, tx: 1000 },
	{ dev: 'pppoe-wan', rx: 10000 + i * 3000, tx: 1000 }
]);
run_wan_case('vlan_offload', i => [
	{ dev: 'eth0.2', rx: 1000000 + i * 3000, tx: 1000 },
	{ dev: 'pppoe-wan', rx: 10000, tx: 1000 }
]);
run_wan_case('vlan_overtake', i => [
	{ dev: 'eth0.2', rx: 15000, tx: 1000 },
	{ dev: 'pppoe-wan', rx: 10000 + i * 3000, tx: 1000 }
]);
run_wan_case('vlan_flip', i => [
	{ dev: 'eth0.2', rx: 10000 + i * 3000 + (i % 2 == 0 ? 100 : -100), tx: 1000 },
	{ dev: 'pppoe-wan', rx: 10000 + i * 3000, tx: 1000 }
]);

let p_rec = {};
for (let step in [
	[300, 1000000, 10000],
	[303, 1000000, 13000], // +3000
	[306, 1000000, 500],   // pppoe-wan reconnected (counter reset -> 0 this tick)
	[309, 1000000, 3500]   // +3000 cleanly on new session
]) {
	let cands = [{ dev: 'eth0.2', rx: step[1], tx: 1000 }, { dev: 'pppoe-wan', rx: step[2], tx: 1000 }];
	let r = sample_wan_counters(p_rec, [{ wan: 'wan', dev: 'eth0.2', rx: step[1], tx: 1000, candidates: cands }], step[0], 3);
	p_rec = r.next_prev;
	if (step[0] == 303 || step[0] == 309)
		assert_eq(r.total_drx, 3000, 'P1 mid-run reconnect tick ' + step[0]);
	if (step[0] == 306)
		assert_eq(r.total_drx, 0, 'P1 mid-run reconnect reset tick produces no spike');
}

assert_eq(pick_wan_counter({ dev: 'pon', rx: 100, tx: 100 }, { dev: 'pppoe-wan', rx: 500000, tx: 10000 }).dev, 'pppoe-wan', 'ZTE pon vs pppoe-wan picks larger');
let r_cpe = resolve_wans('auto', [
	{ interface: 'lan', up: true, l3_device: 'br-lan', device: 'br-lan', proto: 'static', 'ipv4-address': [{ address: '192.168.1.1', mask: 24 }] },
	{ interface: 'wan', up: false, device: 'eth1.100', proto: 'pppoe' },
	{ interface: 'wwan', up: true, l3_device: 'wwan0', device: 'wwan0', proto: 'qmi', 'ipv4-address': [{ address: '10.0.0.2', mask: 24 }], route: [{ target: '0.0.0.0', mask: 0, nexthop: '10.0.0.1' }] }
], [{ name: 'lan', network: ['lan'] }, { name: 'wan', network: ['wan', 'wwan'] }], { carriers: { eth1: false } });
assert_eq(r_cpe.total_count, 1, '#60 VLAN wan whose parent eth1 has carrier=false is hidden when wwan is up');

let col_src = fs.readfile('packages/maofan-glass-data/root/usr/share/maofan/collector.uc')
	?? fs.readfile('../packages/maofan-glass-data/root/usr/share/maofan/collector.uc');
assert(type(col_src) == 'string' && index(col_src, 'rate_out[i] = cd > rem_hd ? cd : rem_hd;') >= 0,
	'P2 collector.uc preserves live CT floor during late-dump reconciliation');

print('ALL_V134_TESTS_PASSED\n');
