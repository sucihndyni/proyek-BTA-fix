import assert from 'node:assert/strict';
import test from 'node:test';
import { calculateMemberMonthlyDues, getWeeklySessionCount, } from './memberDues.js';
test('counts one weekly session for each scheduled weekday occurrence', () => {
    assert.equal(getWeeklySessionCount(['senin', 'kamis']), 2);
    assert.equal(calculateMemberMonthlyDues(['senin', 'kamis']), 2_000_000);
});
test('monthly dues use four sessions for every weekly slot', () => {
    assert.equal(calculateMemberMonthlyDues(['senin']), 1_000_000);
});
test('returns zero for an empty schedule', () => {
    assert.equal(calculateMemberMonthlyDues([]), 0);
});
