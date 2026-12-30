#!/usr/bin/env python3
"""Build the extended online app-domain knowledge base.

Priority order:
  1. Curated bundled app-domains.json (highest priority, never overwritten)
  2. blackmatrix7/ios_rule_script per-app domain rules
  3. v2fly/domain-list-community service domain lists (fallback only)

The output keeps the same schema consumed by url_summary.uc / collector.uc:
  {"version": "3", "apps": {"App": {"cat": "分类", "domains": ["example.com"]}}}

Rules that are already covered by a shorter accepted suffix are pruned so the
router receives a compact suffix database with deterministic lookup priority.
"""
from __future__ import annotations

import argparse
import concurrent.futures
import datetime as dt
import json
import re
import sys
import time
import urllib.error
import urllib.request
from collections import OrderedDict
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
DEFAULT_BASE = ROOT / 'packages/maofan-glass-data/root/usr/share/maofan/app-domains.json'
DEFAULT_OUTPUT = ROOT / 'packages/maofan-glass-data/app-domains.extended.json'

BLACKMATRIX_RAW = 'https://raw.githubusercontent.com/blackmatrix7/ios_rule_script/master/rule/Clash'
BLACKMATRIX_CDN = 'https://cdn.jsdelivr.net/gh/blackmatrix7/ios_rule_script@master/rule/Clash'
V2FLY_RAW = 'https://raw.githubusercontent.com/v2fly/domain-list-community/master/data'
V2FLY_CDN = 'https://cdn.jsdelivr.net/gh/v2fly/domain-list-community@master/data'

