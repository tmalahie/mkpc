import { test, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';

test('the route editor saves, reloads and edits shell paths independently of Bullet Bills', async ({ page }, testInfo) => {
  await page.goto('/draw.php');
  const upload = await page.request.post('/uploadCircuit.php', {
    multipart: { image: { name: 'map.png', mimeType: 'image/png', buffer: readFileSync('images/maps/map1.png') } },
    maxRedirects: 0,
  });
  const id = new URL(upload.headers().location, page.url()).searchParams.get('i');
  expect(id).toBeTruthy();
  try {
    const url = '/draw.php?i=' + id;
    await page.goto(url);
    await page.selectOption('#mode', 'aipoints');
    const selector = page.locator('#traject');
    const points = [[50, 50], [160, 50], [160, 160]];
    await page.evaluate((points) => {
      const tool = (window as any).editorTools.aipoints;
      for (const [x, y] of points) tool.click(tool, { x, y }, {});
    }, points);
    const add = async () => {
      await selector.selectOption('-1');
      await page.locator('a[href="javascript:showTrajectAdd()"]').click();
    };
    const submit = () => page.locator('#traject-more button').last().click();
    await add();
    const red = page.locator('#traject-red-shell');
    const blue = page.locator('#traject-blue-shell');
    await expect(red).not.toBeChecked();
    await expect(blue).not.toBeChecked();
    await expect(page.locator('#traject-more-list')).toHaveValue('0');
    for (const [index, item] of ['Bullet Bills', 'red shells', 'blue shells'].entries()) {
      const help = page.waitForEvent('dialog').then(async dialog => {
        const message = dialog.message();
        await dialog.dismiss();
        return message;
      });
      await page.locator('#traject-advanced-options a').nth(index).click();
      expect(await help).toBe(
        'By default, ' + item + ' follow CPU routes. If you check this box on one or more routes, ' + item + ' follow only those routes.'
      );
    }
    await red.check();
    await page.locator('#traject-options').screenshot({ path: testInfo.outputPath('shell-path.png') });
    await submit();
    await add();
    await expect(red).toBeChecked();
    await red.uncheck();
    await blue.check();
    await submit();
    await add();
    await expect(blue).toBeChecked();
    const bill = page.locator('#traject-bill');
    await bill.check();
    await expect(blue).toBeChecked();
    await blue.uncheck();
    await submit();
    await expect(selector.locator('option')).toHaveText(['Route 1', 'Bill 1', 'Red 1', 'Blue 1', 'More...']);
    await page.locator('#save-buttons button').click();
    await expect(page.locator('.save-success')).toBeVisible();
    await page.reload();
    await page.selectOption('#mode', 'aipoints');
    await expect(selector.locator('option')).toHaveText(['Route 1', 'Bill 1', 'Red 1', 'Blue 1', 'More...']);
    const fits = await selector.evaluate(el => {
      const row = el.parentElement!.getBoundingClientRect();
      const bounds = el.getBoundingClientRect();
      return bounds.left >= row.left && bounds.right <= row.right;
    });
    expect(fits).toBe(true);
    const saved = await page.evaluate(() => (window as any).circuitData);
    expect(saved.airoutesmeta).toEqual({ cpu: 1, bill: 1, shell: 2, shellTypes: ['red', 'blue'] });
    expect(saved.aipoints).toEqual([points, points, points, points]);
    await selector.selectOption('2');
    await selector.selectOption('-1');
    await page.locator('#traject-edit-type').click();
    await expect(red).toBeChecked();
    await expect(blue).not.toBeChecked();
    await bill.check();
    await submit();
    await expect(selector.locator('option')).toHaveText(['Route 1', 'Bill 1', 'Bill + Red 1', 'Blue 1', 'More...']);
    await page.locator('#save-buttons button').click();
    await expect(page.locator('.save-success')).toBeVisible();
    await page.reload();
    await page.selectOption('#mode', 'aipoints');
    const mixed = await page.evaluate(() => (window as any).circuitData);
    expect(mixed.airoutesmeta).toEqual({ cpu: 1, bill: 2, shell: 2, shellTypes: ['red', 'blue'] });
    expect(mixed.aipoints).toEqual([points, points, points, points]);
    await selector.selectOption('2');
    await selector.selectOption('-1');
    await page.locator('#traject-edit-type').click();
    await expect(bill).toBeChecked();
    await expect(red).toBeChecked();
    await expect(blue).not.toBeChecked();
    const flags = await page.evaluate(() => (window as any).editorTools.aipoints.data[2]);
    expect(flags).toMatchObject({ bill: true, redShell: true, blueShell: false });
    expect(flags).not.toHaveProperty('shell');
    await blue.check();
    await expect(bill).toBeChecked();
    await expect(red).toBeChecked();
    await page.locator('#traject-options').screenshot({ path: testInfo.outputPath('combined-routes.png') });
    await submit();
    await expect(selector.locator('option')).toHaveText(['Route 1', 'Bill 1', 'Bill + Shell 1', 'Blue 1', 'More...']);
    await selector.selectOption('-1');
    await page.locator('#traject-edit-type').click();
    await expect(red).toBeChecked();
    await expect(blue).toBeChecked();
    await bill.uncheck();
    await red.uncheck();
    await blue.uncheck();
    await submit();
    await expect(selector.locator('option')).toHaveText(['Route 1', 'Route 2', 'Bill 1', 'Blue 1', 'More...']);
    await selector.selectOption('-1');
    await page.locator('a[href="javascript:showTrajectRemove()"]').click();
    await page.locator('#traject-less button').last().click();
    await selector.selectOption('-1');
    await page.locator('a[href="javascript:showTrajectRemove()"]').click();
    await expect(page.locator('#traject-less-list option').first()).toBeDisabled();
    await page.locator('#traject-less button').last().click();
    await selector.selectOption('-1');
    await page.locator('a[href="javascript:showTrajectRemove()"]').click();
    await page.locator('#traject-less button').last().click();
    await expect(selector.locator('option')).toHaveText(['Route 1', 'More...']);
    const combinedLabels = await page.evaluate(() => (window as any).getRouteLabels([
      { bill: true, redShell: true },
      { bill: true, redShell: true, blueShell: true },
      { bill: true, blueShell: true },
      { bill: true, redShell: true },
      { redShell: true, blueShell: true },
    ]));
    expect(combinedLabels).toEqual(['Bill + Red 1', 'Bill + Shell 1', 'Bill + Blue 1', 'Bill + Red 2', 'Shell 1']);
    const legacy = await page.evaluate((points) => {
      const tool = (window as any).editorTools.aipoints;
      tool.restore(tool, { main: { aiclosed: [1] }, aipoints: points });
      const payload = { main: {} };
      tool.save(tool, payload);
      return payload;
    }, points);
    expect(legacy).toEqual({ main: { aiclosed: [1] }, aipoints: [points] });
    const shared = await page.evaluate((points) => {
      const tool = (window as any).editorTools.aipoints;
      tool.restore(tool, { main: { aiclosed: [1, 1] }, aipoints: [points, points], airoutesmeta: { cpu: 1, bill: 0, shell: 1 } });
      const payload = { main: {} };
      tool.save(tool, payload);
      return [tool.data[1], payload.airoutesmeta];
    }, points);
    expect(shared[0]).toMatchObject({ bill: false, redShell: true, blueShell: true });
    expect(shared[1]).toEqual({ cpu: 1, bill: 0, shell: 1 });
  } finally {
    await page.goto('/draw.php');
    const token = await page.evaluate(() => (window as any).csrf);
    await page.request.get('/suppr.php?i=' + id + '&token=' + token);
  }
});

test('both shells follow dedicated paths, with legacy CPU fallback and no CPU access to special paths', async ({ page }) => {
  await page.goto('/mariokart.php');
  await page.waitForFunction(() => (window as any).mkDevEvents?.some((event: any) => event.name === 'main'));
  await page.evaluate(() => (window as any).mkDev.startRace({ map: 1 }));
  await page.waitForFunction(() => (window as any).mkDevEvents.some((event: any) => event.type === 'raceStart'));
  const results = await page.evaluate(() => (window as any).mkDevEval(`(() => {
    const kart = aKarts[0];
    const x = kart.x, y = kart.y;
    const route = offset => [[x-30, y+offset], [x+30, y+offset], [x+30, y+100], [x-30, y+100]];
    const cpu = route(1), bill = route(2), shell = route(12);
    const map = getCurrentLMap(0);
    map.aishortcuts = [];
    function choose(airoutesmeta, aipoints) {
      Object.assign(map, { airoutesmeta, aipoints });
      const driver = {};
      initAiPoints(map, driver, 2);
      kart.using = [];
      kart.arme = 'carapacerouge';
      kart.roulette = 25;
      arme(0);
      const red = kart.using[0];
      arme(0, false, true);
      itemBehaviors[red.type].move(red);
      detruit(red);
      kart.arme = 'carapacebleue';
      kart.roulette = 25;
      arme(0);
      const blue = items['carapace-bleue'].at(-1);
      const billRoutes = getBillRoutes(map);
      const expectedBill = airoutesmeta.bill ? aipoints[1] : cpu;
      return [driver.aipoints === cpu, red.aimap, blue.aimap, billRoutes.length === 1 && billRoutes[0] === expectedBill];
    }
    const selections = [
      choose({cpu:1}, [cpu]),
      choose({cpu:1, bill:1}, [cpu, bill]),
      choose({cpu:1, bill:1, shell:1}, [cpu, bill, shell]),
      choose({cpu:1, bill:0, shell:1}, [cpu, shell]),
      choose({cpu:1, bill:1, shell:1}, [cpu, bill, []]),
      choose({cpu:1, bill:1, shell:2}, [cpu, bill, [[x,y]], shell]),
      choose({cpu:1, bill:1, shell:2, shellTypes:['blue','red']}, [cpu, bill, route(4), shell]),
      choose({cpu:1, shell:1, shellTypes:['red']}, [cpu, shell]),
      choose({cpu:1, shell:1, shellTypes:['blue']}, [cpu, shell]),
      choose({cpu:1, shell:2, shellTypes:['red','blue']}, [cpu, [], shell]),
      choose({cpu:1, bill:1, shell:1, shellTypes:['red']}, [cpu, shell]),
      choose({cpu:1, bill:1, shell:1, shellTypes:['blue']}, [cpu, shell]),
      choose({cpu:1, bill:1, shell:1}, [cpu, shell]),
      choose({cpu:1, bill:1, shell:2, shellTypes:['red','blue']}, [cpu, shell, route(4)]),
      choose({cpu:1, bill:1, shell:1, shellTypes:['red']}, [cpu, bill, shell]),
    ];
    const next = {aipoints:[cpu,bill,shell,route(20)], airoutesmeta:{cpu:1,bill:1,shell:2,shellTypes:['red','blue']}};
    const previous = {aipoints:[cpu,bill], airoutesmeta:{cpu:1,bill:1}};
    const lap = {type:'carapace-bleue', aimap:0, aipoint:1, ailap:0};
    getCurrentLMap = id => id ? next : previous;
    setItemLap(previous, lap, 1);
    const intoShell = lap.aimap;
    setItemLap(next, lap, 0);
    return { selections, intoShell, backToCpu: lap.aimap };
  })()`));
  expect(results.selections).toEqual([
    [true, 0, 0, true], [true, 0, 0, true], [true, 2, 2, true],
    [true, 1, 1, true], [true, 0, 0, true], [true, 3, 3, true],
    [true, 3, 2, true], [true, 1, 0, true], [true, 0, 1, true], [true, 0, 2, true],
    [true, 1, 0, true], [true, 0, 1, true], [true, 1, 1, true], [true, 1, 2, true],
    [true, 2, 0, true],
  ]);
  expect(results.intoShell).toBe(3);
  expect(results.backToCpu).toBe(0);
});
