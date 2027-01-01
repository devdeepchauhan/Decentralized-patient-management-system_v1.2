import { useContext, useEffect, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { ArrowLeft, ArrowUpRight, CheckCircle2, Copy, Check, FileSearch, HeartPulse, RefreshCw, Search, ShieldCheck } from 'lucide-react';
import { AuthContext } from '../context/contexts';
import SummaryFields from '../components/SummaryFields';

function PublicEntry({ report, detail }) {
  const [copied, setCopied] = useState(false);
  async function copy() {
    try {
      await navigator.clipboard.writeText(report.id);
      setCopied(true);
    } catch { setCopied(false); }
  }
  return <article className="rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 p-5 shadow-sm">
    <header className="flex items-center justify-between gap-2">
      <div className="min-w-0">
        <p className="text-xs font-semibold uppercase tracking-widest text-teal-700 dark:text-teal-300 mb-1">Public ID</p>
        <h2 className="font-mono font-semibold text-sm break-all" title={report.id}>
          {detail ? report.id : report.id.slice(0, 10) + '…' + report.id.slice(-6)}
        </h2>
      </div>
      <button className="rounded-full p-3 bg-slate-100 dark:bg-slate-700" onClick={copy}
        title={copied ? 'Copied' : 'Copy public ID'} aria-label={copied ? 'Copied' : 'Copy public ID'}>
        {copied ? <Check size={18} /> : <Copy size={18} />}
      </button>
    </header>
    <div className="my-3"><SummaryFields summary={report} /></div>
    <footer className="flex items-center justify-between gap-3 border-t border-slate-200 dark:border-slate-700 pt-4 text-sm">
      <span className="flex items-center gap-1 text-teal-800 dark:text-teal-300"><CheckCircle2 size={16} /> Read from contract</span>
      {!detail && <Link className="font-semibold flex items-center text-blue-700 dark:text-blue-300 hover:underline"
        to={'/reports/' + report.id}>Open <ArrowUpRight size={16} /></Link>}
    </footer>
  </article>;
}

function Results({ publicId, offset }) {
  const { api } = useContext(AuthContext);
  const [result, setResult] = useState(null);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    const path = publicId ? '/reports/' + encodeURIComponent(publicId) : '/reports?offset=' + offset;
    api.get(path, { signal: controller.signal })
      .then(({ data }) => setResult(data))
      .catch(error => {
        if (!controller.signal.aborted) setResult({ error: error.response?.status === 404
          ? 'No summary found for this public ID.' : 'Cannot read the report network right now.' });
      });
    return () => controller.abort();
  }, [api, publicId, offset, attempt]);
  const rows = result?.report ? [result.report] : result?.reports || [];
  const target = result?.target;
  return <>
    <div className="flex flex-wrap items-center gap-2 justify-between mb-4">
      <h2 className="text-xl font-bold">{publicId ? 'Report details' : 'Latest reports'}
        {result?.total != null && target && <span className="text-sm font-medium text-slate-600 dark:text-slate-300 ml-2">{result.total} total</span>}
      </h2>
      <button className="flex items-center gap-2 text-sm font-semibold hover:underline"
        onClick={() => { setResult(null); setAttempt(attempt + 1); }} disabled={!result}>
        <RefreshCw size={16} /> Refresh
      </button>
    </div>
    <div className={rows.length === 1 ? 'grid md:grid-cols-[1.25fr_1fr] gap-5 items-start' : ''}>
    {!result ? <p role="status">Reading the contract…</p>
      : result.error ? <p role="alert" className="card">{result.error}</p>
      : !rows.length ? <div className="card py-12 text-center">
        <FileSearch className="mx-auto size-9 text-teal-700 dark:text-teal-300 mb-3" />
        <h3 className="font-bold text-lg">{target ? 'No reports on this page' : 'Public sharing is off'}</h3>
        <p className="text-sm mt-2">{target ? 'Only summaries approved by patients appear here.' : 'The site owner has not connected a report contract. Private reports remain available in the portal.'}</p>
      </div> : <div className={'grid gap-4 min-w-0 ' + (rows.length === 1 ? '' : 'md:grid-cols-2')}>
        {rows.map(report => <PublicEntry key={report.id} report={report} detail={!!publicId} />)}
      </div>}
    {target && <aside className={'rounded-2xl bg-slate-100 dark:bg-slate-800 p-5 text-sm ' + (rows.length === 1 ? '' : 'mt-5')}>
      <h3 className="flex gap-2 items-center font-bold text-base"><ShieldCheck className="text-teal-700 dark:text-teal-300" size={20} /> Publication source</h3>
      <p className="mt-4 font-semibold">{target.network} · Chain {target.chainId}</p>
      <p className="mt-2 text-slate-600 dark:text-slate-300">Contract address</p>
      <p className="font-mono break-all mt-1">{target.contract}</p>
      {target.chainId === 11155111 && <a className="underline" href={'https://sepolia.etherscan.io/address/' + target.contract}
        target="_blank" rel="noreferrer">Inspect on Etherscan</a>}
      <p className="mt-4 border-t pt-4 border-slate-200 dark:border-slate-600 text-slate-600 dark:text-slate-300">The contract confirms publication by Vaidya’s shared account. It cannot verify medical accuracy.</p>
    </aside>}
    </div>
    {!publicId && <nav className="flex justify-between text-teal-800 dark:text-teal-300 font-bold">
      {offset > 0 && <Link className="py-4" to={'/reports?offset=' + Math.max(0, offset - 10)}>← Newer</Link>}
      {offset + 10 < result?.total && <Link className="py-4 ml-auto" to={'/reports?offset=' + (offset + 10)}>Older →</Link>}
    </nav>}
  </>;
}

