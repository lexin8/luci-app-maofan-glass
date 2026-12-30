'use strict';
import * as fs from 'fs';

const STORE_PATH = '/etc/maofan/speedtest.json';
const STORE_DIR = '/etc/maofan';
const LOCK_DIR = '/tmp/maofan-speedtest.lock';
const PROGRESS_PATH = '/tmp/maofan-speedtest-progress.json';
const UP_PAYLOAD = '/tmp/maofan-speedtest-up.bin';
const DOWN_URL = 'http://mirrors.huaweicloud.com/ubuntu/dists/noble/Contents-amd64.gz';
const DOWN_URL_ALT = 'http://mirrors.tuna.tsinghua.edu.cn/ubuntu/dists/noble/Contents-amd64.gz';
const DOWN_URL_FALLBACK = 'https://mirrors.aliyun.com/ubuntu/dists/noble/Contents-amd64.gz';
const UP_URLS = ['https://mirrors.huaweicloud.com/', 'https://mirrors.cloud.tencent.com/'];
const STCN_NODES = [
	{ name: 'Speedtest.cn 南京电信', base: 'http://5gnanjing.speedtest.jsinfo.net:8080' },
	{ name: 'Speedtest.cn 上海电信', base: 'https://speedtest1.online.sh.cn:8080' },
	{ name: 'Speedtest.cn 江苏广电5G', base: 'http://223.160.155.255:51090' }
];
const STCN_STREAMS = 4;
const STCN_DURATION = 4;
const STCN_SIZE = 500000000;
const DOWN_RANGE = '0-104857599';
const DOWN_STREAMS = 6;
const UP_PAYLOAD_MB = 32;
const SERVER_NAME = 'Speedtest.cn 国内测速节点';
const MAX_HISTORY = 30;
const ALLOWED_INTERVALS = [0, 60, 360, 720, 1440];
const CRON_BEGIN = '# maofan-speedtest begin';
const CRON_END = '# maofan-speedtest end';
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
				if (length(out) > 65536)
					break;
			}
			p.close();
		}
	} catch (e) {
		return '' + e;
	}
	return out;
}

function cmd_ok(cmd) {
	let s = trim('' + run_cmd('{ ' + cmd + '; } >/dev/null 2>&1; echo $?'));
	return (+s || 0) == 0;
}

function curl_bin() {
	for (let p in ['/usr/bin/curl', '/bin/curl', '/usr/sbin/curl'])
		if (fs.access(p))
			return p;
	return null;
}

function fetch_bin() {
	for (let p in ['/usr/bin/wget', '/bin/wget', '/usr/bin/uclient-fetch', '/bin/uclient-fetch', '/usr/sbin/uclient-fetch'])
		if (fs.access(p))
			return p;
	let found = trim(run_cmd('command -v wget 2>/dev/null || command -v uclient-fetch 2>/dev/null'));
	return length(found) ? found : null;
}

function ensure_dir() {
	try {
		if (!fs.access(STORE_DIR))
			fs.mkdir(STORE_DIR, 0o755);
	} catch (e) {}
}

function valid_interval(v) {
	for (let a in ALLOWED_INTERVALS)
		if (a == v)
			return true;
	return false;
}

function load_store() {
	let s = parse_json(fs.readfile(STORE_PATH) ?? '');
	if (type(s) != 'object')
		s = {};
	let interval = int(+s?.config?.interval || 0);
	if (!valid_interval(interval))
		interval = 0;
	let history = (type(s?.history) == 'array') ? s.history : [];
	return {
		version: 1,
		config: { interval: interval },
		history: slice(history, 0, MAX_HISTORY),
		updated: +s?.updated || 0
	};
}

function save_store(store) {
	ensure_dir();
	store.updated = time();
	let tmp = STORE_PATH + '.tmp';
	if (!fs.writefile(tmp, sprintf('%J', store)))
		return false;
	fs.rename(tmp, STORE_PATH);
	return true;
}

function write_progress(stage, pct, message, extra) {
	let p = {
		stage: stage,
		pct: pct,
		message: message,
		updated: time()
	};
	if (extra) {
		for (let k in keys(extra))
			p[k] = extra[k];
	}
	try { fs.writefile(PROGRESS_PATH, sprintf('%J', p)); } catch (e) {}
}

