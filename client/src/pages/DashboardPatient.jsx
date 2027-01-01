import { useContext, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CalendarPlus, ChevronRight, FileText, HeartPulse, LogOut, Printer } from 'lucide-react';
import { AuthContext, Web3Context } from '../context/contexts';
import ReportDialog from '../components/ReportDialog';

function Booking({ doctors, onBook, onCancel }) {
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  async function submit(event) {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    const date = new Date(fields.get('date'));
    if (!(date > new Date())) return setError('Choose a future time.');
    setBusy(true);
    try {
      await onBook({ doctorId: fields.get('doctor'), date: date.toISOString() });
    } catch (err) {
      setError(err.response?.data?.msg || 'Could not book this visit. Please try again.');
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-4 mt-4 border-t border-slate-200 pt-4">
      {doctors.length ? <>
        <label className="block">Doctor
          <select className="input-field mt-1" name="doctor" required defaultValue="">
            <option value="" disabled>Select a doctor</option>
            {doctors.map(d => <option key={d._id} value={d._id}>Dr. {d.name}{d.specialty && ' · ' + d.specialty}</option>)}
          </select>
        </label>
        <label className="block">Date and time
          <input name="date" type="datetime-local" required className="input-field mt-1" />
        </label>
      </> : <p>No verified doctors available yet.</p>}
      {error && <p role="alert" className="text-red-600 dark:text-red-300">{error}</p>}
      <div className="flex flex-wrap gap-3">
        {!!doctors.length && <button disabled={busy} className="btn-primary">{busy ? 'Booking…' : 'Confirm visit'}</button>}
        <button type="button" disabled={busy} onClick={onCancel} className="px-4">Cancel</button>
      </div>
    </form>
  );
}

function Records({ doctors }) {
  const wallet = useContext(Web3Context);
  const { account, listRecords } = wallet;
  const [opened, setOpened] = useState(false);
  const [records, setRecords] = useState(null);
  const [selected, setSelected] = useState(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (!account && !opened) return;
    let active = true;
    listRecords().then(rows => { if (active) setRecords(rows); })
      .catch(() => { if (active) setFailed(true); });
    return () => { active = false; };
  }, [account, listRecords, opened]);

  return (
    <section className="card">
      <h2 className="text-xl font-bold mb-4">Medical timeline</h2>
      {account && <div className="mb-4 rounded-xl bg-slate-100 p-3 text-sm dark:bg-slate-800">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <strong className="text-teal-700 dark:text-teal-300">Connected · {account.slice(0, 6)}…{account.slice(-4)}</strong>
          <button className="underline" onClick={wallet.disconnect}>Disconnect</button>
        </div>
        <p className="mt-1">Only you can approve a proposed public summary. Your wallet never sends a transaction.</p>
      </div>}
      {!account && !opened ? <>
        <p className="mb-4">Open your doctor’s signed reports using your Vaidya account. Connecting a wallet is optional.</p>
        <button className="btn-primary mr-3" onClick={() => setOpened(true)}>View private reports</button>
        <button className="font-semibold underline" disabled={wallet.connecting} onClick={wallet.connectWallet}>{wallet.connecting ? 'Connecting…' : 'Connect wallet'}</button>
        {wallet.walletError && <p className="mt-3" role="alert">{wallet.walletError}</p>}
        {wallet.mobileWalletUrl && <a className="block underline mt-3" href={wallet.mobileWalletUrl} referrerPolicy="no-referrer">Open in MetaMask</a>}
      </> : failed ? <p role="alert">Unable to load records for your account.</p>
        : !records ? <p role="status">Loading records…</p>
        : !records.length ? <p>No records found for your account.</p>
        : records.map(record => {
          const doctor = record.doctorWallet && doctors.find(d => d.walletAddress?.toLowerCase() === record.doctorWallet.toLowerCase());
          return (
            <button key={record.recordHash} onClick={() => setSelected(record)}
              className="flex items-center text-left w-full gap-3 py-4 border-t border-slate-200 dark:border-slate-700 hover:text-blue-600">
              <FileText className="size-10 shrink-0 text-teal-700 bg-teal-50 rounded-xl p-2" />
              <span className="flex-1">
                <span className="block text-sm text-slate-500 dark:text-slate-300">{record.timestamp}</span>
                <strong>{doctor ? 'Dr. ' + doctor.name : record.doctorWallet?.slice(0, 8) + '…' + record.doctorWallet?.slice(-4)}</strong>
                <span className="block text-sm font-semibold text-blue-700 dark:text-blue-300">{record.signed ? 'View signed report' : 'View report'}</span>
              </span>
              <ChevronRight className="shrink-0" />
            </button>
          );
        })}
      {selected && <ReportDialog record={selected} onClose={() => setSelected(null)} />}
    </section>
  );
}

