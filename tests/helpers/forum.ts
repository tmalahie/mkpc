import { randomBytes } from 'crypto';
import { sql } from './db';

export function newTopicName(): string {
  return 'New topic ' + randomBytes(10).toString('hex');
}

// Members to mention in a post. The seed only has Wargor, who can't notify themself.
const MEMBER_PREFIX = 'e2e-forum-';

export async function createForumMembers(tag: string, count: number): Promise<string[]> {
  const names = Array.from({ length: count }, (_, i) => MEMBER_PREFIX + tag + '-' + (i + 1));
  for (const name of names)
    await sql(
      `INSERT INTO mkjoueurs (nom, course, code, joueur, choice_map, choice_rand, pts_vs, pts_battle, pts_challenge, online, deleted)
       VALUES (?, 0, '', '', 0, 0, 5000, 5000, 0, 0, 0)`,
      [name]
    );
  return names;
}
