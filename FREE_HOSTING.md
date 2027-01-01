# Host Vaidya on free tiers

Use **one Render web service**, **one MongoDB Atlas Free cluster** and **Brevo SMTP on port 2525**. The current Dockerfile builds React and serves it through Express on the same HTTPS address. You can start with login, hospital search, verification and scheduling. Hosted wallet connections and signed reports work without a blockchain deployment.

This is a student project setup for fictional accounts and records. Local users, appointments and wallet funds will not appear on the hosted site.

## 1 Prepare a private repository

Open the project root in VS Code and select **Terminal → New Terminal**. Use PowerShell with Node.js 22.13 or later in the 22 series. On a fresh checkout, install the server dependencies with `npm.cmd --prefix server ci` first.

Prepare a separate hosted owner password. Choose a new, unique password of at least 12 characters and at most 72 bytes. The prompt hides input. The command reuses the owner name and email when already configured and leaves the laptop login unchanged. It creates the private file `server/.env.render-owner` with four settings. Running it again replaces that file with a new password hash and secret.

```powershell
node server/scripts/set-owner.js --render
git status --short
git ls-files -- server/.env server/.env.render-owner contracts/.env server/.local
```

The last command should print nothing. If Git reports an ownership problem, resolve it on your own trusted checkout before publishing. Review the changes in Source Control. Keep the source, the client, server and contracts lockfiles, Dockerfile, .dockerignore and contracts/contract-address.json. Exclude every private environment file, MongoDB data directory and key, wallet secret, real record and database dump. If any secrets were ever committed, rotate them and clean the history before sharing.

Commit the reviewed files and use **Source Control → Publish Branch** or **Publish to GitHub → Private repository**. If a repository already exists, push to the branch you want Render to use. No local edits reach Render until you push them.

## 2 Create or restore the hosted database

