'use strict';
import * as fs from 'fs';

const DIR = '/www/luci-static/maofan/dashboard-bg';
const FILE = DIR + '/dashboard-bg.jpg';
const TMP = DIR + '/dashboard-bg.tmp';
const MAX_B64 = 2400000;
const MAX_RAW = 1800000;

function reply(obj) {
	print(sprintf('%J\n', obj));
	exit(0);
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

let raw = '';
try {
	raw = read_stdin_all(MAX_B64 + 65536);
} catch (e) {}

let req = null;
try {
	req = length(trim(raw)) ? json(raw) : {};
} catch (e) {
	reply({ ok: false, error: '请求格式无效' });
}
if (type(req) != 'object')
	reply({ ok: false, error: '请求参数无效' });

let action = lc(trim('' + (req.action ?? 'upload')));
if (action == 'reset') {
	try { fs.unlink(FILE); } catch (e) {}
	reply({ ok: true, reset: true });
}
if (action != 'upload')
	reply({ ok: false, error: '未知操作' });

let data = req.data;
if (type(data) != 'string' || !length(data))
	reply({ ok: false, error: '没有收到图片数据' });
if (length(data) > MAX_B64)
	reply({ ok: false, error: '图片过大，请压缩后重试（上限约 1.5 MB）' });

let marker = ';base64,';
let pos = index(data, marker);
if (pos < 0 || substr(data, 0, 5) != 'data:')
	reply({ ok: false, error: '图片数据格式不正确' });

let meta = substr(data, 5, pos - 5);
if (!match(meta, /^image\/(jpeg|jpg)$/i))
	reply({ ok: false, error: '仅支持 JPEG 背景图，请重新选择图片' });

let b64 = substr(data, pos + length(marker));
b64 = replace(b64, /[ \t\r\n]+/g, '');
if (!length(b64) || !match(b64, /^[A-Za-z0-9+\/]+={0,2}$/))
	reply({ ok: false, error: '图片编码无效' });

let bin = null;
try {
	bin = b64dec(b64);
} catch (e) {}
if (type(bin) != 'string' || !length(bin))
	reply({ ok: false, error: '图片解码失败' });
if (length(bin) > MAX_RAW)
	reply({ ok: false, error: '图片过大，请压缩后重试（上限约 1.5 MB）' });

let b0 = ord(bin, 0);
let b1 = ord(bin, 1);
if (b0 != 0xFF || b1 != 0xD8)
	reply({ ok: false, error: '图片内容不是有效的 JPEG 文件' });

if (!fs.access(DIR)) {
	try { fs.mkdir(DIR, 0o755); } catch (e) {}
}
if (!fs.access(DIR))
	reply({ ok: false, error: '无法创建背景图目录，请检查文件系统权限' });

try { fs.unlink(TMP); } catch (e) {}
if (!fs.writefile(TMP, bin))
	reply({ ok: false, error: '写入背景图片失败，请检查存储空间' });

if (!fs.rename(TMP, FILE)) {
	try { fs.unlink(TMP); } catch (e) {}
	reply({ ok: false, error: '替换背景图片失败' });
}

let ver = 0;
try {
	let st = fs.stat(FILE);
	if (st && st.mtime != null)
		ver = st.mtime;
} catch (e) {}
if (!ver)
	ver = time();

reply({
	ok: true,
	url: '/luci-static/maofan/dashboard-bg/dashboard-bg.jpg',
	version: ver,
	size: length(bin)
});