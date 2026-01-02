import React, { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import { 
  Menu, Calendar, Clock, ChevronRight, Search as SearchIcon, X, 
  LayoutDashboard, Users, Truck, Coffee, Activity, CreditCard, Bell, 
  ChevronDown, Wrench, AlertTriangle 
} from 'lucide-react';

export default function Header({ userRole, onTabChange, activeTab, toggleSidebar }) {
  const [time, setTime] = useState(new Date());
  
  // Search States
  const [searchQuery, setSearchQuery] = useState('');
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const searchRef = useRef(null);

  // Alert States
  const [alerts, setAlerts] = useState([]);
  const [showAlertDropdown, setShowAlertDropdown] = useState(false);
  const alertRef = useRef(null);
  
  // 🔥 NEW: Track if we have already auto-opened the popup
  const hasAutoShown = useRef(false);

  // --- LIVE CLOCK ---
  useEffect(() => {
    const timer = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  // --- FETCH ALERTS (Updated for Auto-Popup) ---
  useEffect(() => {
    fetchAlerts();
    const interval = setInterval(fetchAlerts, 300000); // 5 min poll
    return () => clearInterval(interval);
  }, []);

  const fetchAlerts = async () => {
    try {
      const res = await axios.get('http://localhost:8000/vehicles/alerts/check');
      setAlerts(res.data);

      // 🔥 LOGIC: Agar alerts hain aur abhi tak show nahi kiye, to KHOL DO!
      if (res.data.length > 0 && !hasAutoShown.current) {
        setShowAlertDropdown(true);
        hasAutoShown.current = true; // Flag set krdo ta k bar bar na khuly
      }

    } catch (error) {
      console.error("Header Alerts Error:", error);
    }
  };

  // --- CLICK OUTSIDE LOGIC ---
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (searchRef.current && !searchRef.current.contains(event.target)) {
        setIsSearchOpen(false);
      }
      if (alertRef.current && !alertRef.current.contains(event.target)) {
        setShowAlertDropdown(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [searchRef, alertRef]);

  // Search Options (Unchanged)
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

  // Date Formatting
  const dayName = time.toLocaleDateString('en-US', { weekday: 'long' });
  const fullDate = time.toLocaleDateString('en-US', { day: 'numeric', month: 'long', year: 'numeric' });
  const timeStr = time.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: true });

  return (
    <div className="sticky top-0 z-40 bg-white/90 backdrop-blur-lg border-b border-slate-200/60 px-6 py-3 shadow-[0_2px_15px_-3px_rgba(0,0,0,0.07),0_10px_20px_-2px_rgba(0,0,0,0.04)] transition-all duration-300">
      <div className="flex justify-between items-center gap-6">
        
        {/* LEFT: TOGGLE */}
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

        {/* CENTER: SEARCH */}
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

            {/* RESULTS DROPDOWN */}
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

        {/* RIGHT: ACTIONS */}
        <div className="flex items-center gap-3 md:gap-5">
            
            {/* Clock */}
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

            {/* 🔥 NOTIFICATION BELL (POPUP READY) */}
            <div className="relative" ref={alertRef}>
                <button 
                    onClick={() => setShowAlertDropdown(!showAlertDropdown)}
                    className="relative p-3 bg-white hover:bg-slate-50 border border-slate-100 rounded-xl text-slate-500 hover:text-blue-600 transition shadow-sm group"
                >
                    <Bell size={20} className={`group-hover:rotate-12 transition-transform ${alerts.length > 0 ? 'text-slate-700' : ''}`} />
                    {alerts.length > 0 && (
                        <span className="absolute top-2.5 right-3 w-2.5 h-2.5 bg-red-500 rounded-full border-2 border-white animate-pulse"></span>
                    )}
                </button>

                {/* ALERTS DROPDOWN */}
                {showAlertDropdown && (
                    <div className="absolute top-full mt-3 right-0 w-96 bg-white rounded-2xl shadow-2xl border border-slate-100 overflow-hidden animate-in fade-in zoom-in-95 duration-200 z-50">
                        
                        {/* Header with Minimize Button */}
                        <div className="bg-slate-900 text-white p-4 text-sm font-bold flex justify-between items-center shadow-md">
                            <span className="flex items-center gap-2"><Bell size={16}/> Maintenance Required</span>
                            <div className="flex items-center gap-3">
                                <span className="bg-red-500 text-white px-2 py-0.5 rounded text-[10px] animate-pulse">{alerts.length} ACTION NEEDED</span>
                                {/* Minimize Button */}
                                <button onClick={() => setShowAlertDropdown(false)} className="bg-white/10 hover:bg-white/20 p-1 rounded transition">
                                    <X size={14} />
                                </button>
                            </div>
                        </div>
                        
                        <div className="max-h-80 overflow-y-auto bg-slate-50">
                            {alerts.length === 0 ? (
                                <div className="p-8 text-center text-slate-400 text-sm flex flex-col items-center">
                                    <Wrench className="mb-2 opacity-50" size={24}/>
                                    <p>All vehicles are healthy!</p>
                                </div>
                            ) : (
                                alerts.map((alert, index) => (
                                    <div key={index} className="p-4 border-b border-slate-100 bg-white hover:bg-blue-50/50 transition-colors flex items-start gap-3">
                                        <div className="p-2 bg-red-100 text-red-600 rounded-lg shrink-0 mt-1">
                                            <AlertTriangle size={18} />
                                        </div>
                                        <div className="w-full">
                                            <div className="flex justify-between items-start mb-1">
                                                <h4 className="font-bold text-slate-800 text-sm">{alert.plate_no}</h4>
                                                <span className="text-[10px] bg-red-100 text-red-600 px-2 py-0.5 rounded-full font-bold uppercase tracking-wider">Overdue</span>
                                            </div>
                                            <p className="text-xs text-slate-500 mb-2">Work Required: <span className="font-bold text-slate-700">{alert.work_type}</span></p>
                                            
                                            {/* Progress Bar Visual */}
                                            <div className="w-full bg-slate-100 h-1.5 rounded-full overflow-hidden mb-1">
                                                <div className="bg-red-500 h-full rounded-full w-full animate-pulse"></div>
                                            </div>
                                            <div className="flex justify-between items-center mt-1">
                                                <span className="text-[10px] font-bold text-red-500">
                                                    {alert.remaining < 0 
                                                    ? `${Math.abs(alert.remaining)} km Over Limit!` 
                                                    : `${alert.remaining} km left`}
                                                </span>
                                                <span className="text-[10px] font-bold text-slate-400">Urgent</span>
                                            </div>
                                        </div>
                                    </div>
                                ))
                            )}
                        </div>
                        
                        {/* Footer Action */}
                        {alerts.length > 0 && (
                            <div className="p-3 bg-white border-t border-slate-100 text-center">
                                <button onClick={() => onTabChange('vehicles')} className="text-xs font-bold text-blue-600 hover:underline">
                                    Go to Transport Module &rarr;
                                </button>
                            </div>
                        )}
                    </div>
                )}
            </div>

            {/* Profile */}
            <div 
               onClick={() => onTabChange('profile')}
               className="flex items-center gap-3 pl-3 border-l border-slate-200"
            >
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