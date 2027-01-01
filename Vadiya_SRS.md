# Vaidya Software Requirements Specification

## 1 Purpose and scope

Vaidya lets a patient find a verified doctor, book a visit and read a report. Staff can schedule visits for patients. Doctors and nurses submit credentials for review before working with appointments. A wallet is optional for scheduling.

This specification describes the hackathon build for developers, testers and reviewers. Use fictional people, credentials and medical records throughout the demonstration.

### Who can do what

| Website role | Main actions | Access boundary |
| --- | --- | --- |
| Patient | Book a visit, read reports and approve public summaries. | Private visits and reports are restricted to the patient’s account. |
| Doctor | Find patients and write reports. The API also permits updates to assigned visits. | Needs professional approval. The report screen also checks the doctor’s registered wallet. |
| Nurse | View appointments and add vital signs to visit notes. | Needs professional approval. Cannot retrieve report text. |
| Staff | Select patients, schedule visits and review the appointment list. | Requires a separately provisioned account. Public registration excludes staff. |
| Website owner | Review professional credentials, search accounts and inspect platform counts. | One server-configured identity. This role alone grants no access to report text. |

### Independent permissions

The owner approves doctors. A verified doctor signs a private report with a registered wallet. Only the intended patient can authorize a public summary through the app. A dedicated service account submits the transaction.

### Scope limits

The release runs in a mobile or desktop browser. It has no native Android installer, automated credential verification or payment processing. Clinical use would require a separate privacy, security and operational review.

## 2 Identity and access

All five roles use the same sign-in page. A one-time password (OTP) is a six-digit code sent to the account mailbox. Enter the code in the browser that requested it so the server can verify its challenge cookie.

| ID | Required behavior | Acceptance check |
| --- | --- | --- |
| FR-01 | Allow patient, doctor and nurse registration. Normalize email by trimming spaces and converting to lowercase. Reserve the owner email. | Reject a duplicate or reserved address. Reject attempts to register as staff or administrator. |
| FR-02 | Require a name, valid email and password of at least 12 characters and at most 72 bytes. Require a nonzero Ethereum address for doctors. | Reject an 11-character password or a doctor without a wallet. Allow a patient without a wallet. |
| FR-03 | Create a new account only after mailbox verification. For a returning user, check the password before sending a code. | A wrong password returns HTTP 401. If the mail service rejects a code, return 503 and discard that challenge. |
| FR-04 | Bind each code to its browser. Expire it after ten minutes or five failed code attempts. Replace it when issuing a new code. | Reject a reused, superseded, expired or cross-browser code. A valid code creates one session. |
| FR-05 | Check the session and current identity on each protected request. Limit owner sessions to one hour and other sessions to eight hours. | Refresh preserves a valid session. After logout or expiry, a protected request returns 401. |
| FR-06 | Authenticate the owner against the configured email and password hash. Send the code only to that mailbox. | A database ADMIN entry grants no owner rights. Changing the configured email or password hash invalidates earlier owner sessions. |

### Owner workflow

Open /login, enter the owner credentials and verify the latest code in the same browser. In /dashboard/admin, search by name, email, database account ID or patient ID. The patient ID is a separate random identifier assigned during registration.

## 3 Verification and scheduling

A new database starts without a hospital directory or enrolled users. A verified doctor can appear in the booking list even before an operator links that account to a hospital.

| ID | Required behavior | Acceptance check |
| --- | --- | --- |
| FR-07 | Let doctors and nurses submit one to ten titled HTTPS document links and view their requests. | Reject invalid links and a second pending request for the same account. |
| FR-08 | Let the owner mark a request Verified or Rejected. Apply the decision to the professional account. | An unverified professional receives HTTP 403 on appointment access. Approval permits access within the role. |
| FR-09 | Let visitors browse hospitals and see verified doctors linked to a facility. Restrict facility creation to the owner. | With location permission, request nearby hospitals. If permission is denied, request the complete directory. |
| FR-10 | Let a patient book for themselves or staff select an existing patient. Require a verified doctor and a future time. | Reject a past time or unverified doctor. A patient cannot override the patient ID to book for another account. |
| FR-11 | Save the visit as SCHEDULED before attempting a confirmation email. Return appointments in date order. | Reload the patient portal and query the assigned doctor’s appointment API. Both must show the saved visit even if mail delivery fails. |
| FR-12 | Support SCHEDULED, COMPLETED and CANCELLED states. Append each vitals entry to existing notes. | Retain earlier notes. Reject a patient update or a doctor’s change to another doctor’s appointment. |

### Appointment visibility

The API limits patients to their own visits and doctors to assigned visits. Verified nurses, staff and the owner can read and update appointments across facilities. The doctor dashboard focuses on reports. The patient, staff and nurse dashboards show appointments.

### Scheduling limits

