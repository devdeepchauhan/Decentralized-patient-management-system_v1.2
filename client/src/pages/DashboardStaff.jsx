import React, { useContext, useState, useEffect } from 'react';
import { AuthContext } from '../context/contexts';
import { Calendar as CalendarIcon, Users, CheckCircle, LogOut } from 'lucide-react';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  Title,
  Tooltip,
  Legend,
} from 'chart.js';
import { Bar } from 'react-chartjs-2';

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  Title,
  Tooltip,
  Legend
);

const DashboardStaff = () => {
    const { logout, api } = useContext(AuthContext);
    const [appointments, setAppointments] = useState([]);
    const [doctors, setDoctors] = useState([]);
    const [patients, setPatients] = useState([]);
    const [form, setForm] = useState({ patientId: '', doctorId: '', date: '', notes: '' });
    const [activeView, setActiveView] = useState('dashboard');

    const [revision, refresh] = React.useReducer(n => n + 1, 0);
    useEffect(() => {
      const controller = new AbortController();
      const options = { signal: controller.signal };
      async function load() {
          try {
              const [appRes, docRes, patRes] = await Promise.all([
                  api.get('/appointments', options),
                  api.get('/auth/doctors', options),
                  api.get('/auth/patients', options),
              ]);
              setAppointments(appRes.data);
              setDoctors(docRes.data);
              setPatients(patRes.data);
          } catch (err) {
              if (!controller.signal.aborted) console.error(err);
          }
      }
      load();
      return () => controller.abort();
    }, [api, revision]);

    const handleSchedule = async (e) => {
        e.preventDefault();
        try {
            await api.post('/appointments', { ...form, date: new Date(form.date).toISOString() });
            setForm({ patientId: '', doctorId: '', date: '', notes: '' });
            refresh();
        } catch {
            alert('Failed to schedule appointment');
        }
    };

    const handleStatus = async (id, status) => {
        try {
            await api.put(`/appointments/${id}/status`, { status });
            refresh();
        } catch (err) {
            console.error(err);
        }
    };

    // Chart Data Generation
    const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    const apptsPerDay = [0,0,0,0,0,0,0];
    appointments.forEach(a => {
        const d = new Date(a.date).getDay();
        apptsPerDay[d]++;
    });

    const chartData = {
        labels: days,
        datasets: [
            {
                label: 'Appointments',
                data: apptsPerDay,
                backgroundColor: 'rgba(2, 132, 199, 0.5)',
                borderColor: 'rgba(2, 132, 199, 1)',
                borderWidth: 1,
            }
        ]
    };

    return (
        <div className="portal flex flex-col lg:flex-row lg:h-dvh bg-slate-50 dark:bg-slate-900">
        {/* Sidebar */}
        <div className="portal-nav lg:w-64 shrink-0 lg:overflow-y-auto bg-slate-800 text-white shadow-lg flex flex-col">
            <div className="p-6">
            <h2 className="text-2xl font-bold border-b border-slate-700 pb-4 text-blue-400">Staff Portal</h2>
            </div>
            <div className="portal-actions flex-1 px-4 space-y-2">
               <button onClick={() => setActiveView('dashboard')}
                 className={`w-full p-3 rounded-lg flex items-center cursor-pointer transition-colors ${activeView === 'dashboard' ? 'bg-blue-600 text-white' : 'hover:bg-slate-700 text-slate-300'}`}
               >
                 <CalendarIcon className="mr-2 w-5 h-5"/> Scheduler
               </button>
               <button onClick={() => setActiveView('patients')}
                 className={`w-full p-3 rounded-lg flex items-center cursor-pointer transition-colors ${activeView === 'patients' ? 'bg-blue-600 text-white' : 'hover:bg-slate-700 text-slate-300'}`}
               >
                 <Users className="mr-2 w-5 h-5"/> Patients List
               </button>
            </div>
            <div className="portal-footer p-4 border-t border-slate-700">
            <button onClick={logout} className="flex items-center text-red-400 hover:text-red-300">
                <LogOut className="mr-2 w-5 h-5"/> Logout
            </button>
            </div>
        </div>

        {/* Main content */}
        <div className="portal-main min-w-0 flex-1 lg:overflow-auto p-4 sm:p-7 lg:p-10 space-y-8">
            <div className="flex justify-between items-center">
                <h1 className="text-3xl font-bold text-slate-800 dark:text-slate-100">Hospital Staff Dashboard</h1>
            </div>
            
            {activeView === 'dashboard' ? (
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                    {/* Schedule Form */}
                    <div className="card lg:col-span-1 border-t-4 border-primary">
                        <h2 className="text-xl font-bold mb-4 flex items-center"><CalendarIcon className="mr-2 text-primary"/> Schedule Visit</h2>
                        <form onSubmit={handleSchedule} className="space-y-4">
                            <div>
                                <label className="block mb-1 text-sm font-medium">Patient</label>
                                <select required value={form.patientId} onChange={e=>setForm({...form, patientId: e.target.value})} className="input-field">
                                    <option value="">Select Patient...</option>
                                    {patients.map(p => <option key={p._id} value={p._id}>{p.name} ({p.email})</option>)}
                                </select>
                            </div>
                            <div>
                                <label className="block mb-1 text-sm font-medium">Doctor</label>
                                <select required value={form.doctorId} onChange={e=>setForm({...form, doctorId: e.target.value})} className="input-field">
                                    <option value="">Select Doctor...</option>
                                    {doctors.map(d => <option key={d._id} value={d._id}>Dr. {d.name}</option>)}
                                </select>
                            </div>
                            <div>
                                <label className="block mb-1 text-sm font-medium">Date & Time</label>
                                <input required type="datetime-local" value={form.date} onChange={e=>setForm({...form, date: e.target.value})} className="input-field" />
                            </div>
                            <div>
                                <label className="block mb-1 text-sm font-medium">Notes</label>
                                <input type="text" value={form.notes} onChange={e=>setForm({...form, notes: e.target.value})} className="input-field" placeholder="Reason for visit..."/>
                            </div>
                            <button type="submit" className="w-full btn-primary">Book Appointment</button>
                        </form>
                    </div>

                    {/* Dashboard Chart & List */}
                    <div className="min-w-0 lg:col-span-2 space-y-8">
                        <div className="card">
                            <h2 className="text-xl font-bold mb-4 text-slate-800 dark:text-slate-100">Weekly Appointments Overview</h2>
                            <div className="relative h-48 w-full min-w-0 [&_canvas]:max-w-full">
                               <Bar data={chartData} options={{ maintainAspectRatio: false, responsive: true }} />
                            </div>
                        </div>

                        <div className="card overflow-hidden p-0">
                            <div className="p-6 border-b">
                                <h2 className="text-xl font-bold text-slate-800 dark:text-slate-100">Recent Appointments</h2>
                            </div>
                            <div className="overflow-x-auto">
                                <table className="w-full text-left border-collapse">
                                    <thead>
                                        <tr className="bg-slate-50 text-slate-500 text-sm py-2">
                                            <th className="p-4 border-b">Date</th>
                                            <th className="p-4 border-b">Patient</th>
                                            <th className="p-4 border-b">Doctor</th>
                                            <th className="p-4 border-b">Status</th>
                                            <th className="p-4 border-b">Actions</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {appointments.map(app => (
                                            <tr key={app._id} className="hover:bg-slate-50 border-b last:border-0 text-sm">
                                                <td className="p-4">{new Date(app.date).toLocaleString()}</td>
                                                <td className="p-4 font-medium">{app.patientId?.name}</td>
                                                <td className="p-4">Dr. {app.doctorId?.name}</td>
                                                <td className="p-4">
                                                    <span className={`px-2 py-1 rounded-full text-xs font-bold ${
                                                        app.status === 'COMPLETED' ? 'bg-emerald-100 text-emerald-700' :
                                                        app.status === 'CANCELLED' ? 'bg-red-100 text-red-700' :
                                                        'bg-blue-100 text-blue-700'
                                                    }`}>
                                                        {app.status}
                                                    </span>
                                                </td>
                                                <td className="p-4 space-x-2">
                                                    {app.status === 'SCHEDULED' && (
                                                        <>
                                                            <button onClick={() => handleStatus(app._id, 'COMPLETED')} className="text-emerald-600 hover:text-emerald-800" title="Mark Completed"><CheckCircle className="w-5 h-5"/></button>
                                                        </>
                                                    )}
                                                </td>
                                            </tr>
                                        ))}
                                        {appointments.length === 0 && (
                                            <tr><td colSpan="5" className="p-4 text-center text-slate-500">No appointments scheduled</td></tr>
                                        )}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    </div>
                </div>
            ) : (
                <div className="card w-full shadow-lg border border-slate-100 rounded-xl bg-white overflow-hidden p-0">
                    <div className="p-6 border-b border-slate-100 flex justify-between items-center bg-slate-50/50">
                        <h2 className="text-2xl font-bold text-slate-800 dark:text-slate-100 flex items-center">
                            <Users className="mr-3 text-blue-600 w-6 h-6" /> Patient Directory
                        </h2>
                    </div>
                    <div className="overflow-x-auto">
                        <table className="w-full text-left border-collapse">
                            <thead>
                                <tr className="bg-slate-50 text-slate-500 text-sm uppercase tracking-wider">
                                    <th className="p-5 border-b font-medium">Patient Name</th>
                                    <th className="p-5 border-b font-medium">Patient ID (Hash Code)</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                                {patients.length > 0 ? patients.map(patient => (
                                    <tr key={patient._id} className="hover:bg-blue-50/50 transition-colors">
                                        <td className="p-5 text-slate-800 dark:text-slate-100 font-medium">
                                            <div className="flex items-center">
                                                <div className="w-8 h-8 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center mr-3 font-bold text-xs">
                                                    {patient.name.charAt(0).toUpperCase()}
                                                </div>
                                                {patient.name}
                                            </div>
                                        </td>
                                        <td className="p-5 font-mono text-sm text-slate-500">
                                            <span className="bg-slate-100 px-3 py-1 rounded-md border border-slate-200">
                                                {patient.hashId || 'N/A'}
                                            </span>
                                        </td>
                                    </tr>
                                )) : (
                                    <tr>
                                        <td colSpan="2" className="p-8 text-center text-slate-500">
                                            No patients found in the system.
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}
        </div>
        </div>
    );
};

export default DashboardStaff;
