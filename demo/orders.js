// Made-up orders, one for each situation. The people and numbers do not exist.
// ids start at 9001 so they never meet the orders of a real shop.

const product = { product_id: 7, variation_id: 0, quantity: 1, name: 'Sérum apaisant' };

function order(id, minutesAgo, billing, changes = {}) {
  return {
    id,
    number: String(id),
    status: 'processing',
    payment_method: 'cod',
    date_created_gmt: new Date(Date.now() - minutesAgo * 60000).toISOString().slice(0, 19),
    total: '54.000',
    billing: { address_2: '', ...billing },
    shipping: {},
    line_items: [product],
    ...changes,
  };
}

const amel = { first_name: 'Amel', last_name: 'Ben Salah', address_1: '12 rue de Monastir', city: 'Sousse', state: 'TN51', phone: '+216 22 123 456' };

module.exports = [
  { expect: 'ready to confirm', order: order(9001, 50, amel) },
  { expect: 'call first', why: 'same cart twice', order: order(9002, 47, amel) },
  {
    expect: 'call first',
    why: 'vague address',
    order: order(9003, 40, { first_name: 'Sami', last_name: 'Trabelsi', address_1: 'centre ville', city: 'Sfax', state: 'TN61', phone: '+216 55 204 118' }),
  },
  {
    expect: 'risky',
    why: 'made-up phone',
    order: order(9004, 33, { first_name: 'Ali', last_name: 'A', address_1: 'rue de Tunis', city: 'Tunis', state: 'TN11', phone: '22222222' }),
  },
  {
    expect: 'ready to confirm',
    why: 'Arabic shop, message in Tunisian',
    order: order(
      9005,
      21,
      { first_name: 'سناء', last_name: 'المبروك', address_1: 'حي الرياض، بجنب الصيدلية', city: 'سوسة', state: 'TN51', phone: '+216 98 310 552' },
      { line_items: [{ ...product, product_id: 8, name: 'سيروم مهدئ' }] },
    ),
  },
  {
    expect: 'call first',
    why: 'large first order',
    order: order(
      9006,
      9,
      { first_name: 'Rim', last_name: 'Gharbi', address_1: 'Résidence El Yasmine, bloc B', city: 'Ariana', state: 'TN12', phone: '+216 27 640 913' },
      { total: '412.000', line_items: [{ ...product, quantity: 8 }] },
    ),
  },
];
