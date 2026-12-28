import { createHash } from 'crypto';
import { test, expect, APIRequestContext } from '@playwright/test';

const BASE_URL = process.env.BASE_URL || 'http://127.0.0.1:8080';
const DESKTOP_UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36';
const PHONE_UA = 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1';

const CURRENT = '4919860724 728x90';
const VERSION_A = '4811556395 728x90';
const VERSION_B = '6384016181 468x60';

// A player's id cookie, signed like encode_mkid() with the salt of docker/php/config/id.php.
// Ids stay under 64, a single character of its base64 alphabet.
function playerCookie(id: number): string {
	const data = 'aaaaa' + 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789-_'[id];
	return `mktoken=${data}${createHash('md5').update('ExtremelyUnsecureSaltForTestOnly' + data).digest('hex')}; mktoken_lax=1`;
}

// The home page's two banners, as "slot size". Reads the HTML only, so no ad is ever requested.
async function readBanners(visitor: APIRequestContext): Promise<string[]> {
	const res = await visitor.get(BASE_URL + '/index.php');
	expect(res.status()).toBe(200);
	const banners: string[] = [];
	for (const [ad] of (await res.text()).matchAll(/<ins class="adsbygoogle"[^>]*>/g)) {
		const slot = ad.match(/data-ad-slot="(\d+)"/)![1];
		const [, width, height] = ad.match(/width:(\d+)px;height:(\d+)px/)!;
		if (width !== '300') banners.push(`${slot} ${width}x${height}`);
	}
	return banners;
}

test('desktop visitors get one of the two banner versions, and keep it', async ({ playwright }) => {
	const seen: string[] = [];
	for (let id = 0; id < 20; id++) {
		const visitor = await playwright.request.newContext({ userAgent: DESKTOP_UA, extraHTTPHeaders: { Cookie: playerCookie(id) } });
		const banners = await readBanners(visitor);
		expect([[VERSION_A, VERSION_A], [VERSION_B, VERSION_B]]).toContainEqual(banners);
		expect(await readBanners(visitor)).toEqual(banners);
		seen.push(banners[0]);
		await visitor.dispose();
	}
	expect(seen).toContain(VERSION_A);
	expect(seen).toContain(VERSION_B);
});

test('phones stay out of the banner test', async ({ playwright }) => {
	const visitor = await playwright.request.newContext({ userAgent: PHONE_UA, extraHTTPHeaders: { 'Accept-Language': 'en-US' } });
	expect(await readBanners(visitor)).toEqual([CURRENT, CURRENT]);
	await visitor.dispose();
});
