import { test, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { holdLock } from './helpers/db';

// Deleting a complete-mode track also deletes the images it uploaded

const MODES = {
	race: { upload: '/uploadCircuit.php', remove: '/api/suppr.php', params: {}, file: 'map' },
	battle: { upload: '/uploadCircuit.php?battle', remove: '/api/clear.php', params: { arenes: '1' }, file: 'course' },
};
const image = { name: 'track.png', mimeType: 'image/png', buffer: readFileSync('images/maps/map1.png') };

for (const [mode, { upload, remove, params, file }] of Object.entries(MODES)) {
	test(`deleting a ${mode} track deletes its image and those of its overrides`, async ({ page }) => {
		// Two uploads of the same owner cannot run at the same time
		const release = await holdLock('e2e_complete_editor_upload', 30);
		const res = await page.request.post(upload, { multipart: { image } }).finally(release);
		const id = new URL(res.url()).searchParams.get('i')!;
		expect(id, 'upload landed on ' + res.url()).toBeTruthy();
		const status = async (url: string) => (await page.request.get('/images/uploads/' + url)).status();

		const urls = [`${file}${id}.png`];
		try {
			for (const lap of ['1', '2']) {
				const changed = await page.request.post('/changeMap.php', {
					params: { i: id, lap, collab: '', ...params },
					multipart: { image, ...params },
				});
				const url = (await changed.text()).match(/handleImageUpdate\("images\\\/uploads\\\/([\w.-]+)"/)?.[1];
				expect(url).toMatch(new RegExp(`^${file}${id}-\\d+\\.png$`));
				urls.push(url!);
				// The name of the file only holds the second of the upload
				await page.waitForTimeout(1000);
			}
			expect(new Set(urls).size).toBe(3);
			for (const url of urls) expect(await status(url), url).toBe(200);
		}
		finally {
			const token = (await (await page.request.get('/draw.php')).text()).match(/var csrf = "(\w+)"/)![1];
			await page.request.get(remove, { params: { i: id, token } });
		}
		for (const url of urls) expect(await status(url), url).toBe(404);
	});
}
