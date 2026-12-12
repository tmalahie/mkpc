<?php
// The mini-player that keeps a queued player in their lineup while they browse the site. This
// only prints a loader: it fetches the widget when this browser has a lineup on record
// (written by the lounge), so a player who is not queued costs no request and no query.
$loungeWidgetAssets = array(
	'language' => !empty($language),
	'css' => 'styles/lounge-widget.css?reload=1',
	'scripts' => array(
		'scripts/lounge-alerts.js?reload=1',
		'scripts/lounge-widget.js?reload=1'
	),
	'notify' => 'scripts/notify.js?reload=1'
);
?>
<script type="text/javascript">
var mkLoungeWidget = <?php echo json_encode($loungeWidgetAssets); ?>;
(function(widget) {
	function isPopup() {
		return !!window.opener && !!window.menubar && !window.menubar.visible;
	}
	widget.show = function() {
		if (widget.wake) {
			widget.wake();
			return;
		}
		if (widget.loading || (window.top !== window) || isPopup()) return;
		widget.loading = true;
		var link = document.createElement("link");
		link.rel = "stylesheet";
		link.href = widget.css;
		document.head.appendChild(link);
		var scripts = window.mkNotify ? widget.scripts : [widget.notify].concat(widget.scripts);
		for (var i = 0; i < scripts.length; i++) {
			var script = document.createElement("script");
			script.charset = "utf-8";
			script.async = false;
			script.src = scripts[i];
			document.head.appendChild(script);
		}
	};
	function check() {
		try {
			if (localStorage.getItem("lounge.queued")) widget.show();
		} catch (e) {}
	}
	document.addEventListener("DOMContentLoaded", check);
	window.addEventListener("pageshow", check);
	window.addEventListener("storage", function(e) {
		if (e.key === "lounge.queued") check();
	});
})(mkLoungeWidget);
</script>