export default function DashboardPatient() {
  const auth = useContext(AuthContext);
  const wallet = useContext(Web3Context);
  const user = auth.user;
  const api = auth.api;
  const [doctors, setDoctors] = useState([]);
  const [visits, setVisits] = useState(null);
  const [booking, setBooking] = useState(false);
  const [message, setMessage] = useState('');
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (!api) return;
    const controller = new AbortController();
    const options = { signal: controller.signal };
    Promise.all([api.get('/auth/doctors', options), api.get('/appointments', options)])
      .then(([people, appointments]) => {
        setDoctors(people.data);
        setVisits(appointments.data);
      })
      .catch(() => { if (!controller.signal.aborted) setFailed(true); });
    return () => controller.abort();
  }, [api]);

  async function book(details) {
    const visit = (await api.post('/appointments', details)).data;
    setVisits(previous => [...previous, visit].sort((a,b) => Date.parse(a.date) - Date.parse(b.date)));
    setMessage('Visit booked.');
    setBooking(false);
  }

  return (
    <div className="min-h-dvh bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white pb-24">
      <header className="bg-slate-900 text-white">
        <div className="mx-auto max-w-5xl px-4 sm:px-8 py-5">
          <div className="flex items-center justify-between gap-3 mb-5">
            <span className="flex gap-2 items-center text-xl font-bold"><HeartPulse className="text-teal-300" /> Vaidya</span>
            <button onClick={auth.logout} className="flex items-center gap-2"><LogOut size={18} /> Log out</button>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold">Hello, {user.name}</h1>
          <p className="mt-2 text-slate-300">Patient ID <span className="font-mono text-teal-200">{user.hashId}</span></p>
        </div>
      </header>
      <main className="mx-auto max-w-5xl p-4 sm:p-8 grid gap-5 md:grid-cols-2 items-start">
        <section className="card">
          <h2 className="text-xl font-bold">Appointments</h2>
          {failed ? <p role="alert">Unable to load visits. Refresh to retry.</p> : !visits ? <p role="status">Loading visits…</p> : <>
            {message && <p role="status" className="mt-3 text-teal-700 dark:text-teal-300">{message}</p>}
            {visits.length === 0 && !booking && <p className="mt-3 text-slate-600 dark:text-slate-300">No visits booked yet.</p>}
            {visits.map(visit => <div key={visit._id} className="mt-4 bg-slate-100 dark:bg-slate-700 rounded-xl p-3">
              <span className="text-xs font-bold tracking-wide">{visit.status}</span>
              <p className="font-bold">Dr. {visit.doctorId?.name || 'Unavailable'}</p>
              <time dateTime={visit.date}>{new Date(visit.date).toLocaleString()}</time>
            </div>)}
            {booking ? <Booking doctors={doctors} onBook={book} onCancel={() => setBooking(false)} />
              : <button className="btn-primary flex gap-2 items-center justify-center mt-5 w-full" onClick={() => { setMessage(''); setBooking(true); }}>
                  <CalendarPlus size={20} /> Book a visit
                </button>}
          </>}
          <Link className="block text-center pt-4 pb-1 text-blue-700 dark:text-blue-300" to="/hospitals">Find hospitals</Link>
        </section>
        <Records key={wallet.account} doctors={doctors} />
        <button className="flex gap-2 items-center print:hidden" onClick={() => window.print()}><Printer size={18} /> Print or save PDF</button>
      </main>
    </div>
  );
}
