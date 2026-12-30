# MaoFan Glass

面向 **OpenWrt / ImmortalWrt / iStoreOS（23.05 / 24.10 / 25.12+ ucode LuCI）** 的现代极简主题与家庭网络仪表盘。

- **浅色模式**：干净的白色界面、原生卡片阴影与分段按钮。
- **深色模式**：Starmoon 风格本地 Canvas 动态流光背景、半透明深色卡片、渐变高亮与轻量交互细节。
- 深浅色可独立切换，也可跟随系统自动变化；手机端与 1K / 2K / 4K 分辨率自适应。

**在线预览：https://lexin8.github.io/luci-theme-maofan-glass/preview.html**

**登录页预览（手机可用）：https://lexin8.github.io/luci-theme-maofan-glass/login-preview.html**（底部可切换台灯登录 / 液态玻璃登录）

单文件离线预览：[docs/preview.html](docs/preview.html)（下载后用浏览器直接打开）。

---

## 界面预览

### V2.7.0 · 同步上游 MaoFan v1.3.6 更新

同步上游 MaoFan v1.3.6 的通用改进：新增 WAN 统计网口选择（`rate_device`）并支持 4G/5G CPE 上行识别与标注；新增 Einat eBPF 全锥形 NAT 识别；Wi-Fi 7 MLO 多链路终端速率合并统计，并支持显示桥接/WDS/RelayD 无线中继下的客户端；纯有线路由器不再误检 Wi-Fi 温度；补全独立非 br-lan 物理网口显示，过滤虚拟网卡与 DSA 口；新增 RTL9617C 原生 PON 光模块支持并完善中兴 PON 光功率读取；弹窗打开时锁定背景滚动、优化移动端视口高度与菜单/防火墙表格样式，并优化手机端页脚显示。中间三卡顺序调整为「App 时长统计 / 活跃 URL / 上网信息」；App 时长统计默认居中显示总时长，扇区、引线标签与图例支持鼠标悬停直接选中并同步外弹，中心区域实时显示对应分类时长与占比，更贴近 OAF 环形图效果。网络测速改用 Speedtest.cn 国内测速节点（南京电信 / 上海电信多线程下载与上传，异常时回退华为云 / 清华镜像），避免单个限速镜像导致测速结果明显偏低。

### V2.6.2 · 默认深色模式与手机端物理接口优化

默认进入深色模式（仍可手动切换浅色或跟随系统）；修复手机端“按速率”排序弹层左侧越界显示不全；去除手机端“实时 / 今日 / 7天”等分段按钮点击后的底层方框高亮与悬停残影；手机端物理接口改为紧凑布局，网口仅显示连接颜色与名称、隐藏速率和累计流量，USB 口折叠为连接状态文字，显著减少占用高度。

### V2.6.1 · OAF 风格 App 时长环形图与活跃 URL 同设备合并

仪表盘中间区域为「上网信息 / App 时长统计 / 活跃 URL」三卡布局。App 时长统计升级为 OAF 风格等粗圆环，支持选中扇区径向外弹、引线标签、中心悬浮信息与「今日 / 7天」切换；活跃 URL 连接按所属应用分类着色，并对同设备同应用（未分类域名按主域名）的重复连接合并显示，增量刷新只更新原行、不再重复追加，自动刷新间隔优化为 5 秒；同时修复 OpenWrt 24.10 外网延迟探测的 ucode 正则兼容问题。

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