# Specific apps first; broad parent/service buckets last.
BLACKMATRIX_APPS = [
	('DouYin', '抖音', '短视频'),
	('KuaiShou', '快手', '短视频'),
	('BiliBili', '哔哩哔哩', '视频'),
	('BiliBiliIntl', '哔哩哔哩', '视频'),
	('TencentVideo', '腾讯视频', '视频'),
	('iQIYI', '爱奇艺', '视频'),
	('Youku', '优酷', '视频'),
	('HunanTV', '芒果TV', '视频'),
	('AcFun', 'AcFun', '视频'),
	('CCTV', '央视', '视频'),
	('Migu', '咪咕', '视频'),
	('DouYu', '斗鱼', '直播'),
	('HuYa', '虎牙', '直播'),
	('WeChat', '微信', '社交'),
	('AliPay', '支付宝', '金融'),
	('JingDong', '京东', '购物'),
	('Pinduoduo', '拼多多', '购物'),
	('MeiTuan', '美团', '生活'),
	('Eleme', '饿了么', '生活'),
	('VipShop', '唯品会', '购物'),
	('XianYu', '闲鱼', '购物'),
	('XiaoHongShu', '小红书', '社交'),
	('Weibo', '微博', '社交'),
	('Sina', '新浪', '门户'),
	('Sohu', '搜狐', '门户'),
	('DouBan', '豆瓣', '社交'),
	('BaiDuTieBa', '百度贴吧', '社交'),
	('Hupu', '虎扑', '社交'),
	('Zhihu', '知乎', '社交'),
	('GaoDe', '高德地图', '地图'),
	('NetEaseMusic', '网易云音乐', '音乐'),
	('KugouKuwo', '酷狗/酷我', '音乐'),
	('DiDi', '滴滴出行', '出行'),
	('XieCheng', '携程旅行', '出行'),
	('TongCheng', '同程旅行', '出行'),
	('12306', '铁路12306', '出行'),
	('SFExpress', '顺丰', '生活'),
	('CaiNiao', '菜鸟', '生活'),
	('KuaiDi100', '快递100', '生活'),
	('HeMa', '盒马', '生活'),
	('DingTalk', '钉钉', '办公'),
	('Kingsoft', 'WPS', '办公'),
	('Teams', 'Microsoft Teams', '办公'),
	('Notion', 'Notion', '办公'),
	('Xunlei', '迅雷', '下载'),
	('PikPak', 'PikPak', '云盘'),
	('115', '115网盘', '云盘'),
	('Apple', 'Apple', '工具'),
	('iCloud', 'Apple', '工具'),
	('AppleID', 'Apple', '工具'),
	('FindMy', 'Apple', '工具'),
	('AppStore', 'Apple', '工具'),
	('Microsoft', '微软', '工具'),
	('Google', '谷歌', '搜索'),
	('YouTube', 'YouTube', '视频'),
	('YouTubeMusic', 'YouTube', '音乐'),
	('GitHub', 'GitHub', '工具'),
	('GitLab', 'GitLab', '开发'),
	('Gitee', 'Gitee', '开发'),
	('Docker', 'Docker', '开发'),
	('Telegram', 'Telegram', '社交'),
	('WhatsApp', 'WhatsApp', '社交'),
	('Twitter', 'X', '社交'),
	('Netflix', 'Netflix', '视频'),
	('Disney', 'Disney+', '视频'),
	('TikTok', 'TikTok', '短视频'),
	('Spotify', 'Spotify', '音乐'),
	('Steam', 'Steam', '游戏'),
	('Epic', 'Epic Games', '游戏'),
	('PlayStation', 'PlayStation', '游戏'),
	('Nintendo', 'Nintendo', '游戏'),
	('HoYoverse', '米哈游', '游戏'),
	('Anthropic', 'Claude', 'AI'),
	('Claude', 'Claude', 'AI'),
	('OpenAI', 'ChatGPT', 'AI'),
	('Gemini', 'Gemini', 'AI'),
	('XiaoMi', '小米', '工具'),
	('Huawei', '华为', '工具'),
	('OPPO', 'OPPO', '工具'),
	('Vivo', 'vivo', '工具'),
	('Samsung', '三星', '工具'),
	('OnePlus', '一加', '工具'),
	('MeiZu', '魅族', '工具'),
	('Lenovo', '联想', '工具'),
	('Dell', '戴尔', '工具'),
	('HP', '惠普', '工具'),
	('JinJiangWenXue', '晋江文学城', '阅读'),
	('ZhangYue', '掌阅', '阅读'),
	('Dedao', '得到', '阅读'),
	('Himalaya', '喜马拉雅', '音乐'),
	('Suning', '苏宁易购', '购物'),
	('DangDang', '当当', '购物'),
	('Mogujie', '蘑菇街', '购物'),
	('SMZDM', '什么值得买', '购物'),
	('36kr', '36氪', '门户'),
	('ifanr', '爱范儿', '门户'),
	('CMB', '招商银行', '金融'),
	('ICBC', '工商银行', '金融'),
	('CCB', '建设银行', '金融'),
	('BOC', '中国银行', '金融'),
	('BCOM', '交通银行', '金融'),
	('PSBC', '邮储银行', '金融'),
	('UnionPay', '云闪付', '金融'),
	('XueQiu', '雪球', '金融'),
	('EastMoney', '东方财富', '金融'),
	('Keep', 'Keep', '健康'),
	('MeiTu', '美图秀秀', '工具'),
	('Tencent', '腾讯', '互联网'),
	('Alibaba', '阿里巴巴', '互联网'),
	('ByteDance', '字节跳动', '互联网'),
	('Baidu', '百度', '搜索'),
	('NetEase', '网易', '门户'),
]

