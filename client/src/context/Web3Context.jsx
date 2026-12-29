import { useContext, useEffect, useState } from 'react';
import { AuthContext, Web3Context } from './contexts';
import deployment from '../../../contracts/contract-address.json';

const abi = [
  'function admin() view returns (address)',
  'function addRecord(string,address,string)',
  'function getRecordByHash(string) view returns (string,address,address,uint256,string)',
  'function getPatientRecords(address) view returns (string[])',
  'function verifyDoctor(address) view returns (bool)'
];

const localChain = deployment.chainId === 31337;
const networkName = localChain ? 'Hardhat (31337)' : 'chain ' + deployment.chainId;
const localRpc = 'http://127.0.0.1:8545';

async function selectNetwork(wallet, chainId) {
  const current = () => wallet.request({ method: 'eth_chainId' });
  if (BigInt(await current()) === BigInt(chainId)) return;
  const switchChain = () => wallet.request({ method: 'wallet_switchEthereumChain', params: [{ chainId }] });
  try {
    await switchChain();
  } catch (error) {
    const missing = error.code === 4902 || error.data?.originalError?.code === 4902;
    if (!missing || !localChain) throw error;
    await wallet.request({
      method: 'wallet_addEthereumChain',
      params: [{
        chainId, chainName: 'Vaidya Hardhat Local', rpcUrls: [localRpc],
        nativeCurrency: { name: 'Ether', symbol: 'ETH', decimals: 18 }
      }]
    });
    if (BigInt(await current()) !== BigInt(chainId)) await switchChain();
  }
  if (BigInt(await current()) !== BigInt(chainId)) throw Error('Network did not change');
}

export function Web3Provider({ children }) {
  const { user } = useContext(AuthContext);
  return <WalletSession key={user?._id || user?.id || 'guest'}>{children}</WalletSession>;
}

function WalletSession({ children }) {
  const [session, setSession] = useState(null);
  const [connecting, setConnecting] = useState(false);
  const [walletError, setWalletError] = useState('');

  useEffect(() => {
    const wallet = window.ethereum;
    const reset = () => setSession(null);
    wallet?.on?.('accountsChanged', reset);
    wallet?.on?.('chainChanged', reset);
    return () => {
      wallet?.removeListener?.('accountsChanged', reset);
      wallet?.removeListener?.('chainChanged', reset);
    };
  }, []);

  async function connectWallet() {
    const wallet = window.ethereum;
    if (!wallet) {
      setWalletError('Open this page in a wallet browser such as MetaMask to use blockchain records. Booking works without a wallet.');
      return;
    }
    if (!deployment.chainId) {
      setWalletError('The updated contract has not been configured. Deploy it and rebuild the app to enable wallet access.');
      return;
    }
    if (localChain && !['localhost', '127.0.0.1', '[::1]'].includes(window.location.hostname)) {
      setWalletError('This build uses a laptop-only blockchain. Open Vaidya on the laptop or configure a shared test network for this site.');
      return;
    }
    setConnecting(true);
    setWalletError('');
    let problem = 'Unlock your wallet and allow Vaidya to connect to an account.';
    try {
      const chainId = '0x' + deployment.chainId.toString(16);
      await wallet.request({ method: 'eth_requestAccounts' });
      problem = localChain
        ? 'Check that Hardhat is running on this computer and select chain 31337 with RPC ' + localRpc + ' in your wallet.'
        : 'Select ' + networkName + ' in your wallet, then reconnect.';
      await selectNetwork(wallet, chainId);
      const code = await wallet.request({
        method: 'eth_getCode', params: [deployment.MedicalRecords, 'latest']
      });
      if (!code || /^0x0*$/.test(code)) {
        setWalletError('MedicalRecords was not found on ' + networkName + '. ' +
          (localChain ? 'Use the Vaidya local chain launcher and check your wallet RPC is ' + localRpc + '.' :
            'Check the deployed address and rebuild the client.'));
        return;
      }
      problem = 'Could not load the wallet library. Refresh this page and try again.';
      const { BrowserProvider, Contract } = await import('ethers');
      problem = 'Check the selected account and switch to ' + networkName + ' before reconnecting.';
      const provider = new BrowserProvider(wallet);
      const signer = await provider.getSigner();
      if ((await provider.getNetwork()).chainId !== BigInt(chainId)) throw Error('Wrong network');
      const contract = new Contract(deployment.MedicalRecords, abi, signer);
      const account = await signer.getAddress();
      // Reject legacy contracts that do not have an administrator.
      problem = 'The contract on ' + networkName + ' did not respond as expected. Check its version and address.';
      await contract.admin();
      setSession({
        account, contract,
        isDoctor: await contract.verifyDoctor(account),
        getRecord: hash => contract.getRecordByHash(hash),
        getPatientRecords: address => contract.getPatientRecords(address),
        addMedicalRecord: async (...args) => {
          const tx = await contract.addRecord(...args);
          return tx.wait();
        },
      });
    } catch (error) {
      setSession(null);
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
    <Web3Context.Provider value={{ ...session, connecting, connectWallet, walletError }}>
      {children}
    </Web3Context.Provider>
  );
}
