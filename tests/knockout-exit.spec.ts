import { test, expect, Page } from '@playwright/test';

// An eliminated player sees a "FINISH!" banner for a couple of seconds before the results.
// The race can be left during that time: the banner has to go away with it.

const banner = (page: Page) => page.locator('[id^="knockoutBanner"]');
const mainScreens = (page: Page) => page.evaluate(() =>
	(window as any).mkDevEvents.filter((e: any) => e.type === 'screen' && e.name === 'main').length);

async function getEliminated(page: Page) {
	await page.addInitScript(() => {
		(window as any).mkDevTimeScale = 0.1;
		localStorage.setItem('knockout', '1');
	});
	await page.goto('/mariokart.php');
	await expect.poll(() => mainScreens(page)).toBe(1);
	await page.evaluate(() => (window as any).mkDev.startRace({ mode: 'VS', players: 8 }));
	await page.waitForFunction(() => (window as any).mkDevEvents.some((e: any) => e.type === 'raceStart'));

	// The player stays on the starting line while the CPUs complete the first lap
	await page.evaluate(() => {
		const runOneFrame = (window as any).mkDevEval('runOneFrame');
		for (let i = 0; i < 3000 && !document.getElementById('knockoutBanner0'); i++)
			runOneFrame();
	});
	await expect(banner(page)).toContainText('FINISH!');
	await expect(banner(page)).toContainText("You weren't in the top 5.");
}

let errors: string[];
test.beforeEach(({ page }) => {
	errors = [];
	page.on('pageerror', (e) => errors.push(String(e)));
});
test.afterEach(() => {
	expect(errors).toEqual([]);
});

test('the elimination banner gives way to the results', async ({ page }) => {
	await getEliminated(page);
	await expect(page.locator('#octn')).toBeVisible();
	await expect(banner(page)).toHaveCount(0);
	await expect(page.locator('#infos0')).toContainText('Mario');
});

test('quitting with the keyboard removes the elimination banner', async ({ page }) => {
	await getEliminated(page);
	await page.keyboard.press('Escape');
	await expect.poll(() => mainScreens(page)).toBe(2);
	await expect(page.locator('input[type=button][value="VS"]')).toBeVisible();
	await expect(banner(page)).toHaveCount(0);
});

for (const { name, button } of [
	{ name: 'quitting', button: '#quitter' },
	{ name: 'restarting', button: '#recommencer' },
]) {
	test(`${name} from the pause menu removes the elimination banner`, async ({ page }) => {
		await getEliminated(page);
		await page.keyboard.press('p');
		await page.locator(button).click();
		expect(await banner(page).count()).toBe(0);
	});
}
