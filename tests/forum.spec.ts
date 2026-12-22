import { test, expect } from '@playwright/test';
import { randomBytes } from 'crypto';
import { createForumMembers, newTopicName } from './helpers/forum';
import { sql } from './helpers/db';
import { login } from './helpers/mkpc';

const ADMIN_USER = 'wargor';
const ADMIN_PASSWORD = 'aaaa';
const ADMIN_USERNAME_PRINTED = "Wargor";

// Named so tests/global-cleanup.ts recognises and removes it afterwards.
const TOPIC_NAME = newTopicName();
const TOPIC_CONTENT = "New topic content " + randomBytes(10).toString('hex');

// In order: the first test expects its topic to be the latest one on the home page.
test.describe.configure({ mode: 'default' });

test('logging in and creating a new topic', async ({ page }) => {
  // Log in
  await page.goto("/");
  await page.getByRole('menuitem', { name: 'Forum' }).click();
  await page.getByLabel('Login:').click();
  await page.getByLabel('Login:').fill(ADMIN_USER);
  await page.getByLabel('Login:').press('Tab');
  await page.getByLabel('Password:').fill(ADMIN_PASSWORD);
  await page.getByRole('button', { name: 'Submit' }).click();

  // Create a new topic
  await page.getByRole('link', { name: 'International forum' }).click();
  await page.getByRole('paragraph').filter({ hasText: /^New topic$/ }).getByRole('link', { name: 'New topic' }).click();
  await page.getByLabel('Title:').click();
  await page.getByLabel('Title:').fill(TOPIC_NAME);
  await page.getByLabel('Message:').click();
  await page.getByLabel('Message:').fill(TOPIC_CONTENT);
  await page.getByRole('button', { name: 'Send' }).click();

  // Try to open the topic just after posting it
  await page.getByRole('link', { name: 'Click here' }).first().click();

  // Check topic is as we expect it
  const topicUrl = page.url();
  await expect(page).toHaveTitle(new RegExp(TOPIC_NAME));
  await expect(page.getByRole("heading", { name: TOPIC_NAME, exact: true })).toBeVisible();

  // Check topic appears in the recent topics list
  await page.goto("/");
  await expect(page.locator('#forum_section')).toContainText(TOPIC_NAME);
  await expect(page.locator('#forum_section')).toContainText("Latest message by " + ADMIN_USERNAME_PRINTED);

  // Click on it and check we land on the same page
  await page.locator('#forum_section a').first().click();
  await expect(page.url()).toBe(topicUrl);
});

test('mentions inside a quote do not notify', async ({ page }) => {
  const topicName = newTopicName();
  const [quoted1, quoted2, quoted3, mentioned, mentionedLater] = await createForumMembers(randomBytes(4).toString('hex'), 5);
  const mentionedIn = async (topicId: string, messageId: number) => {
    const rows: any[] = await sql(
      `SELECT j.nom FROM mknotifs n JOIN mkjoueurs j ON j.id = n.user
       WHERE n.type = 'forum_mention' AND n.link = ? ORDER BY j.nom`,
      [topicId + ',' + messageId]
    );
    return rows.map(r => r.nom);
  };

  await login(page);
  await page.goto('/newtopic.php?category=4');
  await page.getByLabel('Title:').fill(topicName);
  await page.getByLabel('Message:').fill(
    `[quote=Wargor]Hi @${quoted1} [quote]and @${quoted2}[/quote] [b]bye[/b] @${quoted3}[/quote]\nThanks @${mentioned}`
  );
  await page.getByRole('button', { name: 'Send' }).click();
  await page.getByRole('link', { name: 'Click here' }).first().click();
  const topicId = new URL(page.url()).searchParams.get('topic')!;
  expect(await mentionedIn(topicId, 1)).toEqual([mentioned]);

  await page.goto(`/edittopic.php?topic=${topicId}`);
  await page.getByLabel('Message:').fill(`[quote=Wargor]Hi @${quoted1} and @${mentioned}[/quote]\nThanks @${mentionedLater}`);
  await page.getByRole('button', { name: 'Send' }).click();
  await expect(page.locator('#successSent')).toBeVisible();
  expect(await mentionedIn(topicId, 1)).toEqual([mentionedLater]);

  await page.goto(`/repondre.php?topic=${topicId}`);
  await page.getByLabel('Message:').fill(`[quote]Hi @${quoted1}[/quote]\nThanks @${mentioned}`);
  await page.getByRole('button', { name: 'Send' }).click();
  await expect(page.locator('#successSent')).toBeVisible();
  expect(await mentionedIn(topicId, 2)).toEqual([mentioned]);

  await page.goto(`/edit.php?topic=${topicId}&id=2`);
  await page.getByLabel('Message:').fill(`[quote]Hi @${quoted1} and @${mentioned}[/quote]\nThanks @${mentionedLater}`);
  await page.getByRole('button', { name: 'Send' }).click();
  await expect(page.locator('#successSent')).toBeVisible();
  expect(await mentionedIn(topicId, 2)).toEqual([mentionedLater]);
});
