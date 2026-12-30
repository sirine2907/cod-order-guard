// A normal WooCommerce order, with only the fields the workflow reads.
function wooOrder(changes = {}) {
  return {
    id: 118,
    number: '118',
    status: 'processing',
    payment_method: 'cod',
    date_created_gmt: '2026-12-30T10:00:00',
    total: '54.000',
    billing: {
      first_name: 'Amel',
      last_name: 'Ben Salah',
      address_1: '12 rue de Monastir',
      address_2: '',
      city: 'Sousse',
      state: 'TN51',
      phone: '+216 22 123 456',
    },
    shipping: {},
    line_items: [{ product_id: 7, variation_id: 0, quantity: 1, name: 'Sérum apaisant' }],
    ...changes,
  };
}

/** A row as it comes back from the sheet. */
function sheetRow(changes = {}) {
  return {
    order_id: '90',
    order_number: '90',
    ordered_at: '2026-11-01T10:00:00.000Z',
    phone: '+216 22 123 456',
    cart_key: '3x1',
    result: '',
    ...changes,
  };
}

/** A reply from the Messages API holding this answer. */
function aiReply(answer, changes = {}) {
  return {
    type: 'message',
    stop_reason: 'end_turn',
    content: [
      { type: 'thinking', thinking: '' },
      { type: 'text', text: JSON.stringify(answer) },
    ],
    ...changes,
  };
}

const settings = {
  shopName: 'Sahelia',
  model: 'claude-opus-5-6',
  duplicateMinutes: 60,
  maxOrdersPerDay: 3,
  highTotal: 300,
};

module.exports = { wooOrder, sheetRow, aiReply, settings };
