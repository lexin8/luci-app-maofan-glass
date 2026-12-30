'use strict';
import * as fs from 'fs';
import { cursor } from 'uci';

const ALLOWED_ICONS = {
	phone: true,
	tablet: true,
	watch: true,
	laptop: true,
	desktop: true,
	server: true,
	tv: true,
	projector: true,
	nas: true,
	speaker: true,
	headphone: true,
	game: true,
	camera: true,
	doorbell: true,
	printer: true,
	ac: true,
	fridge: true,
	washer: true,
	vacuum: true,
	bulb: true,
	car: true,
	reader: true,
	docker: true,
	iot: true,
	router: true,
	ap: true,
	switch: true,
	vpn: true,
	devices: true
};

const ALLOWED_ACCESS = {
	wired: true,
	wifi: true,
	'2.4g': true,
	'5g': true
};

let action = ARGV[0] ?? 'export';
let cfg = cursor();

function utf8_truncate(s, max_chars) {
	if (type(s) != 'string' || !length(s))
		return '';
	let len = length(s);
	let i = 0, chars = 0;
	while (i < len && chars < max_chars) {
		let b = ord(s, i);
		let step = (b & 0x80) == 0 ? 1 : ((b & 0xE0) == 0xC0 ? 2 : ((b & 0xF0) == 0xE0 ? 3 : ((b & 0xF8) == 0xF0 ? 4 : 1)));
		if (i + step > len)
			break;
		i += step;
		chars++;
	}
	return substr(s, 0, i);
}

function read_stdin_all(max_bytes) {
	if (!fs.stdin || fs.stdin.isatty())
		return '';
	let out = '';
	while (length(out) < max_bytes) {
		let chunk = fs.stdin.read(min(16384, max_bytes - length(out)));
		if (chunk == null) {
			if (fs.error() == 'Interrupted system call')
				continue;
			break;
		}
		if (!length(chunk))
			break;
		out += chunk;
	}
	return out;
}

function read_quick_items() {
	let raw = cfg.get('maofan', 'main', 'quick_items');
	if (type(raw) != 'string' || !length(trim(raw)))
		return null;
	try {
		let parsed = json(raw);
		if (type(parsed) == 'array')
			return parsed;
	} catch (e) {}
	return null;
}

function quick_cat_label(k) {
	if (k == 'status') return '状态';
	if (k == 'system') return '系统';
	if (k == 'services') return '服务';
	if (k == 'network') return '网络';
	return null;
}

