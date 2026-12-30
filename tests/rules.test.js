const test = require('node:test');
const assert = require('node:assert/strict');
const { readOrder } = require('../src/order');
const { checkOrder, alreadySaved, worstStatus } = require('../src/rules');
const { wooOrder, sheetRow, settings } = require('./helpers');

const check = (woo, rows = []) => checkOrder(readOrder(woo), rows, settings);
const withBilling = (changes) => wooOrder({ billing: { ...wooOrder().billing, ...changes } });

test('a normal order is ready to confirm', () => {
  assert.deepEqual(check(wooOrder()), { status: 'ready to confirm', reasons: [], known_customer: false });
});

test('wrong and made-up phones are risky, landlines need a call', () => {
  assert.equal(check(withBilling({ phone: '12345' })).status, 'risky');
  assert.equal(check(withBilling({ phone: '22222222' })).status, 'risky');
  assert.equal(check(withBilling({ phone: '73123456' })).status, 'call first');
});

test('a phone that refused a parcel is risky', () => {
  const { status, reasons } = check(wooOrder(), [sheetRow({ result: 'Refused ' })]);
  assert.equal(status, 'risky');
  assert.match(reasons[0], /already refused 1/);
});

test('one refusal among accepted parcels only needs a call', () => {
  const rows = [
    sheetRow({ order_id: '1', result: 'refused' }),
    sheetRow({ order_id: '2', result: 'delivered' }),
    sheetRow({ order_id: '3', result: 'delivered' }),
  ];
  assert.equal(check(wooOrder(), rows).status, 'call first');
});

test('a loyal customer is not a risk', () => {
  const rows = [sheetRow({ result: 'delivered' })];
  const { status, known_customer } = check(wooOrder({ total: '400.000' }), rows);
  assert.equal(status, 'ready to confirm');
  assert.equal(known_customer, true);
});

test('refusals of other phones do not count', () => {
  assert.equal(check(wooOrder(), [sheetRow({ phone: '+216 55 000 111', result: 'refused' })]).status, 'ready to confirm');
});

test('orders without a valid phone are not matched with each other', () => {
  const { reasons } = check(withBilling({ phone: '' }), [sheetRow({ phone: '', result: 'refused' })]);
  assert.deepEqual(reasons, ['phone number is not valid']);
});

test('the same cart within an hour may be a double click', () => {
  const twin = { cart_key: '7x1', order_number: '117' };
  const soon = check(wooOrder(), [sheetRow({ ...twin, ordered_at: '2026-12-30T09:55:00.000Z' })]);
  assert.equal(soon.status, 'call first');
  assert.match(soon.reasons[0], /order 117/);

  const lastWeek = check(wooOrder(), [sheetRow({ ...twin, ordered_at: '2026-12-23T09:55:00.000Z' })]);
  assert.equal(lastWeek.status, 'ready to confirm');
});

test('too many orders in one day are risky', () => {
  const today = (id) => sheetRow({ order_id: id, ordered_at: '2026-12-30T08:00:00.000Z' });
  assert.equal(check(wooOrder(), [today('1'), today('2')]).status, 'ready to confirm');
  assert.equal(check(wooOrder(), [today('1'), today('2'), today('3')]).status, 'risky');
});

test('a large first order needs a call', () => {
  assert.equal(check(wooOrder({ total: '299.999' })).status, 'ready to confirm');
  assert.equal(check(wooOrder({ total: '300.000' })).status, 'call first');
});

test('a missing address needs a call', () => {
  assert.equal(check(withBilling({ address_1: '-- . --' })).status, 'call first');
});

test('the worst level wins', () => {
  const { status, reasons } = check(withBilling({ phone: '12345', address_1: '' }));
  assert.equal(status, 'risky');
  assert.equal(reasons.length, 2);
  assert.equal(worstStatus('risky', 'ready to confirm'), 'risky');
});

test('an order already in the sheet is found, even if the id came back as a number', () => {
  const order = readOrder(wooOrder());
  assert.equal(alreadySaved(order, [sheetRow({ order_id: 118 })]), true);
  assert.equal(alreadySaved(order, [sheetRow()]), false);
});