export default function PublicReports() {
  const { publicId } = useParams();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const offset = /^\d{1,8}$/.test(params.get('offset')) ? Number(params.get('offset')) : 0;
  const valid = id => /^0x[a-fA-F0-9]{64}$/.test(id);
  function search(event) {
    event.preventDefault();
    const field = event.currentTarget.elements.publicCode;
    const value = field.value.trim();
    if (!valid(value)) {
      field.setCustomValidity('Enter the complete public ID beginning with 0x.');
      field.reportValidity();
      return;
    }
    navigate('/reports/' + value);
  }
  return <div className="min-h-dvh pb-24">
    <header className="bg-slate-950 text-white">
      <div className="max-w-5xl mx-auto px-4 sm:px-8 pt-5 pb-10">
        <nav className="flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2 text-xl font-bold"><HeartPulse className="text-teal-300" /> Vaidya</Link>
          <Link to={publicId ? '/reports' : '/'} className="flex items-center gap-2 text-sm hover:underline">
            <ArrowLeft size={16} />{publicId ? 'All reports' : 'Home'}</Link>
        </nav>
        <div className="mt-10 text-sm font-semibold tracking-widest text-teal-300 uppercase">Test network · Fictional cases</div>
        <h1 className="mt-2 text-3xl sm:text-5xl font-bold tracking-tight">Public reports</h1>
        <p className="mt-3 text-slate-300 max-w-xl">Browse patient-approved summaries. Each uses a random ID and leaves out names, personal wallets and private notes.</p>
        <form className="mt-6 flex gap-2 max-w-2xl" onSubmit={search} key={publicId || 'all'}>
          <input name="publicCode" aria-label="Public report ID" autoCapitalize="none" spellCheck={false}
            onChange={e => e.target.setCustomValidity('')} required defaultValue={valid(publicId) ? publicId : ''}
            placeholder="Public ID (0x…)" className="w-full min-w-0 bg-white text-slate-900 rounded-xl" />
          <button className="flex shrink-0 items-center gap-2 px-4 font-bold bg-teal-300 text-slate-950 hover:bg-teal-200 rounded-xl" aria-label="Find report">
            <Search size={18} /><span className="hidden sm:inline">Find</span>
          </button>
        </form>
      </div>
    </header>
    <main className="max-w-5xl mx-auto px-4 sm:px-8 mt-6">
      {publicId && !valid(publicId) ? <p role="alert">Invalid public ID.</p> :
        <Results key={publicId || offset} publicId={publicId} offset={offset} />}
    </main>
  </div>;
}
