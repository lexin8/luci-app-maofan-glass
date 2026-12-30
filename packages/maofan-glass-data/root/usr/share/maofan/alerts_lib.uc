'use strict';
import * as fs from 'fs';

const STORE = '/etc/maofan/alerts.json';
const RUNTIME = '/tmp/maofan-alerts-state.json';
const LATENCY_STATE = '/tmp/maofan-latency-alerts.json';
const CLEAN_MARK = '/etc/maofan/clean-shutdown';
const KEEP_SECONDS = 14 * 86400;
const MAX_ALERTS = 30;
const MAX_SEEN = 120;
const LOG_SCAN_INTERVAL = 12;
const HEARTBEAT_INTERVAL = 900;
const LATENCY_HIGH_MS = 300;
const LATENCY_STREAK = 3;
const LATENCY_WINDOW = 21600;

function is_kernel_oom(line) {
	let t = '' + (line ?? '');
	if (match(t, /Netlink receive failure:[ \t]*Out of memory/i))
		return false;
	if (match(t, /Out of memory:[ \t]*Kill(ed)? process/i))
		return true;
	if (match(t, /invoked oom-killer|oom-killer|oom_reaper|Memory cgroup out of memory|Killed process [0-9]+/i))
		return true;
	return false;
}

function parse_json(s) {
	try { return json(s); } catch (e) { return null; }
}

function ensure_dir() {
	try {
		if (!fs.access('/etc/maofan'))
			fs.mkdir('/etc/maofan', 0o755);
	} catch (e) {}
}

function load_store() {
	let raw = parse_json(fs.readfile(STORE) ?? '');
	if (type(raw) != 'object')
		raw = {};
	let alerts = [];
	let raw_alerts = type(raw.alerts) == 'array' ? raw.alerts : [];
	for (let a in raw_alerts) {
		if (type(a) != 'object' || !a.id || !a.title)
			continue;
		push(alerts, {
			id: '' + a.id,
			level: a.level == 'danger' || a.level == 'warn' ? a.level : 'info',
			category: '' + (a.category ?? 'system'),
			title: '' + a.title,
			detail: '' + (a.detail ?? ''),
			time: +a.time || 0,
			log: '' + (a.log ?? ''),
			count: +a.count || 0
		});
	}
	let ignored = {};
	if (type(raw.ignored) == 'object') {
		for (let k in keys(raw.ignored)) {
			let ts = +raw.ignored[k] || 0;
			if (ts > 0)
				ignored[k] = ts;
		}
	}
	let seen_logs = [];
	let raw_seen = type(raw.seen_logs) == 'array' ? raw.seen_logs : [];
	for (let s in raw_seen) {
		if (type(s) == 'string' && length(s))
			push(seen_logs, s);
	}
	return {
		seq: +raw.seq || 0,
		boot_id: '' + (raw.boot_id ?? ''),
		updated: +raw.updated || 0,
		last_seen: +raw.last_seen || 0,
		alerts: alerts,
		ignored: ignored,
		seen_logs: seen_logs
	};
}

function persist(store, now) {
	ensure_dir();
	store.updated = now;
	store.last_seen = now;
	let out = {
		version: 1,
		seq: store.seq,
		boot_id: store.boot_id,
		updated: store.updated,
		last_seen: store.last_seen,
		alerts: store.alerts,
		ignored: store.ignored,
		seen_logs: store.seen_logs
	};
	let tmp = STORE + '.tmp';
	if (!fs.writefile(tmp, sprintf('%J', out)))
		return false;
	try {
		return fs.rename(tmp, STORE);
	} catch (e) {
		try { fs.unlink(tmp); } catch (e2) {}
		return false;
	}
}

function load_runtime() {
	let rt = parse_json(fs.readfile(RUNTIME) ?? '');
	return type(rt) == 'object' ? rt : {};
}

function save_runtime(rt) {
	try { fs.writefile(RUNTIME, sprintf('%J', rt)); } catch (e) {}
}

