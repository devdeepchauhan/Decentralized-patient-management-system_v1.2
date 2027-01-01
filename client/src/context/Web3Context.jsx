import { useCallback, useContext, useEffect, useState } from 'react';
import { AuthContext, Web3Context } from './contexts';
import { reportMessage } from '../../../server/utils/reportMessage.mjs';

const local = ['localhost', '127.0.0.1', '[::1]'].includes(window.location.hostname);
const sameAddress = (a, b) => !!a && !!b && a.toLowerCase() === b.toLowerCase();

export function Web3Provider({ children }) {
  const { user } = useContext(AuthContext);
  return <WalletSession key={user?._id || user?.id || 'guest'}>{children}</WalletSession>;
}

function WalletSession({ children }) {
  const { user, api } = useContext(AuthContext);
  const listRecords = useCallback(async patientHashId => {
    const { data } = await api.get('/ipfs/wallet/reports', { params: { patientHashId } });
    return data.map(doc => ({
      recordHash: doc.cid, ipfsHash: doc.cid, doctorWallet: doc.doctorWallet,
      timestamp: new Date(doc.createdAt).toLocaleString(), signed: true
    }));
  }, [api]);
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
      const { data: config } = await api.get('/ipfs/wallet/config');
      if (config.mode !== 'signed') throw Error('Unsupported wallet configuration');
      const connected = {
        account, catalog: config.catalog, target: config.target,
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
      problem = 'Your wallet account changed. Please reconnect.';
      const [current] = await wallet.request({ method: 'eth_accounts' });
      if (!sameAddress(connected.account, current)) throw Error('Account changed');
      if (user.walletAddress && !sameAddress(connected.account, user.walletAddress)) {
        setWalletError('Switch to the registered wallet ending in ' + user.walletAddress.slice(-4) + ' and reconnect.');
        return;
      }
      setSession({ ...connected, wallet });
    } catch (error) {
      if (error.code === 4001 || error.code === 'ACTION_REJECTED') {
        setWalletError('Wallet connection cancelled.');
      } else if (error.code === -32002) {
        setWalletError('Open your wallet to finish the pending connection request.');
      } else {
        setWalletError(problem);
      }
    } finally {
      setConnecting(false);
    }
  }

  return (
    <Web3Context.Provider value={{ ...session, listRecords, connecting, connectWallet, walletError, mobileWalletUrl, disconnect: () => setSession(null) }}>
      {children}
    </Web3Context.Provider>
  );
}
