'use strict';
import * as fs from 'fs';
import { cursor } from 'uci';

const CONFIG_PATH = '/etc/maofan/behavior.json';
const DNSMASQ_DIR = '/etc/dnsmasq.d/maofan';
const DNSMASQ_CONF = DNSMASQ_DIR + '/behavior.conf';
const DNSMASQ_TEST = '/tmp/maofan-behavior-test.conf';
const NFT_FILE = '/tmp/maofan-behavior.nft';
const MODE_FILE = '/tmp/maofan-behavior.mode';
const NFT_TABLE = 'inet maofan_behavior';
const MAX_RULES = 500;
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
			let raw = fs.stdin.read(16384);
			if (raw && length(trim(raw)))
				req = parse_json(raw) ?? {};
		}
	} catch (e) {}
	return (type(req) == 'object') ? req : {};
}

function run_cmd(cmd) {
	let out = '';
	try {
		let p = fs.popen(cmd, 'r');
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
		return '' + e;
	}
	return out;
}

function cmd_status(cmd) {
	let out = run_cmd('{ ' + cmd + '; } >/tmp/maofan-cmd.out 2>&1; echo $?');
	let s = trim('' + out);
	return (+s || 0) == 0;
}

function bin_path(cands) {
	for (let p in cands)
		if (fs.access(p))
			return p;
	return null;
}

