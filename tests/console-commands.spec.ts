import { test, expect } from '@playwright/test';

test('/give accepts English and French item names', async ({ page }) => {
  await page.goto('/mariokart.php');
  await page.waitForFunction(() => (window as any).mkDevEvents?.some((e: any) => e.type === 'screen' && e.name === 'main'));
  await page.evaluate(() => (window as any).mkDev.startRace({ map: 1 }));
  await page.waitForFunction(() => (window as any).mkDevEvents.some((e: any) => e.type === 'raceStart'), null, { timeout: 30_000 });

  const give = (name: string) => page.evaluate((name) => (window as any).mkDevEval(
    `(function() { var res = processCode("/give ${name} 1"); return res === true ? oPlayers[0].arme : res; })()`
  ), name);

  expect(await give('banana')).toBe('banane');
  expect(await give('RedShellX3')).toBe('carapacerougeX3');
  expect(await give('shroom')).toBe('champi');
  expect(await give('fib')).toBe('fauxobjet');
  expect(await give('greenx3')).toBe('carapaceX3');
  expect(await give('shock')).toBe('eclair');
  expect(await give('carapacerouge')).toBe('carapacerouge');
  expect(await give('notanitem')).toContain('not present');

  const unknownIds = await page.evaluate(() => (window as any).mkDevEval(`(function() {
    var ids = {};
    ["VS", "BB"].forEach(function(mode) {
      itemDistributions[mode].forEach(function(d) { d.value.forEach(function(items) { Object.assign(ids, items); }); });
    });
    return Object.values(itemEnglishNames).filter(function(id) { return !(id in ids); });
  })()`));
  expect(unknownIds.filter((id: string) => id !== 'carapacenoire')).toEqual([]);
});
