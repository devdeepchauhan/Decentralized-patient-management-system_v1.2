import { useContext, useEffect, useRef, useState } from 'react';
import { AuthContext } from '../context/contexts';

import Publication from './Publication';

export default function ReportDialog({ record, onClose }) {
  const auth = useContext(AuthContext);
  const dialog = useRef(null);
  const [report, setReport] = useState(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const node = dialog.current;
    node.showModal();
    return () => node.close();
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    auth.api.get('/ipfs/' + encodeURIComponent(record.ipfsHash), { signal: controller.signal })
      .then(({ data }) => {
        if (record.signed && data.signatureVerified !== true) throw Error('Unverified report');
        setReport({ ...JSON.parse(data.data), details: data });
      })
      .catch(() => { if (!controller.signal.aborted) setFailed(true); });
    return () => controller.abort();
  }, [auth, record]);

  return (
    <dialog ref={dialog} onCancel={onClose} aria-labelledby="report-heading"
      className="m-auto w-[calc(100%-2rem)] max-w-lg rounded-2xl p-5 sm:p-8 bg-white dark:bg-slate-800 text-slate-900 dark:text-white backdrop:bg-slate-950/60">
      <h2 id="report-heading" className="font-bold text-xl mb-2">Consultation report</h2>
      <p className="text-sm text-slate-500 dark:text-slate-300 mb-4">{record.timestamp}</p>
      {record.signed && report && !failed && <p className="mb-4 text-sm text-emerald-700 dark:text-emerald-300">
        Doctor’s wallet signature verified by Vaidya. Stored off-chain.
      </p>}
      {failed ? <p role="alert">Report unavailable. Check your access or try again later.</p> : report ? (
        <dl className="space-y-2">
          <dt className="font-bold">Diagnosis</dt>
          <dd className="whitespace-pre-wrap">{report.diagnosis}</dd>
          <dt className="font-bold pt-3">Prescription / Notes</dt>
          <dd className="whitespace-pre-wrap">{report.prescription}</dd>
        </dl>
      ) : <p role="status">Loading report…</p>}
      {report?.summary && report.details.signatureVerified && !failed &&
        <Publication cid={record.ipfsHash} summary={report.summary} details={report.details} />}
      <details className="mt-5 rounded-xl bg-slate-100 dark:bg-slate-900 p-3 text-sm">
        <summary className="cursor-pointer font-semibold">Record details</summary>
        <p className="mt-2">Record ID · {record.recordHash}</p>
        {!record.signed && <p>Document reference · {record.ipfsHash}</p>}
      </details>
      <button onClick={onClose} className="btn-primary mt-6 w-full">Close report</button>
    </dialog>
  );
}
