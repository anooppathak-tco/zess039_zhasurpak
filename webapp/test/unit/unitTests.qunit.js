/* global QUnit */
QUnit.config.autostart = false;

sap.ui.getCore().attachInit(function () {
	"use strict";

	sap.ui.require([
		"comtco/zess039_zhasurpak/test/unit/AllTests"
	], function () {
		QUnit.start();
	});
});
