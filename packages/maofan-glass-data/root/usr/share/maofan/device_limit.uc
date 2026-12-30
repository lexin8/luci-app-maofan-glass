'use strict';
import * as fs from 'fs';

const STORE_PATH = '/etc/maofan/device_limits.json';
const NFT_FILE = '/tmp/maofan-limit.nft';
const TABLE_NAME = 'inet maofan_limit';
const MAX_KBPS = 1000000;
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

function valid_mac(v) {
	return type(v) == 'string' && !!match(lc(trim(v)), /^([0-9a-f]{2}:){5}[0-9a-f]{2}$/);
}

function valid_ipv4(v) {
	if (type(v) != 'string')
		return false;
	let m = match(trim(v), /^([0-9]{1,3})\.([0-9]{1,3})\.([0-9]{1,3})\.([0-9]{1,3})$/);
	if (!m)
		return false;
	for (let i = 1; i <= 4; i++) {
		let n = +m[i];
		if (n < 0 || n > 255 || (length(m[i]) > 1 && substr(m[i], 0, 1) == '0'))
			return false;
	}
	return true;
}

function nft_bin() {
	for (let p in ['/usr/sbin/nft', '/sbin/nft', '/usr/bin/nft'])
		if (fs.access(p))
			return p;
	return null;
}

function run_cmd(cmd) {
	let out = '';
	try {
		let p = fs.popen(cmd + ' 2>&1', 'r');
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
				if (length(out) > 262144)
					break;
			}
			p.close();
		}
	} catch (e) {
		return { out: '' + e, code: 1 };
	}
	return { out: trim(out), code: 0 };
}

function load_all() {
	let data = parse_json(fs.readfile(STORE_PATH) ?? '');
	if (type(data?.limits) == 'object')
		return data.limits;
	return {};
}

function save_all(limits) {
	try {
		if (!fs.access('/etc/maofan'))
			fs.mkdir('/etc/maofan', 0o755);
	} catch (e) {}
	let tmp = STORE_PATH + '.tmp';
	if (!fs.writefile(tmp, sprintf('%J', { version: 1, updated: time(), limits: limits })))
		return false;
	fs.rename(tmp, STORE_PATH);
	return true;
}

function active_items(limits) {
	let list = [];
	for (let mac in keys(limits)) {
		let it = limits[mac];
		if (!it || !valid_ipv4(it.ip) || !valid_mac(mac))
			continue;
		if ((+it.down_kbps || 0) <= 0 && (+it.up_kbps || 0) <= 0)
			continue;
		push(list, { mac: mac, ip: it.ip, down_kbps: +it.down_kbps || 0, up_kbps: +it.up_kbps || 0 });
	}
	return list;
}

function build_nft(items) {
	let out = [
		'table inet maofan_limit {',
		'\tchain upload {',
		'\t\ttype filter hook postrouting priority 155; policy accept;'
	];
	for (let it in items) {
		let kbps = +it.up_kbps || 0;
		if (kbps > 0) {
			let bps = int(kbps * 125);
			out = push(out, "\t\tip saddr " + it.ip + " limit rate over " + bps + " bytes/second drop");
		}
	}
	out = push(out, '\t}');
	out = push(out, '\tchain download {');
	out = push(out, '\t\ttype filter hook postrouting priority 155; policy accept;');
	for (let it in items) {
		let kbps = +it.down_kbps || 0;
		if (kbps > 0) {
			let bps = int(kbps * 125);
			out = push(out, "\t\tip daddr " + it.ip + " limit rate over " + bps + " bytes/second drop");
		}
	}
	out = push(out, '\t}');
	out = push(out, '}');
	return join('\n', out) + '\n';
}

