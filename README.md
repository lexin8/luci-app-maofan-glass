# MaoFan Glass

面向 **OpenWrt / ImmortalWrt / iStoreOS（23.05 / 24.10 / 25.12+ ucode LuCI）** 的现代极简主题与家庭网络仪表盘。

- **浅色模式**：干净的白色界面、原生卡片阴影与分段按钮。
- **深色模式**：Starmoon 风格本地 Canvas 动态流光背景、半透明深色卡片、渐变高亮与轻量交互细节。
- 深浅色可独立切换，也可跟随系统自动变化；手机端与 1K / 2K / 4K 分辨率自适应。

**在线预览**：[打开仪表盘预览](https://lexin8.github.io/luci-theme-maofan-glass/preview.html)

**登录页预览（手机可用）**：[打开登录页预览](https://lexin8.github.io/luci-theme-maofan-glass/login-preview.html)（底部可切换台灯登录 / 液态玻璃登录）

单文件离线预览：[docs/preview.html](docs/preview.html)（下载后用浏览器直接打开）。

> 欢迎在 [Issues](https://github.com/lexin8/luci-theme-maofan-glass/issues) 提建议：使用问题、界面美化、功能想法都欢迎，也欢迎直接提交 Pull Request。

---

## 界面预览

### 深色模式 · 动态流光仪表盘

![MaoFan Glass 深色仪表盘](docs/images/glass-dashboard-dark.jpg)

### 浅色模式 · 干净白色外观

![MaoFan Glass 浅色仪表盘](docs/images/glass-dashboard-light.jpg)

### 主题设置 · 自定义登录后仪表盘背景

![MaoFan Glass 主题设置](docs/images/glass-theme-settings.jpg)

### 登录页面 · 默认台灯登录

默认使用台灯登录页（GHN UI 风格星空房间灯效）：拉一下灯绳或按 `L` 开灯后才能输入并登录，灯罩表情跟随鼠标、密码聚焦注视、自动眨眼；登录失败时会自动开灯、播放摇灯并显示错误提示。

![MaoFan Glass 台灯登录页 · 拉灯开灯动态演示](docs/images/login-lamp-demo.gif)

静态截图：

![MaoFan Glass 台灯登录页](docs/images/login-lamp.jpg)

在线切换预览：[打开登录页预览（台灯 / 液态玻璃）](https://lexin8.github.io/luci-theme-maofan-glass/login-preview.html)

手机端自动切换为竖排布局，灯绳支持触控拖动或点击开灯：

<img src="docs/images/login-lamp-mobile.jpg" alt="MaoFan Glass 台灯登录页 · 手机端" width="320">

> 台灯登录因光影交互相融，不支持替换壁纸；在「主题设置 → 登录页面风格」切换为**液态玻璃登录**后，可选择必应每日 4K UHD 风景（默认）、指定 4K 壁纸直链、本地目录轮播或内置渐变。

### 实时流量弹窗（实时 / 今日 / 7 天）

![MaoFan Glass 实时流量弹窗](docs/images/glass-traffic-modal.jpg)

### 手机端自适应

<p align="center">
  <img src="docs/images/glass-mobile.jpg" alt="MaoFan Glass 手机端自适应" width="300">
</p>

### 新增功能 · 行为管理 / 网络测速 / 终端限速

| 行为管理 | 网络测速 | 终端详情限速 |
| --- | --- | --- |
| ![行为管理](docs/images/glass-feature-behavior.jpg) | ![网络测速](docs/images/glass-feature-speedtest.jpg) | ![终端详情限速](docs/images/glass-feature-device-limit.jpg) |

### 客户端列表 · 品牌图标识别与限速列

| 客户端品牌与限速列 | 终端详情与设备图标库 |
| --- | --- |
| ![客户端品牌与限速列](docs/images/glass-feature-clients.jpg) | ![终端详情与设备图标库](docs/images/glass-feature-icons.jpg) |

### 客户端列表 · VLAN / VPN 隧道客户端与离线设备清理

| VLAN 与 VPN 隧道客户端 | 删除离线设备（可单台 / 全部） |
| --- | --- |
| ![VLAN 与 VPN 隧道客户端](docs/images/glass-feature-vpn-clients.jpg) | ![删除离线设备](docs/images/glass-feature-offline-confirm.jpg) |

<p align="center">
  <img src="docs/images/glass-mobile-offline.jpg" alt="手机端离线设备清理" width="300">
</p>

### 主题设置 · 自定义「常用入口」

![自定义常用入口](docs/images/glass-feature-quick-settings.jpg)

---

## 核心特性

- **双外观**：清爽浅色与 Starmoon 动态流光深色，一键切换 / 跟随系统，适配手机与 1K–4K 屏幕。
- **仪表盘概览**：App 时长环形图、实时应用、上网信息三卡布局，一屏掌握流量、连接、在线时长、NAT 与公网延迟。
- **客户端识别**：自动匹配品牌、型号、系统与设备类型，显示彩色品牌图标与标签；内置 6000+ 手机型号代码对照，可将 `NOH-AN00` 等代码转换为市场型号名称；支持 28 种设备图标手动切换。
- **实时应用**：零依赖抓包解析 HTTP Host / TLS SNI，自动匹配应用名称与分类，保留「今日 / 7 天」统计。
- **客户端管理**：即时搜索、终端详情、上传 / 下载限速、自定义名称与接入方式、离线设备清理，并识别 VLAN 与 WireGuard / OpenVPN / Tailscale 隧道客户端。
- **上网与网络工具**：WAN 重拨、外网延迟检测与告警、NAT 类型检测、图形化测速与定时任务。
- **行为管理**：按需开启 DNS 访问记录与域名拦截，覆盖 TLS / QUIC 等加密连接。
- **常用入口**：右侧卡片悬停展开菜单，支持搜索并自定义最多 12 项常用 LuCI 入口。
- **登录页与背景**：台灯登录 / 液态玻璃登录双风格，液态玻璃支持必应 4K 壁纸、自定义图片与本地轮播；仪表盘背景可上传自定义图片。
- **重要提醒**：自动汇总过热、异常重启、WAN 重拨、外网延迟过高、异常登录等关键日志。
- **轻量低开销**：纯 ucode 后台采集，实时数据驻留内存，每日统计低频落盘。

---

## 一键安装 / 升级（推荐）

在路由器 SSH 中执行一行命令，自动检测本仓库最新 Release、校验 SHA256、补齐缺失依赖并安装主题、数据包与所需组件：

```sh
sh -c "$(curl -fsSL https://raw.githubusercontent.com/lexin8/luci-theme-maofan-glass/main/install.sh || wget -qO- https://raw.githubusercontent.com/lexin8/luci-theme-maofan-glass/main/install.sh)"
```

> 安装包由本仓库 GitHub Releases 提供。若需要重新生成发布产物，可触发仓库 Actions 中的 `Build & Release MaoFan Glass` 工作流。

### 常用参数

```sh
# 仅安装/升级，不自动切换当前主题
curl -fsSL https://raw.githubusercontent.com/lexin8/luci-theme-maofan-glass/main/install.sh | sh -s -- --no-enable

# 安装指定版本
curl -fsSL https://raw.githubusercontent.com/lexin8/luci-theme-maofan-glass/main/install.sh | sh -s -- --version 2.7.0

# 指定自定义 GitHub 镜像前缀（可选，默认优先走 gh-proxy.com 镜像，失败自动回退 GitHub 直连）
MIRROR="https://your-mirror.example.com/" sh -c "$(curl -fsSL https://raw.githubusercontent.com/lexin8/luci-theme-maofan-glass/main/install.sh)"

# 一键安全卸载（自动切回 Argon / Bootstrap，不改动任何网络配置）
curl -fsSL https://raw.githubusercontent.com/lexin8/luci-theme-maofan-glass/main/install.sh | sh -s -- --uninstall
```

---

## 系统兼容性

| 固件 / 版本 | 包管理器 | 兼容状态 | 说明 |
| --- | :---: | :---: | --- |
| **OpenWrt 24.10** | `opkg` | 完全支持 | 推荐版本，原生 `opkg` 安装 |
| **ImmortalWrt 24.10 / SNAPSHOT** | `opkg` | 完全支持 | 实机验证环境 |
| **OpenWrt / ImmortalWrt 23.05** | `opkg` | 支持 | 需 ucode LuCI |
| **OpenWrt 25.12+ / Main** | `apk` | 兼容支持 | 一键脚本自动启用 `apk` 兼容安装与清单管理 |
| **iStoreOS（基于 23.05 / 24.10）** | `opkg` | 支持 | 保留 iStore 侧栏入口与原生菜单 |
| OpenWrt 21.02 / 22.03 / 旧版 Lua LEDE | `opkg` | 不支持 | 仅支持 ucode 模板引擎的现代 LuCI |

---

## 手动安装与源码编译

### 手动下载 `.ipk` 安装

从 [Releases](https://github.com/lexin8/luci-theme-maofan-glass/releases) 下载最新版本的两个架构无关安装包并上传至路由器 `/tmp/`：

```sh
opkg install /tmp/maofan-glass-data_*.ipk /tmp/luci-theme-maofan-glass_*.ipk
uci set luci.main.mediaurlbase='/luci-static/maofan'
uci commit luci
```

> **升级提醒**：请直接执行 `opkg install` 升级，**不要**对 `luci-theme-maofan-glass` 使用 `--force-reinstall`（会触发卸装脚本将默认主题重置回 Bootstrap）。

### 集成到固件源码编译

将本仓库 `packages/` 下的目录复制到 OpenWrt 源码树的 `package/maofan/`，在 `make menuconfig` 中勾选：

```text
CONFIG_PACKAGE_maofan-glass-data=y
CONFIG_PACKAGE_maofan-glass-stun=y
CONFIG_PACKAGE_luci-theme-maofan-glass=y
CONFIG_PACKAGE_nlbwmon=y
```

### 本地打包与测试

```sh
python3 scripts/build-ipk.py
python3 scripts/check-js.py
node --test tests/core.test.mjs
python3 tests/check_packages.py
```

---

## 行为管理、终端限速、外网延迟与测速依赖说明

行为管理、终端限速、外网延迟和网络测速都不需要自行编译额外组件，功能由仓库内的纯 ucode 脚本直接调用系统组件实现；Actions 云编译只负责打包 ipk 与交叉编译用于 WAN 探测的 `maofan-stun`。`maofan-glass-data` 已声明 `curl`、`ca-bundle`、`nftables` 等依赖；一键安装脚本和页内在线升级会在 **opkg / apk / 解包模式** 下自动检测并补齐缺失的 `curl`、`ca-bundle`、`nftables`、`ping`（`iputils-ping`），全新固件无需手动找插件。

| 功能 | 系统依赖 | 说明 |
| --- | --- | --- |
| 行为管理 · DNS 拦截与访问记录 | `dnsmasq`、`uci` | 写入 `/etc/dnsmasq.d/maofan/behavior.conf`；开启后自动开启 dnsmasq 查询日志并读取 `/tmp/dnsmasq.log`，无需额外编译 |
| 行为管理 · nftables 拦截 | `nft`（`firewall4` / `nftables`）+ 支持 `nftset` 的 `dnsmasq` | 将命中域名解析出的 IPv4/IPv6 写入 `inet maofan_behavior` 集合，并在 forward 链按目标 IP 丢弃，覆盖 TLS / QUIC / MMTLS 等连接；OpenWrt 23.05 / 24.10 默认 `firewall4` 已自带 nftables。`dnsmasq` 不支持 `nftset` 时会自动降级为仅 DNS 拦截；需要完整能力时使用 `dnsmasq-full`（与自带 `dnsmasq` 冲突，会替换）：`opkg update && opkg remove dnsmasq && opkg install dnsmasq-full`，或在固件 `menuconfig` 中选择 `dnsmasq-full` |
| 终端限速 | `nft`（`nftables` / `firewall4`） | 生成 `inet maofan_limit` 表，按设备 IPv4 对上传 / 下载流量限速；`maofan-glass-data` 已声明 `+nftables` 依赖，安装脚本与在线升级也会自动补齐用户态 `nft`。如果精简固件内核未启用 nftables（缺少 `kmod-nft-core` 等底层模块），需要换用带 `firewall4` 的固件或重新编译固件内核 |
| 实时应用 · 实时抓包 | 无（静态二进制 `maofan-url-tap`） | 用户态 AF_PACKET 抓包解析 HTTP Host / TLS SNI，由 procd 服务 `maofan-url-tap` 拉起，输出 `/tmp/maofan-url-tap.json`；不依赖内核模块、OAF 或代理程序 |
| 外网延迟 | `curl`（缺失时回退 `ping`） | 通过 HTTPS 请求探测配置的外网域名，返回耗时；兼容 OpenClash 等 Fake-IP / 代理环境（这类环境下域名解析到 198.18.x.x，ICMP Ping 会失败）。无 `curl` 时自动回退 `/bin/ping` 或 BusyBox Ping |
| 网络测速 | `curl` + `ca-bundle`（缺失时回退 `wget` / `uclient-fetch`） | 默认绑定默认 WAN 口直连国内测速源（阿里云镜像下载 / 腾讯云镜像上传，不经过 OpenClash 等代理），延迟测试使用 `223.5.5.5`；全新 OpenWrt 25.12（apk）固件解包安装不会自动处理 ipk 依赖，安装脚本与在线升级会自动补齐 `ca-bundle` 与 `curl`。若 `curl` 仍不可用，自动回退 `wget` / `uclient-fetch` 仅测试下载速率并在结果中标注 |

> 固件升级后若外网延迟或测速仍不可用，可 SSH 执行 `apk add ca-bundle curl`（OpenWrt 24.10 及以下使用 `opkg update && opkg install ca-bundle curl`），并用 `ubus call maofan latency_probe '{"force":true}'`、`ubus call maofan speedtest_get` 检查返回结果；在线升级若提示 GitHub API 限流，新版已改为读取 releases/latest 跳转，不依赖 API 配额。若返回权限错误，退出 LuCI 重新登录。

---

## 可选配置（`/etc/config/maofan`）

```uci
config main 'main'
	option brand_title ''                                       # 留空自动读取固件名，可自定义如 'MaoWrt'
	option nav_layout 'side'                                    # 导航栏位置：side（左侧边栏） / top（顶部导航栏）
	option temp_layout 'grid'                                   # 温度显示方式：grid（双列并排） / stack（纵向对齐）
	option stun_host 'stun6.gou.fan'                            # STUN 检测服务器
	option stun_port '3478'
	option wan 'auto'                                           # 上联接口：auto（自动识别单/多 WAN，旁路由无 WAN 时自动回退到 lan）、单接口名或逗号列表如 'wan1,wan2'
	option wifi_query 'auto'                                    # 无线信息查询方式：auto（遇到 Wi-Fi 7 mld-* 自动切 CLI） / ubus / cli
	option collector '1'                                        # 启用后台内存采集器
	option auto_nat '1'                                         # 启动/断线重连/换 IP/每 12 小时自动测 NAT
	option interval '3'                                         # 采样间隔（秒）
	option history_minutes '15'                                 # 实时曲线缓存时长（分钟）
	option login_style 'lamp'                                   # 登录页风格：lamp（默认台灯登录，不支持替换壁纸） / glass（液态玻璃登录，支持 4K 壁纸）
	option wallpaper_mode 'bing'                                # 仅液态玻璃登录生效：bing（默认必应每日 4K UHD） / custom / local / gradient
	option wallpaper_url ''                                     # wallpaper_mode='custom' 时的 4K 壁纸图片直链（http/https）
	option dashboard_bg_mode 'default'                          # 登录后仪表盘背景：default（浅色原白 / 深色动态流光背景） / custom（主题设置上传的自定义图片）
	option update_check '1'                                     # 浏览器端 24h 更新检查（设为 0 关闭）
	option update_url 'https://api.github.com/repos/lexin8/luci-theme-maofan-glass/releases/latest'
```

- **登录页风格与壁纸**：
  - **台灯登录（默认）**：`option login_style 'lamp'`，内置光影背景，不支持替换壁纸；拉灯绳或按 `L` 开灯后解锁输入框。
  - **液态玻璃登录**：`option login_style 'glass'`，在「主题设置 → 液态玻璃登录壁纸」中选择必应每日 4K UHD（默认）、指定 4K 壁纸地址（填写 http/https 图片直链）、本地目录轮播或内置渐变。
  - **液态玻璃风格参考 [GHN UI](https://github.com/drgtdrgtgsd/ghn-ui)（Pub: [ghn_ui](https://pub.dev/packages/ghn_ui)），[打开液态玻璃登录预览](https://lexin8.github.io/luci-theme-maofan-glass/login-preview.html#glass)。
- **本地自定义壁纸目录**：将 `.jpg` / `.jpeg` / `.png` / `.webp` 图片放入 `/www/luci-static/maofan/background/`，液态玻璃登录页会自动随机轮播。
- **自定义登录后仪表盘背景**：进入仪表盘右上角「主题设置」→「登录后仪表盘背景」，上传并保存即可；恢复默认会删除 `/www/luci-static/maofan/dashboard-bg/dashboard-bg.jpg`。

---

## 常见问题（FAQ）

- **开启硬件流卸载或 SFE / TurboACC 加速后，WAN 速率偏低或单设备流量异常？**
  - 硬件流卸载或快速路径绕过 `pppoe-wan` / 回写 `nf_conntrack` 计数会导致统计失真，可关闭硬件流卸载或安装 `nlbwmon`。
- **GL.iNet 等 Wi-Fi 7 MLO 设备上出现 LuCI 频繁掉线？**
  - 旧版 `rpcd-mod-iwinfo` 查询 `mld-*` 接口可能触发段错误；`wifi_query='auto'` 会自动切换为 `/usr/bin/iwinfo` CLI 模式，也可手动执行 `uci set maofan.main.wifi_query='cli' && uci commit maofan && /etc/init.d/maofan-collector restart`。
- **旁路由使用 eBPF / tproxy 代理内核时，客户端下载速率为 0？**
  - 部分 eBPF 数据面代理回程流量绕过内核 `conntrack` 与 `netfilter` 计数路径；顶部实时流量波形读取物理网卡计数器仍保持正常。

---

## 在线升级

浏览器端每 24 小时静默检查新版本，默认读取 `https://api.github.com/repos/lexin8/luci-theme-maofan-glass/releases/latest`，支持一键在线升级（强制校验 `SHA256SUMS.txt`、实时进度日志、兼容 `opkg` / `apk`），并保留 SSH 一键命令兜底（指向本仓库 `install.sh`）。

---

## 反馈与建议

欢迎在 [Issues](https://github.com/lexin8/luci-theme-maofan-glass/issues) 反馈使用问题、界面美化建议或功能想法，也欢迎通过 Pull Request 一起改进。

---

## 许可证与致谢

- 本项目代码采用 [Apache-2.0](LICENSE) 许可证开源，基于原作者 `huladabang/luci-theme-maofan` 的界面与仪表盘进行二次创作；完整署名见 [NOTICE](NOTICE)。
- 动态背景视觉方向参考 `starmoonai.com`，为本地 Canvas 实现，未加载或再分发其站点资源。
- 保留 OpenWrt 官方 `luci-theme-bootstrap` 底层兼容样式与署名（来源 `openwrt/luci` `openwrt-24.10` 分支），详情见 [NOTICE](NOTICE)。