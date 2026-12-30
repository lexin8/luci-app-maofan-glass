'use strict';
import * as fs from 'fs';
import { cursor } from 'uci';

function reply(obj) {
	print(sprintf('%J\n', obj));
	exit(0);
}

let raw = '';
try {
	if (fs.stdin && !fs.stdin.isatty())
		raw = fs.stdin.read(16384) ?? '';
} catch (e) {}

let req = null;
try {
	req = length(trim(raw)) ? json(raw) : {};
} catch (e) {
	reply({ ok: false, error: '请求格式无效' });
}

if (type(req) != 'object')
	reply({ ok: false, error: '请求参数无效' });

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

let raw_wan = trim('' + (req.wan ?? 'auto'));
let wan_val = 'auto';
if (length(raw_wan) && lc(raw_wan) != 'auto') {
	let parts = split(raw_wan, /[ \t\r\n,]+/);
	let clean = [];
	let seen = {};
	for (let p in parts) {
		if (!length(p))
			continue;
		if (!match(p, /^[A-Za-z0-9_-]{1,32}$/))
			reply({ ok: false, error: '接口名称不合法：' + p });
		if (!seen[p]) {
			seen[p] = true;
			push(clean, p);
		}
	}
	if (length(clean) > 8)
		reply({ ok: false, error: '监控接口数量不能超过 8 个' });
	if (length(clean))
		wan_val = join(',', clean);
}

let nav_layout = lc(trim('' + (req.nav_layout ?? 'side')));
if (nav_layout != 'top')
	nav_layout = 'side';

let temp_layout = lc(trim('' + (req.temp_layout ?? 'grid')));
if (temp_layout != 'stack')
	temp_layout = 'grid';

let raw_brand = trim('' + (req.brand_title ?? ''));
raw_brand = replace(raw_brand, /[[:cntrl:]<>]/g, '');
raw_brand = utf8_truncate(raw_brand, 48);

let wp_mode = lc(trim('' + (req.wallpaper_mode ?? 'bing')));
if (!(wp_mode in ['bing', 'local', 'gradient', 'custom']))
	wp_mode = 'bing';

let wp_url = trim('' + (req.wallpaper_url ?? ''));
wp_url = replace(wp_url, /[[:cntrl:][:space:]]/g, '');
if (length(wp_url) > 512)
	reply({ ok: false, error: '壁纸地址过长（最多 512 字符）' });
if (length(wp_url) && !match(wp_url, /^https?:\/\/[^<>"']+$/))
	reply({ ok: false, error: '壁纸地址需要以 http:// 或 https:// 开头' });

let login_style = lc(trim('' + (req.login_style ?? 'lamp')));
if (login_style != 'glass')
	login_style = 'lamp';

let bg_file = '/www/luci-static/maofan/dashboard-bg/dashboard-bg.jpg';
let bg_exists = false;
try { bg_exists = !!fs.stat(bg_file); } catch (e) {}
let bg_mode = lc(trim('' + (req.dashboard_bg_mode ?? 'default')));
if (bg_mode == 'custom' && !bg_exists)
	reply({ ok: false, error: '请先上传自定义背景图片，或恢复默认背景' });
if (bg_mode != 'custom')
	bg_mode = 'default';
let bg_version = 0;
if (bg_exists) {
	try {
		let bst = fs.stat(bg_file);
		if (bst && bst.mtime != null)
			bg_version = bst.mtime;
	} catch (e) {}
}

let upd_val = (req.update_check === false || req.update_check === 0 || req.update_check === '0') ? '0' : '1';

function quick_cat_label(k) {
	if (k == 'status') return '状态';
	if (k == 'system') return '系统';
	if (k == 'services') return '服务';
	if (k == 'network') return '网络';
	return null;
}

function clean_quick_title(s) {
	let t = trim(replace('' + (s ?? ''), /[[:cntrl:]<>"']/g, ''));
	return utf8_truncate(t, 40);
}

let quick_items_present = (req.quick_items != null);
let quick_items_out = null;
if (quick_items_present && req.quick_items != null) {
	if (type(req.quick_items) != 'array')
		reply({ ok: false, error: '常用入口配置格式无效' });
	if (length(req.quick_items) > 12)
		reply({ ok: false, error: '常用入口最多选择 12 个' });
	let out = [];
	let seen = {};
	for (let it in req.quick_items) {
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
			let title = clean_quick_title(it.title);
			if (!length(title))
				title = p;
			push(out, { type: 'page', path: p, title: title });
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
		}
	}
	quick_items_out = out;
}

let cfg = cursor();
let prev_wan = trim('' + (cfg.get('maofan', 'main', 'wan') ?? 'auto'));
let prev_wp = lc(trim('' + (cfg.get('maofan', 'main', 'wallpaper_mode') ?? 'bing')));
let existing_quick = null;
try {
	let raw_existing = cfg.get('maofan', 'main', 'quick_items');
	if (type(raw_existing) == 'string' && length(trim(raw_existing))) {
		let parsed_existing = json(raw_existing);
		if (type(parsed_existing) == 'array')
			existing_quick = parsed_existing;
	}
} catch (e) {}

if (!cfg.get('maofan', 'main'))
	cfg.set('maofan', 'main', 'main');

cfg.set('maofan', 'main', 'wan', wan_val);
cfg.set('maofan', 'main', 'nav_layout', nav_layout);
cfg.set('maofan', 'main', 'temp_layout', temp_layout);
cfg.set('maofan', 'main', 'brand_title', raw_brand);
cfg.set('maofan', 'main', 'login_style', login_style);
cfg.set('maofan', 'main', 'wallpaper_mode', wp_mode);
cfg.set('maofan', 'main', 'wallpaper_url', wp_url);
cfg.set('maofan', 'main', 'dashboard_bg_mode', bg_mode);
cfg.set('maofan', 'main', 'update_check', upd_val);
if (quick_items_present) {
	if (quick_items_out != null)
		cfg.set('maofan', 'main', 'quick_items', sprintf('%J', quick_items_out));
	else
		cfg.delete('maofan', 'main', 'quick_items');
}

if (!cfg.commit('maofan'))
	reply({ ok: false, error: '保存配置失败，请检查只读文件系统或权限' });

let need_restart = (prev_wan != wan_val || prev_wp != wp_mode);
if (prev_wan != wan_val) {
	try { fs.unlink('/tmp/maofan-nat.json'); } catch (e) {}
}
if (need_restart) {
	system('/bin/sh -c \'(/etc/init.d/maofan-collector restart >/dev/null 2>&1) </dev/null >/dev/null 2>&1 &\'');
}

reply({
	ok: true,
	restarted: need_restart,
	settings: {
		wan: wan_val,
		nav_layout: nav_layout,
		temp_layout: temp_layout,
		brand_title: raw_brand,
		login_style: login_style,
		wallpaper_mode: wp_mode,
		wallpaper_url: wp_url,
		dashboard_bg_mode: bg_mode,
		dashboard_bg_url: bg_exists ? '/luci-static/maofan/dashboard-bg/dashboard-bg.jpg' : '',
		dashboard_bg_version: bg_version,
		update_check: upd_val == '1',
		quick_items: quick_items_present ? quick_items_out : existing_quick
	}
});
