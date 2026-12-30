const test = require('node:test');
const assert = require('node:assert/strict');
const { readOrder } = require('../src/order');
const { aiRequest, readAiAnswer, messageIsSafe } = require('../src/ai');
const { wooOrder, aiReply, settings } = require('./helpers');

const order = readOrder(wooOrder());
const goodMessage = 'Bonjour Amel, votre commande 118 de 54,000 TND est prête. Vous confirmez ?';

test('the phone, family name and email are not sent to the AI', () => {
  const body = JSON.stringify(aiRequest(order, settings));
  assert.equal(body.includes('22 123 456'), false);
  assert.equal(body.includes('22123456'), false);
  assert.equal(body.includes('Ben Salah'), false);
});

test('reads the answer after a thinking block', () => {
  const answer = { address_ok: true, address_problem: '', message: goodMessage };
  assert.deepEqual(readAiAnswer(aiReply(answer)), answer);
});

test('errors, refusals and cut answers give null', () => {
  assert.equal(readAiAnswer(undefined), null);
  assert.equal(readAiAnswer({ error: { message: 'timeout' } }), null);
  assert.equal(readAiAnswer(aiReply({}, { stop_reason: 'refusal', content: [] })), null);
  assert.equal(readAiAnswer(aiReply({}, { stop_reason: 'max_tokens' })), null);
  assert.equal(readAiAnswer(aiReply({}, { content: [{ type: 'text', text: '{"address_ok": tr' }] })), null);
  assert.equal(readAiAnswer(aiReply({ message: 'no address answer' })), null);
});

test('a message with wrong facts, a link or the wrong language is not used', () => {
  assert.equal(messageIsSafe(goodMessage, order), true);
  assert.equal(messageIsSafe(goodMessage.replace('118', '119'), order), false);
  assert.equal(messageIsSafe(goodMessage.replace('54,000', '45,000'), order), false);
  assert.equal(messageIsSafe(`${goodMessage} https://example.com`, order), false);
  assert.equal(messageIsSafe('عسلامة أمال، الكوموند 118 بقيمة 54,000 TND، تأكدلنا؟', order), false);
});

test('the order number must be there on its own, not inside the total', () => {
  const order54 = { ...order, order_number: '54' };
  assert.equal(messageIsSafe('Bonjour Amel, votre commande de 54,000 TND ?', order54), false);
  assert.equal(messageIsSafe('Bonjour Amel, votre commande 54, total 54,000 TND ?', order54), true);
});
