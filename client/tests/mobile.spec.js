import { test, expect } from '@playwright/test';

async function fits(page) {
  const extra = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  expect(extra).toBeLessThanOrEqual(1);
}

test('retired demo link returns to the public homepage', async ({ page }) => {
  await page.route('**/api/auth/user', route => route.fulfill({ status: 401, json: {} }));
  await page.goto('/demo');
  await expect(page).toHaveURL('/');
  await expect(page.getByText('Patient sign in')).toBeVisible();
  await expect(page.locator('a[href="/demo"]')).toHaveCount(0);
  await fits(page);
});

test('small screen login and registration', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await page.route('**/api/auth/user', route => route.fulfill({ status: 401, json: {} }));
  await page.goto('/login?role=DOCTOR');
  await page.getByRole('button', { name: 'Register' }).tap();
  await expect(page.locator('select')).toHaveValue('DOCTOR');
  await expect(page.locator('option')).toHaveCount(3);
  await fits(page);
  await page.getByRole('button', { name: 'Back to Home' }).tap();
  await expect(page.getByRole('link', { name: 'Hospitals' })).toBeVisible();
  await fits(page);
});

for (const role of ['PATIENT', 'DOCTOR', 'STAFF', 'ADMIN', 'NURSE']) {
  test(role + ' portal fits compact phones', async ({ page }) => {
    const user = { name: 'Test Example', role, isVerified: true, hashId: 'sample-id', _id: '1' };
    await page.setViewportSize({ width: 320, height: 568 });
    await page.route('**/api/**', route => {
      const path = new URL(route.request().url()).pathname;
      const data = {
        '/api/auth/user': user,
        '/api/auth/doctors': [user],
        '/api/auth/patients': [user],
        '/api/appointments': [{ _id: '1', patientId: user, doctorId: user, date: '2030-01-01', status: 'SCHEDULED' }],
        '/api/admin/stats': { patientsCount: 1 },
        '/api/admin/users': [{ ...user, role: 'PATIENT', email: 'patient@example.invalid', _id: 'account-123' }],
      };
      return route.fulfill({ json: data[path] || [] });
    });
    await page.goto('/dashboard/' + role.toLowerCase());
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    if (role === 'ADMIN') {
      const search = page.getByRole('searchbox', { name: 'Search users' });
      await search.fill('absent');
      await expect(page.getByText('No matching accounts.')).toBeVisible();
      await search.fill('PATIENT@example.invalid');
      await expect(page.getByText('account-123')).toBeVisible();
      await expect(page.getByText('sample-id')).toBeVisible();
      await search.fill('sample-id');
      await expect(page.getByText('patient@example.invalid')).toBeVisible();
    }
    if (role === 'PATIENT') {
      await page.getByText('Connect wallet').tap();
      await expect(page.getByRole('alert')).toContainText('wallet browser');
    }
    if (role === 'DOCTOR') {
      await page.getByText('Track Record', { exact: true }).tap();
      await expect(page.getByText('Track Timeline')).toBeVisible();
    }
    if (role === 'NURSE') {
      await page.getByRole('button', { name: 'Record Vitals' }).tap();
      await page.getByRole('button', { name: 'Close vitals form' }).tap();
    }
    if (role === 'STAFF') {
      await fits(page);
      await page.getByText('Patients List').tap();
      await expect(page.getByText('Patient Directory')).toBeVisible();
    }
    await fits(page);
  });
}

test('anonymous admin access redirects to login', async ({ page }) => {
  await page.route('**/api/auth/user', route => route.fulfill({ status: 401, json: {} }));
  await page.goto('/dashboard/admin');
  await expect(page).toHaveURL('/login');
  await expect(page.getByPlaceholder('Email address')).toBeVisible();
});

test('hospital directory and booking without location permission', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'geolocation', { value: undefined });
  });
  await page.route('**/api/**', route => {
    const path = new URL(route.request().url()).pathname;
    const data = {
      '/api/auth/user': { role: 'PATIENT', name: 'Sample user', _id: '1' },
      '/api/hospitals': [{ _id: '2', name: 'Sample hospital' }],
      '/api/hospitals/2/doctors': [{ _id: '3', name: 'Mira Shah' }],
    };
    return route.fulfill({ json: data[path] || [] });
  });
  await page.goto('/hospitals');
  await page.getByText('Sample hospital').tap();
  await page.getByText('Request Appointment').tap();
  await expect(page.locator('input[type=datetime-local]')).toBeVisible();
  await fits(page);
  await page.getByText('Cancel').tap();
});

test('patient sign-in, numeric OTP and wallet-free booking', async ({ page }) => {
  const user = { role: 'PATIENT', name: 'Test Patient', id: 'sample', hashId: 'synthetic' };
  const email = 'patient@example.invalid';
  let booking;
  await page.route('**/api/**', route => {
    const request = route.request();
    if (request.url().endsWith('/auth/user')) return route.fulfill({ status: 401, json: {} });
    const path = new URL(request.url()).pathname;
    if (path === '/api/appointments' && request.method() === 'POST') {
      booking = request.postDataJSON();
      return route.fulfill({ json: { ...booking, _id: 'new', status: 'SCHEDULED', doctorId: { name: 'Mira Shah' } } });
    }
    const data = {
      '/api/auth/login': { requireOtp: true, email },
      '/api/auth/verify-otp': { user },
      '/api/auth/doctors': [{ name: 'Mira Shah', _id: '3' }],
    };
    return route.fulfill({ json: data[path] || [] });
  });
  await page.goto('/login');
  await page.getByPlaceholder('Email address').fill(email);
  await page.getByPlaceholder('Password').fill('example');
  await page.locator('button[type=submit]').tap();
  await expect(page.getByLabel('Verification code')).toHaveAttribute('inputmode', 'numeric');
  await page.getByLabel('Verification code').fill('123456');
  await page.getByText('Verify & Continue').tap();
  await page.getByRole('button', { name: 'Book a visit' }).tap();
  await page.getByLabel('Doctor').selectOption('3');
  await page.locator('input[type=datetime-local]').fill('2040-05-12T10:00');
  await page.getByText('Confirm visit').tap();
  await expect(page.getByText('Visit booked.')).toBeVisible();
  expect(booking.doctorId).toBe('3');
  expect(booking.date).toMatch(/Z$/);
  await page.getByRole('button', { name: 'Log out' }).tap();
  await expect(page.getByPlaceholder('Email address')).toBeVisible();
});
