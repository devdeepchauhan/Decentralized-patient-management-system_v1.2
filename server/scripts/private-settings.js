const fs = require('node:fs');
const path = require('node:path');
const { Writable } = require('node:stream');
const { createInterface } = require('node:readline/promises');
const dotenv = require('dotenv');

const file = path.join(__dirname, '..', '.env');

async function updateSettings(collect) {
  if (!process.stdin.isTTY) throw Error('Use an interactive terminal.');
  const original = fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : '';
  const config = dotenv.parse(original);
  const input = createInterface({
    input: process.stdin, terminal: true,
    output: new Writable({ write(_chunk, _enc, done) { done(); } })
  });
  async function ask(label) {
    process.stdout.write(label + ' (hidden): ');
    const value = await input.question('');
    process.stdout.write('\n');
    return value;
  }
  try {
    const settings = await collect(config, ask);
    const lines = original.split(/\r?\n/).filter(line =>
      !Object.hasOwn(settings, line.split('=')[0].trim()));
    for (const [key, value] of Object.entries(settings)) lines.push(key + '=' + value);
    fs.writeFileSync(file, lines.join('\n').trimEnd() + '\n', { mode: 0o600 });
    console.log('Saved in server/.env. Restart the server to apply changes.');
  } finally {
    input.close();
    process.stdin.pause();
    process.stdin.unref?.();
  }
}

module.exports = updateSettings;
