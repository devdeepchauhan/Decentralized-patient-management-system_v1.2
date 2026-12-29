const fs = require('node:fs');
const path = require('node:path');
const { Writable } = require('node:stream');
const { createInterface } = require('node:readline/promises');
const dotenv = require('dotenv');

const file = path.join(__dirname, '..', '.env');

async function updateSettings(collect, { renderOwner = false } = {}) {
  if (!process.stdin.isTTY) throw Error('Use an interactive terminal.');
  const original = fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : '';
  const local = dotenv.parse(original);
  // Only carry the owner's identity into the separate production setup.
  const config = renderOwner ? { ADMIN_EMAIL: local.ADMIN_EMAIL, ADMIN_NAME: local.ADMIN_NAME } : local;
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
    if (renderOwner) {
      const keys = ['ADMIN_EMAIL', 'ADMIN_NAME', 'ADMIN_PASSWORD_HASH', 'AUTH_SECRET'];
      const contents = keys.map(key => key + '=' + settings[key]).join('\n') + '\n';
      fs.writeFileSync(file + '.render-owner', contents, { mode: 0o600 });
      console.log('Saved four private settings in server/.env.render-owner. Import only this file in Render. Your local login is unchanged.');
      return;
    }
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
