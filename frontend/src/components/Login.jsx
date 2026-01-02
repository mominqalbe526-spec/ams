import React, { useState } from 'react';
import axios from 'axios';
import { Lock, User, ArrowRight, ShieldCheck, Info } from 'lucide-react'; // Added Info Icon
import toast from 'react-hot-toast'; // 🔥 Import Toast

export default function Login({ onLogin }) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      const formData = new FormData();
      formData.append('username', username);
      formData.append('password', password);

      const response = await axios.post('http://localhost:8000/token', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });

      const { access_token, role } = response.data;
      localStorage.setItem('token', access_token);
      localStorage.setItem('userRole', role);
      
      toast.success(`Welcome back, ${role === 'admin' ? 'Admin' : 'User'}!`); // 🔥 Success Toast
      onLogin(role);

    } catch (err) {
      console.error("Login Error:", err);
      toast.error('Access Denied. Check your credentials.'); // 🔥 Error Toast
    } finally {
      setLoading(false);
    }
  };

  // Helper for Dancing Text
  const DancingText = ({ text }) => {
    return (
      <div className="flex cursor-default group select-none">
        {text.split('').map((char, index) => (
          <span
            key={index}
            className="inline-block transition-transform duration-300 ease-in-out group-hover:animate-[bounce_1s_infinite]"
            style={{ 
              animationDelay: `${index * 0.05}s`,
              marginRight: char === ' ' ? '0.3em' : '0' 
            }}
          >
            {char}
          </span>
        ))}
        <style>{`
          @keyframes bounce {
            0%, 100% { transform: translateY(0); }
            50% { transform: translateY(-8px); color: #60a5fa; }
          }
          .group:hover span {
            animation-name: bounce;
            animation-duration: 0.8s;
            animation-iteration-count: 1;
          }
        `}</style>
      </div>
    );
  };

  return (
    <div className="flex h-screen w-full overflow-hidden bg-white font-sans relative">
      
      {/* 🔥 NEW: PUBLIC PROFILE BUTTON (Absolute Top Right) */}
      <button 
        onClick={() => window.location.href = '/company-profile'}
        className="absolute top-6 right-6 z-50 flex items-center gap-2 text-slate-500 hover:text-blue-600 bg-white hover:bg-blue-50 px-4 py-2 rounded-full transition shadow-sm border border-slate-200 animate-in fade-in"
      >
        <Info size={18} />
        <span className="text-sm font-bold">Company Profile</span>
      </button>

      {/* LEFT SIDE: Modern Corporate Identity */}
      <div className="hidden lg:flex w-5/12 relative flex-col justify-between p-12 overflow-hidden bg-[#0f172a]">
        
        {/* Modern Background Gradients */}
        <div className="absolute top-0 right-0 w-[500px] h-[500px] bg-blue-600/20 rounded-full blur-[100px] -translate-y-1/2 translate-x-1/2 pointer-events-none"></div>
        <div className="absolute bottom-0 left-0 w-[400px] h-[400px] bg-indigo-600/20 rounded-full blur-[100px] translate-y-1/2 -translate-x-1/2 pointer-events-none"></div>
        <div className="absolute inset-0 bg-[url('https://grainy-gradients.vercel.app/noise.svg')] opacity-20 brightness-100 contrast-150 mix-blend-overlay"></div>

        <div className="relative z-10 h-full flex flex-col justify-between">
          {/* Logo / Badge */}
          <div>
            <div className="inline-flex items-center gap-3 px-4 py-2 rounded-full bg-white/5 backdrop-blur-md border border-white/10 text-blue-100 mb-8 hover:bg-white/10 transition-colors cursor-pointer">
              <ShieldCheck size={18} className="text-blue-400" />
              <span className="text-xs font-bold tracking-widest uppercase">AMS Secure Portal</span>
            </div>
            
            <h1 className="text-5xl lg:text-6xl font-sans font-extrabold text-white leading-tight tracking-tight">
              Future of <br/>
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-indigo-400">Enterprise</span> <br/>
              Management.
            </h1>
          </div>

          <p className="text-slate-400 text-lg leading-relaxed max-w-sm border-l-2 border-blue-500/30 pl-6">
            Seamlessly integrated, highly secure, and built for modern businesses.
          </p>

          {/* Signature Area with Animation */}
          <div className="pt-8 border-t border-white/5">
            <p className="text-slate-500 text-[10px] uppercase tracking-[0.25em] font-bold mb-2">Designed & Engineered By</p>
            <div className="text-white text-xl tracking-[0.1em] font-serif font-medium">
              <DancingText text="Muhammad Sajjad" />
            </div>
          </div>
        </div>
      </div>

      {/* RIGHT SIDE: Clean & Functional Login */}
      <div className="w-full lg:w-7/12 flex items-center justify-center bg-gray-50/50 relative">
        {/* Subtle grid pattern for modern tech feel */}
        <div className="absolute inset-0 bg-[linear-gradient(to_right,#80808012_1px,transparent_1px),linear-gradient(to_bottom,#80808012_1px,transparent_1px)] bg-[size:24px_24px]"></div>

        <div className="w-full max-w-[420px] bg-white p-10 rounded-3xl shadow-[0_8px_30px_rgb(0,0,0,0.04)] border border-gray-100 relative z-10 backdrop-blur-sm">
          
          <div className="mb-10 text-center lg:text-left">
            <div className="w-12 h-12 bg-slate-900 rounded-xl flex items-center justify-center text-white mb-6 shadow-lg shadow-slate-900/20 lg:mx-0 mx-auto">
              <User size={24} />
            </div>
            <h2 className="text-3xl font-bold text-slate-900 mb-2 tracking-tight">Welcome Back</h2>
            <p className="text-slate-500 font-medium">Please enter your credentials to continue.</p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-6">
            
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-900 uppercase tracking-wider ml-1">Username</label>
              <div className="relative group transition-all">
                <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                  <User className="text-slate-400 group-focus-within:text-blue-600 transition-colors" size={20} />
                </div>
                <input 
                  type="text" 
                  className="w-full pl-11 pr-4 py-4 bg-gray-50 border-2 border-transparent rounded-xl focus:bg-white focus:border-blue-600/20 focus:ring-4 focus:ring-blue-600/10 focus:outline-none transition-all font-semibold text-slate-800 placeholder:text-gray-400/80"
                  placeholder="Enter your ID"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-900 uppercase tracking-wider ml-1">Password</label>
              <div className="relative group">
                <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                  <Lock className="text-slate-400 group-focus-within:text-blue-600 transition-colors" size={20} />
                </div>
                <input 
                  type="password" 
                  className="w-full pl-11 pr-4 py-4 bg-gray-50 border-2 border-transparent rounded-xl focus:bg-white focus:border-blue-600/20 focus:ring-4 focus:ring-blue-600/10 focus:outline-none transition-all font-semibold text-slate-800 placeholder:text-gray-400/80"
                  placeholder="Enter your PIN"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
              </div>
            </div>

            <button 
              type="submit" 
              disabled={loading}
              className="w-full mt-2 bg-slate-900 hover:bg-blue-600 text-white py-4 rounded-xl font-bold text-base tracking-wide transition-all duration-300 transform active:scale-[0.98] hover:shadow-xl hover:shadow-blue-600/20 flex items-center justify-center gap-2 group"
            >
              {loading ? (
                <div className="flex items-center gap-2">
                  <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"/>
                  <span>Verifying...</span>
                </div>
              ) : (
                <>
                  Sign In 
                  <ArrowRight size={20} className="group-hover:translate-x-1 transition-transform" />
                </>
              )}
            </button>
          </form>

          <div className="mt-8 text-center">
            <p className="text-xs font-medium text-slate-400 hover:text-slate-600 transition-colors cursor-pointer">
              Forgot your credentials? Contact Admin.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}