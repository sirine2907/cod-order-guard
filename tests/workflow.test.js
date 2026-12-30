const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { wooOrder, sheetRow, aiReply, settings } = require('./helpers');

const load = (name) => JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'workflow', name), 'utf8'));

/** Runs the text of a Code node, with small stand-ins for n8n's $ and $input. */
function runCodeNode(workflow, name, input, others) {
  const { jsCode } = workflow.nodes.find((node) => node.name === name).parameters;
  const $ = (node) => ({ first: () => ({ json: others[node] }) });
  const items = input.map((json) => ({ json }));
  const $input = { first: () => items[0], all: () => items };
  return new Function('$', '$input', jsCode)($, $input).map((item) => item.json);
}

/** The whole path of one order through the three Code nodes. */
function runOrder(workflow, woo, rows, reply) {
  const [order] = runCodeNode(workflow, 'Read order', [{}], { 'New order': { body: woo } });
  if (!order) return null;
  const [checked] = runCodeNode(workflow, 'Check the rules', rows, { Settings: settings, 'Read order': order });
  if (!checked) return null;
  return runCodeNode(workflow, 'Decide', [reply], { Settings: settings, 'Check the rules': checked })[0];
}

const reply = aiReply({ address_ok: true, address_problem: '', message: 'Commande 118, 54,000 TND. Vous confirmez ?' });

for (const name of ['cod-order-guard.json', 'cod-order-guard.demo.json']) {
  test(`${name}: an order goes through the code inside the file`, () => {
    const row = runOrder(load(name), wooOrder(), [{}], reply);
    assert.equal(row.status, 'ready to confirm');
    assert.equal(row.order_id, '118');
  });

  test(`${name}: orders sent twice or paid by bank are left out`, () => {
    assert.equal(runOrder(load(name), wooOrder(), [sheetRow({ order_id: 118 })], reply), null);
    assert.equal(runOrder(load(name), wooOrder({ payment_method: 'bacs' }), [{}], reply), null);
  });

  test(`${name}: every connection goes to a node that exists`, () => {
    const workflow = load(name);
    const names = workflow.nodes.map((node) => node.name);
    for (const [from, { main }] of Object.entries(workflow.connections)) {
      assert.ok(names.includes(from), from);
      main.flat().forEach((target) => assert.ok(names.includes(target.node), target.node));
    }
  });
}

test('the files hold no key or credential', () => {
  for (const name of ['cod-order-guard.json', 'cod-order-guard.demo.json']) {
    assert.equal(/sk-ant|"credentials"/.test(JSON.stringify(load(name))), false);
  }
});

test('the sheet template has a column for every field of a row', () => {
  const template = fs.readFileSync(path.join(__dirname, '..', 'docs', 'sheet-template.csv'), 'utf8').trim().split(',');
  const row = runOrder(load('cod-order-guard.json'), wooOrder(), [{}], reply);
  assert.deepEqual([...Object.keys(row), 'result'].sort(), [...template].sort());
});
