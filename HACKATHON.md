# Vaidya hackathon walkthrough

**A patient can share a short report without attaching a personal wallet to a public transaction.** The doctor signs a private report. Only the patient can approve the proposed three-field summary in Vaidya. A shared account called the relayer publishes it. Use fictional cases only.

## Run a complete rehearsal without credentials

From the project root in VS Code PowerShell, use Node 22.13 or a newer 22.x release. On a fresh checkout, install the client, server and contracts packages with `npm.cmd ci` in each folder and install Chromium and WebKit with `npx.cmd playwright install chromium webkit` in the client folder.

```powershell
npm.cmd --prefix client run build
npm.cmd --prefix contracts run test:reports
```

This automated rehearsal opens headless browsers against a temporary database and a disposable Hardhat blockchain. It uses synthetic sessions, a test wallet and a real Solidity transaction. It makes no public transactions and sends no email. The first run may require compiler and MongoDB downloads. A successful run ends with “Signed-out visitor opened public summary in production UI.”

## Present the case live

Start the [local app and Hardhat node](QUICKSTART.md#4-wallets-and-optional-blockchain-features). Use two browser profiles, one for a verified fictional doctor and one for a fictional patient. Keep the terminal windows running. Open a third signed-out tab at [Public reports](http://127.0.0.1:5000/reports).

| Time | Action | What to point out |
| --- | --- | --- |
| 0–20 seconds | Show the public explorer. | A blockchain transaction normally exposes its sender. A patient should be able to share a summary without revealing a personal wallet. |
| 20–50 seconds | In the doctor portal, connect the registered test wallet, look up the patient ID and fill in the report. Include a fictional name in the private notes. | The doctor signs a digest. The full report and signature stay in MongoDB. |
| 50–70 seconds | Select **Propose a public summary**. Choose Seasonal allergies, Antihistamine and Observation. Sign and save. Refresh the public page. | No public record has been created. Free text cannot be submitted in any public category. |
| 70–95 seconds | In the patient portal, select **View private reports**, then **View signed report**. Review the preview, tick consent and select **Publish on Local Hardhat**. | The application verifies the doctor and patient. The relayer sends a new random ID and three category codes. |
| 95–120 seconds | Refresh the signed-out tab and open the summary. Compare the categories to the preview. | The contract prevents overwrites. A visitor can read the summary without seeing the private name, document reference or personal wallet. |

## Backup visuals

These screenshots show the same fictional case captured during the local integration test. They are useful if venue internet or email is unavailable.

[Patient review](docs/patient-review.png) · [Public explorer](docs/public-explorer.png) · [Architecture](Vadiya_Component_Diagram.png)

## Questions from judges

**Why use a blockchain?** The contract gives any reader a shared publication history. Only its designated relayer can add entries, and the contract rejects attempts to replace an ID. Anyone can check the contract’s category labels and the public transaction. The contract cannot establish the truth of a diagnosis.

**Is it anonymous?** The application keeps the patient link in its private database. The chain reveals the [transaction sender](https://ethereum.org/en/developers/docs/transactions/), which is the shared relayer. Publication timing and unusual details can still enable [re-identification](https://www.hhs.gov/hipaa/for-professionals/special-topics/de-identification/index.html). Treat public entries as permanent. Never use real patients.

**Who is trusted?** The server enforces doctor verification, ownership and consent. The chain enforces the relayer address and allowed codes. Someone controlling the relayer key could publish unapproved categories. The service operator can see the private mapping.

**What if the network is offline?** Private reports are still accessible. Check publication status before retrying. Restarting the disposable network clears local contract history. For a shared test, follow the [Sepolia setup](FREE_HOSTING.md#optional-sepolia-publication).
