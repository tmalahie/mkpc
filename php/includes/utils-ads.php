<?php
function showRegularAdSection() {
    ?><p class="pub"><?php
    showRegularAd();
    ?></p><?php
}
function showSmallAdSection() {
    ?><p class="pub"><?php
    showSmallAd();
    ?></p><?php
}
function showGameAdSection() {
    ?><div id="vPub"><?php
    showSmallAd();
    ?></div><?php
}
function showRegularAd() {
    ?><script async src="//pagead2.googlesyndication.com/pagead/js/adsbygoogle.js"></script>
    <!-- Forum MKPC -->
    <ins class="adsbygoogle"
        style="display:inline-block;width:728px;height:90px"
        data-ad-client="ca-pub-1340724283777764"
        data-ad-slot="4919860724"></ins>
    <script>
    (adsbygoogle = window.adsbygoogle || []).push({});
    </script><?php
    require_once('grlp.php');
}
function showSmallAd() {
    ?><script async src="//pagead2.googlesyndication.com/pagead/js/adsbygoogle.js"></script>
    <!-- Mario Kart PC -->
    <ins class="adsbygoogle"
        style="display:inline-block;width:468px;height:60px"
        data-ad-client="ca-pub-1340724283777764"
        data-ad-slot="6691323567"></ins>
    <script>
    (adsbygoogle = window.adsbygoogle || []).push({});
    </script><?php
    require_once('grlp.php');
}
// Home page test: does a banner that fits its column earn more than today's cropped 728x90?
// Each version has its own AdSense unit, compared in AdSense reports. Runs once both slots are filled in.
const HOME_BANNER_CURRENT = array('slot' => '4919860724', 'width' => 728, 'height' => 90);
const HOME_BANNER_TEST = array(
    'A' => array('slot' => '4811556395', 'width' => 728, 'height' => 90),
    'B' => array('slot' => '6384016181', 'width' => 468, 'height' => 60)
);
function getHomeBanner($visitorId) {
    $isMobile = preg_match('/Mobi|Android|iPad|Tablet/i', $_SERVER['HTTP_USER_AGENT'] ?? '');
    $isRunning = HOME_BANNER_TEST['A']['slot'] && HOME_BANNER_TEST['B']['slot'];
    if (!$isRunning || $isMobile)
        return HOME_BANNER_CURRENT;
    // Visitors get an id the first time they play: until then, their IP address keeps the version stable.
    $visitorKey = $visitorId ? implode('.', $visitorId) : $_SERVER['REMOTE_ADDR'];
    $hash = hash('sha256', 'home-banner:' . $visitorKey);
    return HOME_BANNER_TEST[hexdec($hash[0]) % 2 ? 'B' : 'A'];
}
function showHomeBanner($banner) {
    ?><ins class="adsbygoogle"
        style="display:inline-block;width:<?= $banner['width'] ?>px;height:<?= $banner['height'] ?>px"
        data-ad-client="ca-pub-1340724283777764"
        data-ad-slot="<?= $banner['slot'] ?>"></ins>
    <script>
    (adsbygoogle = window.adsbygoogle || []).push({});
    </script><?php
}