function run_command(cmd) {
	let p = fs.popen(cmd, 'r');
	if (p == null)
		return '';
	let out = '';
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
	return out;
}

function fmt_abs(ts) {
	if (!ts)
		return '未知时间';
	let lt = localtime(ts);
	return sprintf('%04d-%02d-%02d %02d:%02d', lt.year, lt.mon, lt.mday, lt.hour, lt.min);
}

function fmt_duration(seconds) {
	seconds = int(seconds || 0);
	if (seconds < 60)
		return seconds + ' 秒';
	if (seconds < 3600)
		return int(seconds / 60) + ' 分钟';
	if (seconds < 86400)
		return int(seconds / 3600) + ' 小时 ' + int((seconds % 3600) / 60) + ' 分钟';
	return int(seconds / 86400) + ' 天 ' + int((seconds % 86400) / 3600) + ' 小时';
}

function fmt_rate(bytes_per_sec) {
	bytes_per_sec = +bytes_per_sec || 0;
	if (bytes_per_sec >= 1048576)
		return sprintf('%.1f MB/s', bytes_per_sec / 1048576);
	if (bytes_per_sec >= 1024)
		return sprintf('%.1f KB/s', bytes_per_sec / 1024);
	return int(bytes_per_sec) + ' B/s';
}

function read_thermal_max() {
	let out = run_command('cat /sys/class/thermal/thermal_zone*/temp 2>/dev/null');
	let max_t = 0;
	for (let line in split(out, '\n')) {
		let v = +trim(line);
		if (v > 0) {
			if (v > 500)
				v = v / 1000;
			if (v > max_t)
				max_t = v;
		}
	}
	return max_t;
}

function has_alert_or_ignored(store, id) {
	if (store.ignored && store.ignored[id])
		return true;
	for (let a in store.alerts) {
		if (a.id == id)
			return true;
	}
	return false;
}

function next_id(store, prefix) {
	store.seq = (+store.seq || 0) + 1;
	return sprintf('%s-%d', prefix, store.seq);
}

function add_alert(store, alert) {
	if (!alert?.id || has_alert_or_ignored(store, alert.id))
		return false;
	let next = [alert];
	for (let a in store.alerts)
		push(next, a);
	store.alerts = next;
	return true;
}

function clean_store(store, now) {
	let kept = [];
	for (let a in store.alerts) {
		if (now - (+a.time || 0) <= KEEP_SECONDS)
			push(kept, a);
	}
	if (length(kept) > MAX_ALERTS)
		kept = slice(kept, 0, MAX_ALERTS);
	store.alerts = kept;
	let ignored = {};
	let count = 0;
	for (let k in keys(store.ignored)) {
		if (now - (+store.ignored[k] || 0) > KEEP_SECONDS || count >= 240)
			continue;
		ignored[k] = store.ignored[k];
		count++;
	}
	store.ignored = ignored;
	if (length(store.seen_logs) > MAX_SEEN)
		store.seen_logs = slice(store.seen_logs, length(store.seen_logs) - MAX_SEEN);
}

function load_alerts() {
	let store = load_store();
	let now = time();
	clean_store(store, now);
	return store.alerts;
}

