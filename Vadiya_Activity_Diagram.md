# Vadiya (DPMS) - UML Activity Diagram

This document contains the core Activity flow representing the sequence of operational logic executed when interacting with the Decentralized Patient Management System.

You can view this diagram natively by pasting this text into any Markdown viewer that supports `mermaid`!

```mermaid
stateDiagram-v2
    direction TB
    
    state "User Authentication Gateway" as Auth {
      [*] --> EnterEmail
      EnterEmail --> RequestOTP
      RequestOTP --> ValidateOTP: Receive via Email
      ValidateOTP --> CheckRole
    }
    
    state "Role-Based Routing" as Routing {
      CheckRole --> PatientDash: Role == PATIENT
      CheckRole --> VerificationCheck: Role == DOCTOR/NURSE
      CheckRole --> AdminDash: Role == ADMIN
      VerificationCheck --> ProfessionalDash: isVerified == true
      VerificationCheck --> UploadDocuments: isVerified == false
      UploadDocuments --> AdminApproval: Wait for Admin
      AdminApproval --> ProfessionalDash
    }
    
    state "Appointment Lifecycle" as Flow {
      PatientDash --> SearchHospitals: Geolocation Query
      SearchHospitals --> BookAppointment
      BookAppointment --> PendingIntake
      
      ProfessionalDash --> ReviewPending: Nurse checks in
      ReviewPending --> UpdateVitals: Nurse logs data
      UpdateVitals --> ReadyForDoctor
      
      ReadyForDoctor --> DoctorConsultation: Doctor Reviews
      DoctorConsultation --> Web3Signing: Finalize Prescription
      Web3Signing --> ImmutableLedger: Metamask Confirmation
      ImmutableLedger --> Completed
    }
    
    Completed --> [*]
```
