import { test, expect } from '@playwright/test';

const id = '0x' + 'ab'.repeat(32);
const target = { chainId: 11155111, contract: '0x' + '42'.repeat(20), network: 'Sepolia' };
const entry = { id, diagnosis: 'Routine checkup', prescription: 'None', treatment: 'Observation' };

async function mock(page, enabled) {
  await page.setViewportSize({ width: 320, height: 640 });
  const calls = [];
  await page.route('**/api/**', route => {
    const req = route.request();
    const path = new URL(req.url()).pathname;
    calls.push([req.method(), path]);
    if (path === '/api/auth/user') return route.fulfill({ status: 401, json: {} });
    if (path === '/api/reports') return route.fulfill({ json: enabled
      ? { reports: [entry], total: 1, target } : { reports: [], total: 0, target: null } });
    if (path === '/api/reports/' + id) return route.fulfill({ json: { report: entry, target } });
    return route.fulfill({ status: 404, json: {} });
  });
  return calls;
}

test('public explorer fits a small phone, ignores private IDs and needs no wallet', async ({ page }) => {
  const calls = await mock(page, true);
  await page.goto('/');
  await page.getByRole('link', { name: /Reports/ }).first().tap();
  await expect(page.getByText('Routine checkup')).toBeVisible();
  await page.getByLabel('Public report ID').fill('private-patient-id');
  await page.getByRole('button', { name: 'Find report' }).tap();
  await expect(page).toHaveURL(/\/reports$/);
  await page.getByLabel('Public report ID').fill(id);
  await page.getByRole('button', { name: 'Find report' }).tap();
  await expect(page.getByRole('heading', { name: id })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Inspect on Etherscan' }))
    .toHaveAttribute('href', 'https://sepolia.etherscan.io/address/' + target.contract);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(1);
  expect(calls.every(([method, path]) => method === 'GET' &&
    ['/api/auth/user', '/api/reports', '/api/reports/' + id].includes(path))).toBe(true);
});

test('disabled publisher cannot show fictional entries as confirmed', async ({ page }) => {
  await mock(page, false);
  await page.goto('/reports');
  await expect(page.getByText('Public sharing is off')).toBeVisible();
  await expect(page.getByText('Read from contract')).toHaveCount(0);
  await page.goto('/reports/' + '0x' + '12'.repeat(32));
  await expect(page.getByRole('alert')).toContainText('No summary found');
});
