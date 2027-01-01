# Vaidya

Vaidya is a React and Express application for appointments, professional verification and patient reports. The server serves the built web app and the API from one origin. It requires a persistent MongoDB database and an authenticated SMTP sender.

**[Hackathon walkthrough](HACKATHON.md)** · **[Run locally](QUICKSTART.md)** · **[Host on free tiers](FREE_HOSTING.md)** · [Test results](TEST_REPORT.md)

## Project documentation

- [Software requirements](Vadiya_SRS.md) and [editable Word specification](Vaidya_SRS.docx)
- [User activity](Vadiya_Activity_Diagram.md), [system components](Vadiya_Component_Diagram.md) and [class diagram](Vadiya_Class_Diagram.md)

The Markdown files contain the current Mermaid diagrams and link to PNG exports. Use those sources when updating the diagrams. The older `generate_component_diagram.js` script contains a previous design.

For laptop testing, run `npm.cmd --prefix server run start:local` after the first build and mail setup. For optional wallet tests, run `npm.cmd --prefix contracts run start:local` in another terminal. Hosted sign-in requires persistent MongoDB and a working SMTP connection. The free hosting guide explains the port change from local Gmail.

## Access

- Patients, doctors and nurses register through the website. A six-digit email code completes registration. A password and fresh email code are required on subsequent sign-ins.
- Staff accounts are managed separately. Doctors and nurses require professional approval before clinical access.
- The sole website owner uses the normal login page. Owner credentials live in server settings. No database user can obtain administrator access through a role field. A change to the owner email or password hash invalidates existing owner sessions.
- The browser receives an HttpOnly session cookie. The API checks the session and current role on each protected request. Signing out revokes the session.

## Data and deployment limits

Appointments work without a wallet. On a hosted site, select **Connect wallet** using a browser extension or the MetaMask phone browser. Approved doctors can sign reports with their registered wallet without gas. The API verifies the signature when saving and opening a signed report.

Patients can open private reports without a wallet. A verified doctor may propose a public summary using three fixed categories. The patient must review and approve the exact values. A shared relayer submits a random public ID and three category codes to [PublicReports](contracts/contracts/PublicReports.sol). Anyone can browse the contract through /reports without signing in.

The full text, author, signature, patient and link to the public ID stay in MongoDB. There is no end-to-end document encryption. Public timing and category combinations can still identify someone. The previous MedicalRecords contract cannot hide participant addresses and is excluded from new publications.

Use synthetic data. Hosting preparation and functional tests do not establish readiness for real patient data. Review privacy, staff access, auditing, backups and incident response before handling such data.