V2FLY_FILES = [
	('tencent', '腾讯', '互联网'),
	('tencent-games', '腾讯游戏', '游戏'),
	('alibaba', '阿里巴巴', '互联网'),
	('alibabacloud', '阿里云', '工具'),
	('jd', '京东', '购物'),
	('pinduoduo', '拼多多', '购物'),
	('kuaishou', '快手', '短视频'),
	('bytedance', '字节跳动', '互联网'),
	('bilibili', '哔哩哔哩', '视频'),
	('bilibili2', '哔哩哔哩', '视频'),
	('bilibili-game', '哔哩哔哩', '游戏'),
	('iqiyi', '爱奇艺', '视频'),
	('youku', '优酷', '视频'),
	('netease', '网易', '门户'),
	('kugou', '酷狗音乐', '音乐'),
	('kuwo', '酷我音乐', '音乐'),
	('douyu', '斗鱼', '直播'),
	('huya', '虎牙', '直播'),
	('zhihu', '知乎', '社交'),
	('xiaohongshu', '小红书', '社交'),
	('meituan', '美团', '生活'),
	('eleme', '饿了么', '生活'),
	('didi', '滴滴出行', '出行'),
	('ctrip', '携程旅行', '出行'),
	('tongcheng', '同程旅行', '出行'),
	('58tongcheng', '58同城', '生活'),
	('baidu', '百度', '搜索'),
	('amap', '高德地图', '地图'),
	('dingtalk', '钉钉', '办公'),
	('feishu', '飞书', '办公'),
	('lark', '飞书', '办公'),
	('wps', 'WPS', '办公'),
	('xunlei', '迅雷', '下载'),
	('icloud', 'Apple', '工具'),
	('apple', 'Apple', '工具'),
	('microsoft', '微软', '工具'),
	('google', '谷歌', '搜索'),
	('github', 'GitHub', '工具'),
	('telegram', 'Telegram', '社交'),
	('whatsapp', 'WhatsApp', '社交'),
	('twitter', 'X', '社交'),
	('netflix', 'Netflix', '视频'),
	('disney', 'Disney+', '视频'),
	('tiktok', 'TikTok', '短视频'),
	('spotify', 'Spotify', '音乐'),
	('steam', 'Steam', '游戏'),
	('epicgames', 'Epic Games', '游戏'),
	('playstation', 'PlayStation', '游戏'),
	('nintendo', 'Nintendo', '游戏'),
	('hoyoverse', '米哈游', '游戏'),
	('mihoyo-cn', '米哈游', '游戏'),
	('xiaomi', '小米', '工具'),
	('huawei', '华为', '工具'),
	('honor', '荣耀', '工具'),
	('oppo', 'OPPO', '工具'),
	('vivo', 'vivo', '工具'),
	('samsung', '三星', '工具'),
	('lenovo', '联想', '工具'),
	('dell', '戴尔', '工具'),
	('cainiao', '菜鸟', '生活'),
	('sf-express', '顺丰', '生活'),
	('openai', 'ChatGPT', 'AI'),
	('google-gemini', 'Gemini', 'AI'),
	('anthropic', 'Claude', 'AI'),
	('deepseek', 'DeepSeek', 'AI'),
	('acfun', 'AcFun', '视频'),
	('douban', '豆瓣', '社交'),
	('sina', '新浪', '门户'),
	('sohu', '搜狐', '门户'),
]

DOMAIN_RE = re.compile(r'^(?=.{4,253}$)(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z][a-z0-9-]{1,62}$')
BM_SUFFIX_RE = re.compile(r'^(?:\+\.|\.)([a-z0-9][a-z0-9._-]*)$', re.I)
BM_RULE_RE = re.compile(r'^DOMAIN(?:-SUFFIX)?,([a-z0-9][a-z0-9._-]*)', re.I)
BM_BARE_RE = re.compile(r'^([a-z0-9][a-z0-9._-]*\.[a-z][a-z0-9-]+)$', re.I)
V2_DOMAIN_RE = re.compile(r'^(?:domain|full):([^\s#]+)', re.I)


def log(msg: str) -> None:
	print(msg, flush=True)


