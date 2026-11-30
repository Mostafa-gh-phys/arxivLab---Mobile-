import test from 'node:test';
import assert from 'node:assert/strict';
import {
  evaluateAlertMatches,
  getTotalUnreadAlertCount,
  markAlertAsRead,
  matchesPaperToAlert,
} from './alertsEngine';
import { SEED_PAPERS } from './arxivParser';
import type { SearchAlert } from '../types/arxiv';

const baseAlert: SearchAlert = {
  id: 'alert-1',
  title: 'Mobile Inference',
  query: 'mobile',
  category: 'cs.LG',
  authorFilter: '',
  frequency: 'daily',
  enabled: true,
  createdAt: '2026-11-20T00:00:00Z',
  lastCheckedAt: null,
  seenPaperIds: [],
  matchedPapers: [],
  unreadCount: 0,
};

test('matchesPaperToAlert matches query and category accurately', () => {
  assert.equal(matchesPaperToAlert(SEED_PAPERS[0], baseAlert), true);
  assert.equal(matchesPaperToAlert(SEED_PAPERS[1], baseAlert), false);
});

test('evaluateAlertMatches tracks new matches and increments unreadCount once', () => {
  const firstRun = evaluateAlertMatches(baseAlert, SEED_PAPERS, '2026-11-30T10:00:00Z');
  assert.equal(firstRun.newMatches.length, 2);
  assert.equal(firstRun.updatedAlert.unreadCount, 2);

  const readAlert = markAlertAsRead(firstRun.updatedAlert);
  assert.equal(readAlert.unreadCount, 0);

  const secondRun = evaluateAlertMatches(readAlert, SEED_PAPERS, '2026-11-30T12:00:00Z');
  assert.equal(secondRun.newMatches.length, 0);
  assert.equal(secondRun.updatedAlert.unreadCount, 0);
});

test('getTotalUnreadAlertCount ignores disabled alerts', () => {
  const enabledAlert = { ...baseAlert, unreadCount: 3, enabled: true };
  const disabledAlert = { ...baseAlert, id: 'alert-2', unreadCount: 5, enabled: false };
  assert.equal(getTotalUnreadAlertCount([enabledAlert, disabledAlert]), 3);
});
