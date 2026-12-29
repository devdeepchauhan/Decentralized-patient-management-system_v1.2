import React, { useState, useEffect, useContext } from 'react';
import { AuthContext } from '../context/contexts';
import { Calendar, User, Activity, AlertCircle, HeartPulse, X, LogOut } from 'lucide-react';

const DashboardNurse = () => {
  const { api, logout } = useContext(AuthContext);
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [vitalModal, setVitalModal] = useState({ open: false, appointmentId: null, text: '' });

  const [revision, refresh] = React.useReducer(n => n + 1, 0);
  useEffect(() => {
    const controller = new AbortController();
    const options = { signal: controller.signal };
    async function load() {
      try {
        const res = await api.get('/appointments', options);
        setAppointments(res.data);
      } catch (err) {
        if (!controller.signal.aborted) console.error(err);
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }
    load();
    return () => controller.abort();
  }, [api, revision]);

  const handleUpdateVitals = async (e) => {
    e.preventDefault();
    try {
      await api.put(`/appointments/${vitalModal.appointmentId}/vitals`, { vitals: vitalModal.text });
      alert('Vitals updated successfully!');
      setVitalModal({ open: false, appointmentId: null, text: '' });
      refresh();
    } catch (err) {
      console.error(err);
      alert('Failed to update vitals.');
    }
  };

  return (
    <div className="min-h-[calc(100vh-64px)] p-3 sm:p-10 bg-slate-50 dark:bg-slate-900 transition-colors duration-300">
      <div className="max-w-6xl mx-auto space-y-8">
        
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 bg-blue-100 dark:bg-blue-900/40 rounded-2xl flex items-center justify-center text-blue-600 dark:text-blue-400 shadow-sm border border-blue-200 dark:border-blue-800 shrink-0">
              <Activity className="w-8 h-8" />
            </div>
            <div>
              <h1 className="text-3xl font-extrabold text-slate-900 dark:text-white">Nurse Command Center</h1>
              <p className="text-slate-500 dark:text-slate-400 mt-1">Manage schedules, coordinate patient onboarding, and record vitals securely.</p>
            </div>
          </div>
          
          <button 
             onClick={logout}
             className="flex items-center gap-2 px-5 py-2.5 bg-red-50 hover:bg-red-100 dark:bg-red-500/10 dark:hover:bg-red-500/20 border border-red-200 dark:border-red-500/30 text-red-600 dark:text-red-400 rounded-xl font-bold transition-all shadow-sm"
          >
             <LogOut className="w-5 h-5" /> Logout
          </button>
        </div>

        <div className="bg-white dark:bg-slate-800 rounded-3xl shadow-lg border border-slate-100 dark:border-slate-700/60 overflow-hidden">
          <div className="px-4 sm:px-8 py-6 flex-wrap gap-2 border-b border-slate-100 dark:border-slate-700/60 bg-slate-50/50 dark:bg-slate-800/50 flex items-center justify-between">
            <h2 className="text-xl font-bold text-slate-800 dark:text-slate-100 flex items-center gap-3">
              <Calendar className="w-6 h-6 text-blue-500" /> Authorized Schedule
            </h2>
            <span className="bg-blue-100 dark:bg-blue-900/50 text-blue-700 dark:text-blue-300 px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider">
              {appointments.length} Appointments
            </span>
          </div>

          <div className="p-3 sm:p-8">
            {loading ? (
              <div className="text-center py-12 text-slate-400 dark:text-slate-500 animate-pulse font-medium">Synchronizing schedules...</div>
            ) : appointments.length === 0 ? (
              <div className="text-center py-16 px-4 bg-slate-50 dark:bg-slate-800/50 rounded-2xl border border-dashed border-slate-200 dark:border-slate-700">
                <AlertCircle className="w-12 h-12 text-slate-300 dark:text-slate-600 mx-auto mb-4" />
                <h3 className="text-lg font-bold text-slate-700 dark:text-slate-300">No Appointments Available</h3>
                <p className="text-slate-500 dark:text-slate-400 mt-2 max-w-sm mx-auto">There are currently no appointments registered in the system assigned to your authorization level.</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {appointments.map(apt => (
                  <div key={apt._id} className="group relative bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:border-blue-300 dark:hover:border-blue-600 rounded-2xl p-3 sm:p-6 shadow-sm hover:shadow-md transition-all duration-300">
                    <div className="flex flex-wrap gap-2 justify-between items-start mb-4">
                       <div className="bg-blue-50 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 font-mono text-sm px-3 py-1.5 rounded-lg border border-blue-100 dark:border-blue-800/50">
                         {new Date(apt.date).toLocaleString()}
                       </div>
                       <span className={`px-2.5 py-1 rounded-md text-xs font-bold uppercase tracking-wider ${apt.status === 'COMPLETED' ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300' : 'bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300'}`}>
                         {apt.status}
                       </span>
                    </div>

                    <div className="space-y-3 mb-6">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-slate-100 dark:bg-slate-700 flex items-center justify-center text-slate-500 dark:text-slate-400">
                          <User className="w-5 h-5" />
                        </div>
                        <div>
                          <p className="text-xs text-slate-500 dark:text-slate-400 font-medium uppercase tracking-wider">Patient</p>
                          <p className="text-sm font-bold text-slate-900 dark:text-white truncate max-w-[200px]">{apt.patientId?.name}</p>
                        </div>
                      </div>
                      
                      <div className="bg-slate-50 dark:bg-slate-900 p-3 rounded-xl border border-slate-100 dark:border-slate-700/50">
                        <p className="text-xs text-slate-500 dark:text-slate-400 font-medium mb-1">Assigned Doctor:</p>
                        <p className="text-sm text-slate-800 dark:text-slate-200 font-semibold truncate">Dr. {apt.doctorId?.name}</p>
                      </div>

                      <div className="text-sm text-slate-600 dark:text-slate-400 bg-slate-50 dark:bg-slate-900 p-3 rounded-xl border border-slate-100 dark:border-slate-700/50 max-h-24 overflow-y-auto w-full">
                        <p className="text-xs text-slate-500 font-medium mb-1">Notes / Vitals:</p>
                        <p className="whitespace-pre-wrap">{apt.notes || 'No preliminary notes provided.'}</p>
                      </div>
                    </div>
                    
                    <button 
                       onClick={() => setVitalModal({ open: true, appointmentId: apt._id, text: '' })}
                       className="w-full flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-700 text-white font-medium py-3 rounded-xl transition-colors shadow-sm"
                    >
                       <HeartPulse className="w-4 h-4" /> Record Vitals
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

      </div>

      {/* Vital Update Modal */}
      {vitalModal.open && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 z-50 z-[100]">
           <div className="bg-white dark:bg-slate-800 rounded-3xl p-8 max-w-md w-full shadow-2xl border border-slate-200 dark:border-slate-700 relative">
             <button 
                onClick={() => setVitalModal({ open: false, appointmentId: null, text: '' })}
                aria-label="Close vitals form" className="absolute top-3 right-3 px-2 text-slate-400 hover:text-slate-600 dark:hover:text-white transition-colors"
             >
               <X className="w-6 h-6" />
             </button>
             
             <div className="flex items-center gap-3 mb-6 pr-7">
               <div className="w-12 h-12 rounded-full bg-blue-100 dark:bg-blue-900/40 flex items-center justify-center text-blue-600 dark:text-blue-400">
                 <HeartPulse className="w-6 h-6" />
               </div>
               <h3 className="text-2xl font-bold text-slate-900 dark:text-white">Record Vitals</h3>
             </div>

             <form onSubmit={handleUpdateVitals} className="space-y-6">
               <div>
                 <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-2">
                   Clinical Measurements / Status
                 </label>
                 <textarea 
                   className="w-full p-4 border border-slate-200 dark:border-slate-600 bg-slate-50 dark:bg-slate-700/50 text-slate-900 dark:text-slate-100 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-all h-32 resize-none placeholder-slate-400 dark:placeholder-slate-500" 
                   value={vitalModal.text} 
                   onChange={e => setVitalModal({ ...vitalModal, text: e.target.value })}
                   placeholder={`BP: 120/80 mmHg\nHR: 75 bpm\nTemp: 98.6 \u00B0F\nNotes: Patient appears stable`}
                   required
                 ></textarea>
               </div>
               <button 
                 type="submit" 
                 className="w-full py-3.5 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white font-bold rounded-xl shadow-lg shadow-blue-500/30 transform transition-all active:scale-[0.98]"
               >
                 Submit to Record
               </button>
             </form>
           </div>
        </div>
      )}

    </div>
  );
};

export default DashboardNurse;