function collect_alerts(opts) {
	opts = opts || {};
	let now = +opts.now || time();
	let store = load_store();
	let rt = load_runtime();
	let dirty = false;
	clean_store(store, now);

	let boot_id = trim(fs.readfile('/proc/sys/kernel/random/boot_id') ?? '');
	if (boot_id) {
		if (store.boot_id && store.boot_id != boot_id) {
			if (!fs.access(CLEAN_MARK)) {
				let prev_time = store.last_seen || store.updated;
				if (add_alert(store, {
					id: next_id(store, 'reboot'),
					level: 'danger',
					category: 'reboot',
					title: '异常重启',
					detail: sprintf('检测到系统未经正常关机流程重启，上次运行记录于 %s。如为手动断电或强制重启可删除此提醒。', fmt_abs(prev_time)),
					time: now,
					log: sprintf('previous_boot=%s\ncurrent_boot=%s\nclean_mark=missing\nlast_seen=%s', substr(store.boot_id, 0, 8), substr(boot_id, 0, 8), fmt_abs(prev_time))
				}))
					dirty = true;
			}
			try { fs.unlink(CLEAN_MARK); } catch (e) {}
			store.boot_id = boot_id;
			rt = {};
			dirty = true;
		} else if (!store.boot_id) {
			store.boot_id = boot_id;
			dirty = true;
		}
	}

	let temp = +opts.temp || 0;
	if (temp <= 0)
		temp = read_thermal_max();
	if (temp >= 80) {
		let lt = localtime(now);
		let day = sprintf('%04d-%02d-%02d', lt.year, lt.mon, lt.mday);
		let id = 'thermal-' + day;
		if (add_alert(store, {
			id: id,
			level: 'danger',
			category: 'thermal',
			title: '严重发热',
			detail: sprintf('检测到最高温度 %s℃，已达到 80℃ 过热告警阈值；若持续升温可能触发热保护或重启。', sprintf('%.1f', temp)),
			time: now,
			log: sprintf('max_temp=%s°C\nthreshold=80°C\nrule=thermal-zone', sprintf('%.1f', temp))
		}))
			dirty = true;
	}

	let do_scan = !rt.last_scan || (now - (+rt.last_scan || 0)) >= LOG_SCAN_INTERVAL;
	if (do_scan) {
		rt.last_scan = now;
		let logs = run_command('logread 2>/dev/null | tail -n 500');
		if (length(logs)) {
			let seen = {};
			for (let s in store.seen_logs)
				seen[s] = true;
			let login_counts = {};
			let login_order = [];
			for (let raw_line in split(logs, '\n')) {
				let line = trim(raw_line);
				if (!length(line))
					continue;
				if (match(line, /(Bad password attempt|Failed password|password attempt for|invalid user|authentication failure|login failed|auth\.fail)/i)) {
					let m = match(line, /from ([0-9a-fA-F:.]+)/);
					if (m) {
						let ip = m[1];
						if (match(ip, /^\d+\.\d+\.\d+\.\d+:\d+$/))
							ip = replace(ip, /:\d+$/, '');
						if (!login_counts[ip]) {
							login_counts[ip] = { count: 0, lines: [] };
							push(login_order, ip);
						}
						login_counts[ip].count++;
						if (length(login_counts[ip].lines) < 3)
							push(login_counts[ip].lines, substr(line, 0, 220));
						continue;
					}
				}
				if (match(line, /(thermal|temperature|over-?heat|过热|critical temperature)/i) &&
				    match(line, /(shutdown|critical|trip|overheat|over-temperature|reboot|reset|throttl|emergency)/i)) {
					let sig = substr(line, 0, 180);
					if (!seen[sig] && add_alert(store, {
						id: next_id(store, 'thermal-log'),
						level: 'danger',
						category: 'thermal',
						title: '过热保护触发重启',
						detail: '检测到过热保护或热关断日志，设备可能因此重启，请检查散热、风扇与通风环境。',
						time: now,
						log: substr(line, 0, 420)
					})) {
						dirty = true;
						seen[sig] = true;
						push(store.seen_logs, sig);
					}
					continue;
				}
				let kernelFault = match(line, /(Kernel panic|Oops:|BUG:|soft lockup|hard LOCKUP|watchdog.*(reset|bite))/i);
				let kernelOom = is_kernel_oom(line);
				if (kernelFault || kernelOom) {
					let sig = substr(line, 0, 180);
					if (!seen[sig]) {
						let title = '内核异常';
						let detail = '检测到内核错误或系统异常日志，可能导致重启或服务中断。';
						if (kernelFault) {
							title = '内核崩溃 / 看门狗复位';
							detail = '检测到内核崩溃、死锁或看门狗复位日志，系统可能因此异常重启。';
						}
						if (kernelOom) {
							title = '内存耗尽（OOM）';
							detail = '系统内存耗尽并触发 OOM 终止进程，可能导致网络或服务异常。';
						}
						if (add_alert(store, {
							id: next_id(store, 'kernel-log'),
							level: 'danger',
							category: 'system',
							title: title,
							detail: detail,
							time: now,
							log: substr(line, 0, 420)
						})) {
							dirty = true;
							seen[sig] = true;
							push(store.seen_logs, sig);
						}
					}
				}
			}
			for (let ip in login_order) {
				let info = login_counts[ip];
				if (info.count < 5)
					continue;
				let bucket = int(now / 21600);
				let id = sprintf('login-%s-%d', ip, bucket);
				if (add_alert(store, {
					id: id,
					level: info.count >= 10 ? 'danger' : 'warn',
					category: 'login',
					title: '疑似登录攻击',
					detail: sprintf('来源 %s 在近期日志中出现 %d 次登录失败尝试，建议检查 root 密码、SSH 暴露面与防火墙规则。', ip, info.count),
					time: now,
					log: join('\n', info.lines),
					count: info.count
				}))
					dirty = true;
			}
			if (length(store.seen_logs) > MAX_SEEN)
				store.seen_logs = slice(store.seen_logs, length(store.seen_logs) - MAX_SEEN);
		}
	}

	if (opts.wan_uptime != null) {
		let cur_u = +opts.wan_uptime || 0;
		let prev_u = +rt.wan_uptime || 0;
		let sys_u = +opts.uptime || 0;
		let redial = false;
		if (prev_u > 0 && cur_u < prev_u - 20 && sys_u > cur_u + 60)
			redial = true;
		if (rt.wan_was_down && cur_u > 0 && cur_u < 120)
			redial = true;
		if (redial && (now - (+rt.last_redial_alert || 0)) >= 120) {
			let proto = lc('' + (opts.wan_proto || ''));
			let title = match(proto, /ppp/) ? 'PPPoE 重新拨号' : 'WAN 重新连接';
			let label = opts.wan_label || 'WAN';
			if (add_alert(store, {
				id: next_id(store, 'wan-redial'),
				level: 'warn',
				category: 'wan',
				title: title,
				detail: sprintf('%s 连接已重新建立，当前在线 %s，此前在线 %s。', label, fmt_duration(cur_u), fmt_duration(prev_u)),
				time: now,
				log: sprintf('proto=%s\nprevious_uptime=%ds\ncurrent_uptime=%ds', proto || 'unknown', prev_u, cur_u)
			})) {
				dirty = true;
				rt.last_redial_alert = now;
			}
		}
		rt.wan_uptime = cur_u;
	}
	rt.wan_was_down = (opts.wan_up === false) || (opts.wan_uptime == null);

	let rate = opts.wan_rate != null ? +opts.wan_rate : null;
	let speed = +opts.wan_link_mbps || 0;
	if (rate != null && rate >= 0 && speed > 0) {
		let ratio = rate * 8 / (speed * 1000000);
		if (ratio >= 0.9) {
			rt.bw_high_count = (+rt.bw_high_count || 0) + 1;
			if (rt.bw_high_count >= 3 && (now - (+rt.last_bw_alert || 0)) >= 900) {
				if (add_alert(store, {
					id: next_id(store, 'bandwidth'),
					level: 'warn',
					category: 'network',
					title: '网速爆满',
					detail: sprintf('WAN 总速率 %s，已占 %d Mbps 链路带宽的 %d%%。', fmt_rate(rate), speed, int(ratio * 100)),
					time: now,
					log: sprintf('wan_rate=%d B/s\nlink_speed=%d Mbps\nutilization=%.0f%%', int(rate), speed, ratio * 100)
				})) {
					dirty = true;
					rt.last_bw_alert = now;
				}
				rt.bw_high_count = 0;
			}
		} else {
			rt.bw_high_count = 0;
		}
	}

	if (now - (store.last_seen || 0) >= HEARTBEAT_INTERVAL)
		dirty = true;
	if (dirty)
		persist(store, now);
	save_runtime(rt);
	return store.alerts;
}

