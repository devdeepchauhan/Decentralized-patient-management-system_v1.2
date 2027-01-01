# Vaidya activity diagram

This diagram follows sign-in, booking and the optional report workflow. Visitors can browse hospitals and published summaries without signing in. See [the full-size diagram](Vadiya_Activity_Diagram.png) and [requirements FR-01 to FR-17](Vadiya_SRS.md).

```mermaid
flowchart TB
    Start([Open Vaidya]) --> Login["Register or sign in"]
    Login --> OTP["Enter the latest email code in the same browser"]
    OTP -->|Valid| Role{"Session role"}
    OTP -->|Expired or locked| Login
    Role -->|Patient or staff| Book["Select verified doctor and future time"]
    Role -->|Owner| Review["Review professional credentials"]
    Role -->|Doctor or nurse| Check{"Verified?"}
    Book --> Save["Save appointment and email patient"]
    Check -->|No| Apply["Submit credential links"]
    Apply --> Review
    Review -->|Approve or reject| Decision["Update verification status"]
    Check -->|Yes| Work["Open clinical dashboard"]
    Work -->|Nurse| Vitals["Append vitals to visit notes"]
    Work -->|Doctor| Match["Sign private report and optional summary"]
    Match --> Upload["Save private report in MongoDB"]
    Upload --> Tx{"Patient approves summary?"}
    Tx -->|Yes| Retry["Verify signature and send through relayer"]
    Retry --> Chain["Read public categories from PublicReports"]
    Tx -->|No| Private["Keep report private"]
    Start -->|Guest| Chain
    classDef store fill:#e2f2ed,stroke:#38836e,color:#113e34
    classDef decision fill:#fff4db,stroke:#bb8136,color:#593918
    classDef action fill:#edf4fb,stroke:#668cb1,color:#143655
    class Start,Login,OTP,Book,Review,Apply,Work,Match,Retry action
    class Role,Check,Tx decision
    class Save,Decision,Vitals,Upload,Chain store
```

## Decisions and recovery

- New patients, doctors and nurses receive an account only after code verification. Existing users supply a password first. Staff and owner accounts use the same sign-in page.
- A rejected professional remains barred from clinical access. After approval, sign in again to refresh the portal.
- Only the patient and verified author can open a private report. The patient can publish the three proposed fields without using a personal wallet.
- A failed submission leaves the report accessible privately. Check its status before retrying. The contract rejects repeated public IDs.
- Signing out revokes the session from any dashboard.

See [components](Vadiya_Component_Diagram.md) and the [data model](Vadiya_Class_Diagram.md).
