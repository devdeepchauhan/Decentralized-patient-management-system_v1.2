import React, { useState, useEffect, useContext } from 'react';
import { AuthContext } from '../context/AuthContext';
import { Users, Activity, CheckSquare, XSquare, Plus } from 'lucide-react';

const DashboardAdmin = () => {
  const { api } = useContext(AuthContext);
  const [stats, setStats] = useState(null);
  const [requests, setRequests] = useState([]);
  const [users, setUsers] = useState([]);
  
  const fetchStats = async () => {
    try {
      const [{ data: sData }, { data: rData }, { data: uData }] = await Promise.all([
        api.get('/admin/stats'),
        api.get('/admin/verification'),
        api.get('/admin/users')
      ]);
      setStats(sData);
      setRequests(rData);
      setUsers(uData);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    fetchStats();
  }, [api]);

  const handleVerification = async (id, status) => {
    try {
      await api.put(`/admin/verification/${id}`, { status });
      fetchStats();
    } catch (err) {
      console.error(err);
      alert('Error: ' + (err.response?.data?.msg || err.message));
    }
  };

  const handleDeleteUser = async (id) => {
    if (!window.confirm('Are you sure you want to delete this user?')) return;
    try {
      await api.delete(`/admin/users/${id}`);
      fetchStats();
    } catch (err) {
      console.error(err);
      alert('Error updating: ' + (err.response?.data?.msg || err.message));
    }
  };

  if (!stats) return <div className="p-8 text-center text-slate-500">Loading Admin Portal...</div>;

  return (
    <div className="min-h-[calc(100vh-64px)] bg-slate-50 p-8">
      <div className="max-w-7xl mx-auto space-y-8">
        
        <div>
          <h1 className="text-3xl font-bold text-slate-900">Admin Portal</h1>
          <p className="text-slate-500 mt-1">Manage users, view analytics, and process verification requests.</p>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
          <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200">
            <h3 className="text-slate-500 text-sm font-medium">Total Doctors</h3>
            <p className="text-3xl font-bold text-slate-800 mt-2">{stats.doctorsCount}</p>
          </div>
          <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200">
            <h3 className="text-slate-500 text-sm font-medium">Total Nurses</h3>
            <p className="text-3xl font-bold text-slate-800 mt-2">{stats.nursesCount}</p>
          </div>
          <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200">
            <h3 className="text-slate-500 text-sm font-medium">Total Patients</h3>
            <p className="text-3xl font-bold text-slate-800 mt-2">{stats.patientsCount}</p>
          </div>
          <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200">
            <h3 className="text-slate-500 text-sm font-medium">Hospitals</h3>
            <p className="text-3xl font-bold text-slate-800 mt-2">{stats.hospitalsCount}</p>
          </div>
          <div className="bg-yellow-50 p-6 rounded-2xl shadow-sm border border-yellow-200">
            <h3 className="text-yellow-700 text-sm font-medium">Pending Verifications</h3>
            <p className="text-3xl font-bold text-yellow-900 mt-2">{stats.pendingVerifications}</p>
          </div>
        </div>

        {/* Verification Requests */}
        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
          <div className="px-6 py-5 border-b border-slate-200 bg-slate-50">
            <h3 className="text-lg font-medium text-slate-900">Verification Requests</h3>
          </div>
          <div className="divide-y divide-slate-200">
            {requests.length === 0 && <p className="p-6 text-slate-500 text-center">No pending requests.</p>}
            {requests.map(req => (
              <div key={req._id} className="p-6 flex flex-col sm:flex-row justify-between items-center bg-white hover:bg-slate-50 transition-colors">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-slate-800">{req.userId?.name}</span>
                    <span className="px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                      {req.userId?.role}
                    </span>
                    <span className={`px-2.5 py-0.5 rounded-full text-xs font-medium ${req.status === 'Pending' ? 'bg-yellow-100 text-yellow-800' : req.status === 'Verified' ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>
                      {req.status}
                    </span>
                  </div>
                  <div className="text-sm text-slate-500 mt-1">{req.userId?.email}</div>
                  <div className="mt-3 space-x-2">
                    {req.documents.map((doc, idx) => (
                      <a key={idx} href={doc.url} target="_blank" rel="noreferrer" className="text-sm text-blue-600 hover:underline inline-flex items-center gap-1">
                        📄 {doc.title}
                      </a>
                    ))}
                  </div>
                </div>
                {req.status === 'Pending' && (
                  <div className="mt-4 sm:mt-0 flex gap-2">
                    <button onClick={() => handleVerification(req._id, 'Verified')} className="flex items-center gap-1 px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg text-sm font-medium transition-colors">
                      <CheckSquare className="w-4 h-4" /> Approve
                    </button>
                    <button onClick={() => handleVerification(req._id, 'Rejected')} className="flex items-center gap-1 px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg text-sm font-medium transition-colors">
                      <XSquare className="w-4 h-4" /> Reject
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* User Management */}
        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden mt-8">
          <div className="px-6 py-5 border-b border-slate-200 bg-slate-50">
            <h3 className="text-lg font-medium text-slate-900">User Management</h3>
          </div>
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200">
              <thead className="bg-slate-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">Name</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">Role</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">Status</th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-slate-500 uppercase tracking-wider">Action</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-slate-200">
                {users.map(u => (
                  <tr key={u._id}>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm font-medium text-slate-900">{u.name}</div>
                      <div className="text-sm text-slate-500">{u.email}</div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className="px-2 inline-flex text-xs leading-5 font-semibold rounded-full bg-slate-100 text-slate-800">
                        {u.role}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-500">
                      {['DOCTOR', 'NURSE'].includes(u.role) ? (u.isVerified ? 'Verified' : 'Unverified') : '-'}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                      <button onClick={() => handleDeleteUser(u._id)} className="text-red-600 hover:text-red-900 flex items-center justify-end gap-1 w-full">
                        <XSquare className="w-4 h-4" /> Remove
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

      </div>
    </div>
  );
};

export default DashboardAdmin;
