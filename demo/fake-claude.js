// A stand-in for the Claude API, to run the demo without a key or costs.
// It is NOT AI: it answers with a simple rule, in the same JSON shape as the
// real API. Start it with "node demo/fake-claude.js".

const http = require('node:http');

const PLACE_WORDS = /\b(rue|avenue|av|route|cité|cite|résidence|residence|immeuble|près|pres|hay)\b|نهج|شارع|حي|بجنب|قدام/i;

function answer(order) {
  const ok = PLACE_WORDS.test(order.address);
  const tunisian = order.language === 'tunisian';
  let message = tunisian
    ? `عسلامة ${order.first_name}، معاك ${order.shop}. الكوموند متاعك رقم ${order.order_number} بقيمة ${order.total_text} حاضرة، والخلاص وقت اللي توصلك.`
    : `Bonjour ${order.first_name}, ici ${order.shop}. Votre commande n° ${order.order_number} de ${order.total_text} est prête, à payer à la livraison.`;
  if (!ok) {
    message += tunisian ? ' تنجم تعطينا العنوان بالتفصيل؟' : ' Pouvez-vous nous donner la rue ou un point de repère ?';
  }
  message += tunisian ? ' تأكدلنا الكوموند؟' : ' Vous confirmez ?';
  return { address_ok: ok, address_problem: ok ? '' : 'no street, neighbourhood or landmark', message };
}

const server = http.createServer((req, res) => {
  let body = '';
  req.on('data', (part) => (body += part));
  req.on('end', () => {
    res.setHeader('content-type', 'application/json');
    try {
      const order = JSON.parse(JSON.parse(body).messages[0].content);
      console.log(`order ${order.order_number}: ${order.address}`);
      res.end(
        JSON.stringify({
          type: 'message',
          role: 'assistant',
          model: 'fake-claude',
          stop_reason: 'end_turn',
          content: [{ type: 'text', text: JSON.stringify(answer(order)) }],
        }),
      );
    } catch {
      res.statusCode = 400;
      res.end(JSON.stringify({ type: 'error', error: { type: 'invalid_request_error', message: 'bad demo request' } }));
    }
  });
});

const port = Number(process.env.PORT || 5999);
server.listen(port, '127.0.0.1', () => console.log(`fake Claude API on http://127.0.0.1:${port}/v1/messages`));