function ucode_bin() {
	if (fs.access('/usr/bin/ucode', 'x'))
		return '/usr/bin/ucode';
	if (fs.access('/usr/sbin/ucode', 'x'))
		return '/usr/sbin/ucode';
	return '/usr/bin/ucode';
}

function running() {
	if (!fs.access(LOCK_DIR))
		return false;
	try {
		let st = fs.stat(LOCK_DIR);
		let mt = +st?.mtime || 0;
		if (mt > 0 && (time() - mt) > 180) {
			release_lock();
			return false;
		}
	} catch (e) {}
	return true;
}

function acquire_lock(trigger) {
	if (running())
		return false;
	try {
		fs.mkdir(LOCK_DIR, 0o755);
	} catch (e) {
		return false;
	}
	write_progress('starting', 2, '正在准备测速…', { running: true, started: time(), trigger: trigger || 'manual' });
	return true;
}

function release_lock() {
	run_cmd('rm -rf ' + LOCK_DIR);
	try { fs.unlink(PROGRESS_PATH); } catch (e) {}
	try { fs.unlink(UP_PAYLOAD); } catch (e) {}
}

function round2(n) {
	return int(n * 100 + 0.5) / 100;
}

function ping_cmd() {
	for (let p in ['/bin/ping', '/usr/bin/ping', '/sbin/ping', '/usr/sbin/ping'])
		if (fs.access(p))
			return p;
	for (let b in ['/bin/busybox', '/usr/bin/busybox'])
		if (fs.access(b))
			return b + ' ping';
	return null;
}

function dd_cmd() {
	for (let p in ['/bin/dd', '/usr/bin/dd'])
		if (fs.access(p))
			return p;
	for (let b in ['/bin/busybox', '/usr/bin/busybox'])
		if (fs.access(b))
			return b + ' dd';
	return null;
}

function wan_iface() {
	let out = trim(run_cmd("ip -4 route get 223.5.5.5 2>/dev/null | sed -n 's/.* dev \\([^ ]*\\).*/\\1/p' | head -1"));
	if (!length(out))
		out = trim(run_cmd("ip -4 route show default 2>/dev/null | sed -n 's/.* dev \\([^ ]*\\).*/\\1/p' | head -1"));
	if (length(out) && match(out, /^[a-zA-Z0-9_.:-]+$/))
		return out;
	return '';
}

function bind_args(wan) {
	let s = " --noproxy '*'";
	if (length(wan))
		s = " --interface '" + wan + "' -4" + s;
	return s;
}

