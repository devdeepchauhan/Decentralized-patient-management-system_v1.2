# Vaidya hosting and authentication checks

**Local verification passed. Public deployment and inbox delivery are pending.** See [private mail setup and hosting steps](QUICKSTART.md).

| Check | Result | Scope |
| --- | --- | --- |
| Server API | 14 passed | Registration, credential checks, five roles, single-use email codes, owner-only access, verification decisions, session revocation, rate limits, appointment and document permissions |
| Mobile browser suite | 20 passed | Ten cases in Chromium and ten in WebKit. Includes 320 px screens, all five portals, OTP entry, booking, anonymous admin redirect and removal of the public demo. API responses are simulated in this suite. |
| Owner integration | Both engines passed | Built frontend served by Express, disposable MongoDB and captured email. Sign-in required a password and OTP. Refresh retained the session, logout revoked it and a direct admin URL then redirected to login. |
| Client | Passed | ESLint and production build |
| Dependency check | Passed | npm reported zero known vulnerabilities for the updated client and server dependencies in the clean Linux build. This check excludes the separate Hardhat development project. |
| Container | Passed | Linux build, login page HTTP 200, unauthenticated admin API HTTP 401 and no server .env packaged |
| Missing email credentials | Passed | Startup refused incomplete settings. Delivery rejection did not create an account or valid challenge. |

## What changed

The configured mailbox is the only website admin identity. Existing database ADMIN rows and legacy JWTs do not authorize access. New accounts are saved after mailbox confirmation. Codes expire in ten minutes, permit five attempts and are bound to the initiating browser. A new code supersedes the previous one. Signing out deletes the server session. Production uses Secure and HttpOnly cookies.

## Repeat the checks

Use Node.js 22.13 or a newer 22.x release. Run commands from the project root after installing the client and server dependencies. The test browsers and temporary MongoDB binary may require a first-run download.

```powershell
npm.cmd --prefix client run lint
npm.cmd --prefix client run build
npm.cmd --prefix server test
Set-Location client
npx.cmd playwright install chromium webkit
npm.cmd run test:mobile
Set-Location ../server
npm.cmd run test:owner
```

The default integration test uses synthetic credentials. To confirm the private owner settings locally, run `npm.cmd run test:owner -- --local-owner` from the server directory. It prompts for the website password and intercepts mail in memory. It never connects to the configured remote database.

## Remaining deployment checks

- Set up a real SMTP sender, check the inbox and perform a full sign-in over HTTPS. Captured mail tests verify the recipient, not external delivery.
- Confirm the target hosting network can reach MongoDB and SMTP. No live database migration or public deployment was performed.
- Physical phones, public blockchain transactions, production load and patient-data compliance remain unverified. Use synthetic data.

## Local wallet check

The local website and chain 31337 responded on loopback. MedicalRecords was deployed and the administrator and doctor checks returned successfully. Chromium and WebKit used a simulated injected wallet and synthetic patient account to test adding the network, switching to it, reading the live local contract and reporting a missing contract. No personal wallet, public deployment or real funds were used.
