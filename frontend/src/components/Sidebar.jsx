import React from 'react';
import { 
  LayoutDashboard, Users, Calendar, DollarSign, 
  Coffee, Activity, Truck, LogOut, ShieldCheck, 
  ChevronRight, Box, FileText, PieChart
} from 'lucide-react';

export default function Sidebar({ activeTab, onTabChange, onLogout, userRole }) {
  
  const menuItems = [
    { section: 'Main', items: [
        { id: 'dashboard', label: 'Daily Dashboard', icon: LayoutDashboard },
        { id: 'admin', label: 'Admin Panel', icon: ShieldCheck },
    ]},
    { section: 'HR & Staff', items: [
        { id: 'attendance', label: 'Attendance', icon: Calendar },
        { id: 'employees', label: 'Employees', icon: Users },
        { id: 'payroll', label: 'Payroll & Loans', icon: DollarSign },
    ]},
    { section: 'Operations', items: [
        { id: 'canteen', label: 'Canteen Ops', icon: Coffee },
        { id: 'clinical', label: 'Store & Med', icon: Activity },
        { id: 'vehicles', label: 'Transport', icon: Truck },
    ]},
    { section: 'Analytics', items: [ // <--- ADDED THIS SECTION
        { id: 'reports', label: 'Reports Center', icon: FileText },
    ]}
  ];

  return (
    <div className="w-72 h-screen bg-[#0f172a] text-white flex flex-col shadow-2xl border-r border-slate-800 relative z-50 transition-all duration-300">
      
      {/* --- HEADER LOGO --- */}
      <div className="p-6 pb-2">
        <div className="flex items-center gap-3 mb-6">
            <div className="w-10 h-10 bg-gradient-to-br from-blue-600 to-indigo-600 rounded-xl flex items-center justify-center shadow-lg shadow-blue-500/30">
                <Box size={24} className="text-white" />
            </div>
            <div>
                <h1 className="text-2xl font-extrabold tracking-tight bg-gradient-to-r from-white to-slate-400 bg-clip-text text-transparent">
                    AMS ERP
                </h1>
                <p className="text-[10px] font-bold text-slate-500 tracking-widest uppercase">Enterprise System</p>
            </div>
        </div>
      </div>

      {/* --- SCROLLABLE NAVIGATION --- */}
      <div className="flex-1 overflow-y-auto px-4 space-y-6 custom-scrollbar pb-10">
        {menuItems.map((group, idx) => (
            <div key={idx} className="animate-in slide-in-from-left-4 duration-500" style={{animationDelay: `${idx * 100}ms`}}>
                <p className="px-4 text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-2 flex items-center gap-2">
                    {group.section}
                    <span className="h-px flex-1 bg-slate-800"></span>
                </p>
                <div className="space-y-1">
                    {group.items.map((item) => {
                        const isActive = activeTab === item.id;
                        return (
                            <button
                                key={item.id}
                                onClick={() => onTabChange(item.id)}
                                className={`group w-full flex items-center justify-between px-4 py-3.5 rounded-xl text-sm font-bold transition-all duration-300 relative overflow-hidden ${
                                    isActive 
                                    ? 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-lg shadow-blue-900/50 scale-[1.02]' 
                                    : 'text-slate-400 hover:bg-slate-800/50 hover:text-white hover:pl-5'
                                }`}
                            >
                                <div className="flex items-center gap-3 relative z-10">
                                    <item.icon size={20} className={`transition-colors duration-300 ${isActive ? 'text-white' : 'text-slate-500 group-hover:text-blue-400'}`} />
                                    <span>{item.label}</span>
                                </div>
                                {isActive && <ChevronRight size={16} className="animate-in slide-in-from-left-2 fade-in" />}
                                
                                {/* Hover Glow Effect */}
                                {!isActive && <div className="absolute inset-0 bg-white/5 opacity-0 group-hover:opacity-100 transition-opacity"></div>}
                            </button>
                        );
                    })}
                </div>
            </div>
        ))}
      </div>

      {/* --- FOOTER USER PROFILE --- */}
      <div className="p-4 border-t border-slate-800 bg-slate-900/50 backdrop-blur-sm">
        <div className="flex items-center gap-3 mb-3 p-3 bg-slate-800/50 rounded-xl border border-slate-700/50 hover:border-slate-600 transition-colors cursor-default">
            <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-green-400 to-emerald-600 flex items-center justify-center text-white font-bold shadow-md ring-2 ring-green-500/20">
                {userRole ? userRole.charAt(0).toUpperCase() : 'U'}
            </div>
            <div className="flex-1 min-w-0">
                <p className="text-sm font-bold text-white leading-none truncate">System Active</p>
                <p className="text-xs text-slate-400 mt-1 capitalize truncate">{userRole || 'Viewer Mode'}</p>
            </div>
            <div className="w-2.5 h-2.5 rounded-full bg-green-500 shadow-[0_0_8px_rgba(34,197,94,0.8)] animate-pulse"></div>
        </div>

        <button 
            onClick={onLogout} 
            className="w-full flex items-center justify-center gap-2 px-4 py-3 rounded-xl text-xs font-bold text-red-400 bg-red-500/5 hover:bg-red-500 hover:text-white border border-red-500/10 hover:border-red-500 transition-all duration-300 group"
        >
            <LogOut size={16} className="group-hover:-translate-x-1 transition-transform"/> Secure Logout
        </button>
      </div>
    </div>
  );
}