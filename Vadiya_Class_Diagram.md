# Vaidya class diagram

The diagram shows selected persisted fields and their relationships. The Summary structure belongs to the Solidity contract. The other classes are Mongoose models. [View the full-size diagram](Vadiya_Class_Diagram.png).

```mermaid
classDiagram
    direction TB
    classDef database fill:#edf4fb,stroke:#668cb1,color:#143655
    classDef ledger fill:#e2f2ed,stroke:#38836e,color:#113e34
    class Hospital:::database {
        String name
        String address
        String city
        Point location
    }
    class User:::database {
        String email
        String password
        String role
        Boolean isVerified
        String hashId
        String walletAddress
        ObjectId hospitalId
    }
    class LoginChallenge:::database {
        String _id
        String challenge
        String codeDigest
        Number attempts
        Date expiresAt
    }
    class Session:::database {
        String _id
        String role
        ObjectId userId
        String ownerVersion
        Date expiresAt
    }
    class VerificationRequest:::database {
        ObjectId userId
        String role
        Array documents
        String status
    }
    class Appointment:::database {
        ObjectId patientId
        ObjectId doctorId
        Date date
        String status
        String notes
    }
    class MockIPFS:::database {
        String cid
        String data
        Object proof
        Object publication
        ObjectId doctor
        ObjectId patient
    }
    class Summary:::ledger {
        bytes32 id
        uint8 diagnosis
        uint8 prescription
        uint8 treatment
    }
    Hospital <-- User : affiliation
    User <-- LoginChallenge : existing user
    User <-- Session : account
    User <-- VerificationRequest : applicant
    User <-- Appointment : patient and doctor
    User <-- MockIPFS : patient and author
    MockIPFS ..> Summary : optional random public ID
```

## Reading the model

- The account roles are patient, doctor, nurse and staff. The website owner comes from server settings. An owner session carries an owner version and has no database user ID.
- LoginChallenge is the active model exported by [OTPVerification.js](server/models/OTPVerification.js). Its key is the normalized email. Pending registration needs no existing account. The app stores keyed digests for codes and session tokens and a bcrypt hash in the password field.
- A verification request contains one or more document titles and HTTPS links. Its status can be Pending, Verified or Rejected. Appointment notes include appended vitals.
- A patient ID (hashId) identifies a patient in the web application. It differs from the database ID, wallet address, record ID and document reference.
- Only the private database maps the patient and doctor to a public ID. [PublicReports.sol](contracts/contracts/PublicReports.sol) stores the summary codes and defines their labels. The proof contains the doctor's signature. Publication details include consent time, network, contract, public ID, transaction reference and confirmation state.

See [the software requirements](Vadiya_SRS.md) and [system components](Vadiya_Component_Diagram.md).
