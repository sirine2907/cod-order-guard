// The n8n workflow, written as code. See build.js for how it becomes a JSON file.

// The columns a seller reads come first, the ones only the workflow needs come last.
const COLUMNS = [
  'order_number', 'status', 'reason', 'result', 'customer', 'phone', 'address', 'items',
  'total', 'message', 'whatsapp', 'ordered_at', 'order_id', 'cart_key',
];

/** One condition for an IF node: both texts are equal and not empty. */
function sameText(left, right) {
  const options = { caseSensitive: true, typeValidation: 'loose', version: 2 };
  return {
    conditions: {
      options,
      combinator: 'and',
      conditions: [
        { id: 'not-empty', leftValue: left, rightValue: '', operator: { type: 'string', operation: 'notEmpty', singleValue: true } },
        { id: 'same', leftValue: left, rightValue: right, operator: { type: 'string', operation: 'equals' } },
      ],
    },
    options: {},
  };
}

function answer(code, text) {
  return { respondWith: 'text', responseBody: text, options: { responseCode: code } };
}

function createWorkflow({ source, storage }) {
  const demo = storage === 'table';

  const settings = {
    shopName: 'Sahelia',
    // claude-haiku-5-5 also works here and costs much less.
    model: 'claude-opus-5-6',
    aiUrl: demo ? 'http://127.0.0.1:5999/v1/messages' : 'https://api.anthropic.com/v1/messages',
    duplicateMinutes: 60,
    maxOrdersPerDay: 3,
    highTotal: 300,
  };

  // Where the rows live: a Google Sheet, or an n8n data table for the demo.
  const table = { dataTableId: { __rl: true, mode: 'name', value: 'cod_orders' } };
  const sheet = {
    documentId: { __rl: true, mode: 'url', value: 'PASTE_YOUR_GOOGLE_SHEET_URL' },
    sheetName: { __rl: true, mode: 'name', value: 'orders' },
  };
  const autoMap = { mappingMode: 'autoMapInputData', value: {}, matchingColumns: [], schema: [] };
  const readRows = demo
    ? { type: 'n8n-nodes-base.dataTable', typeVersion: 1.1, parameters: { resource: 'row', operation: 'get', ...table, filters: {}, returnAll: true } }
    : { type: 'n8n-nodes-base.googleSheets', typeVersion: 4.7, parameters: { operation: 'read', ...sheet, options: {} } };
  const saveRow = demo
    ? { type: 'n8n-nodes-base.dataTable', typeVersion: 1.1, parameters: { resource: 'row', operation: 'insert', ...table, columns: autoMap, options: {} } }
    : {
        type: 'n8n-nodes-base.googleSheets',
        typeVersion: 4.7,
        // RAW: a customer who types "=IMPORTXML(...)" as a name stays plain text.
        parameters: { operation: 'append', ...sheet, columns: autoMap, options: { cellFormat: 'RAW', handlingExtraData: 'ignoreIt' } },
      };
  const retry = { retryOnFail: true, maxTries: 3, waitBetweenTries: 2000 };

  const nodes = [
    {
      name: 'New order',
      type: 'n8n-nodes-base.webhook',
      typeVersion: 2.1,
      position: [0, 0],
      webhookId: 'cod-order-guard',
      // The raw body is kept because the signature is made from the exact bytes.
      parameters: { httpMethod: 'POST', path: 'cod-order', responseMode: 'responseNode', options: { rawBody: true } },
    },
    {
      name: 'Compute signature',
      type: 'n8n-nodes-base.crypto',
      typeVersion: 2,
      position: [220, 0],
      parameters: { action: 'hmac', binaryData: true, binaryPropertyName: 'data', type: 'SHA256', dataPropertyName: 'signature', encoding: 'base64' },
    },
    {
      name: 'Signature is right?',
      type: 'n8n-nodes-base.if',
      typeVersion: 2.2,
      position: [440, 0],
      parameters: sameText("={{ $json.headers['x-wc-webhook-signature'] }}", '={{ $json.signature }}'),
    },
    {
      name: 'Say OK',
      type: 'n8n-nodes-base.respondToWebhook',
      typeVersion: 1.4,
      position: [660, -120],
      parameters: answer(200, 'ok'),
    },
    {
      name: 'WooCommerce test call?',
      type: 'n8n-nodes-base.if',
      typeVersion: 2.2,
      position: [660, 160],
      // Saving the webhook in WooCommerce sends only "webhook_id=3", without a signature.
      parameters: sameText("={{ Object.keys($json.body || {}).join() }}", 'webhook_id'),
    },
    {
      name: 'Say hello',
      type: 'n8n-nodes-base.respondToWebhook',
      typeVersion: 1.4,
      position: [900, 80],
      parameters: answer(200, 'ready'),
    },
    {
      name: 'Refuse',
      type: 'n8n-nodes-base.respondToWebhook',
      typeVersion: 1.4,
      position: [900, 260],
      parameters: answer(401, 'wrong signature'),
    },
    {
      name: 'Settings',
      type: 'n8n-nodes-base.set',
      typeVersion: 3.4,
      position: [880, -120],
      parameters: {
        assignments: {
          assignments: Object.entries(settings).map(([name, value]) => ({ id: name, name, value, type: typeof value })),
        },
        options: {},
      },
    },
    {
      name: 'Read order',
      type: 'n8n-nodes-base.code',
      typeVersion: 2,
      position: [1100, -120],
      parameters: {
        jsCode: `${source('phone', 'governorates', 'order')}

// --- n8n ---
const wooOrder = $('New order').first().json.body;
return shouldCheck(wooOrder) ? [{ json: readOrder(wooOrder) }] : [];`,
      },
    },
    { name: 'Get past orders', position: [1320, -120], alwaysOutputData: true, ...retry, ...readRows },
    {
      name: 'Check the rules',
      type: 'n8n-nodes-base.code',
      typeVersion: 2,
      position: [1540, -120],
      parameters: {
        jsCode: `${source('phone', 'governorates', 'order', 'rules', 'ai')}

// --- n8n ---
const settings = $('Settings').first().json;
const order = $('Read order').first().json;
const rows = $input.all().map((item) => item.json).filter((row) => row.order_id);

if (alreadySaved(order, rows)) {
  return [];
}
return [{ json: { order, check: checkOrder(order, rows, settings), request: aiRequest(order, settings) } }];`,
      },
    },
    {
      name: 'Ask Claude',
      type: 'n8n-nodes-base.httpRequest',
      typeVersion: 4.2,
      position: [1760, -120],
      retryOnFail: true,
      maxTries: 2,
      waitBetweenTries: 2000,
      // If the API is down the order must still reach the sheet.
      onError: 'continueRegularOutput',
      parameters: {
        method: 'POST',
        url: "={{ $('Settings').first().json.aiUrl }}",
        ...(demo ? {} : { authentication: 'genericCredentialType', genericAuthType: 'httpHeaderAuth' }),
        sendHeaders: true,
        headerParameters: { parameters: [{ name: 'anthropic-version', value: '2026-10-21' }] },
        sendBody: true,
        specifyBody: 'json',
        jsonBody: '={{ JSON.stringify($json.request) }}',
        options: { timeout: 60000 },
      },
    },
    {
      name: 'Decide',
      type: 'n8n-nodes-base.code',
      typeVersion: 2,
      position: [1980, -120],
      parameters: {
        jsCode: `${source('phone', 'governorates', 'order', 'rules', 'message', 'ai', 'decide')}

// --- n8n ---
const { order, check } = $('Check the rules').first().json;
return [{ json: buildRow(order, check, $input.first().json, $('Settings').first().json) }];`,
      },
    },
    { name: 'Save row', position: [2200, -120], ...retry, ...saveRow },
  ];

  if (demo) {
    nodes.push(
      { name: 'Start here once', type: 'n8n-nodes-base.manualTrigger', typeVersion: 1, position: [0, 360], parameters: {} },
      {
        name: 'Create the table',
        type: 'n8n-nodes-base.dataTable',
        typeVersion: 1.1,
        position: [220, 360],
        parameters: {
          resource: 'table',
          operation: 'create',
          tableName: 'cod_orders',
          columns: { column: COLUMNS.map((name) => ({ name, type: name === 'total' ? 'number' : 'string' })) },
          options: { createIfNotExists: true },
        },
      },
    );
  }

  const to = (...names) => names.map((node) => ({ node, type: 'main', index: 0 }));
  return {
    name: demo ? 'COD order guard (demo)' : 'COD order guard',
    nodes: nodes.map((node) => ({ id: node.name.toLowerCase().replace(/[^a-z]+/g, '-'), ...node })),
    connections: {
      'New order': { main: [to('Compute signature')] },
      'Compute signature': { main: [to('Signature is right?')] },
      'Signature is right?': { main: [to('Say OK'), to('WooCommerce test call?')] },
      'WooCommerce test call?': { main: [to('Say hello'), to('Refuse')] },
      'Say OK': { main: [to('Settings')] },
      Settings: { main: [to('Read order')] },
      'Read order': { main: [to('Get past orders')] },
      'Get past orders': { main: [to('Check the rules')] },
      'Check the rules': { main: [to('Ask Claude')] },
      'Ask Claude': { main: [to('Decide')] },
      Decide: { main: [to('Save row')] },
      ...(demo ? { 'Start here once': { main: [to('Create the table')] } } : {}),
    },
    settings: { executionOrder: 'v1', timezone: 'Africa/Tunis' },
  };
}

module.exports = { createWorkflow, COLUMNS };
