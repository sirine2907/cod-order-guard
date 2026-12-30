const { phoneDigits, formatPhone } = require('./phone');
const { governorateName } = require('./governorates');

// Turns the big WooCommerce order into the few fields the workflow needs.

/** 54 -> "54,000 TND", the way prices are written in Tunisia. */
function formatTotal(total) {
  return `${Number(total).toFixed(3).replace('.', ',')} TND`;
}

/** Customers of the Arabic shop get Arabic product names in their order. */
function hasArabic(text) {
  return /[\u0600-\u06FF]/.test(text);
}

/**
 * "Same cart" key: product ids and quantities, in a fixed order.
 * Two orders with the same products give the same text.
 */
function cartKey(lineItems) {
  return lineItems
    .map((item) => `${item.variation_id || item.product_id}x${item.quantity}`)
    .sort()
    .join('+');
}

function readOrder(wooOrder) {
  const billing = wooOrder.billing || {};
  const shipping = wooOrder.shipping || {};
  const lineItems = wooOrder.line_items || [];

  // The parcel goes to the shipping address. WooCommerce leaves it empty
  // when it is the same as the billing one.
  const place = shipping.address_1 ? shipping : billing;
  const digits = phoneDigits(shipping.phone || billing.phone);
  const items = lineItems.map((item) => `${item.quantity} x ${item.name}`).join(', ');
  const firstName = String(place.first_name || billing.first_name || '').trim();
  const address = [place.address_1, place.address_2].filter(Boolean).join(', ').trim();

  return {
    order_id: String(wooOrder.id),
    order_number: String(wooOrder.number || wooOrder.id),
    // WooCommerce sends UTC without the final "Z".
    ordered_at: new Date(`${wooOrder.date_created_gmt}Z`).toISOString(),
    first_name: firstName,
    customer: [firstName, place.last_name || billing.last_name].filter(Boolean).join(' '),
    phone_digits: digits,
    phone: digits ? formatPhone(digits) : String(shipping.phone || billing.phone || ''),
    address,
    city: String(place.city || '').trim(),
    governorate: governorateName(place.state),
    items,
    cart_key: cartKey(lineItems),
    total: Number(wooOrder.total),
    total_text: formatTotal(wooOrder.total),
    language: hasArabic(`${items} ${firstName} ${address}`) ? 'tunisian' : 'french',
  };
}

/** Only new cash-on-delivery orders are checked. */
function shouldCheck(wooOrder) {
  return wooOrder.payment_method === 'cod' && ['processing', 'on-hold', 'pending'].includes(wooOrder.status);
}

module.exports = { readOrder, shouldCheck, formatTotal, hasArabic, cartKey };
