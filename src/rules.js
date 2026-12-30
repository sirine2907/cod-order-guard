const { isLandline, looksFake } = require('./phone');

// The checks that do not need AI. Each one adds a level and a reason in plain
// words, and the order gets the worst level found.

const READY = 'ready to confirm';
const CALL = 'call first';
const RISKY = 'risky';
const LEVELS = [READY, CALL, RISKY];

const HOUR = 60 * 60 * 1000;

/** The more serious of two statuses. */
function worstStatus(a, b) {
  return LEVELS[Math.max(LEVELS.indexOf(a), LEVELS.indexOf(b))];
}

/**
 * @param {object} order   Clean order from readOrder().
 * @param {object[]} rows  Rows already in the sheet.
 * @param {object} limits  duplicateMinutes, maxOrdersPerDay, highTotal.
 */
function checkOrder(order, rows, limits) {
  const found = [];
  const add = (level, reason) => found.push({ level, reason });

  // The sheet can give numbers back for text columns, so compare as text.
  const samePhone = order.phone_digits
    ? rows.filter((row) => String(row.phone || '').replace(/\D/g, '').endsWith(order.phone_digits))
    : [];
  const result = (row) => String(row.result || '').trim().toLowerCase();
  const refused = samePhone.filter((row) => result(row) === 'refused').length;
  const delivered = samePhone.filter((row) => result(row) === 'delivered').length;
  const age = (row) => new Date(order.ordered_at) - new Date(row.ordered_at);

  // Phone
  if (!order.phone_digits) {
    add(RISKY, 'phone number is not valid');
  } else if (looksFake(order.phone_digits)) {
    add(RISKY, 'phone number looks made up');
  } else if (isLandline(order.phone_digits)) {
    add(CALL, 'landline, cannot get WhatsApp');
  }

  // Past parcels
  if (refused > 0 && refused >= delivered) {
    add(RISKY, `already refused ${refused} parcel(s)`);
  } else if (refused > 0) {
    add(CALL, `refused ${refused} parcel(s) but accepted ${delivered}`);
  }

  // Several orders close together
  const twin = samePhone.find(
    (row) => row.cart_key === order.cart_key && Math.abs(age(row)) <= limits.duplicateMinutes * 60 * 1000,
  );
  if (twin) {
    add(CALL, `same cart as order ${twin.order_number}, maybe sent twice`);
  }
  const lastDay = samePhone.filter((row) => Math.abs(age(row)) <= 24 * HOUR).length + 1;
  if (lastDay > limits.maxOrdersPerDay) {
    add(RISKY, `${lastDay} orders in 24 hours from this phone`);
  }

  // Money: a big first order is worth a call
  if (order.total >= limits.highTotal && delivered === 0) {
    add(CALL, `large order (${order.total_text}) from a new customer`);
  }

  // Address: only the obvious cases, the AI step reads the others
  if (order.address.replace(/[^\p{L}\p{N}]/gu, '').length < 5) {
    add(CALL, 'address is missing or too short');
  }

  return {
    status: found.reduce((status, item) => worstStatus(status, item.level), READY),
    reasons: found.map((item) => item.reason),
    known_customer: delivered > 0,
  };
}

/** WooCommerce can send the same order twice. Only the first one counts. */
function alreadySaved(order, rows) {
  return rows.some((row) => String(row.order_id) === order.order_id);
}

module.exports = { checkOrder, alreadySaved, worstStatus, READY, CALL, RISKY };
