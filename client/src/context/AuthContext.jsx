import { useState, useEffect } from 'react';
import axios from 'axios';
import { AuthContext } from './contexts';

const api = axios.create({
  baseURL: '/api', timeout: 35000, headers: { 'X-Vaidya-Client': 'web' }
});

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [warning, setWarning] = useState('');

  useEffect(() => {
    const controller = new AbortController();
    localStorage.removeItem('token'); // clear tokens from older versions
    const interceptor = api.interceptors.response.use(undefined, error => {
      if (error.response?.status === 401 && !['/auth/login', '/auth/user'].includes(error.config.url)) setUser(null);
      return Promise.reject(error);
    });
    api.get('/auth/user', { signal: controller.signal })
      .then(({ data }) => setUser(data?.role ? data : null))
      .catch(error => {
        if (!controller.signal.aborted && error.response?.status !== 401) {
          setWarning('Could not reach the server. Refresh to retry.');
        }
      })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => {
      controller.abort();
      api.interceptors.response.eject(interceptor);
    };
  }, []);

  const login = async (email, password) => (await api.post('/auth/login', { email, password })).data;
  const register = async details => (await api.post('/auth/register', details)).data;

  const verifyOtp = async (email, otp) => {
    const { data } = await api.post('/auth/verify-otp', { email, otp });
    setWarning('');
    setUser(data.user);
  };

  const logout = async () => {
    try {
      await api.post('/auth/logout', {});
      setUser(null);
      setWarning('');
    } catch {
      setWarning('Sign-out failed. Check your connection and try again.');
    }
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, register, verifyOtp, logout, api }}>
      {warning && <div role="alert" className="fixed top-0 inset-x-0 z-[110] bg-amber-100 text-amber-950 text-center p-2">
        {warning} <button onClick={() => setWarning('')} className="font-bold ml-2">Dismiss</button>
      </div>}
      {children}
    </AuthContext.Provider>
  );
};
