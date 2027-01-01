# Vaidya hosting and authentication checks

**Local checks passed. Live wallet use and inbox delivery need separate verification.** See [private mail setup and hosting steps](QUICKSTART.md).

| Check | Result | Scope |
| --- | --- | --- |
| Server API | 15 passed | Registration, credential checks, five roles, single-use email codes, owner-only access, verification decisions, session revocation, rate limits, appointment and document permissions, signature validation and rejection of duplicate or altered reports |
| Mobile browser suite | 38 passed | Nineteen cases each in Chromium and WebKit. Includes 320 px screens, all five portals, OTP entry, booking, anonymous admin redirect and public summary lookup, disabled sharing and removal of the public demo. API responses and injected wallets are simulated in this suite. |
| Hosted wallet integration | Passed locally | A Chromium doctor signed a fictional report. Express verified the signature and saved it in disposable MongoDB. A WebKit patient opened that same report. An intercepted HTTPS test origin, synthetic sessions and disposable wallet keys were used. |
| PublicReports | 4 passed | Relayer-only writes, valid categories, immutable IDs, paging and transaction contents |
| Publication integration | Passed locally | Hardhat, disposable MongoDB, Express and the production bundle. Chromium signed a fictional report, WebKit approved it and a signed-out browser opened it. The test matched the relayer, exact calldata, public response and duplicate handling. |
| Legacy MedicalRecords | 5 passed | Local Hardhat tests cover administrator-only enrollment, approved writes, duplicate IDs and invalid records. |
| Owner integration | Both engines passed | Built frontend served by Express, disposable MongoDB and captured email. Sign-in required a password and OTP. Refresh retained the session, logout revoked it and a direct admin URL then redirected to login. |
| Client | Passed | ESLint and production build |
| Dependency check | Passed | npm reported zero known vulnerabilities in the client and server checks. Both use ethers 6.18.0. The separate Hardhat development project is outside this check. |
| Container | Passed | Local Linux image with external networking disabled. Login returned HTTP 200. Wallet configuration and report list both returned HTTP 401 without a session. The image excluded the server and contract .env files. |
| Missing email credentials | Passed | Startup refused incomplete settings. Delivery rejection did not create an account or valid challenge. |

## What changed

The configured mailbox is the only website admin identity. Existing database ADMIN rows and legacy JWTs do not authorize access. New accounts are saved after mailbox confirmation. Codes expire in ten minutes, permit five attempts and are bound to the initiating browser. A new code supersedes the previous one. Signing out deletes the server session. Production uses Secure and HttpOnly cookies.

## Repeat the checks

Use Node.js 22.13 or a newer 22.x release. Run commands from the project root after installing the client and server dependencies. The test browsers and temporary MongoDB binary may require a first-run download.

```powershell
npm.cmd --prefix client run lint
npm.cmd --prefix client run build
npm.cmd --prefix server test
npm.cmd --prefix contracts test -- --network hardhat
Set-Location client
npx.cmd playwright install chromium webkit
npm.cmd run test:mobile
Set-Location ../contracts
npm.cmd run test:reports
Set-Location ../server
npm.cmd run test:owner
```

The default integration test uses synthetic credentials. To confirm the private owner settings locally, run `npm.cmd run test:owner -- --local-owner` from the server directory. It prompts for the website password and intercepts mail in memory. It never connects to the configured remote database.

## Remaining deployment checks

- Set up a real SMTP sender, check the inbox and perform a full sign-in over HTTPS. Captured mail tests verify the recipient, not external delivery.
- After deployment, verify **Connect wallet** in the hosted application with a dedicated test wallet. Check a signed fictional report from both accounts.
- Physical phones, public blockchain transactions, production load and patient-data compliance remain unverified. Use synthetic data.

## Local wallet check

A fresh local node on chain 31337 deployed PublicReports. The server used its real loopback RPC configuration to publish and read back a fictional summary. Direct doctor transactions with patient wallet addresses are retired. Clinical confidentiality, public deployment, external RPC reliability and the accuracy of submitted information remain outside these tests.
