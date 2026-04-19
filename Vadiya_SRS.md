# Software Requirements Specification

**for**

**Vadiya - Your Path to Better Health**

---

### TABLE OF CONTENTS

1. INTRODUCTION
   1.1 Purpose
   1.2 Scope
   1.3 Definitions, Acronyms, and Abbreviations
   1.4 References
   1.5 Overview
2. OVERALL DESCRIPTION
   2.1 Product Perspective
   2.2 Product Functions
   2.3 User Classes and Characteristics
   2.4 Operating Environment
   2.5 Design and Implementation Constraints
   2.6 Assumptions and Dependencies
3. SPECIFIC REQUIREMENTS
   3.1 Functional Requirements
   3.2 Non-Functional Requirements
   3.3 Data Requirements
   3.4 Security Requirements
   3.5 Interface Requirements
4. SYSTEM ARCHITECTURE OVERVIEW
5. DATA REQUIREMENTS
6. SECURITY REQUIREMENTS
7. FUTURE ENHANCEMENTS
8. CONCLUSION

---

## 1. INTRODUCTION

### 1.1 Purpose
This Software Requirements Specification (SRS) defines the requirements for the **Vadiya - Your Path to Better Health** Decentralized Patient Management System. It serves as the primary reference for stakeholders involved in the software development lifecycle (SDLC), including developers, testers, healthcare professionals, and project supervisors.

The purpose of this document is to clearly specify the system's functional requirements, non-functional requirements, constraints, and overall scope. It provides a structured foundation for system design, implementation, testing, and deployment, adhering to robust software engineering standards.

### 1.2 Scope
Vadiya is a cutting-edge web-based healthcare management platform designed to integrate standard patient appointment coordination with immutable Web3 smart contract data tracking. The system connects Patients, Verified Doctors, Nurses, and System Administrators in a secure ecosystem.

Patients can register securely using OTP authentication, locate nearby hospitals using Geolocation, select verified doctors, and securely book appointments. Doctors and Nurses must submit documentation for Admin verification prior to portal access. Once verified, Medical Staff can coordinate appointments, while Doctors can exclusively append and decrypt their own cryptographic medical prescriptions securely logged onto the Ethereum blockchain.

The system follows a three-tier architecture consisting of:
- **React frontend** utilizing Tailwind CSS native Dark Mode variants for responsive UI interaction.
- **Node.js and Express backend API** handling business logic, Geolocation processing, and OTP email dispatching.
- **MongoDB** storing rapid relational entity data (Users, Hospitals, Appointments, Verifications).
- **Hardhat/Ethereum Smart Contracts** securing immutable historical medical records.

The system emphasizes high data integrity but does not include active billing systems, direct prescription fulfillment eCommerce, or multi-hospital financial syndication features.

### 1.3 Definitions, Acronyms, and Abbreviations
- **SRS**: Software Requirements Specification
- **DPMS**: Decentralized Patient Management System
- **Web3**: Blockchain-enabled decentralization technologies
- **OTP**: One-Time Password
- **IPFS**: InterPlanetary File System (for distributed data)
- **RBAC**: Role-Based Access Control
- **CRUD**: Create, Read, Update, Delete

