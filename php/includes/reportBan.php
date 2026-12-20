<?php
// Asks for $ip to be banned. On the server, fail2ban (jail mkpc-ban) reads these lines
// from the journal and bans at the first one; the IP has to stay the first word.
// Each IP is reported once every 5 minutes, however many requests it keeps sending.
function reportBan($ip, $reason) {
	if (!filter_var($ip, FILTER_VALIDATE_IP))
		return;
	if (!apcu_add("ban_reported:$ip", 1, 300))
		return;
	openlog('mkpc-ban', LOG_ODELAY, LOG_USER);
	syslog(LOG_WARNING, "ban $ip reason=$reason headers=". json_encode(getallheaders()));
	closelog();
}
