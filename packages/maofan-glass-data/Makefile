include $(TOPDIR)/rules.mk
PKG_NAME:=maofan-glass-data
PKG_VERSION:=2.6.2
PKG_RELEASE:=1
PKG_LICENSE:=Apache-2.0
PKGARCH:=all
include $(INCLUDE_DIR)/package.mk

define Package/maofan-glass-data
  SECTION:=luci
  CATEGORY:=LuCI
  TITLE:=MaoFan Glass telemetry collector & backend
  DEPENDS:=+ucode +ucode-mod-fs +ucode-mod-ubus +ucode-mod-uci +rpcd +curl +ca-bundle +nftables
endef

define Build/Compile
endef

define Package/maofan-glass-data/install
	$(CP) ./root/. $(1)/
	chmod 0755 \
		$(1)/etc/init.d/maofan-collector \
		$(1)/etc/init.d/maofan-behavior \
		$(1)/etc/init.d/maofan-url-tap \
		$(1)/usr/libexec/maofan-run \
		$(1)/usr/libexec/maofan-upgrade.sh \
		$(1)/usr/libexec/rpcd/maofan
endef

define Package/maofan-glass-data/conffiles
/etc/config/maofan
endef

define Package/maofan-glass-data/postinst
#!/bin/sh
[ -n "$$IPKG_INSTROOT" ] && exit 0
rm -f /tmp/luci-indexcache.*
/etc/init.d/rpcd reload >/dev/null 2>&1 || true
/etc/init.d/maofan-collector enable >/dev/null 2>&1 || true
/etc/init.d/maofan-collector restart >/dev/null 2>&1 || true
/etc/init.d/maofan-behavior enable >/dev/null 2>&1 || true
/etc/init.d/maofan-behavior start >/dev/null 2>&1 || true
/etc/init.d/maofan-url-tap enable >/dev/null 2>&1 || true
/etc/init.d/maofan-url-tap restart >/dev/null 2>&1 || true
exit 0
endef

define Package/maofan-glass-data/prerm
#!/bin/sh
[ -n "$$IPKG_INSTROOT" ] && exit 0
/etc/init.d/maofan-collector stop >/dev/null 2>&1 || true
/etc/init.d/maofan-collector disable >/dev/null 2>&1 || true
/etc/init.d/maofan-behavior stop >/dev/null 2>&1 || true
/etc/init.d/maofan-behavior disable >/dev/null 2>&1 || true
/etc/init.d/maofan-url-tap stop >/dev/null 2>&1 || true
/etc/init.d/maofan-url-tap disable >/dev/null 2>&1 || true
rm -f /tmp/maofan-history.json /tmp/maofan-history.json.new /tmp/maofan-url-tap.json /tmp/maofan-url-tap.json.tmp
exit 0
endef

$(eval $(call BuildPackage,maofan-glass-data))