function ping_ms(wan) {
	let bin = ping_cmd();
	if (!bin)
		return null;
	let bind = length(wan) ? (" -I '" + wan + "'") : '';
	let out = run_cmd(bin + bind + ' -c 3 -W 1 -q 223.5.5.5 2>/dev/null');
	let m = match(out, /round-trip[^=]*=[^/]*\/([0-9.]+)\//);
	if (!m)
		m = match(out, /time[=<]([0-9.]+)\s*ms/);
	if (!m && length(bind)) {
		out = run_cmd(bin + ' -c 3 -W 1 -q 223.5.5.5 2>/dev/null');
		m = match(out, /round-trip[^=]*=[^/]*\/([0-9.]+)\//);
		if (!m)
			m = match(out, /time[=<]([0-9.]+)\s*ms/);
	}
	if (m)
		return round2(+m[1]);
	return null;
}

function curl_metric(curl, args) {
	let out = run_cmd(curl + ' ' + args + " 2>/dev/null | tr -d '\\r'");
	let lines = split(trim(out), /\n/);
	let last = lines[length(lines) - 1] ?? '';
	let parts = split(last, '|');
	if (length(parts) < 3)
		return null;
	let speed = +parts[0];
	let timeTotal = +parts[1];
	let code = trim(parts[2]);
	let sent = length(parts) >= 4 ? +parts[3] : 0;
	let pre = length(parts) >= 5 ? +parts[4] : 0;
	let active = (timeTotal > pre && pre > 0) ? (timeTotal - pre) : timeTotal;
	let calc = (sent == sent && sent > 0 && active > 0) ? (sent / active) : speed;
	return {
		speed: (calc == calc && calc > 0) ? calc : 0,
		time: active || 0,
		code: code,
		size: (sent == sent && sent > 0) ? sent : 0
	};
}

function run_download_plan(curl, wan, sources, streams) {
	let dir = '/tmp/maofan-st-dl';
	let bind = bind_args(wan);
	let stamp = '' + time();
	let n = 0;
	let cmd = "rm -f " + dir + ".*; t0=$(cut -d' ' -f1 /proc/uptime 2>/dev/null); ";
	for (let src in sources) {
		let per = int(streams / length(sources));
		if (per < 1)
			per = 1;
		for (let j = 0; j < per; j++) {
			cmd += "'" + curl + "' -sS" + bind + " --connect-timeout 5 --max-time 15 --speed-limit 32768 --speed-time 3 -r " + DOWN_RANGE
				+ " -o /dev/null -w '%{http_code}|%{size_download}|%{speed_download}' '" + src + "?mf=" + stamp + n
				+ "' > " + dir + "." + n + " 2>/dev/null & ";
			n++;
		}
	}
	cmd += "wait; t1=$(cut -d' ' -f1 /proc/uptime 2>/dev/null); for f in " + dir
		+ ".*; do [ -f \"$f\" ] && printf 'D|%s\\n' \"$(cat \"$f\" 2>/dev/null)\"; done; echo \"T|$t0|$t1\"; rm -f "
		+ dir + ".*";
	let out = run_cmd(cmd);
	let lines = split(trim(out), /\n/);
	let bytes = 0;
	let sumSpeed = 0;
	let okN = 0;
	let t0 = 0;
	let t1 = 0;
	for (let ln in lines) {
		let sep = index(ln, '|');
		if (sep <= 0)
			continue;
		let tag = substr(ln, 0, sep);
		let parts = split(substr(ln, sep + 1), '|');
		if (tag == 'D') {
			if (length(parts) >= 3 && (trim(parts[0]) == '200' || trim(parts[0]) == '206')) {
				let b = +parts[1];
				let sp = +parts[2];
				if (b == b && b > 0) {
					bytes += b;
					if (sp == sp && sp > 0)
						sumSpeed += sp;
					okN++;
				}
			}
		} else if (tag == 'T' && length(parts) >= 2) {
			t0 = +parts[0];
			t1 = +parts[1];
		}
	}
	if (!okN || bytes <= 0)
		return { ok: false, error: '下载测速失败（国内测速节点不可达）' };
	let elapsed = (t1 > t0) ? (t1 - t0) : 0;
	let speed = elapsed > 0 ? (bytes / elapsed) : sumSpeed;
	if (!(speed > 0))
		return { ok: false, error: '下载测速失败（测速计时异常）' };
	return { ok: true, bytes_per_sec: speed, mbps: round2(speed * 8 / 1000000), time: elapsed > 0 ? elapsed : 1 };
}

function run_stcn_download(curl, wan, node) {
	let dir = '/tmp/maofan-st-dl';
	let bind = bind_args(wan);
	let stamp = '' + time();
	let n = STCN_STREAMS;
	let cmd = "rm -f " + dir + ".*; t0=$(cut -d' ' -f1 /proc/uptime 2>/dev/null); ";
	for (let j = 0; j < n; j++) {
		cmd += "'" + curl + "' -sS" + bind + " --connect-timeout 5 --max-time " + STCN_DURATION
			+ " --speed-limit 32768 --speed-time 2 -o /dev/null -w '%{http_code}|%{size_download}|%{speed_download}' '"
			+ node.base + "/download?size=" + STCN_SIZE + "&nocache=" + stamp + j + "' > " + dir + "." + j + " 2>/dev/null & ";
	}
	cmd += "wait; t1=$(cut -d' ' -f1 /proc/uptime 2>/dev/null); for f in " + dir
		+ ".*; do [ -f \"$f\" ] && printf 'D|%s\\n' \"$(cat \"$f\" 2>/dev/null)\"; done; echo \"T|$t0|$t1\"; rm -f "
		+ dir + ".*";
	let out = run_cmd(cmd);
	let lines = split(trim(out), /\n/);
	let bytes = 0;
	let sumSpeed = 0;
	let okN = 0;
	let t0 = 0;
	let t1 = 0;
	for (let ln in lines) {
		let sep = index(ln, '|');
		if (sep <= 0)
			continue;
		let tag = substr(ln, 0, sep);
		let parts = split(substr(ln, sep + 1), '|');
		if (tag == 'D') {
			let code = length(parts) >= 1 ? trim(parts[0]) : '';
			if ((code == '200' || code == '206') && length(parts) >= 3) {
				let b = +parts[1];
				let sp = +parts[2];
				if (b == b && b > 0) {
					bytes += b;
					if (sp == sp && sp > 0)
						sumSpeed += sp;
					okN++;
				}
			}
		} else if (tag == 'T' && length(parts) >= 2) {
			t0 = +parts[0];
			t1 = +parts[1];
		}
	}
	if (!okN || bytes <= 0)
		return { ok: false, error: 'Speedtest.cn 测速节点不可达' };
	let elapsed = (t1 > t0) ? (t1 - t0) : 0;
	let speed = elapsed > 0 ? (bytes / elapsed) : sumSpeed;
	if (!(speed > 0))
		return { ok: false, error: '下载测速失败（测速计时异常）' };
	return { ok: true, bytes_per_sec: speed, mbps: round2(speed * 8 / 1000000), time: elapsed > 0 ? elapsed : 1, server: node.name, node: node };
}

function test_download(curl, wan) {
	let plans = [
		{ sources: [DOWN_URL, DOWN_URL_ALT], streams: DOWN_STREAMS },
		{ sources: [DOWN_URL], streams: DOWN_STREAMS },
		{ sources: [DOWN_URL_ALT], streams: DOWN_STREAMS },
		{ sources: [DOWN_URL_FALLBACK], streams: 4 }
	];
	let last = null;
	for (let node in STCN_NODES) {
		let r = run_stcn_download(curl, wan, node);
		if (r.ok)
			return r;
		last = r;
	}
	for (let p in plans) {
		let r = run_download_plan(curl, wan, p.sources, p.streams);
		if (r.ok)
			return r;
		last = r;
	}
	return last || { ok: false, error: '下载测速失败（国内测速节点不可达）' };
}

function test_download_fetch(tool) {
	let tmp = '/tmp/maofan-st-fetch.bin';
	let cmd = "rm -f " + tmp + "; t0=$(cut -d' ' -f1 /proc/uptime 2>/dev/null); "
		+ "'" + tool + "' -q -T 30 -O '" + tmp + "' '" + DOWN_URL + "?mf=" + time() + "' >/dev/null 2>&1; "
		+ "sz=$(wc -c < '" + tmp + "' 2>/dev/null | tr -d ' '); "
		+ "t1=$(cut -d' ' -f1 /proc/uptime 2>/dev/null); rm -f '" + tmp + "'; echo \"$t0|$t1|$sz\"";
	let out = trim(run_cmd(cmd));
	let lines = split(out, /\n/);
	let last = lines[length(lines) - 1] ?? '';
	let parts = split(last, '|');
	if (length(parts) < 3)
		return { ok: false, error: '下载测速失败（国内测速节点不可达）' };
	let dt = (+parts[1]) - (+parts[0]);
	let sz = +parts[2];
	if (!(dt > 0) || !(sz > 100000))
		return { ok: false, error: '下载测速失败（国内测速节点不可达）' };
	let speed = sz / dt;
	return { ok: true, bytes_per_sec: speed, mbps: round2(speed * 8 / 1000000), time: dt };
}

function test_upload(curl, wan, node) {
	let dd = dd_cmd();
	if (!dd)
		return { ok: false, error: '系统缺少 dd，无法生成上传测试数据' };
	if (!cmd_ok(dd + ' if=/dev/zero of=' + UP_PAYLOAD + ' bs=1048576 count=' + UP_PAYLOAD_MB + ' 2>/dev/null'))
		return { ok: false, error: '生成上传测试数据失败' };
	let minSize = UP_PAYLOAD_MB * 1048576 * 0.98;
	let urls = [];
	if (node && length(node.base))
		push(urls, node.base + '/upload');
	for (let u in UP_URLS)
		push(urls, u);
	let last = null;
	for (let url in urls) {
		let r = curl_metric(curl, "-sS" + bind_args(wan) + " --connect-timeout 5 --max-time 45 -o /dev/null -X POST --data-binary @" + UP_PAYLOAD + " -H 'Content-Type: application/octet-stream' -H 'Expect:' -w '%{speed_upload}|%{time_total}|%{http_code}|%{size_upload}|%{time_pretransfer}' '" + url + "'");
		let codeNum = r ? int(r.code) : 0;
		if (r && r.speed > 0 && r.size >= minSize && codeNum >= 200 && codeNum < 500 && r.code != '000') {
			try { fs.unlink(UP_PAYLOAD); } catch (e) {}
			return { ok: true, bytes_per_sec: r.speed, mbps: round2(r.speed * 8 / 1000000), time: r.time };
		}
		last = r;
	}
	try { fs.unlink(UP_PAYLOAD); } catch (e) {}
	return { ok: false, error: '上传测速失败（国内测速节点不可达）' };
}

function do_run(trigger) {
	let started = time();
	let curl = curl_bin();
	let wan = wan_iface();
	let result = null;
	let err = null;
	try {
		let pms = null;
		if (!curl) {
			let fetch = fetch_bin();
			if (!fetch) {
				err = '系统未安装 curl、wget 或 uclient-fetch，无法执行测速';
			} else {
				write_progress('ping', 8, '正在测试基础延迟…', { running: true, started: started, trigger: trigger });
				pms = ping_ms(wan);
				write_progress('download', 20, '正在测试下载速率…', { running: true, started: started, trigger: trigger });
				let down = test_download_fetch(fetch);
				if (!down.ok) {
					err = down.error;
				} else {
					result = {
						ts: time(),
						time: time(),
						trigger: trigger,
						down_mbps: down.mbps,
						up_mbps: 0,
						ping_ms: pms,
						server: down.server || SERVER_NAME,
						partial: true,
						note: '未安装 curl，仅完成下载测速',
						duration_ms: (time() - started) * 1000
					};
				}
			}
		} else {
			write_progress('ping', 8, '正在测试基础延迟…', { running: true, started: started, trigger: trigger });
			pms = ping_ms(wan);
			write_progress('download', 20, '正在测试下载速率…', { running: true, started: started, trigger: trigger });
			let down = test_download(curl, wan);
			if (!down.ok) {
				err = down.error;
			} else {
				write_progress('upload', 65, '正在测试上传速率…', { running: true, started: started, trigger: trigger, down_mbps: down.mbps });
				let up = test_upload(curl, wan, down.node);
				if (!up.ok) {
					result = {
						ts: time(),
						time: time(),
						trigger: trigger,
						down_mbps: down.mbps,
						up_mbps: 0,
						ping_ms: pms,
						server: down.server || SERVER_NAME,
						partial: true,
						note: up.error,
						duration_ms: (time() - started) * 1000
					};
				} else {
					result = {
						ts: time(),
						time: time(),
						trigger: trigger,
						down_mbps: down.mbps,
						up_mbps: up.mbps,
						ping_ms: pms,
						server: down.server || SERVER_NAME,
						partial: false,
						duration_ms: (time() - started) * 1000
					};
				}
			}
		}
	} catch (e) {
		err = '测速异常：' + ('' + e);
	}
	if (result) {
		let store = load_store();
		let hist = [result];
		for (let it in store.history)
			push(hist, it);
		store.history = slice(hist, 0, MAX_HISTORY);
		if (!save_store(store))
			err = '测速已完成但保存记录失败';
	}
	release_lock();
	return { ok: !!result && !err, result: result, error: err };
}

function cron_line(interval) {
	let expr = null;
	if (interval == 60)
		expr = '0 * * * *';
	else if (interval == 360)
		expr = '0 */6 * * *';
	else if (interval == 720)
		expr = '0 */12 * * *';
	else if (interval == 1440)
		expr = '0 4 * * *';
	if (!expr)
		return null;
	return expr + ' ' + ucode_bin() + ' /usr/share/maofan/speedtest.uc cron >/dev/null 2>&1';
}

function install_cron(interval) {
	run_cmd('mkdir -p /etc/crontabs');
	let raw = fs.readfile('/etc/crontabs/root') ?? '';
	let lines = split(raw, /\n/);
	let kept = [];
	let inBlock = false;
	for (let line in lines) {
		let t = trim(line);
		if (t == CRON_BEGIN) { inBlock = true; continue; }
		if (t == CRON_END) { inBlock = false; continue; }
		if (inBlock)
			continue;
		if (length(t))
			push(kept, line);
	}
	let line = cron_line(interval);
	if (line) {
		push(kept, CRON_BEGIN);
		push(kept, line);
		push(kept, CRON_END);
	}
	let content = length(kept) ? (join('\n', kept) + '\n') : '';
	let ok = fs.writefile('/etc/crontabs/root', content);
	if (ok)
		run_cmd('chmod 600 /etc/crontabs/root');
	let started = cmd_ok('/etc/init.d/cron restart') || cmd_ok('/etc/init.d/cron enable && /etc/init.d/cron start') ||
		cmd_ok('/etc/init.d/crond restart') || cmd_ok('/etc/init.d/crond enable && /etc/init.d/crond start');
	return ok && (interval == 0 || started);
}

function payload(store, extra) {
	let lock = running();
	let prog = lock ? parse_json(fs.readfile(PROGRESS_PATH) ?? '') : null;
	let resp = {
		ok: true,
		config: store.config,
		history: store.history,
		latest: length(store.history) ? store.history[0] : null,
		running: lock,
		progress: prog,
		engines: { curl: !!curl_bin(), fetch: !curl_bin() && !!fetch_bin() },
		shared: true
	};
	if (extra) {
		for (let k in keys(extra))
			resp[k] = extra[k];
	}
	return resp;
}

if (ACTION == 'get') {
	respond(payload(load_store()));
}

if (ACTION == 'start') {
	let req = read_req();
	let trigger = (req.trigger == 'schedule' || req.trigger == 'cron') ? 'schedule' : 'manual';
	if (running())
		respond({ ok: true, started: false, busy: true, message: '已有测速任务正在运行' });
	if (!curl_bin() && !fetch_bin())
		respond({ ok: false, error: '系统未安装 curl、wget 或 uclient-fetch，无法执行测速' });
	if (!acquire_lock(trigger))
		respond({ ok: true, started: false, busy: true, message: '已有测速任务正在运行' });
	let ucode = ucode_bin();
	let cmd = "/bin/sh -c '(" + ucode + " /usr/share/maofan/speedtest.uc run " + trigger + " >/tmp/maofan-speedtest.log 2>&1) </dev/null >/dev/null 2>&1 &'";
	system(cmd);
	respond({ ok: true, started: true, running: true, progress: parse_json(fs.readfile(PROGRESS_PATH) ?? '') });
}

if (ACTION == 'run') {
	let trigger = (ARGV[1] == 'schedule' || ARGV[1] == 'cron') ? 'schedule' : 'manual';
	if (!running())
		acquire_lock(trigger);
	let r = do_run(trigger);
	respond(r);
}

if (ACTION == 'cron') {
	if (running())
		exit(0);
	if (!curl_bin() && !fetch_bin())
		exit(0);
	if (!acquire_lock('schedule'))
		exit(0);
	do_run('schedule');
	exit(0);
}

if (ACTION == 'config') {
	let req = read_req();
	let interval = int(+req.interval || 0);
	if (!valid_interval(interval))
		respond({ ok: false, error: '不支持的定时周期' });
	let store = load_store();
	store.config.interval = interval;
	if (!save_store(store))
		respond({ ok: false, error: '保存测速配置失败' });
	let cronOk = install_cron(interval);
	respond(payload(store, {
		ok: true,
		cron: cronOk,
		warning: cronOk ? null : '定时任务写入或启动 cron 服务失败，请检查系统 cron 服务'
	}));
}

if (ACTION == 'clear') {
	let store = load_store();
	store.history = [];
	save_store(store);
	respond(payload(store));
}

respond({ ok: false, error: '未知操作' });