function record_latency_alerts(results, now, threshold_ms) {
	if (type(results) != 'array' || !length(results))
		return;
	now = +now || time();
	let highMs = +threshold_ms;
	if (!(highMs > 0) || highMs != highMs)
		highMs = LATENCY_HIGH_MS;
	highMs = int(highMs);
	let store = load_store();
	let state = parse_json(fs.readfile(LATENCY_STATE) ?? '');
	if (type(state) != 'object')
		state = {};
	let dirty = false;
	clean_store(store, now);
	for (let r in results) {
		if (type(r) != 'object')
			continue;
		let host = lc(trim('' + (r.host ?? '')));
		if (!length(host))
			continue;
		let st = type(state[host]) == 'object' ? state[host] : {};
		st.fail = +st.fail || 0;
		st.high = +st.high || 0;
		if (!r.ok) {
			st.fail++;
			st.high = 0;
			if (st.fail >= LATENCY_STREAK) {
				let bucket = int(now / LATENCY_WINDOW);
				let id = sprintf('latency-offline-%s-%d', host, bucket);
				if (add_alert(store, {
					id: id,
					level: 'warn',
					category: 'latency',
					title: '外网访问掉线',
					detail: sprintf('%s 连续 %d 次探测失败，最近一次：%s。', host, st.fail, r.error || '请求超时或域名无法解析'),
					time: now,
					log: sprintf('host=%s\nconsecutive_failures=%d\nlast_error=%s\nthreshold=%d', host, st.fail, r.error || 'unknown', LATENCY_STREAK),
					count: st.fail
				}))
					dirty = true;
				st.fail = 0;
			}
		} else {
			st.fail = 0;
			let ms = r.ms != null ? +r.ms : null;
			if (ms != null && ms == ms && ms >= highMs) {
				st.high++;
				if (st.high >= LATENCY_STREAK) {
					let bucket = int(now / LATENCY_WINDOW);
					let id = sprintf('latency-high-%s-%d', host, bucket);
					if (add_alert(store, {
						id: id,
						level: 'warn',
						category: 'latency',
						title: '外网延迟过高',
						detail: sprintf('%s 连续 %d 次探测延迟过高，最近延迟 %s ms（阈值 %d ms）。', host, st.high, sprintf('%.0f', ms), highMs),
						time: now,
						log: sprintf('host=%s\nlatency_ms=%.1f\nthreshold_ms=%d\nconsecutive=%d', host, ms, highMs, st.high),
						count: st.high
					}))
						dirty = true;
					st.high = 0;
				}
			} else {
				st.high = 0;
			}
		}
		st.updated = now;
		state[host] = st;
	}
	try { fs.writefile(LATENCY_STATE, sprintf('%J', state)); } catch (e) {}
	if (dirty)
		persist(store, now);
}

function dismiss_alerts(ids, all) {
	let store = load_store();
	let now = time();
	clean_store(store, now);
	let drop = {};
	if (all) {
		for (let a in store.alerts)
			drop[a.id] = true;
	} else {
		let id_list = type(ids) == 'array' ? ids : [];
		for (let id in id_list)
			drop[trim('' + id)] = true;
	}
	let kept = [];
	let removed = 0;
	for (let a in store.alerts) {
		if (drop[a.id]) {
			store.ignored[a.id] = now;
			removed++;
		} else {
			push(kept, a);
		}
	}
	store.alerts = kept;
	if (removed > 0)
		persist(store, now);
	return { ok: true, removed: removed, remaining: length(kept) };
}

export { load_alerts, collect_alerts, record_latency_alerts, dismiss_alerts };