function normalize_quick_items(raw) {
	if (raw == null)
		return null;
	if (type(raw) != 'array')
		return null;
	let out = [];
	let seen = {};
	let count = 0;
	for (let it in raw) {
		if (count >= 12)
			break;
		if (type(it) != 'object')
			continue;
		if (it.type == 'page') {
			let p = trim('' + (it.path ?? ''));
			p = replace(p, /^\/+/, '');
			if (!match(p, /^[A-Za-z0-9_][A-Za-z0-9_.\/-]{1,119}$/) || match(p, /\.\./) || match(p, /\/\//))
				continue;
			let id = 'page:' + p;
			if (seen[id])
				continue;
			seen[id] = true;
			let title = trim(replace('' + (it.title ?? ''), /[[:cntrl:]<>"']/g, ''));
			title = utf8_truncate(title, 40);
			if (!length(title))
				title = p;
			push(out, { type: 'page', path: p, title: title });
			count++;
		} else {
			let k = lc(trim('' + (it.key ?? '')));
			let label = quick_cat_label(k);
			if (!label)
				continue;
			let id = 'cat:' + k;
			if (seen[id])
				continue;
			seen[id] = true;
			push(out, { type: 'cat', key: k, title: label });
			count++;
		}
	}
	return out;
}

function read_settings() {
	let nav_layout = lc(trim('' + (cfg.get('maofan', 'main', 'nav_layout') ?? 'side')));
	let temp_layout = lc(trim('' + (cfg.get('maofan', 'main', 'temp_layout') ?? 'grid')));
	let wallpaper_mode = lc(trim('' + (cfg.get('maofan', 'main', 'wallpaper_mode') ?? 'bing')));
	let wallpaper_url = trim('' + (cfg.get('maofan', 'main', 'wallpaper_url') ?? ''));
	let login_style = lc(trim('' + (cfg.get('maofan', 'main', 'login_style') ?? 'lamp')));
	let dashboard_bg_mode = lc(trim('' + (cfg.get('maofan', 'main', 'dashboard_bg_mode') ?? 'default')));
	let wan = trim('' + (cfg.get('maofan', 'main', 'wan') ?? 'auto'));
	let brand_title = trim('' + (cfg.get('maofan', 'main', 'brand_title') ?? ''));
	let update_check = (cfg.get('maofan', 'main', 'update_check') ?? '1') != '0';
	return {
		wan: length(wan) ? wan : 'auto',
		nav_layout: nav_layout == 'top' ? 'top' : 'side',
		temp_layout: temp_layout == 'stack' ? 'stack' : 'grid',
		brand_title,
		login_style: login_style == 'glass' ? 'glass' : 'lamp',
		wallpaper_mode: (wallpaper_mode == 'local' || wallpaper_mode == 'gradient' || wallpaper_mode == 'custom') ? wallpaper_mode : 'bing',
		wallpaper_url,
		dashboard_bg_mode: dashboard_bg_mode == 'custom' ? 'custom' : 'default',
		update_check,
		quick_items: read_quick_items()
	};
}

if (action == 'export') {
	let devices = [];
	cfg.foreach('maofan', 'device', (s) => {
		if (type(s.mac) != 'string')
			return;
		let mac = lc(trim(s.mac));
		if (!match(mac, /^([0-9a-f]{2}:){5}[0-9a-f]{2}$/))
			return;
		let item = { mac };
		if (type(s.name) == 'string' && length(trim(s.name)))
			item.name = trim(s.name);
		if (type(s.icon) == 'string' && ALLOWED_ICONS[lc(trim(s.icon))])
			item.icon = lc(trim(s.icon));
		if (type(s.access) == 'string' && ALLOWED_ACCESS[lc(trim(s.access))])
			item.access = lc(trim(s.access));
		if (item.name || item.icon || item.access)
			push(devices, item);
	});
	sort(devices, (a, b) => a.mac < b.mac ? -1 : (a.mac > b.mac ? 1 : 0));

	print({
		ok: true,
		schema: 'maofan-backup-v1',
		exported_at: time(),
		settings: read_settings(),
		devices
	}, '\n');
	exit(0);
}

if (action == 'import') {
	let req = null;
	try {
		let raw = read_stdin_all(262144);
		if (raw && length(trim(raw)))
			req = json(raw);
	} catch (e) {}

	if (type(req) != 'object') {
		print({ ok: false, error: '无效的导入请求' }, '\n');
		exit(0);
	}

	let data = null;
	if (type(req.payload) == 'string') {
		try { data = json(req.payload); } catch (e) {}
	} else if (type(req.payload) == 'object') {
		data = req.payload;
	} else if (type(req.devices) == 'array' || type(req.settings) == 'object') {
		data = req;
	}

	if (type(data) != 'object' || (type(data.devices) != 'array' && type(data.settings) != 'object')) {
		print({ ok: false, error: '备份 JSON 格式不正确，缺少 devices 或 settings 字段' }, '\n');
		exit(0);
	}

	let imported_devices = 0;
	let updated_settings = false;
	let need_collector_restart = false;
	let wan_changed = false;

	if (type(data.settings) == 'object') {
		let st = data.settings;
		let prev_wan = trim('' + (cfg.get('maofan', 'main', 'wan') ?? 'auto'));
		let prev_wp = lc(trim('' + (cfg.get('maofan', 'main', 'wallpaper_mode') ?? 'bing')));
		if (!cfg.get('maofan', 'main'))
			cfg.set('maofan', 'main', 'main');

		if (type(st.wan) == 'string') {
			let raw_wan = trim(replace(st.wan, /[[:cntrl:]]/g, ''));
			let wan_val = null;
			if (!length(raw_wan) || lc(raw_wan) == 'auto') {
				wan_val = 'auto';
			} else {
				let parts = split(raw_wan, /[ \t\r\n,]+/);
				let clean = [];
				let seen = {};
				let ok_wan = true;
				for (let p in parts) {
					if (!length(p))
						continue;
					if (!match(p, /^[A-Za-z0-9_-]{1,32}$/)) {
						ok_wan = false;
						break;
					}
					if (!seen[p]) {
						seen[p] = true;
						push(clean, p);
					}
				}
				if (ok_wan && length(clean) > 0 && length(clean) <= 8)
					wan_val = join(',', clean);
			}
			if (wan_val != null) {
				cfg.set('maofan', 'main', 'wan', wan_val);
				if (wan_val != prev_wan) {
					need_collector_restart = true;
					wan_changed = true;
				}
				updated_settings = true;
			}
		}
		if (st.nav_layout == 'top' || st.nav_layout == 'side') {
			cfg.set('maofan', 'main', 'nav_layout', st.nav_layout);
			updated_settings = true;
		}
		if (st.temp_layout == 'stack' || st.temp_layout == 'grid') {
			cfg.set('maofan', 'main', 'temp_layout', st.temp_layout);
			updated_settings = true;
		}
		if (type(st.brand_title) == 'string') {
			let bt = trim(replace(st.brand_title, /[[:cntrl:]<>]/g, ''));
			bt = utf8_truncate(bt, 48);
			if (length(bt)) cfg.set('maofan', 'main', 'brand_title', bt);
			else cfg.delete('maofan', 'main', 'brand_title');
			updated_settings = true;
		}
		if (st.login_style == 'lamp' || st.login_style == 'glass') {
			cfg.set('maofan', 'main', 'login_style', st.login_style);
			updated_settings = true;
		}
		if (st.wallpaper_mode == 'bing' || st.wallpaper_mode == 'local' || st.wallpaper_mode == 'gradient' || st.wallpaper_mode == 'custom') {
			cfg.set('maofan', 'main', 'wallpaper_mode', st.wallpaper_mode);
			if (st.wallpaper_mode != prev_wp) need_collector_restart = true;
			updated_settings = true;
		}
		if (type(st.wallpaper_url) == 'string') {
			let wu = replace(trim(st.wallpaper_url), /[[:cntrl:][:space:]]/g, '');
			if (length(wu) > 512) wu = substr(wu, 0, 512);
			if (!length(wu) || match(wu, /^https?:\/\/[^<>"']+$/))
				cfg.set('maofan', 'main', 'wallpaper_url', wu);
			updated_settings = true;
		}
		if (st.dashboard_bg_mode == 'default' || st.dashboard_bg_mode == 'custom') {
			let bg_ok = st.dashboard_bg_mode == 'custom' &&
				fs.access('/www/luci-static/maofan/dashboard-bg/dashboard-bg.jpg');
			cfg.set('maofan', 'main', 'dashboard_bg_mode', bg_ok ? 'custom' : 'default');
			updated_settings = true;
		}
		if (type(st.update_check) == 'bool') {
			cfg.set('maofan', 'main', 'update_check', st.update_check ? '1' : '0');
			updated_settings = true;
		}
		if (st.quick_items === null || type(st.quick_items) == 'array') {
			let q = normalize_quick_items(st.quick_items);
			if (q == null)
				cfg.delete('maofan', 'main', 'quick_items');
			else
				cfg.set('maofan', 'main', 'quick_items', sprintf('%J', q));
			updated_settings = true;
		}
	}

	if (type(data.devices) == 'array') {
		let count = 0;
		for (let item in data.devices) {
			if (count >= 256)
				break;
			if (type(item) != 'object' || type(item.mac) != 'string')
				continue;
			let mac = lc(trim(item.mac));
			if (!match(mac, /^([0-9a-f]{2}:){5}[0-9a-f]{2}$/))
				continue;
			let name = type(item.name) == 'string' ? trim(replace(item.name, /[[:cntrl:]]/g, '')) : '';
			name = utf8_truncate(name, 48);
			let icon = type(item.icon) == 'string' ? lc(trim(item.icon)) : '';
			if (!ALLOWED_ICONS[icon])
				icon = '';
			let access = type(item.access) == 'string' ? lc(trim(item.access)) : '';
			if (!ALLOWED_ACCESS[access])
				access = '';
			if (!length(name) && !length(icon) && !length(access))
				continue;

			let sid = 'd_' + replace(mac, /:/g, '');
			cfg.set('maofan', sid, 'device');
			cfg.set('maofan', sid, 'mac', mac);
			if (length(name)) cfg.set('maofan', sid, 'name', name);
			else cfg.delete('maofan', sid, 'name');
			if (length(icon)) cfg.set('maofan', sid, 'icon', icon);
			else cfg.delete('maofan', sid, 'icon');
			if (length(access)) cfg.set('maofan', sid, 'access', access);
			else cfg.delete('maofan', sid, 'access');

			imported_devices++;
			count++;
		}
	}

	if (!cfg.commit('maofan')) {
		print({ ok: false, error: '写入配置失败' }, '\n');
		exit(0);
	}

	if (wan_changed) {
		try { fs.unlink('/tmp/maofan-nat.json'); } catch (e) {}
	}
	if (need_collector_restart)
		system('/bin/sh -c \'(/etc/init.d/maofan-collector restart >/dev/null 2>&1) </dev/null >/dev/null 2>&1 &\'');

	print({
		ok: true,
		imported_devices,
		updated_settings,
		settings: updated_settings ? read_settings() : null
	}, '\n');
	exit(0);
}

print({ ok: false, error: '未知操作' }, '\n');