1. Sign in to [MongoDB Atlas](https://cloud.mongodb.com/). Check your existing cluster first. Its previous hostname failed DNS lookup. Resume it if paused, or [create a Free cluster](https://www.mongodb.com/docs/atlas/tutorial/deploy-free-tier-cluster/). Avoid paid options such as Flex.
2. Choose **M0** for the free tier. Create a database user with read and write access to the **vaidya** database only. Its password is separate from your Atlas login and Vaidya owner password.
3. Choose **Connect → Drivers → Node.js**. Copy the full connection string. Replace its credentials with the database user's values, URL-encode special characters in the username and password, and specify `/vaidya` before the query string. Preserve the options supplied by Atlas.
4. Keep the URI private. Add Render's outbound addresses after creating the service in step 4. Never use a laptop loopback address for the hosted database. Atlas may [pause an inactive free cluster](https://www.mongodb.com/docs/atlas/pause-terminate-cluster/) after 30 days.

## 3 Configure code delivery

[Render Free blocks SMTP ports 25, 465 and 587](https://render.com/docs/free). The laptop's Gmail configuration will fail the server's startup check there. Keep Gmail unchanged locally. Use the following settings only on the host.

1. Create a [Brevo Free account](https://www.brevo.com/). Complete account activation and [verify a sender](https://help.brevo.com/hc/en-us/articles/208836149-Create-a-new-sender-From-name-and-From-email). Use an address you control. With a free mailbox such as Gmail, [Brevo can temporarily replace the visible sender address](https://help.brevo.com/hc/en-us/articles/14925263522578-Comply-with-Gmail-Yahoo-and-Microsoft-s-requirements-for-email-senders). Check the inbox and spam folder before presenting.
2. Open **SMTP & API → SMTP**. Copy the SMTP login and generate an **SMTP key**. The login may differ from the sender. See [Brevo SMTP credentials](https://help.brevo.com/hc/en-us/articles/7924908994450-Send-transactional-emails-using-Brevo-SMTP).
3. Use [port 2525](https://help.brevo.com/hc/en-us/articles/10905415650322-Which-SMTP-port-should-I-use-Port-587-465-or-2525). Vaidya requires STARTTLS. A credential-free TLS connection succeeded from the development laptop. Confirm real delivery from your Render region before inviting users. No change to the owner recipient is needed.

## 4 Create the Render web service

In the [Render dashboard](https://dashboard.render.com/), select **New → Web Service**, authorize the private repository and select your branch. Use a **web service** because a static site cannot run Express, authenticate users or deliver codes.

| Setting | Value |
| --- | --- |
| Runtime | Docker |
| Root directory | Leave empty to use the repository root |
| Dockerfile path | ./Dockerfile |
| Instance | Free, one instance |
| Region | A region close to Atlas and your audience |
| Health check path | /healthz |
| Build and start | Use the Dockerfile defaults. Let Render assign PORT. |

See [Render web services](https://render.com/docs/web-services) and [Docker configuration](https://render.com/docs/docker). In **Environment**, select **Add variable → Import from .env** and use only the contents of `server/.env.render-owner` to add ADMIN_EMAIL, ADMIN_NAME, ADMIN_PASSWORD_HASH and AUTH_SECRET. Keep the file private. Do not import the laptop's `server/.env`. Add the remaining settings from the table below and preserve existing settings that already match. Enter each value without shell quotes. Never use a VITE_ prefix for secrets.

| Variable | Hosted value |
| --- | --- |
| NODE_ENV | production |
| APP_ORIGIN | Exact public HTTPS origin, e.g. https://your-service.onrender.com without a trailing slash |
| MONGO_URI | The Atlas Drivers URI from step 2 |
| AUTH_SECRET | Generated in the private owner file with 48 random bytes. |
| ADMIN_EMAIL | Owner email in the private owner file |
| ADMIN_NAME | Owner name in the private owner file |
| ADMIN_PASSWORD_HASH | Entire bcrypt hash after rotation, including every dollar sign. Keep the plain password private. |
| SMTP_HOST | smtp-relay.brevo.com |
| SMTP_PORT | 2525 |
| SMTP_EMAIL | Brevo SMTP login |
| SMTP_PASSWORD | Brevo SMTP key |
| FROM_EMAIL | Verified sender address |

Use [server/.env.example](server/.env.example) as a checklist. The example uses Gmail, so substitute the hosted SMTP values above.

If the final URL is unknown, create the service, then copy the actual URL Render assigns and correct APP_ORIGIN before testing. A first startup can fail while the database allowlist or origin is missing. Do not disable the checks to work around this.

Open **Connect → Outbound** on the Render service. Copy all its [outbound IP ranges](https://render.com/docs/outbound-ip-addresses) into the [Atlas project IP access list](https://www.mongodb.com/docs/atlas/security/ip-access-list/). Keep the list narrow. Render's ranges can be shared by other services. Avoid opening access to the entire internet. If your region has no stable ranges, choose a region that provides them.

If the image already built, select **Save and deploy** once all settings are complete. See [how Render applies environment changes](https://render.com/docs/configure-environment-variables). If you only changed runtime settings, you can reuse the existing build. Check Logs for the listening-port message. Confirm the host's proxy configuration before setting TRUST_PROXY_HOPS. Without correct proxy handling, multiple users can share an IP rate limit. Never blindly trust client-supplied forwarding headers.

## 5 Verify the public link

Open the assigned HTTPS URL on your phone using mobile data. For example, if Render assigns `https://your-service.onrender.com`, the login page is `https://your-service.onrender.com/login`. Replace the example hostname with your own. Open the site a minute before your presentation so the free instance can wake up.

| Check | Expected result |
| --- | --- |
| Open /healthz | HTTP 200 and OK. A database outage should return 503 if the process is running. |
| Open /dashboard/admin in a private window | Redirect to /login. The API must deny unauthenticated access. |
| Log in as owner | A code reaches the owner inbox. Enter it in the same browser within ten minutes. Refresh the dashboard, then log out and check access again. |
| Register a fictional patient | Verify the code through a mailbox you control. The patient cannot open admin pages. |
| Register a test doctor | Use a separate test email and a dedicated public test wallet address. Submit a fictional HTTPS credential link. Approve it as owner, then sign in again as doctor. |
| Book on a phone | Use the verified doctor from the patient portal. The visit should survive reload and a service restart. Booking requires no wallet. |

A fresh database has no hospital directory or doctors. The owner-only hospital API creates facilities. Linking doctors to facilities requires a separate trusted data setup. Use direct booking from the patient portal first.

## 6 Optional wallet access from other devices

### Connect on Render

Leave the three publishing settings below unset to run with private signed reports only. Sign in as an approved doctor and connect your registered test wallet. Patients can read their own reports without connecting a wallet.

On Android or iPhone, open the public HTTPS login URL in the MetaMask browser. If your regular browser has no wallet, select **Connect wallet** and then **Open in MetaMask**. Sign in again inside MetaMask and connect. The [MetaMask link](https://docs.metamask.com/metamask-connect/evm/guides/metamask-exclusive/use-deeplinks/) passes only the public login address.

To test a report, sign in as the verified doctor, search by the fictional patient's ID, enter a diagnosis and notes, then select **Sign and save report**. Review the site and document ID in the wallet message. The wallet receives a digest of the report. Vaidya verifies the doctor's signature and stores the report and signature in MongoDB. The patient can then choose **View private reports** and open **View signed report**. The signed-in account determines read access. This mode needs no ETH, network switch or blockchain transaction.

### Optional Sepolia publication

[Sepolia](https://ethereum.org/en/developers/docs/networks/) is a public test network. Only demonstrate fictional cases. Public transactions, times and summary combinations can reveal information. Existing contracts and previous transactions cannot be made private by this update.

1. Use two new, dedicated test accounts. Fund the **deployer** and the **relayer** with Sepolia test ETH. Patients and doctors need no ETH. Never reuse their keys for the service.
2. Use [contracts/.env.example](contracts/.env.example) as a reference. In the ignored `contracts/.env` on the laptop, set `SEPOLIA_RPC_URL`, `PRIVATE_KEY` (deployer only) and `RELAYER_ADDRESS` (public address of the second account). Keep the deployer key off Render.
3. Run the following from the project root. The last command sends a real Sepolia test transaction and fixes the relayer address for this contract.

```powershell
npm.cmd --prefix contracts ci
npm.cmd --prefix contracts test -- --network hardhat
Set-Location contracts
npx.cmd hardhat run scripts/deploy.js --network sepolia
```

4. Deploy the new application version on Render. Set these three private environment settings together on the existing web service and redeploy. Use a single instance with one dedicated relayer. No wallet or RPC secret belongs in the client, repository or chat.

| Render setting | Value |
| --- | --- |
| SEPOLIA_MEDICAL_RECORDS_ADDRESS | New PublicReports address printed by the deploy command. An older MedicalRecords address is incompatible. |
| SEPOLIA_RPC_URL | HTTPS endpoint for chain 11155111 |
| RELAYER_PRIVATE_KEY | Dedicated test key matching RELAYER_ADDRESS. Limit its test balance. |

5. Keep the existing MongoDB connection. The private report collection gains an optional publication field and a sparse unique index. Nothing backfills or publishes existing records. No new Atlas cluster or network rule is needed if the current service already connects.
6. Visit `/reports` without signing in. Confirm the network, contract address and empty list. Walk through the [fictional case](HACKATHON.md) with a verified doctor and patient. Check the sender and public fields in the receipt. No doctor enrollment transaction is needed.

With the three settings removed the site disables its explorer and publishing features. Existing Sepolia entries remain public. If the relayer key is compromised, stop publishing, replace the key and deploy a new contract. A changed deployment does not automatically migrate or republish past reports. If a submission times out, check the private report again before retrying. The server reuses the same public ID and the contract rejects duplicates.

## Free plan limits and common failures

- [Render Free](https://render.com/docs/free) sleeps after 15 minutes without incoming traffic. The workspace shares 750 free instance hours monthly. Files on the instance can disappear after a restart. Keep data in Atlas.
- Check Render billing and usage limits. Extra bandwidth or build usage can lead to charges with a payment method, or service restrictions without one. Avoid paid disks, extra services and paid database tiers.
- [Brevo Free](https://help.brevo.com/hc/en-us/articles/208580669-FAQs-What-are-the-limits-of-the-Free-plan) allows up to 300 emails per day. Sign-in codes and booking emails share the quota. A queued code can expire before it arrives.
- **DNS lookup failed** — check Atlas cluster availability and the hostname in the current Drivers URI. **Database timeout** — recheck every Render outbound range. **SMTP verification failed** — check port 2525, activation, the SMTP login and key. Keep TLS enabled.
- **403 on registration or login** — compare APP_ORIGIN with the address bar, including HTTPS and any custom domain. **429** — wait for the 15-minute window and check proxy handling. **No inbox message** — check the email provider's transaction log and spam folder.

For a public presentation, use fictional records, test email addresses you control and a dedicated test blockchain. The free setup has no clinical compliance or uptime guarantee.
