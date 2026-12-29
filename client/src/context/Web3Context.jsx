import { useContext, useEffect, useState } from 'react';
import { AuthContext, Web3Context } from './contexts';
import localDeployment from '../../../contracts/contract-address.json';
import { reportMessage } from '../../../server/utils/reportMessage.mjs';

const local = ['localhost', '127.0.0.1', '[::1]'].includes(window.location.hostname);
const sameAddress = (a, b) => !!a && !!b && a.toLowerCase() === b.toLowerCase();

async function recordsFor(api, session, patientWallet, patientHashId) {
  const records = [];
  if (!local) {
    const { data } = await api.get('/ipfs/wallet/reports', { params: { patientHashId } });
    for (const doc of data) records.push({
      recordHash: doc.cid, ipfsHash: doc.cid, doctorWallet: doc.doctorWallet,
      time: Date.parse(doc.createdAt), signed: true
    });
  }
  if (session.getPatientRecords && patientWallet) {
    const ids = await session.getPatientRecords(patientWallet);
    const rows = await Promise.all(ids.map(session.getRecord));
    for (const [recordHash, , doctorWallet, seconds, ipfsHash] of rows) {
      if (!patientHashId || sameAddress(doctorWallet, session.account)) {
        records.push({ recordHash, doctorWallet, ipfsHash, time: Number(seconds) * 1000 });
      }
    }
  }
  return records.sort((a, b) => b.time - a.time)
    .map(row => ({ ...row, timestamp: new Date(row.time).toLocaleString() }));
}

export function Web3Provider({ children }) {
  const { user } = useContext(AuthContext);
  return <WalletSession key={user?._id || user?.id || 'guest'}>{children}</WalletSession>;
}

function WalletSession({ children }) {
  const { user, api } = useContext(AuthContext);
  const [session, setSession] = useState(null);
  const [connecting, setConnecting] = useState(false);
  const [walletError, setWalletError] = useState('');
  const [mobileWalletUrl, setMobileWalletUrl] = useState('');

  useEffect(() => {
    const wallet = session?.wallet;
    const reset = () => setSession(null);
    for (const event of ['accountsChanged', 'chainChanged', 'disconnect']) wallet?.on?.(event, reset);
    return () => {
      for (const event of ['accountsChanged', 'chainChanged', 'disconnect']) wallet?.removeListener?.(event, reset);
    };
  }, [session]);

  async function connectWallet() {
    const wallet = window.ethereum;
    if (!wallet?.request) {
      setWalletError('Install a wallet extension, or open this site in the MetaMask mobile wallet browser and sign in there. Booking works without a wallet.');
      if (!local && window.location.protocol === 'https:') {
        setMobileWalletUrl('https://link.metamask.io/dapp/' + window.location.host + '/login');
      }
      return;
    }
    setMobileWalletUrl('');
    setConnecting(true);
    setWalletError('');
    let problem = 'Unlock your wallet and allow Vaidya to connect to an account.';
    try {
      const [account] = await wallet.request({ method: 'eth_requestAccounts' });
      if (!/^0x[0-9a-f]{40}$/i.test(account) || /^0x0{40}$/i.test(account)) throw Error('Missing account');
      problem = 'Could not load the wallet settings. Refresh the site and try again.';
      const config = local ? { ...localDeployment, mode: 'chain' } : (await api.get('/ipfs/wallet/config')).data;
      let connected;
      if (!local && config.mode === 'signed') {
        connected = {
          account, signed: true,
          async saveSigned({ cid, patientHashId, data }) {
            const { BrowserProvider, id, verifyMessage } = await import('ethers');
            const signer = await new BrowserProvider(wallet).getSigner(account);
            const message = reportMessage(id, {
              origin: window.location.origin, doctorId: user.id || user._id, patientHashId, cid, data
            });
            const signature = await signer.signMessage(message);
            if (!sameAddress(verifyMessage(message, signature), account)) throw Error('Signature mismatch');
            await api.post('/ipfs/wallet/reports', { cid, patientHashId, data, signature });
          }
        };
      } else if (config.mode === 'chain') {
        problem = local
          ? 'Check that Hardhat is running on this computer and select chain 31337 with RPC http://127.0.0.1:8545.'
          : 'Enable Sepolia testnet in your wallet, select it and reconnect. Check the deployed contract if this continues.';
        const { contractWallet } = await import('./contractWallet');
        connected = await contractWallet(wallet, config, local);
      } else {
        throw Error('Unexpected wallet configuration');
      }
      problem = 'Your wallet account changed. Please reconnect.';
      const [current] = await wallet.request({ method: 'eth_accounts' });
      if (!sameAddress(connected.account, current)) throw Error('Account changed');
      if (user.walletAddress && !sameAddress(connected.account, user.walletAddress)) {
        setWalletError('Switch to the registered wallet ending in ' + user.walletAddress.slice(-4) + ' and reconnect.');
        return;
      }
      setSession({
        ...connected, wallet,
        listRecords: (patientWallet, patientHashId) => recordsFor(api, connected, patientWallet, patientHashId)
      });
    } catch (error) {
      if (error.code === 4001 || error.code === 'ACTION_REJECTED') {
        setWalletError('Wallet connection cancelled.');
      } else if (error.code === -32002) {
        setWalletError('Open your wallet to finish the pending connection request.');
      } else if (error.code === 'NO_CONTRACT') {
        setWalletError(local ? 'MedicalRecords was not found on Hardhat. Start the Vaidya local chain.'
          : 'MedicalRecords was not found on Sepolia. Ask the owner to check the contract address.');
      } else {
        setWalletError(problem);
      }
    } finally {
      setConnecting(false);
    }
  }

  return (
    <Web3Context.Provider value={{ ...session, connecting, connectWallet, walletError, mobileWalletUrl, disconnect: () => setSession(null) }}>
      {children}
    </Web3Context.Provider>
  );
}
