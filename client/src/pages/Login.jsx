import React, { useState, useContext, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { AuthContext } from '../context/contexts';
import { ShieldCheck } from 'lucide-react';

const Login = () => {
  const [isRegister, setIsRegister] = useState(false);
  const [requireOtp, setRequireOtp] = useState(false);
  const [emailForOtp, setEmailForOtp] = useState('');
  const [otp, setOtp] = useState('');
  
  const location = useLocation();
  const role = new URLSearchParams(location.search).get('role');
  const [busy, setBusy] = useState(false);
  const [formData, setFormData] = useState({
    name: '', email: '', password: '', role: ['DOCTOR','NURSE'].includes(role) ? role : 'PATIENT', walletAddress: ''
  });
  
  const { login, register, verifyOtp, user, loading } = useContext(AuthContext);
  const navigate = useNavigate();
  const [localError, setLocalError] = useState('');


  useEffect(() => {
    if (user && user.role) {
      navigate(`/dashboard/${user.role.toLowerCase()}`, { replace: true });
    }
  }, [user, navigate]);

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleAuthSubmit = async (e) => {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setLocalError('');
    try {
      let res;
      if (isRegister) {
        res = await register(formData);
      } else {
        res = await login(formData.email, formData.password);
      }
      if (res?.requireOtp) {
        setFormData(previous => ({ ...previous, password: '' }));
        setRequireOtp(true);
        setEmailForOtp(res.email);
      }
    } catch (err) {
      setLocalError(err.response?.data?.msg || 'Could not reach the server. Try again.');
    } finally {
      setBusy(false);
    }
  };

  const handleOtpSubmit = async (e) => {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setLocalError('');
    try {
      await verifyOtp(emailForOtp, otp);
    } catch (err) {
      setOtp('');
      setLocalError(err.response?.data?.msg || 'Could not verify the code. Try again.');
    } finally {
      setBusy(false);
    }
  };

  const error = localError;
  if (loading) return <p role="status" className="p-8">Checking session…</p>;

  return (
    <div className="relative flex-grow flex items-center justify-center min-h-[calc(100vh-64px)] overflow-hidden bg-slate-900 py-12 px-4 sm:px-6 lg:px-8">
      {/* Ambient glowing orbs */}
      <div className="absolute top-[-10%] left-[-10%] w-96 h-96 bg-purple-600 rounded-full mix-blend-multiply filter blur-[128px] opacity-70 animate-pulse transition-all duration-1000"></div>
      <div className="absolute top-[20%] right-[-10%] w-96 h-96 bg-blue-500 rounded-full mix-blend-multiply filter blur-[128px] opacity-70 animate-pulse transition-all duration-1000 delay-700"></div>
      <div className="absolute bottom-[-20%] left-[20%] w-[40rem] h-[40rem] bg-indigo-500 rounded-full mix-blend-multiply filter blur-[128px] opacity-60 animate-pulse transition-all duration-1000 delay-1000"></div>
      
      {/* Glassmorphism Container */}
      <div className="relative max-w-md w-full z-10 flex flex-col space-y-4">
        
        {/* Back to Home Button (Relative, Non-Clustered) */}
        <button 
          onClick={() => navigate('/')} 
          className="self-start flex items-center gap-2 text-white bg-white/10 hover:bg-white/20 px-4 py-2 rounded-xl backdrop-blur-md border border-white/20 shadow-md transition-all font-bold text-sm mb-2"
        >
          &larr; Back to Home
        </button>

        <div className="w-full space-y-8 bg-white/10 backdrop-blur-xl p-5 sm:p-10 rounded-3xl shadow-[0_8px_32px_0_rgba(0,0,0,0.3)] border border-white/20">
        <div className="text-center">
          <div className="mx-auto h-16 w-16 bg-gradient-to-tr from-blue-500 to-purple-500 rounded-2xl flex items-center justify-center text-white mb-6 shadow-lg transform rotate-45 transition-transform hover:rotate-90 duration-500">
            <ShieldCheck className="h-8 w-8 -rotate-45" />
          </div>
          <h2 className="text-3xl font-extrabold text-white tracking-tight">
            {requireOtp ? 'Verification required' : isRegister ? 'Join the Network' : 'Welcome Back'}
          </h2>
          <p className="mt-3 text-sm text-blue-100/80">
            {requireOtp ? 'Enter the six-digit code sent to your email. It expires in ten minutes.' : 'Vaidya – Your Path to Better Health'}
          </p>
        </div>
        
        {error && <div role="alert" className="bg-red-500/10 border border-red-500/50 text-red-200 p-3 rounded-lg text-sm text-center backdrop-blur-sm">{error}</div>}

        {!requireOtp && (
          <div className="flex bg-white/5 rounded-xl p-1 mt-6 border border-white/10">
            <button 
               type="button"
               onClick={() => { setIsRegister(false); setLocalError(''); }}
               className={`flex-1 py-2.5 text-sm font-bold rounded-lg transition-all ${!isRegister ? 'bg-indigo-500/80 text-white shadow-lg' : 'text-white/60 hover:text-white/90 hover:bg-white/5'}`}
            >
               Login
            </button>
            <button 
               type="button"
               onClick={() => { setIsRegister(true); setLocalError(''); }}
               className={`flex-1 py-2.5 text-sm font-bold rounded-lg transition-all ${isRegister ? 'bg-purple-500/80 text-white shadow-lg' : 'text-white/60 hover:text-white/90 hover:bg-white/5'}`}
            >
               Register
            </button>
          </div>
        )}

        {!requireOtp ? (
          <form className="mt-6 space-y-6" onSubmit={handleAuthSubmit}>
            <div className="space-y-4">
              {isRegister && (
                <>
                  <div className="relative">
                    <input
                      name="name"
                      type="text"
                      required
                      className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white placeholder-blue-100/50 focus:outline-none focus:ring-2 focus:ring-purple-500/50 focus:border-transparent transition-all"
                      placeholder="Full Name"
                      value={formData.name}
                      onChange={handleChange}
                    />
                  </div>
                  <div className="relative">
                    <select 
                      name="role" 
                      className="w-full bg-slate-800 border border-white/10 rounded-xl px-4 py-3 text-white focus:outline-none focus:ring-2 focus:ring-purple-500/50 focus:border-transparent transition-all"
                      value={formData.role}
                      onChange={handleChange}
                    >
                      <option value="PATIENT" className="text-white bg-slate-800">Patient</option>
                      <option value="DOCTOR" className="text-white bg-slate-800">Doctor</option>
                      <option value="NURSE" className="text-white bg-slate-800">Nurse</option>
                    </select>
                  </div>
                  {formData.role !== 'NURSE' && (
                    <div className="relative">
                      <input
                        name="walletAddress"
                        type="text"
                        required={formData.role === 'DOCTOR'}
                        className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white placeholder-blue-100/50 focus:outline-none focus:ring-2 focus:ring-purple-500/50 focus:border-transparent transition-all"
                        pattern="0x[a-fA-F0-9]{40}" autoCapitalize="none" spellCheck={false}
                        placeholder={formData.role === 'PATIENT' ? 'Wallet address (optional)' : 'Wallet address (0x...)'}
                        value={formData.walletAddress}
                        onChange={handleChange}
                      />
                    </div>
                  )}
                </>
              )}
              <div className="relative">
                <input
                  name="email" autoComplete="email" autoCapitalize="none"
                  type="email"
                  required
                  className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white placeholder-blue-100/50 focus:outline-none focus:ring-2 focus:ring-purple-500/50 focus:border-transparent transition-all"
                  placeholder="Email address"
                  value={formData.email}
                  onChange={handleChange}
                />
              </div>
              <div className="relative">
                <input
                  name="password" minLength={isRegister ? 12 : undefined} autoComplete={isRegister ? 'new-password' : 'current-password'}
                  type="password"
                  required
                  className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white placeholder-blue-100/50 focus:outline-none focus:ring-2 focus:ring-purple-500/50 focus:border-transparent transition-all"
                  placeholder={isRegister ? 'Password (12+ characters)' : 'Password'}
                  value={formData.password}
                  onChange={handleChange}
                />
              </div>
            </div>

            <div>
              <button type="submit" disabled={busy} className="w-full bg-gradient-to-r from-blue-500 hover:from-blue-600 to-purple-600 hover:to-purple-700 text-white font-bold py-3 px-4 rounded-xl shadow-lg transform transition-all hover:scale-[1.02] active:scale-[0.98]">
                {busy ? 'Please wait…' : isRegister ? 'Create Account' : 'Login'}
              </button>
            </div>
          </form>
        ) : (
          <form className="mt-8 space-y-6" onSubmit={handleOtpSubmit}>
            <div className="space-y-4">
              <div className="relative">
                <input
                  name="otp" autoComplete="one-time-code" inputMode="numeric" pattern="[0-9]{6}" aria-label="Verification code"
                  type="text"
                  required
                  maxLength="6"
                  className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white placeholder-blue-100/50 focus:outline-none focus:ring-2 focus:ring-purple-500/50 focus:border-transparent transition-all tracking-widest text-center text-xl"
                  placeholder="------"
                  value={otp}
                  onChange={(e) => setOtp(e.target.value)}
                />
              </div>
            </div>
            <div>
              <button type="submit" disabled={busy} className="w-full bg-gradient-to-r from-blue-500 hover:from-blue-600 to-purple-600 hover:to-purple-700 text-white font-bold py-3 px-4 rounded-xl shadow-lg transform transition-all hover:scale-[1.02] active:scale-[0.98]">
                {busy ? 'Verifying…' : 'Verify & Continue'}
              </button>
            </div>
            <button type="button" disabled={busy} className="text-white w-full underline"
              onClick={() => { setOtp(''); setRequireOtp(false); setLocalError(''); }}>
              Go back to request a new code
            </button>
          </form>
        )}
      </div>
     </div>
    </div>
  );
};

export default Login;
