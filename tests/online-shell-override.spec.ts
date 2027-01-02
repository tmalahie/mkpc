import { test, expect } from '@playwright/test';

test('the override of a shell is the same once received by the other players', async ({ page }) => {
  await page.goto('/mariokart.php');
  await page.waitForFunction(() => (window as any).mkDevEvents?.some((event: any) => event.name === 'main'));
  await page.evaluate((lapOverrides) => {
    const listMaps = (window as any).listMaps;
    (window as any).listMaps = () => {
      const maps = listMaps();
      Object.assign(maps.map1, { lapOverrides: structuredClone(lapOverrides) });
      return maps;
    };
  }, [{ lap: 0, cp: 3 }, { lap: 1 }, { lap: 1, cp: 2 }, { lap: 2 }, { time: 600000 }, { time: 700000 }]);
  await page.evaluate(() => (window as any).mkDev.startRace({ map: 1 }));
  await page.waitForFunction(() => (window as any).mkDevEvents.some((event: any) => event.type === 'raceStart'));

  const received = await page.evaluate(() => (window as any).mkDevEval(`(() => {
    const type = lapIdType('ailap');
    const describe = (id) => {
      const lMap = getCurrentLMap(id);
      return [lMap.parentOverrideId ?? id, lMap.conditionOverrideIds ?? []];
    };
    return [0, 1, 2, 3, 4].flatMap((parent) => ['', 'A0', 'A1', 'A0B1'].map((conditions) => {
      const sent = parent + conditions + 'F';
      const { data, curSize } = type.decode(sent + '0102');
      return { sent, received: describe(data), sentAgain: type.encode(data), curSize };
    }));
  })()`));
  expect(received).toHaveLength(20);
  for (const { sent, received: [parent], sentAgain, curSize } of received) {
    expect(sentAgain).toBe(sent);
    expect(parent).toBe(Number(sent[0]));
    expect(curSize).toBe(sent.length);
  }
});

for (const type of ['carapace-rouge', 'carapace-bleue']) {
  test(`the other players know when a ${type} may have ended its lap`, async ({ page }) => {
    await page.goto('/mariokart.php');
    await page.waitForFunction(() => (window as any).mkDevEvents?.some((event: any) => event.name === 'main'));
    await page.evaluate(() => (window as any).mkDev.startRace({ map: 1 }));
    await page.waitForFunction(() => (window as any).mkDevEvents.some((event: any) => event.type === 'raceStart'));
    const received = await page.evaluate((type) => (window as any).mkDevEval(`(() => {
      const type = ${JSON.stringify(type)};
      const send = (ailapm) => {
        const shell = { team: -1, x: 150, y: 200, z: 0, theta: 90, owner: 1, target: -1, cooldown: 20, aipoint: 1, aimap: 0, ailap: 0, ailapt: 2, ailapm };
        return itemBehaviors[type].sync.map(({ type, key, encode }) =>
          type === 'custom' ? encode(shell[key]) : itemDataToHex(type, shell[key] || 0)).join('');
      };
      const receive = (data) => {
        applyOnlineItems([[987654, itemTypes.indexOf(type), 0, 0, data]], 0);
        const { ailapt, ailapm } = items[type].find(({ id }) => id === 987654);
        return [ailapt, ailapm];
      };
      return [receive(send(1)), receive(send(undefined))];
    })()`), type);
    expect(received).toEqual([[2, 1], [2, 0]]);
  });
}
