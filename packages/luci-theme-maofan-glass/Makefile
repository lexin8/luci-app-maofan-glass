include $(TOPDIR)/rules.mk
PKG_NAME:=luci-theme-maofan-glass
PKG_VERSION:=2.7.0
PKG_RELEASE:=1
PKG_LICENSE:=Apache-2.0
PKGARCH:=all
include $(INCLUDE_DIR)/package.mk

define Package/luci-theme-maofan-glass
  SECTION:=luci
  CATEGORY:=LuCI
  TITLE:=MaoFan Glass theme & dashboard
  DEPENDS:=+luci-base +maofan-glass-data
endef

define Build/Compile
endef

define Package/luci-theme-maofan-glass/install
	$(CP) ./root/. $(1)/
	$(INSTALL_DIR) $(1)/www
	$(CP) ./htdocs/. $(1)/www/
	$(INSTALL_DIR) $(1)/usr/share/ucode/luci/template
	$(CP) ./ucode/template/. $(1)/usr/share/ucode/luci/template/
endef

define Package/luci-theme-maofan-glass/postinst
#!/bin/sh
[ -n "$$IPKG_INSTROOT" ] && exit 0
/etc/uci-defaults/30-luci-theme-maofan-glass
rm -f /tmp/luci-indexcache.*
/etc/init.d/rpcd reload >/dev/null 2>&1 || true
exit 0
endef

define Package/luci-theme-maofan-glass/postrm
#!/bin/sh
[ -n "$$IPKG_INSTROOT" ] && exit 0
[ "$$1" = upgrade ] && exit 0
uci -q delete luci.themes.Maofan
[ "$$(uci -q get luci.main.mediaurlbase)" != /luci-static/maofan ] || {
	if [ -d /www/luci-static/bootstrap ]; then
		uci set luci.main.mediaurlbase=/luci-static/bootstrap
	elif [ -d /www/luci-static/argon ]; then
		uci set luci.main.mediaurlbase=/luci-static/argon
	fi
}
uci commit luci
exit 0
endef

$(eval $(call BuildPackage,luci-theme-maofan-glass))
