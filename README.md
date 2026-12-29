# Vaidya

Vaidya is a React and Express application for appointments, professional verification and patient reports. The server serves the built web app and the API from one origin. It requires a persistent MongoDB database and an authenticated SMTP sender.

**[Run locally](QUICKSTART.md)** · **[Host on free tiers](FREE_HOSTING.md)** · [Test results](TEST_REPORT.md)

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

Appointments work without a wallet. The optional wallet flow requires an updated contract on a network reachable by the wallet. The contract deployer controls enrollment on that network independently of the website administrator.

The report API stores text in MongoDB with access checks for the author and intended patient. The app generates random blockchain references. They cannot verify the integrity of a document. Wallet addresses, timestamps and references on public networks are public. The app has no end-to-end document encryption.

Use synthetic data. Hosting preparation and functional tests do not establish readiness for real patient data. Review privacy, staff access, auditing, backups and incident response before handling such data.
