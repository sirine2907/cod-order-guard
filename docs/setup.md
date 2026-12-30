# Setup with a real shop

You need n8n 2.x, a WooCommerce shop, a Google account and a Claude API key.

## 1. The Google Sheet

1. Create an empty Google Sheet and import [`sheet-template.csv`](sheet-template.csv) (File > Import > Replace spreadsheet).
2. Rename the tab at the bottom to `orders`.
3. Select the `result` column, then Data > Data validation, and add a dropdown with `confirmed`, `delivered` and `refused`.
4. Optional: Format > Conditional formatting on the `status` column, one colour for each status.

Keep the names in the first row as they are. The workflow finds the columns by name.

## 2. The workflow

1. In n8n: Workflows > Import from file > `workflow/cod-order-guard.json`.
2. **Compute signature**: create a *Crypto* credential and put a long random text in *Hmac Secret*. You need the same text in step 3.
3. **Ask Claude**: create a *Header Auth* credential with the name `x-api-key` and your Claude API key as the value.
4. **Get past orders** and **Save row**: connect your Google account and choose your sheet and the `orders` tab.
5. **Settings**: shop name, AI model, and the limits for large orders and double orders.
6. If the demo version is published in the same n8n, unpublish it first: both use the same address. Publish the workflow and copy the *production* URL of the **New order** node.

## 3. The shop

WooCommerce > Settings > Advanced > Webhooks > Add webhook:

| Field | Value |
| --- | --- |
| Status | Active |
| Topic | Order created |
| Delivery URL | the production URL from n8n |
| Secret | the same text as the Hmac Secret |
| API version | WP REST API Integration v3 |

WooCommerce sends webhooks from a background queue, so an order can take a minute or more to arrive on a quiet shop. A real cron job for `wp-cron.php` keeps it regular.

WordPress does not call local addresses. If both the shop and n8n run on your computer, copy `wordpress/local-webhook.php` to `wp-content/mu-plugins/` on the local shop and use `http://localhost:5678/webhook/cod-order` as the address. If deliveries fail, read WooCommerce > Status > Logs > webhooks-delivery.

## 4. Every day

1. Filter the sheet on `status`.
2. For `ready to confirm`, open the `whatsapp` link, read the message and press send. For `call first` and `risky`, read the `reason` first.
3. When something happens, choose it in `result`: `confirmed`, `delivered` or `refused`.

Step 3 matters: `refused` and `delivered` are how the workflow recognises the customer next time.

## Personal data

The sheet holds names, phones and addresses, so share it only with the people who prepare the orders. The AI gets the first name, the address, the products and the total. It does not get the phone number, the family name or the email. Tell your customers about both services in the shop's privacy policy.
