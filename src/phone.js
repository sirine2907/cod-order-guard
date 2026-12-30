// Tunisian phone numbers: 8 digits after the country code +216.

/** The 8 local digits, or '' if this is not a Tunisian number. */
function phoneDigits(phone) {
  let digits = String(phone || '').replace(/\D/g, '');

  // Drop the country code, written as +216 or 00216.
  if (digits.length === 13 && digits.startsWith('00216')) {
    digits = digits.slice(5);
  } else if (digits.length === 11 && digits.startsWith('216')) {
    digits = digits.slice(3);
  }

  // Mobiles start with 2, 4, 5 or 9, landlines with 3 or 7.
  return /^[234579]\d{7}$/.test(digits) ? digits : '';
}

/** Landlines cannot receive WhatsApp messages. */
function isLandline(digits) {
  return /^[37]/.test(digits);
}

/** Right length, but clearly typed at random: 22222222 or 23456789. */
function looksFake(digits) {
  const allSame = /^(\d)\1{7}$/.test(digits);
  const inOrder = '0123456789'.includes(digits) || '9876543210'.includes(digits);
  return digits !== '' && (allSame || inOrder);
}

/** 22123456 -> +216 22 123 456 */
function formatPhone(digits) {
  return `+216 ${digits.slice(0, 2)} ${digits.slice(2, 5)} ${digits.slice(5)}`;
}

module.exports = { phoneDigits, isLandline, looksFake, formatPhone };