### 1.4 References
- IEEE Standard 830-1998: IEEE Recommended Practice for Software Requirements Specifications.
- React/Vite Documentation (https://react.dev)
- MongoDB Documentation (https://docs.mongodb.com/)
- Hardhat Development Guidelines (https://hardhat.org/)

### 1.5 Overview
The structured sections provide exact specifics for the Vadiya DPMS. Section 2 summarizes user roles, operating restrictions, and architecture. Section 3 exhaustively details feature implementation rules labeled accurately for traceability. Subsequent sections dictate Data, Security, block-verifications, and future evolution milestones.

---

## 2. OVERALL DESCRIPTION

### 2.1 Product Perspective
Vadiya operates as a hybrid Web2/Web3 application, decoupling fast-retrieval relational actions (like booking a calendar slot) from absolute-truth data permanence (like logging a blood test diagnosis).

The application strictly implements separated Dashboards explicitly tailored to the authorized role connecting via the REST API. 

### 2.2 Product Functions
- **Role Registration & OTP Auth**: Account initialization with email-based OTP 6-digit confirmation to enforce real identities.
- **Certification Upload & Verification**: A verification gateway preventing unapproved Doctors or Nurses from retrieving sensitive medical dashboards.
- **Admin Command Center**: Visual tables permitting platform managers to approve doctors, block users, and monitor active hospital capacity.
- **Geolocation Hospital Discovery**: Translates the user's browser location to query active nodes ($near indexing) via the MongoDB map interface.
- **Decentralized Record Keeping**: Connecting Wallet Addresses to ensure Doctors hash representations of critical records irrevocably onto the Ethereum nodes.

### 2.3 User Classes and Characteristics
- **Patient**: Requires standard web intuition. Books appointments and reviews own timelines.
- **Nurse**: Hospital floor staff capable of updating patient vitals immediately prior to a Doctor visit.
- **Doctor**: Highly verified medical professionals legally permitted to append immutable prescriptions to patient ledgers.
- **Admin**: System operators handling security protocol overrides and verification approvals.

### 2.4 Operating Environment
Compatible across all standard modern browsers (Chrome, Safari, Edge, Firefox). The system responsively bounds elements for iOS/Android viewport structures. The backend relies on a Node runtime communicating natively with Ethereum Testnets.

---

## 3. SPECIFIC REQUIREMENTS

### 3.1 Functional Requirements

**3.1.1 Authentication & Security Gateway**
- **FR-1 (High)**: The system SHALL require 6-Digit Email OTP verification for all new user sign-ups.
- **FR-2 (High)**: Users selecting DOCTOR or NURSE roles SHALL be directed to an enforced Upload Verification module on Login.
- **FR-3 (High)**: Access to `DashboardDoctor` or `DashboardNurse` SHALL actively revert unverified users back to the upload screen or home route.
- **FR-4 (High)**: The UI SHALL feature dynamic context-driven role redirection automatically routing users to their proper Dashboards upon success.

**3.1.2 Administrative Functions**
- **FR-5 (Medium)**: The system SHALL provide an Admin Dashboard strictly protected by RBAC checking for the `ADMIN` enumerator.
- **FR-6 (High)**: Admins SHALL be able to retrieve all Pending Verification Request nodes and mutate the status to `Verified` or `Rejected`.
- **FR-7 (Medium)**: Admins SHALL possess functional controls to Suspend or Drop accounts maliciously interacting with the network.

**3.1.3 Appointment & Geolocation Pipeline**
- **FR-8 (High)**: Patients SHALL be able to invoke `GET /api/hospitals/nearby` using `$near` MongoDB geographic bounding boxes.
- **FR-9 (High)**: Patients SHALL be able to view Doctors explicitly categorized by the Hospital they operate inside.
- **FR-10 (High)**: Booking an appointment SHALL push an entry to the unified `Appointments` collection binding the Patient/Doctor/Hospital variables.

**3.1.4 Medical Management & Web3 Verification**
- **FR-11 (High)**: Nurses SHALL be authorized via RBAC to fetch Appointments and append core Vitals metrics.
- **FR-12 (Critical)**: Doctors SHALL be authorized to push final prescriptive outcomes.
- **FR-13 (Critical)**: The system SHALL strictly verify the Doctor's active logged Ethereum address against the caller logic before executing Smart Contract updates.

### 3.2 Non-Functional Requirements
- **NFR-1 (High)**: The React UI SHALL deploy CSS-native `dark:` variants persisting via standard LocalStorage Theme Contexts for maximum eye comfort.
- **NFR-2 (High)**: Navigation bars SHALL utilize frosted Glassmorphic visuals natively to preserve lightweight DOM loading constraints.
- **NFR-3 (Medium)**: Backend endpoint throughput must respond inside of `<1.5s` for standard Geolocation coordinate parsing.

---

## 4. SYSTEM ARCHITECTURE OVERVIEW
The Vadiya DPMS implements an asynchronous Hybrid Multi-Tier architecture:
1. **Presentation Layer (React/Vite)**: Rapid state-driven Dashboards utilizing `react-router` nested routing. Visuals heavily lean into optimized SVG background logic and responsive Grid CSS.
2. **Application Server (Node.js/Express)**: Orchestrating RBAC middleware sequentially before any data mutations.
3. **Primary Data Layer (MongoDB Atlas)**: Supplying scalable aggregation pipelines, specifically GeoJSON querying for local hospital node resolutions.
4. **Immutable State Layer (Hardhat/Ethereum)**: A decentralized backbone specifically engineered to separate heavy text blobs (IPFS pinned) from cryptographic hashes secured onto the chain, preventing alteration of final clinical diagnoses.

## 5. DATA REQUIREMENTS
- **User Schema**: { _id, name, email, role, isVerified, walletAddress }
- **Hospital Schema**: { _id, name, address, location: { type: "Point", coordinates: [lng, lat] } }
- **VerificationRequest Schema**: { userId, status: ['Pending', 'Verified', 'Rejected'], documents: [{title, url}] }
- **Appointment Schema**: { patientId, doctorId, hospitalId, date, time, status, vitals, notes }
- Referential integrity must be manually governed utilizing Mongoose `.populate()` cross-checks and cascading deletions strictly handled by the Application layer logic.

## 6. SECURITY REQUIREMENTS
All requests actively carry `JWT` tokens within Bearer Authorization headers. 
Cross-Origin Resource Sharing (CORS) strictly prevents unmapped domain injection. 
Bcrypt handles salting and geometric hashing of all raw password texts entering the MongoDB cluster. Blockchain writes fundamentally depend on MetaMask wallet execution, meaning the web application physically cannot sign transactions on behalf of an unwilling or unverified Doctor node.

## 7. FUTURE ENHANCEMENTS
1. **IoT Vital Tracking**: Directly connecting smart-watches to the `Nurse Vitals` collection endpoints.
2. **Tokenized Incentives**: Patient rewards mapped against blockchain tokens for completing physical therapy milestones.
3. **Advanced Biometrics**: FaceID logic natively wrapped into the React Native app extension utilizing the same backend APIs.

## 8. CONCLUSION
Vadiya - Your Path to Better Health brings Next-Generator distributed ledger protocols into standard healthcare workflows. By integrating strong Role-Based Verification structures with immutable patient history mappings, it establishes the foundation for completely zero-trust medical software engineering required by modern clinical institutions.

--- END OF DOCUMENT ---
