# Run and host Vaidya

## 1. Complete private settings

The owner email, name, password hash and authentication secret belong in the Git-ignored file `server/.env`. On a fresh checkout, the owner setup command below creates these settings. These values do not travel with Git or the Docker image. Never copy the file into the client directory or share its contents in chat. Use [server/.env.example](server/.env.example) as a list of keys.

**Rotate the website password before deployment.** Open the VS Code terminal in the repository root and run the following. Input is hidden. On a new checkout, install server packages first with `npm.cmd --prefix server ci`. The owner command uses the existing email and name when present.

```powershell
npm.cmd --prefix server run owner
```

Choose a unique password unrelated to the email address. Use at least 12 characters and at most 72 bytes. The command writes a bcrypt hash and generates a separate random AUTH_SECRET if one is missing. Restart the server after changing settings. Keep the generated password hash intact, including its dollar signs. An old JWT_SECRET is no longer used.

**Configure an email sender.** The email receiving owner codes is ADMIN_EMAIL. The SMTP sender can be a different account. For Gmail, run `npm.cmd --prefix server run setup:gmail`. Press Enter for the configured owner address or enter your chosen sender. Paste its Google app password into the hidden prompt. The script checks SMTP before saving. It does not send a message.

Alternatively, add the following settings to `server/.env` for local development and to the hosting provider's private environment for production. Replace the placeholders.

```dotenv
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_EMAIL=your-sender@gmail.com
SMTP_PASSWORD=your-sender-app-password
FROM_EMAIL=your-sender@gmail.com
```

