'use strict';
import * as fs from 'fs';
import { canon_ip } from './iputil.uc';

function normalize_nets(val) {
	let out = [];
	if (type(val) == 'array') {
		for (let item in val) {
			if (type(item) == 'string') {
				for (let part in split(trim(item), /[ \t\r\n,]+/)) {
					if (length(part))
						push(out, part);
				}
			}
		}
	} else if (type(val) == 'string') {
		for (let part in split(trim(val), /[ \t\r\n,]+/)) {
			if (length(part))
				push(out, part);
		}
	}
	return out;
}

function is_tunnel_name(name) {
	let n = lc(trim('' + (name ?? '')));
	if (!length(n))
		return false;
	if (match(n, /^(wg|tun|tap|ppp|pptp|l2tp|ipsec|xfrm|gre|gretap|erspan|vti|sit|ip6tnl|6in4|6rd|tailscale|zerotier|zt|docker|veth|podman|lxc|virbr)/))
		return true;
	if (match(n, /^br-[0-9a-f]{12}$/))
		return true;
	return false;
}

function vlan_label(name, dev) {
	let n = lc(trim('' + (name ?? '')));
	let d = lc(trim('' + (dev ?? '')));
	let m = match(d, /\.([0-9]{1,4})$/);
	if (m)
		return '有线 · VLAN ' + m[1];
	if (n == 'lan')
		return '有线';
	if (length(n))
		return '有线 · ' + n;
	if (substr(d, 0, 3) == 'br-')
		return '有线 · ' + substr(d, 3);
	return '有线';
}

function add_self_ips(self_ips, st, canon_fn) {
	if (!st || type(st) != 'object')
		return;
	for (let a in (st['ipv4-address'] ?? [])) {
		if (a?.address)
			self_ips[canon_fn(a.address)] = true;
	}
	for (let a in (st['ipv6-address'] ?? [])) {
		if (a?.address)
			self_ips[canon_fn(a.address)] = true;
	}
	for (let p in (st['ipv6-prefix-assignment'] ?? [])) {
		if (p?.['local-address']?.address)
			self_ips[canon_fn(p['local-address'].address)] = true;
	}
}

function discover_lan_scope(cfg, call, lan) {
	let dump = call('network.interface', 'dump', {}) ?? {};
	let list = type(dump.interface) == 'array' ? dump.interface : [];
	let by_name = {};
	for (let item in list) {
		if (type(item?.interface) == 'string' && length(item.interface))
			by_name[item.interface] = item;
	}
	if (!by_name.lan && lan)
		by_name.lan = lan;

	let lan_nets = {};
	let wan_nets = {};
	if (cfg) {
		cfg.foreach('firewall', 'zone', (s) => {
			let zn = lc(trim('' + (s?.name ?? '')));
			let nets = normalize_nets(s?.network);
			if (zn == 'lan') {
				for (let n in nets)
					lan_nets[n] = true;
			} else if (match(zn, /^wan([0-9_-].*)?$/)) {
				for (let n in nets)
					wan_nets[n] = true;
			}
		});
	}
	lan_nets.lan = true;

	let wan_devs = {};
	for (let name, st in by_name) {
		if (!wan_nets[name] && !match(name, /^wan([0-9_-].*)?$/))
			continue;
		for (let dev in [st?.l3_device, st?.device]) {
			if (type(dev) == 'string' && length(dev))
				wan_devs[lc(dev)] = true;
		}
	}

	function has_default_route(st) {
		for (let r in (st?.route ?? [])) {
			if ((r?.target == '0.0.0.0' || r?.target == '::') && r?.mask == 0)
				return true;
		}
		return false;
	}

	let devices = {};
	let self_ips = {};
	function add_device(dev, iface, st) {
		if (type(dev) != 'string' || !match(dev, /^[A-Za-z0-9_.:-]{1,32}$/))
			return;
		let key = lc(dev);
		if (wan_devs[key] || is_tunnel_name(dev) || is_tunnel_name(iface) || dev == 'lo')
			return;
		if (!devices[key]) {
			devices[key] = {
				iface: iface || null,
				label: vlan_label(iface, dev)
			};
		}
		if (st)
			add_self_ips(self_ips, st, canon_ip);
	}

	if (lan)
		add_device(lan.l3_device, 'lan', lan);

	for (let item in list) {
		let name = item?.interface;
		if (type(name) != 'string' || !length(name))
			continue;
		if (name == 'loopback' || name == 'lan')
			continue;
		if (item.up === false)
			continue;
		let dev = item.l3_device;
		if (type(dev) != 'string' || !length(dev))
			continue;
		if (wan_nets[name] || match(name, /^wan([0-9_-].*)?$/) || wan_devs[lc(dev)] || wan_devs[lc(item.device ?? '')])
			continue;
		if (is_tunnel_name(dev) || is_tunnel_name(name))
			continue;
		if (!lan_nets[name] && has_default_route(item))
			continue;
		add_device(dev, name, item);
	}

	let primary = lan?.l3_device ?? null;
	if (type(primary) == 'string' && length(primary) && !is_tunnel_name(primary)) {
		for (let p in (fs.glob('/sys/class/net/' + primary + '.*') ?? [])) {
			let parts = split(p, '/');
			let dev = parts[length(parts) - 1];
			if (dev && match(dev, /\.([0-9]{1,4})$/))
				add_device(dev, null, null);
		}
	}

	return {
		devices: devices,
		primary_dev: primary,
		self_ips: self_ips
	};
}

export { discover_lan_scope };
