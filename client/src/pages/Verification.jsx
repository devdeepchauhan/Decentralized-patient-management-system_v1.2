import React, { useState, useContext, useEffect } from 'react';
import { AuthContext } from '../context/contexts';
import { UserCheck, UploadCloud, AlertCircle } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

const Verification = () => {
  const { user, api, logout } = useContext(AuthContext);
  const [documents, setDocuments] = useState([{ title: 'Medical License', url: '' }]);
  const [status, setStatus] = useState(null);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    const fetchStatus = async () => {
      try {
        const res = await api.get('/verification/me');
        if (res.data.length > 0) {
          setStatus(res.data[0].status);
        }
      } catch (err) {
        console.error(err);
      }
    };
    fetchStatus();
  }, [api]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await api.post('/verification', { documents });
      setMessage('Documents submitted successfully! Waiting for admin approval.');
      setStatus('Pending');
    } catch (err) {
      setMessage(err.response?.data?.msg || 'Error submitting documents');
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = () => {
    logout();
  };

  if (user?.isVerified) {
    return (
      <div className="p-8 text-center bg-green-50 text-green-700 min-h-[calc(100vh-64px)] relative">
        <div className="flex flex-wrap justify-center gap-2">
          <button onClick={() => navigate('/')} className="text-green-800 hover:text-green-900 font-bold px-4 py-2 bg-green-100 rounded-lg">
            Back to Home
          </button>
          <button onClick={handleLogout} className="text-green-800 hover:text-green-900 font-bold px-4 py-2">
            Logout
          </button>
        </div>
        <h2 className="text-2xl font-bold flex items-center justify-center gap-2 mt-10">
          <UserCheck /> You are fully verified!
        </h2>
        <button onClick={() => navigate(`/dashboard/${user.role.toLowerCase()}`)} className="mt-4 bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700">
          Go to Dashboard
        </button>
      </div>
    );
  }

  return (
    <div className="min-h-[calc(100vh-64px)] bg-slate-50 text-slate-900 relative flex flex-col justify-center py-6 px-3 sm:px-6 lg:px-8">
      <div className="mb-6 flex flex-wrap justify-center items-center gap-2">
        <button onClick={() => navigate('/')} className="flex items-center gap-2 text-slate-500 hover:text-slate-800 font-bold bg-white px-4 py-2 rounded-xl border border-slate-200 shadow-sm transition-all">
          &larr; Back to Home
        </button>
        <button onClick={handleLogout} className="flex items-center gap-2 text-slate-500 hover:text-slate-800 font-bold bg-white px-4 py-2 rounded-xl border border-slate-200 shadow-sm transition-all">
          Logout
        </button>
      </div>

      <div className="sm:mx-auto sm:w-full sm:max-w-md">
        <div className="mx-auto h-12 w-12 bg-blue-100 rounded-full flex items-center justify-center">
          <UploadCloud className="h-6 w-6 text-blue-600" />
        </div>
        <h2 className="mt-6 text-center text-3xl font-extrabold text-slate-900">
          Professional Verification
        </h2>
        <p className="mt-2 text-center text-sm text-slate-600">
          Please provide your qualifications for administrative review.
        </p>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md">
        <div className="bg-white py-8 px-4 shadow sm:rounded-lg sm:px-10 border border-slate-200">
          {message && <div className="mb-4 p-3 bg-blue-50 text-blue-700 border border-blue-200 rounded-lg">{message}</div>}
          
          {status === 'Pending' ? (
            <div className="text-center p-6 bg-yellow-50 text-yellow-800 rounded-xl border border-yellow-200">
              <AlertCircle className="mx-auto h-8 w-8 mb-2" />
              <h3 className="font-bold">Verification Pending</h3>
              <p className="text-sm mt-2">Your documents are under review. Check back later.</p>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-6">
              {documents.map((doc, idx) => (
                <div key={idx} className="space-y-4 border p-4 rounded-lg bg-slate-50">
                  <div>
                    <label className="block text-sm font-medium text-slate-700">Document Title</label>
                    <input
                      type="text"
                      required
                      value={doc.title}
                      onChange={(e) => {
                        const newDocs = [...documents];
                        newDocs[idx].title = e.target.value;
                        setDocuments(newDocs);
                      }}
                      className="mt-1 block w-full border border-slate-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700">Document URL (IPFS/Cloud link)</label>
                    <input
                      type="url"
                      required
                      value={doc.url}
                      onChange={(e) => {
                        const newDocs = [...documents];
                        newDocs[idx].url = e.target.value;
                        setDocuments(newDocs);
                      }}
                      className="mt-1 block w-full border border-slate-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
                      placeholder="https://..."
                    />
                  </div>
                </div>
              ))}
              
              <button
                type="button"
                onClick={() => setDocuments([...documents, { title: '', url: '' }])}
                className="w-full text-blue-600 bg-blue-50 hover:bg-blue-100 py-2 rounded-lg text-sm font-medium transition-colors"
              >
                + Add Another Document
              </button>

              <button
                type="submit"
                disabled={loading}
                className="w-full flex justify-center py-2 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
              >
                {loading ? 'Submitting...' : 'Submit for Verification'}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};

export default Verification;
