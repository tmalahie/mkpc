<?php
echo '<script type="text/javascript" src="scripts/notify.js?reload=1"></script>';
if ($_SERVER['HTTP_HOST'] !== 'mkpc.malahieude.net') {
	echo '<script type="text/javascript">var MK_DEV = true;</script>';
	echo '<script type="text/javascript" src="scripts/mk-dev.js"></script>';
	echo '<script type="text/javascript" src="scripts/mk.php"></script>';
}
else
	echo '<script type="text/javascript" src="scripts/mk.v355.js"></script>';
?>
