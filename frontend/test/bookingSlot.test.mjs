import test from 'node:test';
import assert from 'node:assert/strict';
import { clock, monthGrid, slot } from '../src/utils/bookingSlot.js';

test('single-digit hour is padded before submission', () => {
  const result = slot('2026-12-15','7:00','10:00',0);
  assert.deepEqual(result, {start:'07:00',end:'10:00',hours:3});
  assert.equal(500 * result.hours, 1500);
  assert.equal(slot('2026-12-15','7:15','08:45',0).hours,1.5);
});

test('invalid and reversed slots return specific errors', () => {
  for (const t of ['24:00','5:60','7:0','',null]) assert.equal(clock(t), null);
  assert.equal(slot('2026-12-15','7:0','08:00',0).error,'slotFormat');
  for (const end of ['07:00','06:00']) {
    assert.equal(slot('2026-12-15','7:00',end,0).error,'slotOrder');
  }
});

test('start must be strictly in the future in India', () => {
  const now = Date.parse('2026-12-14T18:30:00Z');
  assert.equal(slot('2026-12-15','00:00','01:00',now).error,'slotPast');
  assert.equal(slot('2026-12-15','00:01','01:00',now).hours,59/60);
});

test('calendar handles leap days, weekday offsets and year boundaries', () => {
  assert.equal(monthGrid('2028-02-01').cells.at(-1),'2028-02-29');
  assert.equal(monthGrid('2027-02-01').cells.at(-1),'2027-02-28');
  assert.equal(monthGrid('2027-01-31',-1).cells[2],'2026-12-01');
  assert.equal(monthGrid('2026-12-31',1).key,'2027-01');
});
