# Vaidya component diagram

One web service serves the built React client and Express API. A shared relayer sends summaries approved by patients. [View the full-size diagram](Vadiya_Component_Diagram.png).

```mermaid
flowchart TB
    Browser["Mobile or desktop browser"] -->|HTTPS| Web
    subgraph Service["Vaidya web service"]
        Web["Express and React build"]
        Web -->|Public| Directory["Hospital directory"]
        Web -->|Account access| Login["Authentication and codes"]
        Web -->|Protected API| Guard["Session and role checks"]
        Guard --> Visits["Appointments and vitals"]
        Guard --> Reviews["Professional review"]
        Guard --> Reports["Report ownership checks"]
    end
    Directory --> DB
    Login --> DB
    Guard --> DB
    Visits --> DB
    Reviews --> DB
    Reports --> DB[("Persistent MongoDB")]
    Login -->|Codes| Mail["SMTP provider"]
    Visits -->|Confirmations| Mail
    Browser -->|Sign report digest| Wallet["Doctor wallet"]
    Reports -->|Patient approval| Relay["Shared relayer"]
    Relay -->|Random ID and three codes| Contract["PublicReports contract"]
    Web -->|Public lookup| Contract
    classDef app fill:#edf4fb,stroke:#668cb1,color:#143655
    classDef external fill:#e2f2ed,stroke:#38836e,color:#113e34
    classDef control fill:#fff4db,stroke:#bb8136,color:#593918
    class Browser,Web,Directory,Visits,Reports,Reviews app
    class DB,Mail,Contract external
    class Login,Guard,Wallet,Relay control
    style Service fill:#f8fafc,stroke:#9fb5c8,color:#173653
```

## Where data crosses the service boundary

| Connection | Data and controls |
| --- | --- |
| Browser to Express | The client sends the session cookie to /api. The server rechecks identity and role on protected requests. State changes require the X-Vaidya-Client header with value web. The server compares a supplied Origin with the configured origin. |
| Express to MongoDB | Mongoose stores accounts, challenges, sessions, verification links, hospitals, appointments and report text. Document reads require the intended patient or verified author. |
| Express to SMTP | Nodemailer authenticates over TLS. The server verifies the connection before listening. A failed code send invalidates the challenge. A failed booking message leaves the appointment intact. |
| Browser to wallet | The doctor signs a message containing a digest. The server verifies the signature and the registered address. |
| Relayer to contract | Patient approval triggers a transaction with a fresh ID and three codes. The public explorer reads contract data without querying private report documents. |

For a laptop, see [local setup](QUICKSTART.md). For other devices, see [free hosting](FREE_HOSTING.md). The [activity diagram](Vadiya_Activity_Diagram.md) shows the order of the two report writes.