def fetch(url: str, timeout: float = 20.0, retries: int = 2) -> str | None:
	for attempt in range(retries + 1):
		req = urllib.request.Request(url, headers={'User-Agent': 'MozillaFan-AppKB/1.2'})
		try:
			with urllib.request.urlopen(req, timeout=timeout) as resp:
				if resp.status != 200:
					return None
				return resp.read().decode('utf-8', 'replace')
		except urllib.error.HTTPError as e:
			if e.code == 404:
				return None
			if attempt == retries:
				return None
		except Exception:
			if attempt == retries:
				return None
		time.sleep(0.4 * (attempt + 1))
	return None


def fetch_with_mirror(primary: str, mirror: str) -> str | None:
	txt = fetch(primary)
	if txt is None:
		txt = fetch(mirror)
	return txt


def clean_domain(raw: str) -> str | None:
	d = raw.strip().lower().lstrip('.+').strip()
	if d.startswith('-.') or '*' in d or '/' in d or ' ' in d:
		return None
	if d.endswith('.'):
		d = d[:-1]
	if not d or len(d) > 253 or DOMAIN_RE.match(d) is None:
		return None
	return d


def parse_blackmatrix(txt: str) -> set[str]:
	out: set[str] = set()
	for line in txt.splitlines():
		line = line.strip()
		if not line or line.startswith('#'):
			continue
		if line.startswith('- '):
			line = line[2:].strip()
		if not line or line in ('payload:', 'rules:'):
			continue
		line = line.strip("'\"")
		m = BM_RULE_RE.match(line)
		if not m:
			m = BM_SUFFIX_RE.match(line)
		if not m and BM_BARE_RE.match(line):
			m = BM_BARE_RE.match(line)
		if not m:
			continue
		d = clean_domain(m.group(1))
		if d:
			out.add(d)
	return out


def parse_v2fly(txt: str) -> set[str]:
	out: set[str] = set()
	for line in txt.splitlines():
		line = line.strip()
		if not line or line.startswith('#'):
			continue
		if line.startswith('include:') or line.startswith('regexp:') or line.startswith('keyword:'):
			continue
		m = V2_DOMAIN_RE.match(line)
		if m:
			d = clean_domain(m.group(1))
		elif ' ' not in line and ':' not in line and BM_BARE_RE.match(line):
			# v2fly data files also accept bare suffix domains.
			d = clean_domain(line)
		else:
			d = None
		if d:
			out.add(d)
	return out


def fetch_blackmatrix(name: str) -> tuple[str, set[str]]:
	# Prefer the domain-only export; fall back to the Clash rule YAML.
	txt = fetch_with_mirror(
		f'{BLACKMATRIX_RAW}/{name}/{name}_Domain.txt',
		f'{BLACKMATRIX_CDN}/{name}/{name}_Domain.txt',
	)
	if txt:
		return name, parse_blackmatrix(txt)
	txt = fetch_with_mirror(
		f'{BLACKMATRIX_RAW}/{name}/{name}.yaml',
		f'{BLACKMATRIX_CDN}/{name}/{name}.yaml',
	)
	if txt:
		return name, parse_blackmatrix(txt)
	return name, set()


def fetch_v2fly(name: str) -> tuple[str, set[str]]:
	txt = fetch_with_mirror(f'{V2FLY_RAW}/{name}', f'{V2FLY_CDN}/{name}')
	if not txt:
		return name, set()
	return name, parse_v2fly(txt)


def domain_suffixes(domain: str):
	parts = domain.split('.')
	for i in range(len(parts)):
		yield '.'.join(parts[i:])


def covered(domain: str, suffix_set: set[str]) -> bool:
	for s in domain_suffixes(domain):
		if s in suffix_set:
			return True
	return False


def merge_source(apps: OrderedDict, suffix_set: set[str], app_name: str, cat: str, domains: set[str]) -> int:
	if app_name not in apps:
		apps[app_name] = {'cat': cat, 'domains': []}
	elif not apps[app_name].get('cat') and cat:
		apps[app_name]['cat'] = cat
	added = 0
	# Short parents first so their more specific child suffixes are pruned.
	for d in sorted(domains, key=lambda x: (x.count('.'), len(x), x)):
		if not d or covered(d, suffix_set):
			continue
		apps[app_name]['domains'].append(d)
		suffix_set.add(d)
		added += 1
	return added


