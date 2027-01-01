import { test, expect } from '@playwright/test';
import { Wallet, getBytes, id, verifyMessage } from 'ethers';
import { reportMessage } from '../../server/utils/reportMessage.mjs';

const hosted = 'https://vaidya.example.invalid';
const patient = { id: 'p', role: 'PATIENT', hashId: 'test-patient', name: 'Test Patient' };

async function setup(page, { role = 'PATIENT', network = 'signed', mismatch = false, reject = false, noWallet = false } = {}) {
  const signer = Wallet.createRandom();
  const actor = role === 'PATIENT' ? patient : { id: 'd', role, name: 'Test Doctor', isVerified: true };
  const walletAddress = mismatch ? Wallet.createRandom().address : signer.address;
  const requests = [];
  const reports = [];
  const isLocal = network === 'local';
  await page.exposeFunction('testSign', hex => signer.signMessage(getBytes(hex)));
  if (!noWallet) await page.addInitScript(({ account, reject }) => {
    const handlers = {};
    let chain = '0x1';
    window.ethereum = {
      calls: [],
      on: (key, handler) => { handlers[key] = handler; },
      removeListener: key => { delete handlers[key]; },
      change: () => handlers.accountsChanged?.([]),
      async request({ method, params }) {
        this.calls.push(method);
        if (method === 'eth_requestAccounts' && reject) throw { code: 4001 };
        if (method === 'eth_accounts' || method === 'eth_requestAccounts') return [account];
        if (method === 'eth_chainId') return chain;
        if (method === 'wallet_switchEthereumChain') { chain = params[0].chainId; return null; }
        if (method === 'eth_getCode') return '0x';
        if (method === 'personal_sign') return window.testSign(params[0]);
        throw Error('Unexpected wallet method ' + method);
      }
    };
  }, { account: signer.address, reject });
  // Serve the real production bundle on an intercepted HTTPS origin without using a live account.
  if (!isLocal) await page.route(hosted + '/**', async route => {
    const url = new URL(route.request().url());
    const response = await route.fetch({ url: 'http://127.0.0.1:4182' + url.pathname });
    await route.fulfill({ response });
  });
  await page.route('**/api/**', route => {
    const r = route.request();
    const path = new URL(r.url()).pathname;
    requests.push(path);
    if (path === '/api/ipfs/wallet/reports' && r.method() === 'POST') {
      reports.push(r.postDataJSON());
      return route.fulfill({ status: 201, json: {} });
    }
    const json = {
      '/api/auth/user': { ...actor, walletAddress },
      '/api/auth/patients/search/test-patient': patient,
      '/api/ipfs/wallet/config': network === 'signed' ? { mode: 'signed' } :
        { mode: 'chain', chainId: 11155111, MedicalRecords: signer.address },
      '/api/ipfs/wallet/reports': [{ cid: 'DOC-sample', doctorWallet: signer.address, createdAt: '2026-01-01' }],
      '/api/ipfs/DOC-sample': { data: JSON.stringify({ diagnosis: 'Test visit', prescription: 'Test note' }), signatureVerified: true }
    }[path] || [];
    return route.fulfill({ json });
  });
  await page.goto((isLocal ? '' : hosted) + '/dashboard/' + role.toLowerCase());
  await page.getByRole('button', { name: /^Connect wallet$/i }).tap();
  return { signer, reports, requests };
}

test('phone browser without a provider offers the public login URL in MetaMask', async ({ page }) => {
  await setup(page, { noWallet: true });
  await expect(page.getByRole('link', { name: 'Open in MetaMask' }))
    .toHaveAttribute('href', 'https://link.metamask.io/dapp/vaidya.example.invalid/login');
});

test('public patient connects without Hardhat or a transaction and resets on account change', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await setup(page);
  await expect(page.getByText(/Connected · 0x/)).toBeVisible();
  await expect(page.getByText('View signed report')).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(1);
  await page.getByText('View signed report').tap();
  await expect(page.getByText('Test visit')).toBeVisible();
  await expect(page.getByText(/signature verified by Vaidya/)).toBeVisible();
  expect(await page.evaluate(() => window.ethereum.calls)).toEqual(['eth_requestAccounts', 'eth_accounts']);
  await page.evaluate(() => window.ethereum.change());
  await expect(page.getByText('Test visit')).toHaveCount(0);
  await expect(page.getByText('Connect wallet')).toBeVisible();
});

test('hosted doctor signs one report with no on-chain transaction', async ({ page }) => {
  const { signer, reports, requests } = await setup(page, { role: 'DOCTOR' });
  let confirmation;
  page.on('dialog', async dialog => {
    confirmation = dialog.message();
    await dialog.accept();
  });
  await expect(page.getByText(/Connected · Sign reports/)).toBeVisible();
  await page.getByPlaceholder('Patient Hash ID', { exact: true }).fill(patient.hashId);
  await page.getByRole('button', { name: 'Search', exact: true }).tap();
  await page.getByPlaceholder('Enter diagnosis details').fill('Fictional visit');
  await page.getByPlaceholder('Enter prescription').fill('Test note');
  await page.getByText('Sign and save report').tap();
  await expect.poll(() => confirmation, { timeout: 10000 }).toContain('Wallet signature verified');
  expect(reports).toHaveLength(1);
  const message = reportMessage(id, { ...reports[0], doctorId: 'd', origin: hosted });
  expect(verifyMessage(message, reports[0].signature)).toBe(signer.address);
  expect(requests).not.toContain('/api/ipfs/upload');
  expect(await page.evaluate(() => window.ethereum.calls)).not.toContain('eth_sendTransaction');
});

for (const [name, options, message] of [
  ['wrong registered account', { mismatch: true }, 'registered wallet'],
  ['rejected connection', { reject: true }, 'cancelled'],
  ['legacy hosted contract', { network: 'sepolia' }, 'wallet settings'],
  ['legacy local contract', { network: 'local' }, 'wallet settings']
]) {
  test(name + ' does not show a connected timeline', async ({ page }) => {
    const { requests } = await setup(page, options);
    await expect(page.getByRole('alert')).toContainText(message);
    expect(requests).not.toContain('/api/ipfs/wallet/reports');
    if (options.network) {
      expect(await page.evaluate(() => window.ethereum.request({ method: 'eth_chainId' })))
        .toBe('0x1');
      expect(await page.evaluate(() => window.ethereum.calls)).not.toContain('wallet_switchEthereumChain');
    }
  });
}
