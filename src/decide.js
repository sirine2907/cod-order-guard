const { worstStatus, CALL } = require('./rules');
const { templateMessage, whatsappLink } = require('./message');
const { readAiAnswer, messageIsSafe } = require('./ai');

// Puts the rules and the AI answer together into one row for the sheet.

function buildRow(order, check, aiResponse, settings) {
  const reasons = [...check.reasons];
  let { status } = check;
  let message = templateMessage(order, settings.shopName);

  const answer = readAiAnswer(aiResponse);
  if (!answer) {
    // Nobody read the address, so a person should.
    status = worstStatus(status, CALL);
    reasons.push('AI check did not run, read the address yourself');
  } else {
    // The AI can make an order more serious, never less.
    if (!answer.address_ok) {
      status = worstStatus(status, CALL);
      reasons.push(`address: ${answer.address_problem || 'not clear'}`);
    }
    if (messageIsSafe(answer.message, order)) {
      message = answer.message;
    }
  }

  const canUseWhatsapp = /^[2459]/.test(order.phone_digits);
  return {
    order_id: order.order_id,
    order_number: order.order_number,
    ordered_at: order.ordered_at,
    status,
    reason: reasons.join('; ') || (check.known_customer ? 'known customer, nothing to report' : 'nothing to report'),
    customer: order.customer,
    phone: order.phone,
    // The city and the governorate often have the same name: write it once.
    address: [...new Set([order.address, order.city, order.governorate])].filter(Boolean).join(', '),
    items: order.items,
    total: order.total,
    message,
    whatsapp: canUseWhatsapp ? whatsappLink(order.phone_digits, message) : '',
    cart_key: order.cart_key,
  };
}

module.exports = { buildRow };