def main() -> int:
	ap = argparse.ArgumentParser()
	ap.add_argument('--base', type=Path, default=DEFAULT_BASE)
	ap.add_argument('--output', type=Path, default=DEFAULT_OUTPUT)
	ap.add_argument('--no-network', action='store_true', help='only rebuild from the curated base')
	ap.add_argument('--workers', type=int, default=8)
	args = ap.parse_args()

	base = json.loads(args.base.read_text(encoding='utf-8'))
	apps: OrderedDict[str, dict] = OrderedDict()
	suffix_set: set[str] = set()
	for app, v in (base.get('apps') or {}).items():
		if not isinstance(v, dict) or not isinstance(v.get('domains'), list):
			continue
		doms = []
		for raw in v['domains']:
			d = clean_domain(str(raw))
			if d and d not in doms:
				doms.append(d)
		apps[app] = {'cat': v.get('cat') or '', 'domains': doms}
		suffix_set.update(doms)

	base_domains = len(suffix_set)
	stats = {'blackmatrix7': 0, 'v2fly': 0, 'missed': []}
	if not args.no_network:
		log(f'Fetching {len(BLACKMATRIX_APPS)} blackmatrix7 app lists...')
		with concurrent.futures.ThreadPoolExecutor(max_workers=max(1, args.workers)) as pool:
			results = list(pool.map(fetch_blackmatrix, [x[0] for x in BLACKMATRIX_APPS]))
		raw = dict(results)
		for name, app_name, cat in BLACKMATRIX_APPS:
			domains = raw.get(name) or set()
			if not domains:
				stats['missed'].append('bm:' + name)
				continue
			stats['blackmatrix7'] += merge_source(apps, suffix_set, app_name, cat, domains)

		log(f'Fetching {len(V2FLY_FILES)} v2fly fallback lists...')
		with concurrent.futures.ThreadPoolExecutor(max_workers=max(1, args.workers)) as pool:
			results = list(pool.map(fetch_v2fly, [x[0] for x in V2FLY_FILES]))
		raw = dict(results)
		for name, app_name, cat in V2FLY_FILES:
			domains = raw.get(name) or set()
			if not domains:
				stats['missed'].append('v2:' + name)
				continue
			stats['v2fly'] += merge_source(apps, suffix_set, app_name, cat, domains)

	# Drop empty apps but keep curated order stable.
	apps = OrderedDict((k, v) for k, v in apps.items() if v.get('domains'))
	out_domains = sum(len(v['domains']) for v in apps.values())
	out = {
		'version': '3',
		'updated': dt.date.today().isoformat(),
		'sources': ['curated', 'blackmatrix7/ios_rule_script', 'v2fly/domain-list-community'],
		'stats': {
			'apps': len(apps),
			'domains': out_domains,
			'curated_domains': base_domains,
			'added_blackmatrix7': stats['blackmatrix7'],
			'added_v2fly': stats['v2fly'],
		},
		'apps': apps,
	}
	args.output.parent.mkdir(parents=True, exist_ok=True)
	tmp = args.output.with_suffix(args.output.suffix + '.tmp')
	tmp.write_text(json.dumps(out, ensure_ascii=False, separators=(',', ':')), encoding='utf-8')
	tmp.replace(args.output)
	log(f'Wrote {args.output} ({args.output.stat().st_size} bytes): {len(apps)} apps, {out_domains} suffixes '
	    f'(curated {base_domains}, +blackmatrix7 {stats["blackmatrix7"]}, +v2fly {stats["v2fly"]})')
	if stats['missed']:
		log('Skipped unavailable lists: ' + ', '.join(stats['missed']))
	return 0


if __name__ == '__main__':
	sys.exit(main())
