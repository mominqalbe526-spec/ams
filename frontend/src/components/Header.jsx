import React, { useState, useEffect, useRef } from 'react';
import { 
  Menu, Calendar, Clock, ChevronRight, Search as SearchIcon, X, 
  LayoutDashboard, Users, Truck, Coffee, Activity, CreditCard, Bell, ChevronDown
} from 'lucide-react';

export default function Header({ userRole, onTabChange, activeTab, toggleSidebar }) {
  const [time, setTime] = useState(new Date());
  const [searchQuery, setSearchQuery] = useState('');
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const searchRef = useRef(null);

  // --- LIVE CLOCK LOGIC ---
  useEffect(() => {
    const timer = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  // --- SEARCH LOGIC ---
  const searchOptions = [
    { id: 'dashboard', label: 'Daily Dashboard', type: 'Page', icon: LayoutDashboard },
    { id: 'admin', label: 'Admin Financials', type: 'Page', icon: Activity },
    { id: 'employees', label: 'Employee Management', type: 'Module', icon: Users },
    { id: 'vehicles', label: 'Transport & Vehicles', type: 'Module', icon: Truck },
    { id: 'canteen', label: 'Canteen Operations', type: 'Module', icon: Coffee },
    { id: 'payroll', label: 'Payroll & Salary', type: 'Module', icon: CreditCard },
  ];

  const filteredResults = searchOptions.filter(opt => 
    opt.label.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const handleNavigate = (tabId) => {
    onTabChange(tabId);
    setSearchQuery('');
    setIsSearchOpen(false);
  };

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (searchRef.current && !searchRef.current.contains(event.target)) {
        setIsSearchOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [searchRef]);

  // Date Formatting
  const dayName = time.toLocaleDateString('en-US', { weekday: 'long' });
  const fullDate = time.toLocaleDateString('en-US', { day: 'numeric', month: 'long', year: 'numeric' });
  const timeStr = time.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: true });

  return (
    <div className="sticky top-0 z-40 bg-white/90 backdrop-blur-lg border-b border-slate-200/60 px-6 py-3 shadow-[0_2px_15px_-3px_rgba(0,0,0,0.07),0_10px_20px_-2px_rgba(0,0,0,0.04)] transition-all duration-300">
      <div className="flex justify-between items-center gap-6">
        
        {/* --- LEFT: TOGGLE & BREADCRUMBS --- */}
        <div className="flex items-center gap-4">
            <button onClick={toggleSidebar} className="lg:hidden p-2 text-slate-500 hover:bg-slate-100 rounded-xl transition">
                <Menu size={24} />
            </button>
            <div className="hidden md:flex flex-col">
                <span className="text-[10px] uppercase tracking-wider font-bold text-slate-400">Current Module</span>
                <h2 className="text-lg font-bold text-slate-800 capitalize tracking-tight flex items-center gap-2 leading-none">
                    {activeTab.replace('-', ' ')} 
                </h2>
            </div>
        </div>

        {/* --- CENTER: GLOBAL SEARCH (User Liked This) --- */}
        <div className="flex-1 max-w-xl relative" ref={searchRef}>
            <div className={`flex items-center bg-slate-100/50 border transition-all duration-300 rounded-2xl px-4 py-2.5 ${isSearchOpen ? 'bg-white border-blue-500 ring-4 ring-blue-500/10 shadow-lg' : 'border-transparent hover:bg-slate-100 hover:border-slate-200'}`}>
                <SearchIcon size={18} className="text-slate-400 mr-3" />
                <input 
                    type="text" 
                    placeholder="Jump to... (e.g. 'Employees', 'Report')" 
                    className="bg-transparent w-full outline-none text-slate-700 font-medium placeholder:text-slate-400 text-sm"
                    value={searchQuery}
                    onChange={(e) => {
                        setSearchQuery(e.target.value);
                        setIsSearchOpen(true);
                    }}
                    onFocus={() => setIsSearchOpen(true)}
                />
                {searchQuery && <button onClick={() => setSearchQuery('')}><X size={16} className="text-slate-400 hover:text-slate-600"/></button>}
            </div>

            {/* SEARCH RESULTS DROPDOWN */}
            {isSearchOpen && searchQuery && (
                <div className="absolute top-full mt-3 left-0 w-full bg-white rounded-2xl shadow-2xl border border-slate-100 overflow-hidden animate-in fade-in zoom-in-95 duration-200 p-2 z-50">
                    <p className="text-[10px] font-bold text-slate-400 uppercase px-3 py-2 bg-slate-50/50 rounded-lg mb-1">Results</p>
                    {filteredResults.length > 0 ? (
                        filteredResults.map(res => (
                            <button 
                                key={res.id} 
                                onClick={() => handleNavigate(res.id)}
                                className="w-full flex items-center justify-between p-3 hover:bg-blue-50 rounded-xl group transition-all"
                            >
                                <div className="flex items-center gap-3">
                                    <div className="p-2 bg-white border border-slate-100 group-hover:border-blue-200 group-hover:text-blue-600 rounded-lg transition-colors text-slate-500 shadow-sm">
                                        <res.icon size={18} />
                                    </div>
                                    <div className="text-left">
                                        <p className="font-bold text-slate-700 text-sm group-hover:text-blue-700 transition-colors">{res.label}</p>
                                        <p className="text-[10px] text-slate-400 font-bold uppercase">{res.type}</p>
                                    </div>
                                </div>
                                <ChevronRight size={16} className="text-slate-300 group-hover:text-blue-500 opacity-0 group-hover:opacity-100 transition-all transform group-hover:translate-x-1" />
                            </button>
                        ))
                    ) : (
                        <div className="p-4 text-center text-slate-400 text-sm">No matches found.</div>
                    )}
                </div>
            )}
        </div>

        {/* --- RIGHT: REFINED CLOCK & ACTIONS --- */}
        <div className="flex items-center gap-3 md:gap-5">
            
            {/* 1. Refined Clock (No Black Box) */}
            <div className="hidden xl:flex items-center gap-4 bg-white border border-slate-200/80 px-4 py-2 rounded-2xl shadow-sm hover:shadow-md transition-shadow cursor-default">
                <div className="flex flex-col items-end">
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest leading-none mb-1">
                        {dayName}, {fullDate}
                    </span>
                    <span className="text-lg font-mono font-bold text-slate-800 leading-none tabular-nums tracking-tight">
                        {timeStr}
                    </span>
                </div>
                <div className="w-px h-8 bg-slate-100 mx-1"></div>
                <div className="bg-blue-50 p-2 rounded-xl text-blue-600">
                    <Clock size={20} className="animate-pulse-slow" />
                </div>
            </div>

            {/* 2. Notification Bell */}
            <button className="relative p-3 bg-white hover:bg-slate-50 border border-slate-100 rounded-xl text-slate-500 hover:text-blue-600 transition shadow-sm group">
                <Bell size={20} className="group-hover:rotate-12 transition-transform" />
                <span className="absolute top-2.5 right-3 w-2 h-2 bg-red-500 rounded-full border-2 border-white"></span>
            </button>

            {/* 3. User Profile (Clean) */}
            <div 
               onClick={() => onTabChange('profile')}
            className="flex items-center gap-3 pl-3 border-l border-slate-200">
                <div className="text-right hidden md:block">
                    <p className="text-sm font-bold text-slate-700 leading-none">Admin</p>
                    <p className="text-[10px] font-bold text-green-600 uppercase tracking-wide mt-0.5">Online</p>
                </div>
                <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-slate-800 to-black p-0.5 shadow-lg cursor-pointer hover:scale-105 transition-transform">
                    <div className="w-full h-full bg-slate-900 rounded-[10px] flex items-center justify-center text-white font-bold border border-white/10">
                        {userRole ? userRole.charAt(0).toUpperCase() : 'A'}
                    </div>
                </div>
            </div>

        </div>
      </div>
    </div>
  );
}