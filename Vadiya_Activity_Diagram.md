# Vaidya activity diagram

This diagram follows sign-in, booking and the optional report workflow. Visitors can also browse hospitals before signing in. See [the full-size diagram](Vadiya_Activity_Diagram.png) and [requirements FR-01 to FR-17](Vadiya_SRS.md).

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
    Work -->|Doctor writing a report| Match["Check linked patient wallet and enrolled doctor wallet"]
    Match --> Upload["Save report text in MongoDB"]
    Upload --> Tx{"Transaction confirmed?"}
    Tx -->|Yes| Chain["Read reference on chain"]
    Tx -->|No| Retry["Check receipt before retrying"]
    classDef store fill:#e2f2ed,stroke:#38836e,color:#113e34
    classDef decision fill:#fff4db,stroke:#bb8136,color:#593918
    classDef action fill:#edf4fb,stroke:#668cb1,color:#143655
    class Start,Login,OTP,Book,Review,Apply,Work,Match,Retry action
    class Role,Check,Tx decision
    class Save,Decision,Vitals,Upload,Chain store
```

## Decisions and recovery

- New patients, doctors and nurses receive an account only after code verification. Existing users supply a password first. Staff and owner accounts use the same sign-in page.
- A rejected professional remains barred from clinical access. After approval, sign in again to refresh the portal. A website decision cannot enroll a wallet.
- The patient and verified report author can fetch the report text by reference. The patient portal uses the connected wallet to find record references. Anyone can read the public chain metadata.
- A failed blockchain transaction can leave an unlinked MongoDB document. Check the receipt and reference before resubmitting. Booking works independently of this step.
- Signing out revokes the session from any dashboard.

See [components](Vadiya_Component_Diagram.md) and the [data model](Vadiya_Class_Diagram.md).
