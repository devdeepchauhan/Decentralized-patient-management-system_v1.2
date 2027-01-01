import React, { useContext } from 'react';
import { AuthContext } from '../context/contexts';
import { Link } from 'react-router-dom';
import { ShieldCheck, Database, FileKey, Activity, ArrowRight, HeartPulse } from 'lucide-react';

const Home = () => {
  const { user } = useContext(AuthContext);
  return (
    <div className="flex flex-col min-h-screen bg-slate-50 dark:bg-slate-900 transition-colors duration-500 overflow-x-hidden">
      <style>{`
        @keyframes wave-animation {
          0% { transform: translateX(0) translateZ(0) scaleY(1); }
          50% { transform: translateX(-25%) translateZ(0) scaleY(0.85); }
          100% { transform: translateX(-50%) translateZ(0) scaleY(1); }
        }
        .animate-wave {
          animation: wave-animation 15s linear infinite;
        }
        .animate-wave-slow {
          animation: wave-animation 25s linear infinite;
          animation-direction: reverse;
        }
      `}</style>
      
      {/* Navbar */}
      <nav className="fixed w-full z-50 top-0 transition-all duration-300 bg-white/70 dark:bg-slate-900/70 backdrop-blur-xl border-b border-slate-200/50 dark:border-slate-800/50">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 h-16 sm:h-20 flex items-center justify-between">
          <div className="flex items-center space-x-1 sm:space-x-3 group cursor-pointer">
            <div className="hidden min-[360px]:flex w-8 h-8 sm:w-10 sm:h-10 bg-gradient-to-tr from-blue-500 to-indigo-600 rounded-xl items-center justify-center shadow-lg transform group-hover:rotate-12 transition-transform duration-300">
              <HeartPulse className="w-6 h-6 text-white" />
            </div>
            <span className="text-base sm:text-2xl font-black text-transparent bg-clip-text bg-gradient-to-r from-blue-700 to-indigo-700 dark:from-blue-400 dark:to-indigo-400 tracking-tight">Vaidya</span>
          </div>
          <div className="flex items-center gap-2 sm:gap-5">
            <Link to="/reports" className="text-sm sm:text-base font-semibold text-teal-800 dark:text-teal-300 hover:underline">
              <span className="hidden sm:inline">Public </span>Reports
            </Link>
            <Link to="/hospitals" className="text-sm sm:text-base text-slate-600 dark:text-slate-300 hover:text-blue-600 dark:hover:text-blue-400 font-medium transition-colors">
              <span className="hidden sm:inline">Find </span>Hospitals
            </Link>
            <Link to="/login" className="bg-slate-900 hover:bg-slate-800 dark:bg-white dark:hover:bg-slate-100 text-white dark:text-slate-900 px-3 sm:px-6 py-2.5 rounded-full font-bold transition-all shadow-md hover:shadow-lg transform hover:-translate-y-0.5">
              {user ? "Portal" : "Login"}
            </Link>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <main className="relative flex-grow flex flex-col items-center justify-center text-center pt-24 sm:pt-32 pb-24 sm:pb-40 lg:pb-56 overflow-hidden">
        {/* Animated Background Mesh */}
        <div className="absolute inset-0 z-0 flex items-center justify-center overflow-hidden">
          <div className="absolute w-[600px] h-[600px] bg-blue-400/30 dark:bg-blue-600/20 rounded-full mix-blend-multiply dark:mix-blend-screen filter blur-[100px] opacity-70 animate-pulse transition-all duration-1000 top-[-10%] left-[-10%]"></div>
          <div className="absolute w-[600px] h-[600px] bg-indigo-400/30 dark:bg-indigo-600/20 rounded-full mix-blend-multiply dark:mix-blend-screen filter blur-[100px] opacity-70 animate-pulse transition-all duration-1000 delay-700 bottom-[-10%] right-[-10%]"></div>
          <div className="absolute w-[800px] h-[800px] bg-emerald-400/20 dark:bg-emerald-600/10 rounded-full mix-blend-multiply dark:mix-blend-screen filter blur-[120px] opacity-50 animate-pulse transition-all duration-1000 delay-1000 bottom-[-30%] left-[20%]"></div>
        </div>

        <div className="relative z-10 px-4 max-w-5xl mx-auto flex flex-col items-center sm:mt-12">
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-blue-50 dark:bg-blue-900/30 border border-blue-200 dark:border-blue-800 mb-8 overflow-hidden shadow-sm">
            <span className="flex w-2 h-2 rounded-full bg-blue-600 dark:bg-blue-400 animate-ping"></span>
            <span className="text-sm font-semibold text-blue-700 dark:text-blue-300">Patient portal</span>
          </div>
          
          <h1 className="text-4xl sm:text-5xl md:text-7xl font-extrabold text-slate-900 dark:text-white mb-6 tracking-tight leading-tight drop-shadow-sm">
            Your visits and records<br />
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-600 to-indigo-600 dark:from-blue-400 dark:to-indigo-400">in one place</span>
          </h1>
          
          <p className="text-base md:text-xl text-slate-600 dark:text-slate-300 mb-6 max-w-3xl leading-relaxed font-medium">
            Book an appointment, find a hospital or look up a consultation on your medical timeline.
          </p>
          
          <div className="flex flex-col sm:flex-row space-y-4 sm:space-y-0 sm:space-x-6 w-full sm:w-auto justify-center">
            <Link to="/login?role=PATIENT" className="group relative flex items-center justify-center gap-2 bg-blue-700 text-white hover:bg-blue-800 py-3 px-6 rounded-2xl font-bold text-lg shadow-xl shadow-blue-500/20 transform transition-all hover:-translate-y-1">
              Patient sign in
              <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
            </Link>
            <Link to="/login?role=DOCTOR" className="group relative flex items-center justify-center gap-2 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-900 dark:text-white border-2 border-slate-200 dark:border-slate-700 py-3 px-6 rounded-2xl font-bold text-lg shadow-sm transform transition-all hover:-translate-y-1">
              Medical Staff
              <ShieldCheck className="w-5 h-5 text-indigo-500" />
            </Link>
          </div>
        </div>

        {/* CSS Wave (Smooth, Lightweight) */}
        <div className="absolute bottom-0 left-0 w-full overflow-hidden leading-none z-0 rotate-180">
          <svg className="relative block w-[200%] md:w-[200%] h-[100px] md:h-[150px] animate-wave" data-name="Layer 1" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 120" preserveAspectRatio="none">
            <path d="M0,0V46.29c47.79,22.2,103.59,32.17,158,28,70.36-5.37,136.33-33.31,206.8-37.5C438.64,32.43,512.34,53.67,583,72.05c69.27,18,138.3,24.88,209.4,13.08,36.15-6,69.85-17.84,104.45-29.34C989.49,25,1113-14.29,1200,52.47V0Z" opacity="0.25" className="fill-blue-500 dark:fill-slate-800"></path>
            <path d="M0,0V15.81C13,36.92,27.64,56.86,47.69,72.05,99.41,111.27,165,111,224.58,91.58c31.15-10.15,60.09-26.07,89.67-39.8,40.92-19,84.73-46,130.83-49.67,36.26-2.85,70.9,9.42,98.6,31.56,31.77,25.39,62.32,62,103.63,73,40.44,10.79,81.35-6.69,119.13-24.28s75.16-39,116.92-43.05c59.73-5.85,113.28,22.88,168.9,38.84,30.2,8.66,59,6.17,87.09-7.5,22.43-10.89,48-26.93,60.65-49.24V0Z" opacity="0.5" className="fill-indigo-500 dark:fill-indigo-900"></path>
            <path d="M0,0V5.63C149.93,59,314.09,71.32,475.83,42.57c43-7.64,84.23-20.12,127.61-26.46,59-8.63,112.48,12.24,165.56,35.4C827.93,77.22,886,95.24,951.2,90c86.53-7,172.46-45.71,248.8-84.81V0Z" className="fill-white dark:fill-slate-900"></path>
          </svg>
        </div>
      </main>

      {/* Features Section */}
      <section className="py-24 bg-white dark:bg-slate-900 relative z-10 border-t border-slate-100 dark:border-slate-800">
        <div className="max-w-7xl mx-auto px-6">
          <div className="text-center mb-16">
             <h2 className="text-3xl md:text-4xl font-bold text-slate-900 dark:text-white mb-4">How Vaidya works</h2>
             <p className="text-slate-500 dark:text-slate-400 max-w-2xl mx-auto">Book visits and read your signed reports with your Vaidya account. Use fictional data only.</p>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="bg-slate-50 dark:bg-slate-800/50 p-8 rounded-3xl border border-slate-100 dark:border-slate-700/50 text-center flex flex-col items-center hover:shadow-xl hover:-translate-y-1 transition-all duration-300 group">
              <div className="w-16 h-16 bg-blue-100 dark:bg-blue-900/40 rounded-2xl flex items-center justify-center mb-6 text-blue-600 dark:text-blue-400 group-hover:scale-110 transition-transform">
                <ShieldCheck className="w-8 h-8" />
              </div>
              <h3 className="text-xl font-bold mb-3 text-slate-800 dark:text-slate-100">Record history</h3>
              <p className="text-slate-600 dark:text-slate-400 leading-relaxed font-medium">Approved doctors sign private reports. Patients choose whether to share a separate three-field summary.</p>
            </div>
            
            <div className="bg-slate-50 dark:bg-slate-800/50 p-8 rounded-3xl border border-slate-100 dark:border-slate-700/50 text-center flex flex-col items-center hover:shadow-xl hover:-translate-y-1 transition-all duration-300 group">
              <div className="w-16 h-16 bg-indigo-100 dark:bg-indigo-900/40 rounded-2xl flex items-center justify-center mb-6 text-indigo-600 dark:text-indigo-400 group-hover:scale-110 transition-transform">
                <Database className="w-8 h-8" />
              </div>
              <h3 className="text-xl font-bold mb-3 text-slate-800 dark:text-slate-100">Report storage</h3>
              <p className="text-slate-600 dark:text-slate-400 leading-relaxed font-medium">The full report stays in Vaidya. Public summaries use a random report ID and a shared publishing account.</p>
            </div>
            
            <div className="bg-slate-50 dark:bg-slate-800/50 p-8 rounded-3xl border border-slate-100 dark:border-slate-700/50 text-center flex flex-col items-center hover:shadow-xl hover:-translate-y-1 transition-all duration-300 group">
              <div className="w-16 h-16 bg-emerald-100 dark:bg-emerald-900/40 rounded-2xl flex items-center justify-center mb-6 text-emerald-600 dark:text-emerald-400 group-hover:scale-110 transition-transform">
                <FileKey className="w-8 h-8" />
              </div>
              <h3 className="text-xl font-bold mb-3 text-slate-800 dark:text-slate-100">Patient ID</h3>
              <p className="text-slate-600 dark:text-slate-400 leading-relaxed font-medium">Share your patient ID with a verified doctor so they can find your profile.</p>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-white dark:bg-slate-900 py-8 border-t border-slate-100 dark:border-slate-800 text-center relative z-10 transition-colors">
         <p className="text-slate-500 dark:text-slate-500 font-medium">© {new Date().getFullYear()} DPMS Vaidya. All rights reserved.</p>
      </footer>
    </div>
  );
};

export default Home;
