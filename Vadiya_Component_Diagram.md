# Vadiya (DPMS) - UML Component Diagram

This document contains the core full-stack architectural component flowchart tracing how the web, server, geographic database, and Web3 extensions interact securely over different network protocols.

You can view this diagram natively by pasting this text into any Markdown viewer that supports `mermaid`!

```mermaid
flowchart TB
    %% Client Tier
    subgraph Client [Presentation Layer - React/Vite]
        UI[React UI & Dashboards]
        AuthCtx[Auth Context State]
        Web3Provider[Ethers.js Provider]
        
        UI <--> AuthCtx
        UI <--> Web3Provider
    end
    
    %% Application Tier
    subgraph Server [Application Layer - Node.js/Express]
        Router[Express API Router]
        Controllers[Business Controllers]
        Mongoose[Mongoose Data Models]
        
        Router --> Controllers
        Controllers <--> Mongoose
    end
    
    %% Data Tier
    subgraph DB [Persistence Layer - MongoDB Atlas]
        UsersColl[(Users / OTP)]
        ApptColl[(Appointments)]
        HospColl[(Hospitals & GeoJSON)]
    end
    
    %% Blockchain Tier
    subgraph EVM [Immutable Layer - Ethereum/Hardhat]
        SmartContract[{VaidyaRecords.sol \n Smart Contract}]
    end
    
    %% External Nodes
    SMTP[SMTP Email Relay]
    MetaMask([MetaMask Extension])

    %% System Dependencies
    AuthCtx -- REST API / HTTPS --> Router
    Web3Provider -- RPC Connection --> MetaMask
    MetaMask -- Securely Signs Tx --> SmartContract
    Controllers -- Dispatch OTP --> SMTP
    Mongoose -- NoSQL TCP Connection --> UsersColl
    Mongoose --> ApptColl
    Mongoose --> HospColl
```
