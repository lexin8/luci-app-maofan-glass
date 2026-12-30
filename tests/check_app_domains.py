#!/usr/bin/env python3
"""Validate the curated and extended app-domain databases."""
from __future__ import annotations

import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
BASE = ROOT / 'packages/maofan-glass-data/root/usr/share/maofan/app-domains.json'
EXT = ROOT / 'packages/maofan-glass-data/app-domains.extended.json'
DOMAIN_RE = re.compile(r'^(?=.{4,253}$)(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z][a-z0-9-]{1,62}$')


def load(path: Path):
	assert path.is_file(), f'missing {path}'
	data = json.loads(path.read_text(encoding='utf-8'))
	assert isinstance(data.get('apps'), dict) and data['apps'], f'{path}: no apps'
	return data


def main() -> int:
	base = load(BASE)
	ext = load(EXT)
	base_apps = base['apps']
	ext_apps = ext['apps']
	assert ext.get('version') in ('2', '3'), 'unexpected extended version'
	total_domains = 0
	for app, v in ext_apps.items():
		assert isinstance(v, dict) and isinstance(v.get('domains'), list), f'bad app entry: {app}'
		assert v['domains'], f'empty domains: {app}'
		seen = set()
		for d in v['domains']:
			assert isinstance(d, str) and d == d.lower().strip(), f'{app}: non-normalized domain {d!r}'
			assert DOMAIN_RE.match(d), f'{app}: invalid domain {d!r}'
			assert d not in seen, f'{app}: duplicate domain {d}'
			seen.add(d)
		total_domains += len(v['domains'])

	# Curated rules must be preserved under their original apps.
	for app, v in base_apps.items():
		got = set(ext_apps.get(app, {}).get('domains', []))
		for d in v.get('domains', []):
			assert d in got, f'curated rule lost: {app} / {d}'

	assert total_domains > 1000, 'extended database unexpectedly small'
	print(f'OK: curated {len(base_apps)} apps / extended {len(ext_apps)} apps, {total_domains} suffixes')
	return 0


if __name__ == '__main__':
	try:
		sys.exit(main())
	except AssertionError as e:
		print('FAIL:', e, file=sys.stderr)
		sys.exit(1)
