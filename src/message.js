// The confirmation message and its WhatsApp link.

/** Safe message used when the AI step has no usable answer. */
function templateMessage(order, shopName) {
  if (order.language === 'tunisian') {
    return `عسلامة ${order.first_name}، معاك ${shopName}. وصلتنا الكوموند متاعك رقم ${order.order_number} بقيمة ${order.total_text}، والخلاص وقت اللي توصلك. تأكدلنا الكوموند؟ جاوبنا بـ "إيه" باش نبعثوهالك.`;
  }
  return `Bonjour ${order.first_name}, ici ${shopName}. Nous avons bien reçu votre commande n° ${order.order_number} de ${order.total_text}, à payer à la livraison. Pouvez-vous la confirmer en répondant « oui » ?`;
}

/** wa.me opens WhatsApp with the text ready. The seller still presses send. */
function whatsappLink(phoneDigitsOnly, message) {
  return `https://wa.me/216${phoneDigitsOnly}?text=${encodeURIComponent(message)}`;
}

module.exports = { templateMessage, whatsappLink };
