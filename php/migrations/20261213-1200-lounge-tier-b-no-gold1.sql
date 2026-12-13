-- Staff request 2026-12-13: Gold 1 loses access to tier B, which now covers Iron 1-Silver 2.
UPDATE `mklounge_tiers` SET max_mmr=1199 WHERE code='B';