For a Gmail sender, follow [Google's app password instructions](https://support.google.com/accounts/answer/185833?hl=en) if your account supports them. This requires 2-Step Verification. A transactional SMTP provider is also supported. Use the provider's host, credentials and authorized From address. Use port 465 for implicit TLS or a STARTTLS port supported by the provider, such as 587 or 2525. Never use your website password or normal Gmail password as the SMTP password.

Check that `MONGO_URI` points to a persistent MongoDB database intended for this application. Use a separate database for development. The server does not fall back to temporary storage. Local development uses the default port 5000 and does not need NODE_ENV or APP_ORIGIN set. In development, if APP_ORIGIN is set, it must match the local browser origin.

## 2. Run from VS Code

### Local database option

When Atlas is unavailable, start the site with a separate persistent database on this computer. After configuring the owner and SMTP sender, run the commands below from the project root. On a fresh checkout, install dependencies first with `npm.cmd --prefix client ci` and `npm.cmd --prefix server ci`.

```powershell
npm.cmd --prefix client run build
npm.cmd --prefix server run start:local
```

Open [the local login page](http://127.0.0.1:5000/login) and stay on that same hostname for verification. To open [the owner dashboard](http://127.0.0.1:5000/dashboard/admin), use the configured owner email and website password, then enter the code in that same browser. Stop with Ctrl+C. The owner settings and email delivery are unchanged. The database starts empty and stays in the Git-ignored `server/.local` directory. Keep the database and its private key together. This mode requires the server development dependencies and may download MongoDB on first use. It is disabled in production.

Local accounts and records do not sync with Atlas. To return to Atlas, stop local mode, confirm the cluster is running, and use Atlas **Connect → Drivers** to refresh only `MONGO_URI` in `server/.env`. A DNS lookup failure occurs before the database can authenticate you. See [Atlas cluster availability](https://www.mongodb.com/docs/atlas/troubleshoot-connection/#cluster-availability).

### Configured MongoDB or Atlas

Run from the project root. For a fresh checkout also run `npm.cmd --prefix client ci` and `npm.cmd --prefix server ci`.

```powershell
npm.cmd --prefix server run check:mail
npm.cmd --prefix server run check:mail -- --send
npm.cmd --prefix client run build
npm.cmd --prefix server start
```

The first command checks SMTP authentication. The second explicitly sends a test message to the configured owner. Check the inbox and spam folder. SMTP acceptance alone does not prove inbox delivery. The server stops at startup if required settings, MongoDB or SMTP verification fail.

Open [the local login page](http://localhost:5000/login). Use the configured owner email and website password, then enter the six-digit code from the owner's inbox in the **same browser**. The owner goes directly to [the admin dashboard](http://localhost:5000/dashboard/admin). No registration, role editing or default admin account is needed.

For frontend development with hot reload, run `npm.cmd --prefix client run dev` in a second terminal and use the URL Vite prints. Vite proxies the API to port 5000.

## 3. Deploy to an HTTPS web service

For a free-tier walkthrough, see [Render, Atlas and Brevo setup](FREE_HOSTING.md). Render Free blocks Gmail SMTP ports. Keep Gmail for local use and configure a verified Brevo sender on port 2525 for the hosted service.

Use one Node web service with persistent MongoDB and outbound SMTP access. A static-only host cannot run authentication. The repository includes a Dockerfile and a restricted build context. For a Node host without Docker, use the repo root, Node.js 22.13 or later in the 22 series, and the following commands.

**Build**

```sh
npm --prefix client ci --include=dev && npm --prefix client run build && npm --prefix server ci --omit=dev
```

**Start**

```sh
npm --prefix server start
```

- Set NODE_ENV to `production` and APP_ORIGIN to the exact public HTTPS origin, for example `https://your-domain.example`, with no trailing slash. The server uses the host's PORT or 5000. Configure HTTPS redirects at the host. The health check is `/healthz`.
- Supply MONGO_URI, AUTH_SECRET, ADMIN_EMAIL, ADMIN_NAME, ADMIN_PASSWORD_HASH and SMTP settings privately at runtime. Generate an independent random AUTH_SECRET of at least 32 bytes for production. Only trusted deployment operators should have access to these values.
- Set TRUST_PROXY_HOPS only when you know the exact proxy count and the provider sanitizes forwarded headers. Otherwise leave it unset. Rate limits are per process. Use a single instance or add a shared limiter before scaling out.
- Build the Docker image locally with `docker build -t vaidya .` if desired. Supply secrets at runtime. Never put them into build arguments or public Vite variables.
- Verify a real owner login through the public HTTPS URL. Refresh, log out and reopen `/dashboard/admin` to confirm redirection. Check that a patient account cannot access that page.

## 4. Optional blockchain features

### Test on this laptop

For the local setup, keep the website running and open a second VS Code terminal in the project root. Install the contracts dependencies on a fresh checkout with `npm.cmd --prefix contracts ci`. Then run

```powershell
npm.cmd --prefix contracts run start:local
```

This starts a new local Hardhat chain and deploys MedicalRecords at the address expected by this build. Keep the terminal running. Open [Vaidya](http://127.0.0.1:5000/login) on the same computer using a browser with a wallet extension. Sign in as a patient or approved doctor, then select **Connect wallet**. Review the network prompt. If your wallet needs manual configuration, use these settings.

| Setting | Value |
| --- | --- |
| Name | Vaidya Hardhat Local |
| RPC URL | http://127.0.0.1:8545 |
| Chain ID | 31337 |
| Currency | ETH |

Use test accounts only. Reading records requires no funds. A doctor needs a registered, enrolled wallet and test ETH to write. Restarting Hardhat resets blockchain records and doctor enrollment even though local MongoDB persists. Do not start a second node on the same port.

### Other devices and hosting

The checked-in address currently targets a local Hardhat chain. It does not make the local node available to public visitors. To use a shared network, deploy the updated MedicalRecords contract with the intended deployer, then rebuild the client using the generated `contracts/contract-address.json`. Keep private keys out of the web host and image. Enroll approved doctors separately with `contracts/scripts/enroll.js` and the appropriate network. Never expose an unlocked development RPC server publicly. Follow the [optional testnet procedure](FREE_HOSTING.md#6-optional-wallet-access-from-other-devices) for a phone or public website.

## Existing installations

Old JWT tokens and old plaintext OTP documents no longer authorize requests. Prior database ADMIN records do not grant access. Reconcile any prior privileged accounts and remove obsolete OTP data under your retention policy. Old ownerless mock reports stay inaccessible until ownership is verified. No remote data migration is performed by the setup script.
