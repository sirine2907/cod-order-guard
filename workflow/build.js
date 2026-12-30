// Builds the n8n workflow files from src/, so the code inside n8n is exactly
// the code the tests run.
//
//   workflow/cod-order-guard.json        Google Sheets, for real use
//   workflow/cod-order-guard.demo.json   n8n's own data table, no Google account needed
//
// "node workflow/build.js --check" changes nothing and fails if they are out of date.

const fs = require('node:fs');
const path = require('node:path');
const { createWorkflow } = require('./nodes');

const srcFolder = path.join(__dirname, '..', 'src');

/**
 * The text of some src/ files, ready to paste in a Code node: a Code node is a
 * single script, so the require and module.exports lines are taken out.
 */
function source(...names) {
  return names
    .map((name) =>
      fs
        .readFileSync(path.join(srcFolder, `${name}.js`), 'utf8')
        .replace(/^const \{[^}]*\} = require\(.*\);\n/gm, '')
        .replace(/^module\.exports = .*;\n/gm, '')
        .trim(),
    )
    .join('\n\n');
}

const files = {
  'cod-order-guard.json': createWorkflow({ source, storage: 'google' }),
  'cod-order-guard.demo.json': createWorkflow({ source, storage: 'table' }),
};

const checkOnly = process.argv.includes('--check');
for (const [name, workflow] of Object.entries(files)) {
  const file = path.join(__dirname, name);
  const text = `${JSON.stringify(workflow, null, 2)}\n`;
  if (!checkOnly) {
    fs.writeFileSync(file, text);
    console.log(`written: ${name}`);
  } else if (!fs.existsSync(file) || fs.readFileSync(file, 'utf8') !== text) {
    console.error(`${name} is out of date, run "npm run build"`);
    process.exitCode = 1;
  }
}
