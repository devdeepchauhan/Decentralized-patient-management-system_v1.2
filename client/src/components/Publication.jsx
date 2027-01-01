import { useContext, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Globe2, CircleCheck, AlertTriangle } from 'lucide-react';
import { AuthContext } from '../context/contexts';
import SummaryFields from './SummaryFields';

export default function Publication({ cid, summary, details }) {
  const { api, user } = useContext(AuthContext);
  const [status, setStatus] = useState(details);
  const [consent, setConsent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [warning, setWarning] = useState('');
  const { target, publication, onChain } = status;
  const patient = user.role === 'PATIENT';
  const sameNetwork = target && (!publication ||
    (publication.contract === target.contract && publication.chainId === target.chainId));

  // A transaction hash is not confirmation. Read the actual three labels back.
  useEffect(() => {
    if (!publication || onChain || !sameNetwork) return;
    let active = true;
    let timer;
    async function poll(left) {
      try {
        const { data } = await api.get('/ipfs/' + encodeURIComponent(cid));
        if (!active) return;
        if (data.onChain && data.signatureVerified) {
          setStatus(data);
          setWarning('');
          return;
        }
      } catch { /* The user can retry without submitting another transaction. */ }
      if (active && left > 0) timer = setTimeout(() => poll(left - 1), 5000);
    }
    timer = setTimeout(() => poll(5), 1300);
    return () => { active = false; clearTimeout(timer); };
  }, [api, cid, publication, onChain, sameNetwork]);

  async function publish() {
    if (!consent || !patient || !sameNetwork || busy) return;
    setBusy(true);
    setWarning('');
    try {
      const { data } = await api.post('/reports/publish', {
        cid, summary, consent: true, chainId: target.chainId, contract: target.contract
      });
      setStatus({ target, publication: data, onChain: data.confirmed });
      setConsent(false);
    } catch (error) {
      setWarning(error.response?.data?.msg || 'Could not confirm publication. Check the status before retrying.');
      try {
        const { data } = await api.get('/ipfs/' + encodeURIComponent(cid));
        if (data.signatureVerified) setStatus(data);
      } catch { /* Retain the last known state. */ }
    } finally {
      setBusy(false);
    }
  }

  return <section className="mt-5 rounded-xl border border-teal-500/40 bg-teal-50/60 dark:bg-slate-900 p-4 text-sm">
    <h3 className="flex items-center gap-2 font-bold text-base">
      {onChain ? <CircleCheck className="size-5 text-teal-600" /> : <Globe2 className="size-5 text-teal-600" />}
      {onChain ? 'Published summary' : publication ? 'Publication status' : 'Proposed public summary'}
    </h3>
    <SummaryFields summary={summary} />
    {!sameNetwork ? <p>Publication unavailable on the current network. The private report is still accessible.</p>
    : onChain ? <div role="status">
      <p className="font-semibold text-teal-800 dark:text-teal-300">Verified on {target.network}</p>
      <Link className="underline block py-2" to={'/reports/' + publication.publicId}>View public report</Link>
    </div> : <>
      {publication && <p role="status" className="mb-2">{publication.confirmed
        ? 'Previously confirmed, but the entry could not be verified now. Check the network or a possible local chain reset.'
        : 'Awaiting a matching record on ' + target.network + '. Reopen to check again.'}</p>}
      {!publication && !patient && <p>Only the patient can approve publication on {target.network}.</p>}
      {patient && !publication?.confirmed && <>
        <p className="mt-2 flex items-start gap-2 text-amber-900 dark:text-amber-300">
          <AlertTriangle className="size-4 mt-0.5 shrink-0" />
          Anyone can read these three fields on {target.network}. Treat publication as permanent. Details and timing may identify someone.
        </p>
        <p className="mt-2">Vaidya’s relayer sends a random ID and these categories. Your wallet and private notes stay off-chain.</p>
        <label className="flex items-center gap-3 my-3 font-semibold">
          <input type="checkbox" checked={consent} disabled={busy} onChange={event => setConsent(event.target.checked)}
            className="size-5 shrink-0 accent-teal-700" />
          This is a fictional case. I agree to publish this summary.
        </label>
        <button disabled={!consent || busy} onClick={publish} className="btn-secondary w-full">
          {busy ? 'Submitting…' : publication ? 'Check and retry publication' : 'Publish on ' + target.network}
        </button>
        {publication && <p className="mt-2">Wait a minute before retrying. The same public ID will be used.</p>}
      </>}
    </>}
    {publication?.txHash && <details className="pt-2 text-xs">
      <summary className="cursor-pointer">Transaction reference</summary>
      <code className="block break-all my-2">{publication.txHash}</code>
      {publication.chainId === 11155111 && <a className="underline" href={'https://sepolia.etherscan.io/tx/' + publication.txHash}
        target="_blank" rel="noreferrer">Check on Etherscan</a>}
    </details>}
    {warning && <p className="mt-2 text-red-700 dark:text-red-300" role="alert">{warning}</p>}
  </section>;
}
