import test from 'node:test';
import assert from 'node:assert/strict';
import {mergeBookings} from '../src/utils/bookingMerge.js';

for (const versioned of [true, false]) {
  test('Delayed Accepted cannot undo Start Work, revision present = '+versioned, () => {
    const saved = {id:42, status:'work_started', revision:versioned ? 5 : undefined};
    const delayed = {id:'42', status:'accepted', revision:versioned ? 2 : undefined};
    const [result] = mergeBookings([saved], [delayed]);
    assert.equal(result.status, 'work_started');
    assert.equal(result.revision, saved.revision);
  });
}
test('Completion advances and a late response preserves payment and feedback', () => {
  const [done] = mergeBookings([{id:1,status:'work_started'}], [{id:1,status:'completed'}]);
  assert.equal(done.status, 'completed');
  const paid = {...done,payment_status:'paid',feedback_rating:5,feedback_text:'Good'};
  const [final] = mergeBookings([paid],[{id:1,status:'accepted',payment_status:'pending',feedback_rating:null}]);
  assert.equal(final.status,'completed');
  assert.equal(final.payment_status,'paid');
  assert.equal(final.feedback_rating,5);
  assert.equal(final.feedback_text,'Good');
});