function apply_all(limits) {
	let nft = nft_bin();
	let items = active_items(limits);
	if (!length(items)) {
		if (nft)
			run_cmd(nft + ' delete table ' + TABLE_NAME);
		try { fs.unlink(NFT_FILE); } catch (e) {}
		return { ok: true, engine: nft ? 'nftables' : 'none', active: 0 };
	}
	if (!nft)
		return { ok: false, error: '系统未安装 nftables，无法应用限速规则' };
	let script = build_nft(items);
	if (!fs.writefile(NFT_FILE, script))
		return { ok: false, error: '无法写入限速规则文件' };
	let chk = run_cmd(nft + ' -c -f ' + NFT_FILE);
	let check_ok = (chk.out == '') || !match(chk.out, /Error|syntax error|Could not process rule/i);
	if (!check_ok)
		return { ok: false, error: '当前固件 nftables 不支持该限速规则：' + (chk.out ? substr(chk.out, 0, 160) : '校验失败') };
	run_cmd(nft + ' delete table ' + TABLE_NAME);
	let app = run_cmd(nft + ' -f ' + NFT_FILE);
	if (match(app.out, /Error|syntax error|Could not process rule/i))
		return { ok: false, error: '应用限速规则失败：' + substr(app.out, 0, 160) };
	return { ok: true, engine: 'nftables', active: length(items) };
}

function public_item(it) {
	if (!it)
		return { mac: '', ip: '', down_kbps: 0, up_kbps: 0 };
	return {
		mac: it.mac,
		ip: it.ip,
		down_kbps: +it.down_kbps || 0,
		up_kbps: +it.up_kbps || 0,
		updated: it.updated ?? null
	};
}

if (ACTION == 'get') {
	let req = read_req();
	let mac = lc(trim('' + (req.mac ?? '')));
	let limits = load_all();
	let it = limits[mac];
	let active = !!(it && ((+it.down_kbps || 0) > 0 || (+it.up_kbps || 0) > 0));
	respond({
		ok: true,
		engine: nft_bin() ? 'nftables' : 'none',
		active: active,
		limit: public_item(it ? Object.assign({ mac: mac }, it) : null),
		total: length(active_items(limits))
	});
}

if (ACTION == 'save') {
	let req = read_req();
	let mac = lc(trim('' + (req.mac ?? '')));
	let ip = trim('' + (req.ip ?? ''));
	let down = int(+req.down_kbps || 0);
	let up = int(+req.up_kbps || 0);
	if (!valid_mac(mac))
		respond({ ok: false, error: 'MAC 地址格式不正确' });
	if (down < 0 || up < 0 || down > MAX_KBPS || up > MAX_KBPS)
		respond({ ok: false, error: '限速值超出范围（0–1000 Mbps）' });
	let removing = (down <= 0 && up <= 0);
	if (!removing && !valid_ipv4(ip))
		respond({ ok: false, error: '无法获取该设备的有效 IPv4 地址，请等待设备重新获取 IP 后再试' });

	let limits = load_all();
	let prev_limits = parse_json(sprintf('%J', limits)) ?? {};
	if (removing) {
		delete limits[mac];
	} else {
		limits[mac] = { mac: mac, ip: ip, down_kbps: down, up_kbps: up, updated: time() };
	}
	if (!save_all(limits))
		respond({ ok: false, error: '保存限速配置失败' });
	let r = apply_all(limits);
	if (!r.ok) {
		save_all(prev_limits);
		apply_all(prev_limits);
		respond({ ok: false, error: r.error || '应用限速失败' });
	}
	let saved = limits[mac];
	respond({
		ok: true,
		engine: r.engine,
		active: !!saved,
		limit: public_item(saved ? Object.assign({ mac: mac }, saved) : null),
		total: r.active ?? length(active_items(limits))
	});
}

if (ACTION == 'apply') {
	let limits = load_all();
	let r = apply_all(limits);
	respond({ ok: !!r.ok, engine: r.engine || 'nftables', active: length(active_items(limits)), error: r.error || null });
}

respond({ ok: false, error: '未知操作' });