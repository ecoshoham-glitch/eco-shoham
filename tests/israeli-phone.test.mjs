// בדיקות לבדיקת מספר טלפון ישראלי בטופס ההרשמה.
// הרצה: node tests/israeli-phone.test.mjs
import assert from 'node:assert/strict';
import { normalizeIsraeliPhone, isValidIsraeliPhone, formatIsraeliPhone } from '../src/lib/israeliPhone.js';

const valid = [
  ['050-1234567', '0501234567'],
  ['0501234567', '0501234567'],
  ['050 123 4567', '0501234567'],
  ['+972501234567', '0501234567'],
  ['+972-50-123-4567', '0501234567'],
  ['972501234567', '0501234567'],
  ['00972501234567', '0501234567'],
  ['+972 050-1234567', '0501234567'],
  ['03-1234567', '031234567'],
  ['(08) 9123456', '089123456'],
  ['077-1234567', '0771234567'],
];
for (const [input, expected] of valid) {
  assert.equal(normalizeIsraeliPhone(input), expected, `should accept ${input}`);
  assert.ok(isValidIsraeliPhone(input));
}

const invalid = ['', '   ', '123', '050-123456', '050-12345678', '5012345678', '06-1234567',
  '01-1234567', 'abc', '050-12a4567', '+1 212 555 1234', '0000000000'];
for (const input of invalid) {
  assert.equal(normalizeIsraeliPhone(input), null, `should reject "${input}"`);
}

assert.equal(formatIsraeliPhone('0501234567'), '050-1234567');
assert.equal(formatIsraeliPhone('+972501234567'), '050-1234567');
assert.equal(formatIsraeliPhone('031234567'), '03-1234567');

console.log(`ok — ${valid.length} valid, ${invalid.length} invalid, 3 format cases`);
