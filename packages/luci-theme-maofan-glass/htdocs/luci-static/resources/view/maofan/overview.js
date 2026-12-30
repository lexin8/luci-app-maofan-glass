'use strict';
'require view';
'require rpc';
'require ui';
'require maofan.dashboard as dashboard';

var snapshot = rpc.declare({
	object: 'maofan',
	method: 'snapshot',
	params: ['history'],
	expect: {}
});

var connections = rpc.declare({
	object: 'maofan',
	method: 'connections',
	params: ['ip', 'proto', 'state', 'q', 'limit', 'group_by', 'scope', 'weight', 'view'],
	expect: {}
});

var urlHistory = rpc.declare({
	object: 'maofan',
	method: 'url_history',
	params: ['mac'],
	expect: {}
});

var urlSummary = rpc.declare({
	object: 'maofan',
	method: 'url_summary',
	expect: {}
});

var deviceSave = rpc.declare({
	object: 'maofan',
	method: 'device_save',
	params: ['mac', 'name', 'icon', 'access'],
	expect: {}
});

var staticIpGet = rpc.declare({
	object: 'maofan',
	method: 'static_ip_get',
	params: ['mac'],
	expect: {}
});

var staticIpSave = rpc.declare({
	object: 'maofan',
	method: 'static_ip_save',
	params: ['mac', 'action', 'ip', 'name', 'gateway_mode', 'dns_mode', 'dns'],
	expect: {}
});

var settingsSave = rpc.declare({
	object: 'maofan',
	method: 'settings_save',
	params: ['wan', 'nav_layout', 'temp_layout', 'brand_title', 'login_style', 'wallpaper_mode', 'wallpaper_url', 'dashboard_bg_mode', 'update_check', 'quick_items'],
	expect: {}
});

var dashboardBgUpload = rpc.declare({
	object: 'maofan',
	method: 'dashboard_bg_upload',
	params: ['data', 'action'],
	expect: {}
});

var configExport = rpc.declare({
	object: 'maofan',
	method: 'config_export',
	expect: {}
});

var configImport = rpc.declare({
	object: 'maofan',
	method: 'config_import',
	params: ['payload'],
	expect: {}
});

var upgradeStart = rpc.declare({
	object: 'maofan',
	method: 'upgrade_start',
	params: ['use_mirror', 'target'],
	expect: {}
});

var upgradeStatus = rpc.declare({
	object: 'maofan',
	method: 'upgrade_status',
	expect: {}
});

var nat = rpc.declare({
	object: 'maofan',
	method: 'nat_start',
	expect: {}
});

var latencyGet = rpc.declare({
	object: 'maofan',
	method: 'latency_get',
	expect: {}
});

var latencySave = rpc.declare({
	object: 'maofan',
	method: 'latency_save',
	params: ['domains', 'threshold_ms'],
	expect: {}
});

var latencyProbe = rpc.declare({
	object: 'maofan',
	method: 'latency_probe',
	params: ['force'],
	expect: {}
});

var deviceLimitGet = rpc.declare({
	object: 'maofan',
	method: 'device_limit_get',
	params: ['mac'],
	expect: {}
});

var deviceLimitSave = rpc.declare({
	object: 'maofan',
	method: 'device_limit_save',
	params: ['mac', 'ip', 'down_kbps', 'up_kbps'],
	expect: {}
});

var offlineClear = rpc.declare({
	object: 'maofan',
	method: 'offline_clear',
	params: ['macs'],
	expect: {}
});

var alertsDismiss = rpc.declare({
	object: 'maofan',
	method: 'alerts_dismiss',
	params: ['ids', 'all'],
	expect: {}
});

var wanRedial = rpc.declare({
	object: 'maofan',
	method: 'wan_redial',
	params: ['names'],
	expect: {}
});

var behaviorGet = rpc.declare({
	object: 'maofan',
	method: 'behavior_get',
	expect: {}
});

var behaviorSave = rpc.declare({
	object: 'maofan',
	method: 'behavior_save',
	params: ['enabled', 'rules'],
	expect: {}
});

