import { test, expect } from '@playwright/test';
import { draw, openGame } from './helpers/item-distribution';

// The "Lightning item always based on player rank" option of item distributions: the lightning
// odds follow the race position while every other item keeps the distribution's algorithm.

const LOUNGE_DISTRIBUTION = [
  { fauxobjet: 3, banane: 4, bananeX3: 2, carapace: 5, bobomb: 1 },
  { banane: 2, bananeX3: 3, carapace: 5, carapacerouge: 4, champi: 2, poison: 2, bobomb: 1 },
  { bananeX3: 3, carapace: 3, carapacerouge: 4, champi: 4, poison: 3, carapaceX3: 1, bobomb: 2, boomerang: 2 },
  { carapacerouge: 3, champi: 4, poison: 2, carapaceX3: 2, boomerang: 1, carapacerougeX3: 1, megachampi: 1 },
  { champi: 4, carapacerougeX3: 1, pow: 2, champiX3: 3, megachampi: 2 },
  { champi: 1, carapacebleue: 1, champiX3: 4, megachampi: 3, etoile: 2 },
  { carapacebleue: 1, champiX3: 4, megachampi: 2, etoile: 3, champior: 2, billball: 2 },
  { carapacebleue: 2, champiX3: 4, etoile: 3, champior: 3, billball: 3, eclair: 2 },
];

const LIGHTNING_ODDS = 2 / 17;

test('lightning odds follow the player rank only when the option is on', async ({ page }) => {
  await openGame(page);
  const off = { value: LOUNGE_DISTRIBUTION };
  const on = { value: LOUNGE_DISTRIBUTION, lightningrank: 1 };

  // 7th far behind: the distance used to give it the lightning, the rank doesn't.
  expect((await draw(page, off, 'VS', 8, 7, 2500)).lightning).toBeGreaterThan(0.08);
  const far7th = await draw(page, on, 'VS', 8, 7, 2500);
  expect(far7th.lightning).toBe(0);
  expect(far7th.possible).not.toContain('eclair');
  expect(far7th.possible).toContain('champior');

  // Last but close to the pack: no lightning from the distance, the rank gives it.
  expect((await draw(page, off, 'VS', 8, 8, 300)).lightning).toBe(0);
  const close8th = await draw(page, on, 'VS', 8, 8, 300);
  expect(close8th.lightning).toBeCloseTo(LIGHTNING_ODDS, 1);
  expect(close8th.possible).toEqual(expect.arrayContaining(['eclair', 'pow', 'champi']));

  // Last far behind keeps the same odds.
  expect((await draw(page, on, 'VS', 8, 8, 2500)).lightning).toBeCloseTo(LIGHTNING_ODDS, 1);

  // Algorithm already on rank, or battle: the option changes nothing.
  const rank = { value: LOUNGE_DISTRIBUTION, algorithm: 'rank' };
  expect(await draw(page, { ...rank, lightningrank: 1 }, 'VS', 8, 7, 2500)).toEqual(await draw(page, rank, 'VS', 8, 7, 2500));
  expect(await draw(page, on, 'BB', 8, 3, 0)).toEqual(await draw(page, off, 'BB', 8, 3, 0));
});

test('picks stay defined when a row only holds the lightning item', async ({ page }) => {
  await openGame(page);
  const distribution = { value: [{ champi: 1 }, { eclair: 1 }], algorithm: 'dist', lightningrank: 1 };

  // The distance only reaches the lightning row, the rank doesn't: the rank's item is used.
  const ahead = await draw(page, distribution, 'VS', 8, 2, 5000, { eclair: 1 });
  expect(ahead).toEqual({ lightning: 0, possible: ['champi'], undefinedPicks: 0 });

  // The rank only reaches the lightning row: nothing else can be drawn, so when the lightning is
  // forbidden the item box must not retry forever.
  const last = await draw(page, distribution, 'VS', 8, 8, 0, { eclair: 1 });
  expect(last).toEqual({ lightning: 1, possible: [], undefinedPicks: 0 });
  expect((await draw(page, distribution, 'VS', 8, 8, 0)).possible).toEqual(['eclair']);
});

for (const language of [1, 0]) {
  test(`the option is saved and restored from the advanced options (language=${language})`, async ({ page, context, baseURL }) => {
    await context.addCookies([{ name: 'language', value: String(language), url: baseURL! }]);
    const label = language ? 'Lightning item always based on player rank' : 'Éclair toujours basé sur la position du joueur';
    page.on('dialog', (dialog) => dialog.accept('Rank lightning'));
    await openGame(page);
    await page.evaluate(() => localStorage.removeItem('itemsets'));
    await page.locator(`input[type=button][value="${language ? 'VS' : 'Course VS'}"]`).click();
    await page.locator('input[type=button]', { hasText: language ? '1 player' : '1 joueur' }).first().click();
    await page.locator('a', { hasText: language ? 'More options...' : "Plus d'options..." }).click();
    await page.selectOption('#option-itemDistrib', '-1');

    await page.locator('#iten-distribution-form a', { hasText: language ? 'More options...' : "Plus d'options..." }).click();
    const option = page.locator('.item-option-lightning-rank');
    await expect(option).toContainText(label);
    await expect(page.locator('#item-options-lightning-rank')).not.toBeChecked();
    await page.selectOption('#item-options-algorithm', 'rank');
    await expect(option).toBeHidden();
    await page.selectOption('#item-options-algorithm', '');
    await expect(option).toBeVisible();
    await page.locator('#item-options-lightning-rank').check();
    await page.locator('.item-options-screen input[type=submit]').click();
    await page.locator('#iten-distribution-form input[type=submit]').click();

    const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('itemsets')!));
    const distribution = Object.values(saved).flat().find((d: any) => d.name === 'Rank lightning') as any;
    expect(distribution.lightningrank).toBe(1);
    expect(distribution.algorithm).toBeUndefined();

    await page.locator('#option-itemDistrib ~ div input[type=button][value="\u270E"]').click();
    await page.locator('#iten-distribution-form a', { hasText: language ? 'More options...' : "Plus d'options..." }).click();
    await expect(page.locator('#item-options-lightning-rank')).toBeChecked();
  });
}
