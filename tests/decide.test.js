const test = require('node:test');
const assert = require('node:assert/strict');
const { readOrder } = require('../src/order');
const { checkOrder } = require('../src/rules');
const { buildRow } = require('../src/decide');
const { wooOrder, aiReply, settings } = require('./helpers');

const message = 'Bonjour Amel, votre commande 118 de 54,000 TND est prête. Vous confirmez ?';

function row(woo, reply) {
  const order = readOrder(woo);
  return buildRow(order, checkOrder(order, [], settings), reply, settings);
}

test('a good order keeps the AI message and gets a WhatsApp link', () => {
  const result = row(wooOrder(), aiReply({ address_ok: true, address_problem: '', message }));
  assert.equal(result.status, 'ready to confirm');
  assert.equal(result.message, message);
  assert.equal(result.address, '12 rue de Monastir, Sousse');
  assert.equal(result.whatsapp, `https://wa.me/21622123456?text=${encodeURIComponent(message)}`);
});

test('a vague address means call first, with the reason', () => {
  const result = row(wooOrder(), aiReply({ address_ok: false, address_problem: 'no street or landmark', message }));
  assert.equal(result.status, 'call first');
  assert.equal(result.reason, 'address: no street or landmark');
});

test('the AI cannot make a risky order look good', () => {
  const woo = wooOrder({ billing: { ...wooOrder().billing, phone: '12345' } });
  const result = row(woo, aiReply({ address_ok: true, address_problem: '', message }));
  assert.equal(result.status, 'risky');
  assert.equal(result.whatsapp, '');
});

test('without the AI the order still arrives, as call first with the safe message', () => {
  const result = row(wooOrder(), { error: 'timeout' });
  assert.equal(result.status, 'call first');
  assert.match(result.reason, /AI check did not run/);
  assert.match(result.message, /^Bonjour Amel, ici Sahelia\..*118.*54,000 TND/);
});

test('an unusable AI message is replaced, the address answer is kept', () => {
  const result = row(wooOrder(), aiReply({ address_ok: true, address_problem: '', message: 'Payez sur https://bad.example' }));
  assert.equal(result.status, 'ready to confirm');
  assert.match(result.message, /^Bonjour Amel, ici Sahelia/);
});

test('landlines get no WhatsApp link', () => {
  const woo = wooOrder({ billing: { ...wooOrder().billing, phone: '73 123 456' } });
  assert.equal(row(woo, null).whatsapp, '');
});