var speedtestGet = rpc.declare({
	object: 'maofan',
	method: 'speedtest_get',
	expect: {}
});

var speedtestStart = rpc.declare({
	object: 'maofan',
	method: 'speedtest_start',
	params: ['trigger'],
	expect: {}
});

var speedtestConfig = rpc.declare({
	object: 'maofan',
	method: 'speedtest_config',
	params: ['interval'],
	expect: {}
});

var speedtestClear = rpc.declare({
	object: 'maofan',
	method: 'speedtest_clear',
	expect: {}
});

var reboot = rpc.declare({
	object: 'system',
	method: 'reboot',
	expect: {}
});

function hasMenuPath(tree, path) {
	if (!tree || typeof tree !== 'object' || !path)
		return false;
	var parts = String(path).split('/');
	var node = tree;
	for (var i = 0; i < parts.length; i++) {
		if (!node || !node.children || !node.children[parts[i]])
			return false;
		node = node.children[parts[i]];
	}
	return true;
}

function resolveMenuUrl(tree, candidates, fallback) {
	var picked = fallback;
	if (tree && Array.isArray(candidates)) {
		for (var i = 0; i < candidates.length; i++) {
			if (hasMenuPath(tree, candidates[i])) {
				picked = candidates[i];
				break;
			}
		}
	}
	return (typeof L !== 'undefined' && L.url) ? L.url(picked) : ('/cgi-bin/luci/' + picked);
}

function findMenuNode(tree, path) {
	if (!tree || typeof tree !== 'object' || !path)
		return null;
	var parts = String(path).split('/');
	var node = tree;
	for (var i = 0; i < parts.length; i++) {
		if (!node || !node.children || !node.children[parts[i]])
			return null;
		node = node.children[parts[i]];
	}
	return node;
}

function translateMenuTitle(title) {
	if (!title)
		return '';
	try {
		if (typeof _ === 'function')
			return _(title);
	} catch (e) {}
	return String(title);
}

function menuChildrenOf(node) {
	if (!node || typeof node !== 'object')
		return [];
	try {
		if (ui && ui.menu && typeof ui.menu.getChildren === 'function') {
			var list = ui.menu.getChildren(node);
			if (Array.isArray(list) && list.length)
				return list;
		}
	} catch (e) {}
	var out = [];
	if (node.children && typeof node.children === 'object') {
		Object.keys(node.children).forEach(function(name) {
			var child = node.children[name];
			if (!child || typeof child !== 'object')
				return;
			if (!child.name)
				child = Object.assign({ name: name }, child);
			out.push(child);
		});
	}
	return out;
}

var QUICK_LINK_ACTIONS = { view: 1, alias: 1, cbi: 1, template: 1, call: 1, function: 1, arcombine: 1 };

function buildQuickCatalog(tree) {
	var out = [];
	var seen = {};
	if (!tree || typeof tree !== 'object')
		return out;
	function walk(node, basePath, group, depth) {
		if (!node || depth > 8)
			return;
		var children = menuChildrenOf(node);
		children.forEach(function(child) {
			if (!child || !child.name)
				return;
			var cur = basePath ? basePath + '/' + child.name : child.name;
			var title = translateMenuTitle(child.title || child.name) || child.name;
			var nextGroup = group;
			if (cur === 'admin')
				nextGroup = '';
			else if (cur.indexOf('admin/') === 0 && cur.split('/').length === 2)
				nextGroup = title;
			var action = child.action;
			var linkable = false;
			var viewPath = '';
			if (action && typeof action === 'object') {
				if (typeof action.path === 'string' && action.path)
					viewPath = action.path.replace(/^\/+/, '');
				linkable = !!(QUICK_LINK_ACTIONS[action.type] && cur);
			}
			if (linkable && cur && cur !== 'admin/dashboard' && cur !== 'admin/logout' && !seen[cur]) {
				seen[cur] = true;
				out.push({
					path: cur,
					legacy_path: viewPath && viewPath !== cur ? viewPath : '',
					title: title,
					group: nextGroup || '其他',
					href: (typeof L !== 'undefined' && L.url) ? L.url(cur) : ('/cgi-bin/luci/' + cur)
				});
			}
			walk(child, cur, nextGroup, depth + 1);
		});
	}
	walk(tree, '', '', 0);
	return out;
}