The service does not enforce facility isolation or prevent overlapping bookings. During a demonstration, choose distinct times and confirm the saved appointment before retrying a submission.

## 4 Reports and patient approval

The full report stays in MongoDB. A doctor may include a separate summary for the patient to review. The patient can keep it private or publish it on the configured test network.

| ID | Required behavior | Acceptance check |
| --- | --- | --- |
| FR-13 | Let a verified doctor find a patient by patient ID. | A patient can receive and read reports without a wallet. |
| FR-14 | Check the doctor’s wallet signature over the report, patient, author, document ID and site. | Reject a changed message or wrong signer. Check the signature again on retrieval. |
| FR-15 | Keep the report, accounts, signature and optional publication details in MongoDB. | Only the patient and verified author may retrieve the full report. |
| FR-16 | Offer three preset categories for diagnosis, prescription and treatment. Require the patient to approve the exact values and target. | Reject free text, missing consent, an altered selection, a revoked doctor or another patient. Saving alone never publishes. |
| FR-17 | Have the relayer send a fresh random ID and three codes. Allow public reads through /reports. | Reject any other sender, unknown codes or duplicate IDs. Match the on-chain summary to the patient’s preview. |

### Limits of privacy

The public contract contains no patient or doctor address field. Timing and category combinations may still identify a person. The service retains the identity link. The relayer is trusted to enforce approval. Use fictional cases only.

### Interrupted writes

Record consent and reserve the public ID before sending. Check the contract before retrying with that ID. An outage leaves the private report accessible.

## 5 Architecture and interfaces

The production Docker image serves the React build and Express API from one HTTPS origin. The browser sends requests to the API with a session cookie. A doctor signs a digest in their wallet. Only the service submits blockchain transactions.

| Interface | Responsibility | Data or dependency |
| --- | --- | --- |
| /api/auth | Register, sign in, verify a code, end a session and look up permitted accounts. | User, LoginChallenge and Session documents in MongoDB. |
| /api/verification and /api/admin | Submit and review credentials, list users and view counts. | VerificationRequest holds document links, role, account ID and review status. |
| /api/hospitals | List facilities, search by location and list linked doctors. | Hospital records include address, city and geographic coordinates. |
| /api/appointments | Schedule, list and update visits. | Appointment holds patient and doctor IDs, visit time, status and notes. |
| /api/ipfs | Save signed reports and read authorized documents. | MockIPFS stores the private content and optional publication details. |
| SMTP | Deliver verification codes and booking confirmations through an authenticated sender. | Requires TLS and valid sender credentials. Inbox delivery needs a live check. |
| /api/reports | Publish approved summaries and list or find public entries. | PublicReports stores a random ID and three codes. The API checks the network and category labels. |

### Local and hosted data

Local mode keeps private records under server/.local. Restarting Hardhat resets its chain. Hosted accounts and reports use a separate MongoDB database.

Sepolia requires a dedicated relayer key, HTTPS RPC and PublicReports address on the server. Private reports and appointments work without those settings.

## 6 Quality and release checks

The following checks define how to evaluate a build. Passing the local checks leaves the hosted environment and external services to verify separately.

| ID | Requirement | How to verify |
| --- | --- | --- |
| NFR-01 | Serve the website over HTTPS in production. Scope HttpOnly, SameSite=Lax cookies to /api and mark them Secure in production. | Inspect cookie attributes after sign-in. Confirm a state-changing API request without the X-Vaidya-Client header returns 403. |
| NFR-02 | Store new user passwords as bcrypt hashes. Store session tokens and codes as keyed digests. Keep credentials outside the web build. | Check a disposable test database and inspect the build inputs. Use only fictional values for the test. |
| NFR-03 | Over 15 minutes, limit registration and login together to 50 requests per IP and 10 per email. Allow 50 verification requests per IP separately. | Confirm the next excess request receives HTTP 429. Limits apply per server process. |
| NFR-04 | Refuse startup if configuration, database connection or SMTP verification fails. Keep application data in persistent storage. | Restart with a test booking. Confirm it survives. While running, /healthz returns 200 with MongoDB connected and 503 when disconnected. |
| NFR-05 | Keep sign-in, verification, booking and role navigation usable on narrow screens. | Exercise Chromium and WebKit at widths down to 320 CSS pixels. Repeat sign-in and booking on physical phones before claiming device support. |

### Evidence and open checks

TEST_REPORT.md records 15 API checks and 38 mobile browser checks. The mobile suite simulates API responses. The separate owner test uses a disposable database and captured mail.

Before sharing the public link, verify owner inbox delivery, a patient’s denied admin access, logout, booking persistence and phone navigation over HTTPS. For Sepolia, verify the relayer address and read back the approved fictional summary.

### Supporting documents

Use QUICKSTART.md for development, FREE_HOSTING.md for deployment and TEST_REPORT.md to reproduce the checks. The activity and component diagrams linked in README.md show the user journey and service connections.
