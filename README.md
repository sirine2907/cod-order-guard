# COD Order Guard

[![CI](https://github.com/sirine2907/cod-order-guard/actions/workflows/ci.yml/badge.svg)](https://github.com/sirine2907/cod-order-guard/actions/workflows/ci.yml)

An n8n workflow that checks cash-on-delivery orders **before** the parcel leaves.

In Tunisia most online orders are paid at the door. When the phone number is wrong, the address is vague or the customer changes their mind, the parcel comes back and the seller pays for the trip. This workflow reads each new WooCommerce order and gives the seller a status, the reason for it, and a WhatsApp message in French or Tunisian, ready to send.

![Table of checked orders, each with a status and a reason](docs/screenshots/table.png)

[Watch the demo](docs/demo.webm) (about 1 minute; download it to play it).

| Status | Example reason |
| --- | --- |
| `ready to confirm` | nothing to report |
| `call first` | same cart as order 9001, maybe sent twice |
| `risky` | already refused 1 parcel(s) |

Only the customer can confirm an order, so the seller fills the `result` column with `confirmed`, `delivered` or `refused`. The next order from that phone number uses this history.

## How it works

![The n8n workflow](docs/screenshots/workflow.png)

1. WooCommerce sends its standard *order created* webhook. The workflow checks the HMAC signature and answers 401 if it is wrong.
2. Plain rules check the phone, past refusals, repeated carts, the number of orders per day and large first orders.
3. Claude reads the address, because "near the pharmacy, Hay Riadh" is fine for a courier and "centre ville" is not. It also writes the message.
4. The order goes to a Google Sheet with a WhatsApp link. The seller reads the message and presses send.

## Design choices

- **Rules first, AI second.** What a rule can decide is decided by a rule: it is free, tested and easy to explain to a seller.
- **The AI can only make an order more serious.** It cannot turn `risky` into `ready to confirm`.
- **The AI message is checked before use.** The order number and total must be exact, with no links and in the right language. If not, a ready-made message is used.
- **If the AI is down, no order is lost.** It arrives as `call first` with the ready-made message.
- **Less personal data.** The AI does not get the phone number, the family name or the email.
- **The code in n8n is the tested code.** The logic is in `src/` and `npm run build` writes it into the workflow files. CI fails if they are different.

## Try it without any account

The demo version keeps the rows in an n8n data table, and a small local server answers in place of the Claude API. That server follows a simple rule. It is not AI.

You need Node 24 and Git Bash on Windows.

```bash
node demo/fake-claude.js       # terminal 1
bash demo/run-local.sh         # terminal 2, n8n on http://localhost:5678
```

1. Create the n8n account it asks for (it stays on your computer) and import `workflow/cod-order-guard.demo.json`.
2. In **Compute signature**, create a Crypto credential with the Hmac Secret `demo-secret`.
3. Run **Start here once** to create the table, then publish the workflow.
4. Send the demo orders:

```bash
node demo/send-orders.js            # six orders, one for each situation
node demo/send-orders.js --forged   # wrong signature: 401
```

For a real shop, follow [docs/setup.md](docs/setup.md).

## Tests

```bash
npm test
```

The unit tests cover the rules, the AI answer checks and the code inside the built workflow files. They need no install and no network.

I also ran the demo version in n8n 2.50 with orders placed in the checkout of [Sahelia](https://github.com/sirine2907/woocommerce-local-shop), my WooCommerce shop, in French and in Arabic.

## Limits

- The Google Sheets version and the real Claude API have not been run end to end yet. The tests above used the demo version.
- The limits (60 minutes, 3 orders a day, 300 TND) are starting values, not measured on real sales. They are in the **Settings** node.
- WooCommerce does not send a failed webhook again. If n8n is off when an order comes in, that order is missing from the sheet.
- A customer who uses another phone number looks like a new customer.
- The sheet is read in full for each order. That is fine for a small shop, but a big one needs a database.

## Files

```
src/         rules, AI request and checks, message
workflow/    the n8n workflow as code, and the two files to import
tests/       unit tests
demo/        demo orders, stand-in for the Claude API, start script
wordpress/   helper for webhooks on a local shop
docs/        setup guide, sheet template, screenshots
```

## Licence

[MIT](LICENSE)