function buildQuickMenu(tree, path) {
	var node = findMenuNode(tree, path);
	if (!node)
		return [];
	var children = [];
	try {
		if (ui && ui.menu && typeof ui.menu.getChildren === 'function') {
			children = ui.menu.getChildren(node) || [];
		} else if (node.children && typeof node.children === 'object') {
			Object.keys(node.children).forEach(function(name) {
				var child = node.children[name];
				if (!child || typeof child !== 'object')
					return;
				if (!child.name)
					child = Object.assign({ name: name }, child);
				children.push(child);
			});
		}
	} catch (e) {
		children = [];
	}
	return children.map(function(child) {
		if (!child || !child.name)
			return null;
		var target = path + '/' + child.name;
		var href = (typeof L !== 'undefined' && L.url) ? L.url(target) : ('/cgi-bin/luci/' + target);
		return {
			title: translateMenuTitle(child.title || child.name),
			href: href
		};
	}).filter(function(item) {
		return item && item.title && item.href;
	});
}

return view.extend({
	load: function() {
		if (ui && ui.menu && typeof ui.menu.load === 'function') {
			return ui.menu.load().catch(function() { return null; });
		}
		return Promise.resolve(null);
	},
	render: function(menuTree) {
		var root = E('div', { 'id': 'maofan-root' });
		dashboard.mount(root, {
			snapshot: function(includeHistory) {
				return snapshot(!!includeHistory);
			},
			connections: function(opts) {
				opts = opts || {};
				return connections(
					opts.ip || '',
					opts.proto || '',
					opts.state || '',
					opts.q || '',
					opts.limit || 200,
					opts.group_by || 'ip',
					opts.scope || 'external',
					opts.weight || 'rate',
					opts.view || ''
				);
			},
			deviceSave: function(mac, name, icon, access) {
				return deviceSave(mac || '', name || '', icon || 'auto', access || 'auto');
			},
			urlHistory: function(mac) {
				return urlHistory(mac || '');
			},
			urlSummary: function() {
				return urlSummary();
			},
			staticIpGet: function(mac) {
				return staticIpGet(mac || '');
			},
			staticIpSave: function(opts) {
				opts = opts || {};
				return staticIpSave(
					opts.mac || '',
					opts.action || 'save',
					opts.ip || '',
					opts.name || '',
					opts.gateway_mode || 'inherit',
					opts.dns_mode || 'inherit',
					opts.dns || ''
				);
			},
			settingsSave: function(opts) {
				opts = opts || {};
				return settingsSave(
					opts.wan != null ? String(opts.wan) : 'auto',
					opts.nav_layout === 'top' ? 'top' : 'side',
					opts.temp_layout === 'stack' ? 'stack' : 'grid',
					opts.brand_title != null ? String(opts.brand_title) : '',
					opts.login_style === 'glass' ? 'glass' : 'lamp',
					opts.wallpaper_mode != null ? String(opts.wallpaper_mode) : 'bing',
					opts.wallpaper_url != null ? String(opts.wallpaper_url) : '',
					opts.dashboard_bg_mode === 'custom' ? 'custom' : 'default',
					opts.update_check !== false,
					Array.isArray(opts.quick_items) ? opts.quick_items : []
				);
			},
			dashboardBgUpload: function(dataUrl, action) {
				return dashboardBgUpload(typeof dataUrl === 'string' ? dataUrl : '', action === 'reset' ? 'reset' : 'upload');
			},
			configExport: function() {
				return configExport();
			},
			configImport: function(payload) {
				return configImport(typeof payload === 'string' ? payload : JSON.stringify(payload || {}));
			},
			dhcpUrl: resolveMenuUrl(menuTree, ['admin/network/dhcp'], 'admin/network/dhcp'),
			deviceGatewayUrl: resolveMenuUrl(menuTree, ['admin/network/device-gateway'], 'admin/network/device-gateway'),
			urls: {
				wireless: resolveMenuUrl(menuTree, ['admin/network/wireless'], 'admin/network/wireless'),
				network: resolveMenuUrl(menuTree, ['admin/network/network'], 'admin/network/network'),
				firewall: resolveMenuUrl(menuTree, ['admin/network/firewall'], 'admin/network/firewall'),
				syslog: resolveMenuUrl(menuTree, ['admin/status/logs/syslog', 'admin/status/logs', 'admin/status/syslog'], 'admin/status/syslog'),
				software: resolveMenuUrl(menuTree, ['admin/system/package-manager', 'admin/system/opkg'], 'admin/system/package-manager')
			},
			quickMenus: {
				status: { title: '状态', items: buildQuickMenu(menuTree, 'admin/status') },
				system: { title: '系统', items: buildQuickMenu(menuTree, 'admin/system') },
				services: { title: '服务', items: buildQuickMenu(menuTree, 'admin/services') },
				network: { title: '网络', items: buildQuickMenu(menuTree, 'admin/network') }
			},
			quickCatalog: buildQuickCatalog(menuTree),
			upgradeStart: function(opts) {
				opts = opts || {};
				return upgradeStart(opts.use_mirror !== false, opts.target ? String(opts.target) : '');
			},
			upgradeStatus: function() {
				return upgradeStatus();
			},
			nat: nat,
			latencyGet: function() { return latencyGet(); },
			latencyProbe: function(force) { return latencyProbe(!!force); },
			latencySave: function(domains, thresholdMs) {
				return latencySave(
					Array.isArray(domains) ? domains.join('\n') : String(domains == null ? '' : domains),
					thresholdMs == null ? '' : String(thresholdMs)
				);
			},
			deviceLimitGet: function(mac) { return deviceLimitGet(String(mac || '')); },
			deviceLimitSave: function(opts) {
				opts = opts || {};
				return deviceLimitSave(
					String(opts.mac || ''),
					String(opts.ip || ''),
					Math.max(0, Math.round(Number(opts.down_kbps) || 0)),
					Math.max(0, Math.round(Number(opts.up_kbps) || 0))
				);
			},
			offlineClear: function(macs) {
				return offlineClear(Array.isArray(macs) ? macs.map(function(m) { return String(m || ''); }) : []);
			},
			alertsDismiss: function(ids, all) {
				return alertsDismiss(Array.isArray(ids) ? ids.map(function(id) { return String(id || ''); }) : [], !!all);
			},
			wanRedial: function(names) {
				return wanRedial(Array.isArray(names) ? names.map(function(name) { return String(name || ''); }) : []);
			},
			behaviorGet: function() { return behaviorGet(); },
			behaviorSave: function(opts) {
				opts = opts || {};
				return behaviorSave(!!opts.enabled, Array.isArray(opts.rules) ? opts.rules : []);
			},
			speedtestGet: function() { return speedtestGet(); },
			speedtestStart: function(trigger) { return speedtestStart(trigger === 'schedule' ? 'schedule' : 'manual'); },
			speedtestConfig: function(interval) { return speedtestConfig(Number(interval) || 0); },
			speedtestClear: function() { return speedtestClear(); },
			reboot: function() {
				return new Promise(function(resolve, reject) {
					ui.showModal('重启路由器', [
						E('p', {}, '重启期间网络会暂时断开，确定继续吗？'),
						E('div', { 'class': 'right' }, [
							E('button', {
								'class': 'btn',
								'click': function() {
									ui.hideModal();
									resolve(false);
								}
							}, '取消'),
							E('button', {
								'class': 'btn cbi-button-negative',
								'click': function() {
									ui.hideModal();
									reboot().then(function() {
										ui.awaitReconnect();
										resolve(true);
									}, reject);
								}
							}, '确定重启')
						])
					]);
				});
			}
		});
		return root;
	},
	handleSaveApply: null,
	handleSave: null,
	handleReset: null
});
