import { expect, Locator } from '@playwright/test';

// Two popups or menus shown side by side must not cover each other. Borders may touch: a
// shared 1px edge is how adjacent menus are drawn.
export async function expectNoOverlap(a: Locator, b: Locator) {
  const [boxA, boxB] = await Promise.all([a.boundingBox(), b.boundingBox()]);
  expect(boxA, 'first element is not visible').not.toBeNull();
  expect(boxB, 'second element is not visible').not.toBeNull();
  const overlapX = Math.min(boxA!.x + boxA!.width, boxB!.x + boxB!.width) - Math.max(boxA!.x, boxB!.x);
  const overlapY = Math.min(boxA!.y + boxA!.height, boxB!.y + boxB!.height) - Math.max(boxA!.y, boxB!.y);
  const overlap = Math.min(overlapX, overlapY);
  expect(overlap, `they overlap by ${Math.round(overlapX)}px × ${Math.round(overlapY)}px`).toBeLessThanOrEqual(2);
}