在线切换预览：[台灯登录 / 液态玻璃登录](https://lexin8.github.io/luci-theme-maofan-glass/login-preview.html)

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

### 客户端列表 · 限速列与 29 个图标选项

| 限速列（接入速率 / 限速信息） | 设备图标库（28 种图标 + 自动识别） |
| --- | --- |
| ![客户端限速列](docs/images/glass-feature-clients.jpg) | ![设备图标库](docs/images/glass-feature-icons.jpg) |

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

- **浅色 / 深色双外观**：浅色保持白色卡片与原生阴影；深色使用 `#060a0e` 深底与本地 Canvas 流光背景。
- **深色动态背景**：Canvas 2D 绘制荧光触须、漂浮孢子、底部粉紫光晕与垂直光丝，叠加 CSS 上浮粒子；支持自定义背景覆盖。
- **深色卡片与分段按钮**：半透明深色卡片 + 毛玻璃模糊 + 细绿边；悬停 / 选中时顶部渐变线展开、边框转青色、卡片轻微上浮。
- **轻量交互细节**：深浅色圆形扩散切换、KPI 数字滚动与刷新微光、流量图渐变描边 / 最新点呼吸 / 悬停引导线、卡片错峰入场、卡片指针柔光、分段按钮滑动指示线、状态灯呼吸与背景轻微视差；支持 `prefers-reduced-motion`。
- **仪表盘侧栏收纳**：仪表盘页面隐藏左侧主题侧栏，内容区占满全宽，原入口集中到右侧「常用入口」卡片（默认状态 / 系统 / 服务 / 网络四项，点击弹出二级菜单）；其他 LuCI 页面保留侧栏导航。
- **自定义常用入口**：「常用入口」卡片右上角「自定义」或「主题设置 → 常用入口」可按名称 / 路径搜索并勾选已安装的 LuCI 菜单（如 Docker、动态 DNS、网络共享、Wireless / WireGuard 等，最多 12 项）；可混合保留默认分类（弹出二级菜单）与直达页面入口，并支持一键恢复默认。
- **登录页面风格切换（默认台灯 / 液态玻璃）**：默认使用**台灯登录页**（拉一下灯绳或按 `L` 开灯后才能输入并登录，灯罩表情跟随鼠标、错误时自动开灯显示提示）；在「主题设置 → 登录页面风格」可切换为**液态玻璃登录页**（GHN UI 风格液态玻璃：高饱和背景模糊、棱镜色散描边、鼠标跟随高光与折射水珠、玻璃胶囊输入框和液态按钮），支持必应每日 4K UHD 风景（默认）、指定 4K 壁纸直链、本地目录轮播或内置流体渐变。台灯登录因光影与交互一体，不支持替换壁纸；两种登录页均适配手机端。
- **登录后仪表盘背景**：浅色默认白色背景，深色默认动态流光背景；「主题设置」支持上传 JPG / PNG / WebP 自定义图片并随时恢复默认。
- **流媒体与连接视图**：实时 / 今日 / 7 天流量曲线、实时连接列表与 SVG 连接流向图、Wi-Fi 4/5/6/7 协商速率与信号评分。
- **客户端搜索、限速列与终端限速**：设备列表支持按 IP / MAC / 设备名 / 主机名即时搜索定位；新增「限速」列，未限速设备按实际接入能力显示：有线客户端根据交换机 FDB / 端口链路速率显示 `1G`、`2.5G`、`10G`、`100M` 等（所有 LAN 口速率一致或可直连匹配时直接显示该速率），Wi-Fi 客户端按协商速率显示（如 `286M`、`1.2G`、`2.4G`），匹配不到时回退显示「全速」；已限速设备直接显示 `↓下载 / ↑上传` 限速值并在悬浮提示中给出完整 Mbps 带宽；终端详情页可直接设置上传 / 下载带宽限制（基于 nftables，按当前设备 IP 生效），保存后列表实时同步。
- **设备名称与接入方式覆盖**：终端详情点击编辑按钮可自定义设备名称（留空恢复原始主机名），并将接入方式手动覆盖为自动识别 / 有线 / 无线 / 2.4G / 5G；保存后客户端列表与详情即时同步，离线设备同样生效。
- **丰富设备图标库**：内置 28 种设备图标（手机 / 平板 / 手表 / 笔记本 / 台式机 / 服务器 / NAS / 路由器 / 无线 AP / 交换机 / 电视 / 投影仪 / 游戏机 / 音箱 / 耳机 / 摄像头 / 门铃 / 打印机 / 空调 / 冰箱 / 洗衣机 / 扫地机 / 灯具 / 智能家居 / 车机 / 电纸书 / 容器 / VPN 隧道）与自动识别，共 29 个图标选项；按个人、影音、算力、网络、家居五类自动着色，自动识别覆盖中英文名称、主机名、系统与厂商关键词，也可在终端详情中手动切换。
- **VLAN 与 VPN 隧道客户端**：在线客户端列表会识别主 LAN 之外的非 WAN 三层接口（如 `br-lan.20`、访客 / IoT VLAN），接入方式显示为「有线 · VLAN 20」等标签；同时聚合 WireGuard peer（握手 6 分钟内视为在线）、OpenVPN 客户端状态表（兼容 v1 / v2 状态文件）与 Tailscale 在线节点，统一标记为「VPN · WireGuard / OpenVPN / Tailscale」并自动使用盾牌图标。
- **删除离线设备**：客户端卡片切换到「离线」标签页后出现「删除离线设备」按钮，弹窗列出每台离线设备并支持单独删除任意一台，也可以一次清理全部离线设备（带二次确认）。删除后会清理发现记录、缓存名称、每日统计与限速规则，并写入隐藏标记，避免残留的 DHCP 租约或流量计数把已删设备重新带回列表；在线设备、DHCP 静态绑定与自定义配置不受影响，设备重新接入网络后会自动重新显示。
- **上网信息增强**：上网信息卡片支持「重新拨号 / 重连」按钮，自动匹配单 WAN / 双 WAN、PPPoE / PPTP / L2TP 拨号与 DHCP / 静态 / 桥接 WAN，并联动重连 IPv6 伴随接口（旁路由模式会自动禁用并提示）；显示当前 WAN 接口在线时长；点击 WAN IPv4、公网 IPv4、默认网关或 DNS 可切换 `*` 号隐藏 / 显示 IP。
- **外网延迟观测**：上网信息卡片在网关延迟旁显示自定义域名（最多 6 个）的外网访问延迟，支持点击立即重探；可在同一设置弹窗填写延迟过高告警阈值（默认 300 ms，范围 20–60000 ms），单个域名连续 3 次达到阈值时触发重要提醒。
- **App 时长统计与三卡布局**：仪表盘中间区域为「上网信息 / App 时长统计 / 活跃 URL」三卡布局；App 时长统计提供「今日 / 7天」两组数据，纯 SVG 环形图、中心类别/时长/占比与可点击图例同步联动，按抓包活跃区间估算。
- **活跃 URL（用户态抓包解析）**：仪表盘活跃 URL 默认「实时」页，内置零依赖的 `maofan-url-tap` 轻量采集器在 `br-lan` 入方向抓取 TCP 80/443 流量，解析 HTTP `Host` 头与 TLS ClientHello 的 SNI，实时显示域名、来源客户端、访问次数与活动时间，新记录逐条滑入；连接（域名）按所属应用分类着色（游戏蓝、视频紫、下载绿、购物天蓝、聊天橙、生活青），应用名保持灰色辅助信息。不依赖 OpenClash / dnsmasq 或任何代理内核，也不安装 OAF 内核模块，同时保留「今日」「7 天」历史统计。
- **行为管理（按需开启）**：集中查看 DNS 访问记录，支持自定义域名拦截规则与启停；dnsmasq 将解析结果写入 nftables 阻断集合，覆盖 TLS / QUIC / MMTLS 等加密连接，固件不支持 nftset 时自动回退为 DNS 返回空地址。
- **测速与定时任务**：图形化测速弹窗（下载 / 上传 / 延迟仪表与历史曲线），支持每小时 / 6 小时 / 12 小时 / 每日定时测速，记录持久化保存在路由器，局域网与 VPN 隧道客户端均可查看。
- **重要提醒卡片**：位于行为管理卡片下方，自动汇总严重发热、过热保护重启、异常重启、网速爆满、PPPoE / WAN 重新拨号、外网延迟过高或连续 3 次掉线、疑似登录攻击与内核异常等重要日志（仅匹配真正的内核 OOM 日志，忽略 `nlbwmon` 等服务的 `Netlink receive failure: Out of memory` 应用层错误）；没有消息时卡片不显示，支持单条删除、全部删除以及逐条 / 全部预览，全部预览或删除后自动收起卡片，有新消息时重新出现。
- **低开销后台采集**：纯 `ucode` 的 `procd` 守护进程，实时曲线与壁纸缓存驻留 `/tmp`，每日统计低频落盘。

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
| 活跃 URL · 实时抓包 | 无（静态二进制 `maofan-url-tap`） | 用户态 AF_PACKET 抓包解析 HTTP Host / TLS SNI，由 procd 服务 `maofan-url-tap` 拉起，输出 `/tmp/maofan-url-tap.json`；不依赖内核模块、OAF 或代理程序 |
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
  - **液态玻璃风格参考 [GHN UI](https://github.com/drgtdrgtgsd/ghn-ui)（Pub: [ghn_ui](https://pub.dev/packages/ghn_ui)），预览：https://lexin8.github.io/luci-theme-maofan-glass/login-preview.html#glass 。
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

## 许可证与致谢

- 本项目代码采用 [Apache-2.0](LICENSE) 许可证开源，基于原作者 `huladabang/luci-theme-maofan` 的界面与仪表盘进行二次创作；完整署名见 [NOTICE](NOTICE)。
- 动态背景视觉方向参考 `starmoonai.com`，为本地 Canvas 实现，未加载或再分发其站点资源。
- 保留 OpenWrt 官方 `luci-theme-bootstrap` 底层兼容样式与署名（来源 `openwrt/luci` `openwrt-24.10` 分支），详情见 [NOTICE](NOTICE)。