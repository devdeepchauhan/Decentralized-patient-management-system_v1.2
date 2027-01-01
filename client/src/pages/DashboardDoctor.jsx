import React, { useContext, useState, useEffect } from 'react';
import { AuthContext, Web3Context } from '../context/contexts';
import { FileText, Search, PlusCircle, LogOut, Clock, Download } from 'lucide-react';

import ReportDialog from '../components/ReportDialog';

// getRandomValues also works for local HTTP previews.
const randomId = () => Array.from(crypto.getRandomValues(new Uint8Array(16)),
  byte => byte.toString(16).padStart(2, '0')).join('');

const DashboardDoctor = () => {
  const { user, logout, api } = useContext(AuthContext);
  const { account, connectWallet, disconnect, connecting, walletError, mobileWalletUrl, listRecords, saveSigned, catalog, target } = useContext(Web3Context);
  const isAuthorized = !!account && user.isVerified && account.toLowerCase() === user.walletAddress?.toLowerCase();
  const [searchHash, setSearchHash] = useState('');
  const [searching, setSearching] = useState(false);
  const [patientData, setPatientData] = useState(null);
  
  const [form, setForm] = useState({ diagnosis: '', prescription: '' });
  const [uploading, setUploading] = useState(false);

  // Tracking functionality
  const [activeTab, setActiveTab] = useState('add');
  const [trackPatientHash, setTrackPatientHash] = useState('');
  const [tracking, setTracking] = useState(false);
  const [trackedPatientData, setTrackedPatientData] = useState(null);

  // View records functionality
  const [patientRecords, setPatientRecords] = useState([]);
  const [loadingRecords, setLoadingRecords] = useState(false);
  const [doctorsMap, setDoctorsMap] = useState({});
  const [selectedReport, setSelectedReport] = useState(null);

  // Fetch doctors for mapping their real names on the timeline
  useEffect(() => {
      const fetchDoctors = async () => {
          try {
              const res = await api.get('/auth/doctors');
              const dMap = {};
              res.data.forEach(d => {
                  if (d.walletAddress) {
                      dMap[d.walletAddress.toLowerCase()] = d.name;
                  }
              });
              setDoctorsMap(dMap);
          } catch (err) {
              console.error("Could not fetch doctors list", err);
          }
      };
      fetchDoctors();
  }, [api]);

  const [timelineError, setTimelineError] = useState(false);

  const handleSearch = async (e) => {
    e.preventDefault();
    if (searching || uploading) return;
    setSearching(true);
    setPatientData(null);
    setForm({ diagnosis: '', prescription: '' });
    try {
      const res = await api.get('/auth/patients/search/' + encodeURIComponent(searchHash.trim()));
      setPatientData(res.data);
    } catch {
      alert("Patient not found!");
      setPatientData(null);
    } finally {
      setSearching(false);
    }
  };

  const handleTrackPatient = async (e) => {
    e.preventDefault();
    if (!trackPatientHash) return;
    if (!isAuthorized) return alert('Connect your authorized doctor wallet first.');
    setTracking(true);
    setTrackedPatientData(null);
    setPatientRecords([]); // clear previous
    
    try {
      const res = await api.get('/auth/patients/search/' + encodeURIComponent(trackPatientHash.trim()));
      setTrackedPatientData(res.data);
      setTimelineError(false);
      setLoadingRecords(true);
      try {
        setPatientRecords(await listRecords(res.data.hashId));
      } catch {
        setTimelineError(true);
      } finally {
        setLoadingRecords(false);
      }
    } catch(err) {
      console.error(err);
      alert("Patient not found or error fetching timeline.");
      setTrackedPatientData(null);
    } finally {
      setTracking(false);
    }
  };

  const patientReady = patientData && searchHash.trim() === patientData.hashId;

  const handleSubmitRecord = async (e) => {
    e.preventDefault();
    if (!account) return alert("Please connect wallet first");
    if (!isAuthorized) return alert("Connect your registered doctor wallet.");
    if (!patientReady) return alert('Search for a patient first.');
    
    setUploading(true);
    try {
      const data = JSON.stringify(form);
      const cid = 'DOC-' + randomId();
      const report = { cid, data, patientHashId: patientData.hashId };
      await saveSigned(report);
      alert(form.summary
        ? 'Wallet signature verified. Saved privately for the patient to review.'
        : 'Wallet signature verified. Report saved in Vaidya.');
      setForm({ diagnosis: '', prescription: '' });
    } catch (err) {
      const cancelled = err.code === 'ACTION_REJECTED' || err.code === 4001;
      alert(err.response?.data?.msg || (cancelled
        ? 'Signature cancelled. Nothing was saved.'
        : 'Could not confirm the report. Check your wallet and timeline before retrying.'));
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="portal flex flex-col lg:flex-row lg:h-dvh bg-slate-50 dark:bg-slate-900 transition-colors duration-300">
      {/* Sidebar */}
      <div className="portal-nav lg:w-64 shrink-0 lg:overflow-y-auto bg-white dark:bg-slate-800 shadow-lg border-r border-slate-100 dark:border-slate-700 flex flex-col transition-colors duration-300">
        <div className="p-6">
          <h2 className="text-2xl font-bold border-b border-slate-200 dark:border-slate-700 pb-4 text-primary dark:text-blue-400">Doctor Portal</h2>
        </div>
        <div className="portal-actions flex-1 px-4 space-y-2">
           <button onClick={() => setActiveTab('add')}
             className={`w-full p-3 rounded-lg cursor-pointer flex items-center transition ${activeTab === 'add' ? 'bg-primary-light dark:bg-blue-900/40 text-primary dark:text-blue-300 font-medium' : 'hover:bg-slate-100 dark:hover:bg-slate-700/50 text-slate-700 dark:text-slate-300'}`}>
             <PlusCircle className="mr-2 w-5 h-5"/> Add Record
           </button>
           <button onClick={() => setActiveTab('track')}
             className={`w-full p-3 rounded-lg cursor-pointer flex items-center transition ${activeTab === 'track' ? 'bg-primary-light dark:bg-blue-900/40 text-primary dark:text-blue-300 font-medium' : 'hover:bg-slate-100 dark:hover:bg-slate-700/50 text-slate-700 dark:text-slate-300'}`}>
             <Search className="mr-2 w-5 h-5"/> Track Record
           </button>
        </div>
        <div className="portal-footer p-4 border-t border-slate-200 dark:border-slate-700">
          <div className="mb-4 text-sm break-words">
            <span className="font-bold text-slate-800 dark:text-slate-200">Wallet:</span><br/>
            {account ? 
              <>
                <span className="text-emerald-600 dark:text-emerald-400 block mb-2">{account.substring(0,8)}...{account.substring(36)}</span>
                {isAuthorized ?
                  <span className="block text-xs text-emerald-700 dark:text-emerald-300">
                    Connected · Sign reports without gas
                  </span> :
                  <p className="text-sm text-amber-700 dark:text-amber-300">Connect your registered doctor wallet.</p>
                }
                <button className="mt-2 underline" onClick={disconnect}>Disconnect</button>
              </>
              : 
              <button className="text-blue-500 hover:underline" disabled={connecting} onClick={connectWallet}>{connecting ? "Connecting…" : "Connect Wallet"}</button>
            }
          </div>
          {walletError && <p role="alert" className="text-sm mb-3">{walletError}</p>}
          {mobileWalletUrl && <a className="block underline mb-3" href={mobileWalletUrl} referrerPolicy="no-referrer">Open in MetaMask</a>}
          <button onClick={logout} className="flex items-center text-red-500 hover:text-red-600 transition-colors">
            <LogOut className="mr-2 w-5 h-5"/> Logout
          </button>
        </div>
      </div>

      {/* Main content */}
      <div className="portal-main min-w-0 flex-1 lg:overflow-auto p-4 sm:p-7 lg:p-10">
        <h1 className="text-3xl font-bold mb-8 text-slate-900 dark:text-white">Welcome, Dr. {user.name}</h1>
        
        {activeTab === 'add' && (
          <>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Patient Search */}
          <div className="card">
            <h2 className="text-xl font-bold mb-4 flex items-center text-slate-800 dark:text-slate-100"><Search className="mr-2 text-primary dark:text-blue-400"/> Search Patient</h2>
            <form onSubmit={handleSearch} className="flex flex-col sm:flex-row gap-2">
              <input 
                type="text" 
                placeholder="Patient Hash ID" 
                className="input-field" required
                value={searchHash} disabled={searching || uploading}
                onChange={e => setSearchHash(e.target.value)}
              />
              <button type="submit" className="btn-primary" disabled={searching || uploading}>{searching ? 'Searching…' : 'Search'}</button>
            </form>
            {patientData && (
              <div className="mt-6 p-4 bg-slate-50 dark:bg-slate-700/50 border border-slate-200 dark:border-slate-600 rounded-lg text-slate-800 dark:text-slate-200">
                <p><strong>Name:</strong> {patientData.name}</p>
                <p><strong>Email:</strong> {patientData.email}</p>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-2">Patient ID verified.</p>
              </div>
            )}
          </div>

          {/* Add Record */}
          <div className="card">
            <h2 className="text-xl font-bold mb-4 flex items-center text-slate-800 dark:text-slate-100"><PlusCircle className="mr-2 text-secondary dark:text-emerald-400"/> New Medical Record</h2>
            <form onSubmit={handleSubmitRecord} className="space-y-4">
               <p className="text-sm text-slate-600 dark:text-slate-300">
                 Sign with your registered wallet. The full report stays private in Vaidya.
               </p>
               <div>
                  <label className="block text-sm font-medium mb-1 text-slate-700 dark:text-slate-300">Diagnosis</label>
                  <textarea required disabled={uploading} value={form.diagnosis} onChange={e=>setForm({...form, diagnosis: e.target.value})} className="input-field h-24" placeholder="Enter diagnosis details"></textarea>
               </div>
               <div>
                  <label className="block text-sm font-medium mb-1 text-slate-700 dark:text-slate-300">Prescription / Notes</label>
                  <textarea required disabled={uploading} value={form.prescription} onChange={e=>setForm({...form, prescription: e.target.value})} className="input-field h-24" placeholder="Enter prescription"></textarea>
               </div>
               {catalog && <fieldset disabled={uploading} className="rounded-xl border border-teal-600/40 p-4 space-y-3">
                 <label className="flex gap-3 items-center font-semibold">
                   <input type="checkbox" className="size-5 shrink-0 accent-teal-700"
                     checked={!!form.summary} onChange={e => setForm({ ...form, summary: e.target.checked ? {} : undefined })} />
                   Propose a public summary
                 </label>
                 <p className="text-sm text-slate-600 dark:text-slate-300">
                   Fictional cases only. The patient decides whether to publish these three categories on {target.network}.
                 </p>
                 {form.summary && Object.entries(catalog).map(([field, options]) => (
                   <label key={field} className="block text-sm font-semibold">
                     Public {field}
                     <select required className="input-field mt-1 font-normal" value={form.summary[field] || ''}
                       onChange={e => setForm({ ...form, summary: { ...form.summary, [field]: e.target.value } })}>
                       <option value="">Choose a category</option>
                       {options.map(label => <option key={label}>{label}</option>)}
                     </select>
                   </label>
                 ))}
               </fieldset>}
               <button disabled={!isAuthorized || uploading || !patientReady} className={`w-full ${uploading ? 'bg-slate-400' : 'btn-secondary'} py-3 text-white rounded-lg`}>
                 {uploading ? 'Waiting for confirmation…' : account ? 'Sign and save report' : 'Connect wallet to save'}
               </button>
            </form>
          </div>
        </div>
        </>
        )}

        {activeTab === 'track' && (
          <div className="card max-w-4xl mt-8">
            <h2 className="text-xl font-bold mb-4 flex items-center text-slate-800 dark:text-slate-100"><Search className="mr-2 text-primary dark:text-blue-400"/> Track Patient Records</h2>
            <p className="text-slate-500 dark:text-slate-400 mb-6">Enter a Patient's Hash ID to view records added by your wallet.</p>
            <form onSubmit={handleTrackPatient} className="flex flex-col sm:flex-row gap-2 mb-8">
              <input 
                type="text" 
                placeholder="Enter Patient Hash ID" 
                className="input-field max-w-md"
                value={trackPatientHash}
                onChange={e => setTrackPatientHash(e.target.value)}
                required
              />
              <button type="submit" disabled={tracking} className="btn-primary whitespace-nowrap">
                {tracking ? 'Locating...' : 'Track Timeline'}
              </button>
            </form>

            {/* Patient Records Timeline View */}
            {trackedPatientData && isAuthorized && (
                <div className="mt-8 animate-in fade-in duration-300">
                    <div className="bg-emerald-50 dark:bg-emerald-900/20 border border-emerald-200 dark:border-emerald-800 p-4 rounded-lg mb-6 flex justify-between items-center">
                        <div>
                            <p className="text-sm text-emerald-800 dark:text-emerald-300 font-bold">Patient Resolved: {trackedPatientData.name}</p>

                        </div>
                    </div>

                    <h2 className="text-xl font-bold mb-6 flex items-center border-b border-slate-200 dark:border-slate-700 pb-4 text-slate-800 dark:text-slate-100"><Clock className="mr-2 text-slate-400"/> Medical History</h2>
                    
                    {loadingRecords && <p className="text-center p-8 text-slate-500 dark:text-slate-400 animate-pulse">Loading reports…</p>}
                    
                    {timelineError && <p role="alert">Unable to load reports. Please retry.</p>}
                    {!timelineError && !loadingRecords && patientRecords.length === 0 && (
                        <div className="text-center p-8 bg-slate-50 dark:bg-slate-800/50 rounded border border-dashed border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-400">No reports found for this patient.</div>
                    )}

                    {!loadingRecords && patientRecords.length > 0 && (
                         <div className="space-y-6 relative before:absolute before:inset-0 before:ml-5 before:-translate-x-px md:before:mx-auto md:before:translate-x-0 before:h-full before:w-0.5 before:bg-gradient-to-b before:from-transparent before:via-slate-300 dark:before:via-slate-600 before:to-transparent">
                            {patientRecords.map((rec, idx) => (
                                <div key={idx} className="relative flex items-center justify-between md:justify-normal md:odd:flex-row-reverse group is-active">
                                    {/* Timeline Icon */}
                                    <div className="flex items-center justify-center w-10 h-10 rounded-full border border-white dark:border-slate-800 bg-slate-200 dark:bg-slate-700 group-[.is-active]:bg-emerald-500 text-white group-[.is-active]:text-emerald-50 shadow shrink-0 md:order-1 md:group-odd:-translate-x-1/2 md:group-even:translate-x-1/2 z-10 transition-colors">
                                        <FileText className="w-4 h-4" />
                                    </div>
                                    {/* Card */}
                                    <div className="w-[calc(100%-4rem)] md:w-[calc(50%-2.5rem)] p-4 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 shadow-sm hover:shadow-md transition">
                                        <div className="flex flex-wrap gap-1 items-center justify-between mb-1">
                                            <div className="font-bold text-slate-800 dark:text-slate-100 text-sm">Consultation</div>
                                            <time className="font-mono text-xs text-emerald-600 dark:text-emerald-400">{rec.timestamp}</time>
                                        </div>
                                        <div className="text-slate-500 dark:text-slate-400 text-xs mb-3 truncate" title={rec.recordHash}>Record ID: {rec.recordHash}</div>
                                        <div className="text-slate-500 dark:text-slate-400 text-xs mb-3 truncate">
                                            Dr: {doctorsMap[rec.doctorWallet.toLowerCase()] ? `Dr. ${doctorsMap[rec.doctorWallet.toLowerCase()]}` : rec.doctorWallet}
                                        </div>
                                        <button 
                                            type="button"
                                            className="text-xs bg-emerald-100 dark:bg-emerald-900/40 hover:bg-emerald-200 dark:hover:bg-emerald-900/60 text-emerald-800 dark:text-emerald-300 py-1.5 px-3 rounded flex items-center transition"
                                            onClick={() => setSelectedReport(rec)}
                                        >
                                            <Download className="w-3 h-3 mr-1" /> {rec.signed ? 'View signed report' : 'View report'}
                                        </button>
                                    </div>
                                </div>
                            ))}
                         </div>
                    )}
                </div>
            )}
          </div>
        )}

      </div>
      
      {isAuthorized && selectedReport && <ReportDialog record={selectedReport} onClose={() => setSelectedReport(null)} />}
    </div>
  );
};

export default DashboardDoctor;