function valid_domain(raw) {
	let s = lc(trim('' + (raw ?? '')));
	if (!length(s))
		return '';
	s = replace(s, /^\*\./, '');
	s = replace(s, /^\.+/, '');
	if (length(s) > 253)
		return '';
	if (!match(s, /^[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?(\.[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?)+$/))
		return '';
	return s;
}

function normalize_rules(raw) {
	let out = [];
	let map = {};
	if (type(raw) != 'array')
		return out;
	for (let item in raw) {
		let domain = '';
		let enabled = true;
		if (type(item) == 'string') {
			domain = valid_domain(item);
		} else if (type(item) == 'object') {
			domain = valid_domain(item.domain);
			enabled = (item.enabled === false || item.enabled === 0 || item.enabled === '0') ? false : true;
		}
		if (!length(domain))
			continue;
		if (map[domain] != null) {
			if (enabled)
				out[map[domain]].enabled = true;
			continue;
		}
		if (length(out) >= MAX_RULES)
			break;
		map[domain] = length(out);
		push(out, { domain: domain, enabled: enabled });
	}
	return out;
}

function load_cfg() {
	let c = parse_json(fs.readfile(CONFIG_PATH) ?? '');
	if (type(c) != 'object')
		c = {};
	return {
		version: 1,
		enabled: c.enabled === true,
		rules: normalize_rules(c.rules)
	};
}

function save_cfg(cfg) {
	try {
		if (!fs.access('/etc/maofan'))
			fs.mkdir('/etc/maofan', 0o755);
	} catch (e) {}
	let tmp = CONFIG_PATH + '.tmp';
	cfg.updated = time();
	if (!fs.writefile(tmp, sprintf('%J', cfg)))
		return false;
	fs.rename(tmp, CONFIG_PATH);
	return true;
}

function date_key(ts) {
	let lt = localtime(ts);
	return sprintf('%04d-%02d-%02d', lt.year, lt.mon, lt.mday);
}

function load_device_names() {
	let names = {};
	try {
		let cfg = cursor();
		cfg.foreach('maofan', 'device', (s) => {
			if (type(s.mac) == 'string' && type(s.name) == 'string' && length(trim(s.name)))
				names[lc(trim(s.mac))] = trim(s.name);
		});
	} catch (e) {}
	return names;
}

function collect_records(rules) {
	let data = null;
	for (let p in ['/tmp/maofan-url.json', '/etc/maofan/url-history.json']) {
		let raw = fs.readfile(p);
		if (!raw)
			continue;
		let parsed = parse_json(raw);
		if (type(parsed?.days) == 'object') {
			data = parsed;
			break;
		}
	}
	let enabledDomains = [];
	for (let r in rules)
		if (r.enabled)
			push(enabledDomains, r.domain);
	sort(enabledDomains, (a, b) => length(b) - length(a));
	function is_blocked(host) {
		for (let d in enabledDomains) {
			if (host == d || (length(host) > length(d) + 1 && substr(host, length(host) - length(d) - 1) == ('.' + d)))
				return true;
		}
		return false;
	}
	let names = load_device_names();
	let records = [];
	let today = date_key(time());
	let todayQueries = 0;
	let blockedQueries = 0;
	let blockedHosts = {};
	if (data) {
		for (let dk in keys(data.days)) {
			let day = data.days[dk];
			if (type(day) != 'object')
				continue;
			for (let mac in keys(day)) {
				let m = day[mac];
				if (type(m) != 'object')
					continue;
				for (let host in keys(m)) {
					let rec = m[host];
					if (type(rec) != 'array' || length(rec) < 2)
						continue;
					let count = +rec[2] || 1;
					let last = +rec[1] || 0;
					let onlyDate = (type(rec[3]) == 'string') ? rec[3] : '';
					let recDate = onlyDate || dk;
					let blocked = is_blocked(host);
					if (recDate == today)
						todayQueries += count;
					if (blocked) {
						blockedQueries += count;
						blockedHosts[host] = true;
					}
					push(records, {
						date: recDate,
						mac: lc('' + mac),
						name: names[lc('' + mac)] || '',
						host: host,
						first: +rec[0] || last,
						last: last,
						count: count,
						blocked: blocked
					});
				}
			}
		}
	}
	sort(records, (a, b) => (b.last - a.last) || (b.count - a.count));
	return {
		records: slice(records, 0, 300),
		total: length(records),
		today_queries: todayQueries,
		blocked_queries: blockedQueries,
		blocked_hosts: length(keys(blockedHosts))
	};
}

function nft_bin() {
	return bin_path(['/usr/sbin/nft', '/sbin/nft', '/usr/bin/nft']);
}

function dnsmasq_bin() {
	return bin_path(['/usr/sbin/dnsmasq', '/usr/bin/dnsmasq', '/sbin/dnsmasq']);
}

function nft_table_loaded() {
	let nft = nft_bin();
	if (!nft)
		return false;
	let out = run_cmd(nft + ' list table ' + NFT_TABLE + ' 2>/dev/null');
	return length(trim(out)) > 0 && !match(out, /No such file|Error/i);
}

function load_nft_table() {
	let nft = nft_bin();
	if (!nft)
		return false;
	let script = [
		'table inet maofan_behavior {',
		'\tset block4 { type ipv4_addr; flags interval; }',
		'\tset block6 { type ipv6_addr; flags interval; }',
		'\tchain forward {',
		'\t\ttype filter hook forward priority 145; policy accept;',
		'\t\tip daddr @block4 drop',
		'\t\tip6 daddr @block6 drop',
		'\t}',
		'}'
	];
	if (!fs.writefile(NFT_FILE, join('\n', script) + '\n'))
		return false;
	if (!cmd_status(nft + ' -c -f ' + NFT_FILE))
		return false;
	run_cmd(nft + ' delete table ' + NFT_TABLE + ' 2>/dev/null');
	if (!cmd_status(nft + ' -f ' + NFT_FILE))
		return false;
	return true;
}

function remove_nft_table() {
	let nft = nft_bin();
	if (nft)
		run_cmd(nft + ' delete table ' + NFT_TABLE + ' 2>/dev/null');
}

function dnsmasq_supports_nftset() {
	let bin = dnsmasq_bin();
	if (!bin)
		return false;
	if (!fs.writefile(DNSMASQ_TEST, 'nftset=/example.com/4#inet#maofan_behavior#block4\n'))
		return false;
	let ok = cmd_status(bin + ' --test --conf-file=' + DNSMASQ_TEST);
	try { fs.unlink(DNSMASQ_TEST); } catch (e) {}
	return ok;
}

function build_dnsmasq_conf(rules, useNft) {
	let out = ['# Managed by MaoFan Glass behavior management. Do not edit by hand.'];
	let any = false;
	for (let r in rules) {
		if (!r.enabled)
			continue;
		any = true;
		if (useNft) {
			out = push(out, 'nftset=/' + r.domain + '/4#inet#maofan_behavior#block4');
			out = push(out, 'nftset=/' + r.domain + '/6#inet#maofan_behavior#block6');
		} else {
			out = push(out, 'address=/' + r.domain + '/0.0.0.0');
			out = push(out, 'address=/' + r.domain + '/::');
		}
	}
	if (!any)
		out = push(out, '# No enabled blocking rules.');
	return join('\n', out) + '\n';
}

function ensure_dnsmasq_confdir() {
	let ok = false;
	let check = trim(run_cmd("uci -q get dhcp.@dnsmasq[0] 2>/dev/null; echo __rc:$?"));
	if (!match(check, /__rc:0/))
		return false;
	let cur = run_cmd("uci -q get dhcp.@dnsmasq[0].confdir 2>/dev/null");
	if (match(cur, /\/etc\/dnsmasq\.d\/maofan/)) {
		ok = true;
	} else {
		ok = cmd_status("uci add_list dhcp.@dnsmasq[0].confdir='/etc/dnsmasq.d/maofan' && uci commit dhcp");
	}
	return ok;
}

function ensure_query_logging() {
	let changed = false;
	let lq = trim(run_cmd("uci -q get dhcp.@dnsmasq[0].logqueries 2>/dev/null"));
	if (lq != '1') {
		if (cmd_status("uci set dhcp.@dnsmasq[0].logqueries='1'"))
			changed = true;
	}
	let lf = trim(run_cmd("uci -q get dhcp.@dnsmasq[0].logfacility 2>/dev/null"));
	if (lf != '/tmp/dnsmasq.log') {
		if (cmd_status("uci set dhcp.@dnsmasq[0].logfacility='/tmp/dnsmasq.log'"))
			changed = true;
	}
	if (changed)
		cmd_status('uci commit dhcp');
	return true;
}

function reload_dnsmasq() {
	let init = fs.access('/etc/init.d/dnsmasq') ? '/etc/init.d/dnsmasq' : null;
	if (!init)
		return false;
	return cmd_status(init + ' reload');
}

function test_dnsmasq_conf(path) {
	let bin = dnsmasq_bin();
	if (!bin)
		return false;
	return cmd_status(bin + ' --test --conf-file=' + path);
}

function apply_cfg(cfg) {
	let oldConf = fs.readfile(DNSMASQ_CONF) ?? '';
	try {
		if (!fs.access(DNSMASQ_DIR))
			fs.mkdir(DNSMASQ_DIR, 0o755);
	} catch (e) {
		try { run_cmd('mkdir -p ' + DNSMASQ_DIR); } catch (e2) {}
	}
	let wantNft = false;
	if (cfg.enabled) {
		let hasEnabled = false;
		for (let r in cfg.rules)
			if (r.enabled) hasEnabled = true;
		let nftOk = load_nft_table();
		wantNft = nftOk && hasEnabled && dnsmasq_supports_nftset();
		if (!nftOk && hasEnabled)
			remove_nft_table();
	} else {
		remove_nft_table();
	}
	let conf = build_dnsmasq_conf(cfg.enabled ? cfg.rules : [], wantNft);
	if (!fs.writefile(DNSMASQ_CONF, conf)) {
		fs.writefile(DNSMASQ_CONF, oldConf);
		return { ok: false, error: '无法写入 dnsmasq 行为管理配置' };
	}
	let confOk = test_dnsmasq_conf(DNSMASQ_CONF);
	if (!confOk && wantNft) {
		wantNft = false;
		conf = build_dnsmasq_conf(cfg.enabled ? cfg.rules : [], false);
		fs.writefile(DNSMASQ_CONF, conf);
		confOk = test_dnsmasq_conf(DNSMASQ_CONF);
	}
	if (!confOk) {
		fs.writefile(DNSMASQ_CONF, oldConf);
		return { ok: false, error: 'dnsmasq 配置校验失败，已恢复原配置' };
	}
	let dirOk = ensure_dnsmasq_confdir();
	if (!dirOk) {
		fs.writefile(DNSMASQ_CONF, oldConf);
		return { ok: false, error: '无法将行为管理配置目录加入 dnsmasq' };
	}
	if (cfg.enabled)
		ensure_query_logging();
	if (!reload_dnsmasq()) {
		fs.writefile(DNSMASQ_CONF, oldConf);
		return { ok: false, error: '重载 dnsmasq 失败，已恢复原配置' };
	}
	let mode = wantNft ? 'dns+nft' : (cfg.enabled ? 'dns' : 'off');
	try { fs.writefile(MODE_FILE, mode); } catch (e) {}
	return { ok: true, nft: wantNft, dnsmasq: true, mode: mode };
}

function engine_status(cfg) {
	let mode = '';
	try { mode = trim(fs.readfile(MODE_FILE) ?? ''); } catch (e) {}
	let nftOn = !!cfg.enabled && mode == 'dns+nft' && nft_table_loaded();
	let confOn = fs.access(DNSMASQ_CONF);
	return {
		dnsmasq: !!confOn,
		nft: nftOn,
		mode: cfg.enabled ? (nftOn ? 'dns+nft' : 'dns') : 'off'
	};
}

function full_response(cfg, extra) {
	let rec = collect_records(cfg.rules);
	let resp = {
		ok: true,
		enabled: cfg.enabled,
		rules: cfg.rules,
		engines: engine_status(cfg),
		records: rec.records,
		total: rec.total,
		today_queries: rec.today_queries,
		blocked_queries: rec.blocked_queries,
		blocked_hosts: rec.blocked_hosts,
		updated: cfg.updated ?? 0
	};
	if (extra) {
		for (let k in keys(extra))
			resp[k] = extra[k];
	}
	return resp;
}

if (ACTION == 'get') {
	respond(full_response(load_cfg()));
}

if (ACTION == 'save' || ACTION == 'apply') {
	let isSave = (ACTION == 'save');
	let oldCfg = load_cfg();
	let cfg = oldCfg;
	if (isSave) {
		let req = read_req();
		cfg = {
			version: 1,
			enabled: req.enabled === true || req.enabled === 1 || req.enabled === '1',
			rules: normalize_rules(req.rules != null ? req.rules : oldCfg.rules)
		};
		if (!save_cfg(cfg))
			respond({ ok: false, error: '保存行为管理配置失败' });
	}
	let res = apply_cfg(cfg);
	if (!res.ok) {
		if (isSave) {
			save_cfg(oldCfg);
			try { apply_cfg(oldCfg); } catch (e) {}
		}
		respond({ ok: false, error: res.error || '应用行为管理规则失败', enabled: oldCfg.enabled, rules: oldCfg.rules });
	}
	if (!isSave) {
		respond(full_response(cfg, { applied: true, engine_mode: res.mode }));
	}
	respond(full_response(cfg, { applied: true, engine_mode: res.mode }));
}

respond({ ok: false, error: '未知操作' });