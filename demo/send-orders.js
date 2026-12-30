// Sends the demo orders to n8n, signed like WooCommerce signs them.
//
//   node demo/send-orders.js            all the demo orders
//   node demo/send-orders.js 9003       only this one
//   node demo/send-orders.js --forged   one order with a wrong signature
//
// WEBHOOK_URL and WEBHOOK_SECRET can be set in the environment.

const crypto = require('node:crypto');
const demoOrders = require('./orders');

const url = process.env.WEBHOOK_URL || 'http://127.0.0.1:5678/webhook/cod-order';
const secret = process.env.WEBHOOK_SECRET || 'demo-secret';

async function send(order, key) {
  const body = JSON.stringify(order);
  const response = await fetch(url, {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      'x-wc-webhook-topic': 'order.created',
      'x-wc-webhook-signature': crypto.createHmac('sha256', key).update(body).digest('base64'),
    },
    body,
  });
  return response.status;
}

async function main() {
  const choice = process.argv[2];
  if (choice === '--forged') {
    console.log('forged order:', await send(demoOrders[0].order, 'not-the-secret'));
    return;
  }
  for (const { order, expect, why } of demoOrders) {
    if (choice && choice !== String(order.id)) continue;
    console.log(`order ${order.id}: HTTP ${await send(order, secret)}, expected "${expect}"${why ? ` (${why})` : ''}`);
    // One at a time, so the double order finds the first one in the sheet.
    await new Promise((resolve) => setTimeout(resolve, 2500));
  }
}

main().catch((error) => {
  console.error(`Could not reach ${url}: ${error.message}`);
  process.exitCode = 1;
});
