const fs = require('fs');
const https = require('https');

const mermaidCode = `flowchart TB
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
`;

const state = {
  code: mermaidCode,
  mermaid: {"theme":"default"}
};

const encoded = Buffer.from(JSON.stringify(state)).toString('base64');
const url = `https://mermaid.ink/img/${encoded}`;

const file = fs.createWriteStream("Vadiya_Component_Diagram.png");

https.get(url, function(response) {
  response.pipe(file);
  file.on('finish', function() {
    file.close();
    console.log("Component PNG downloaded securely.");
  });
}).on('error', function(err) {
  fs.unlink("Vadiya_Component_Diagram.png");
  console.error("Error downloading image:", err.message);
});
