const test = require('node:test');
const assert = require('node:assert/strict');
const { readOrder, shouldCheck, cartKey } = require('../src/order');
const { wooOrder } = require('./helpers');

test('keeps the useful fields of a WooCommerce order', () => {
  const order = readOrder(wooOrder());
  assert.equal(order.customer, 'Amel Ben Salah');
  assert.equal(order.phone, '+216 22 123 456');
  assert.equal(order.governorate, 'Sousse');
  assert.equal(order.total_text, '54,000 TND');
  assert.equal(order.ordered_at, '2026-12-30T10:00:00.000Z');
  assert.equal(order.language, 'french');
});

test('uses the shipping address when there is one', () => {
  const order = readOrder(
    wooOrder({ shipping: { first_name: 'Sami', address_1: 'Cité Riadh', city: 'Sousse', state: 'TN51', phone: '55 000 111' } }),
  );
  assert.equal(order.first_name, 'Sami');
  assert.equal(order.address, 'Cité Riadh');
  assert.equal(order.phone_digits, '55000111');
});

test('Arabic product names mean a message in Tunisian', () => {
  const order = readOrder(wooOrder({ line_items: [{ product_id: 8, quantity: 1, name: 'سيروم مهدئ' }] }));
  assert.equal(order.language, 'tunisian');
});

test('a wrong phone is kept as typed so the seller can read it', () => {
  const order = readOrder(wooOrder({ billing: { first_name: 'Amel', phone: '12345' } }));
  assert.equal(order.phone_digits, '');
  assert.equal(order.phone, '12345');
});

test('the cart key does not depend on the product order', () => {
  const a = { product_id: 7, quantity: 1 };
  const b = { product_id: 9, variation_id: 12, quantity: 2 };
  assert.equal(cartKey([a, b]), cartKey([b, a]));
});

test('only active cash-on-delivery orders are checked', () => {
  assert.equal(shouldCheck(wooOrder()), true);
  assert.equal(shouldCheck(wooOrder({ payment_method: 'bacs' })), false);
  assert.equal(shouldCheck(wooOrder({ status: 'cancelled' })), false);
});
