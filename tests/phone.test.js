const test = require('node:test');
const assert = require('node:assert/strict');
const { phoneDigits, isLandline, looksFake, formatPhone } = require('../src/phone');

test('every way of typing a number gives the same 8 digits', () => {
  for (const typed of ['22123456', '22 123 456', '22-123-456', '+216 22 123 456', '0021622123456', '216 22.123.456']) {
    assert.equal(phoneDigits(typed), '22123456', typed);
  }
});

test('numbers that are not Tunisian give an empty string', () => {
  for (const typed of ['', undefined, '12345', '12345678', '+33 6 12 34 56 78', '221234567']) {
    assert.equal(phoneDigits(typed), '', String(typed));
  }
});

test('landlines are recognised', () => {
  assert.equal(isLandline('73123456'), true);
  assert.equal(isLandline('22123456'), false);
});

test('made-up numbers are recognised', () => {
  assert.equal(looksFake('22222222'), true);
  assert.equal(looksFake('23456789'), true);
  assert.equal(looksFake('22123456'), false);
  assert.equal(looksFake(''), false);
});

test('numbers are written one way', () => {
  assert.equal(formatPhone('22123456'), '+216 22 123 456');
});
