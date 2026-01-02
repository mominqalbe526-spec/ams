import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { X, Calendar, CheckCircle, Clock, AlertCircle, Edit2, PieChart, ArrowLeft, Grid } from 'lucide-react';

export default function AttendanceProfileModal({ isOpen, onClose, employee, initialMonth, initialYear }) {
  if (!isOpen || !employee) return null;

  // VIEW MODES: 'overview' (Quota) OR 'calendar' (Monthly Grid)
  const [viewMode, setViewMode] = useState('overview'); 

  // Filters
  const [viewYear, setViewYear] = useState(initialYear);
  const [viewMonth, setViewMonth] = useState(initialMonth);
  
  // Data States
  const [stats, setStats] = useState(null);       // Yearly Quota
  const [monthlyLog, setMonthlyLog] = useState(null); // Monthly Calendar Data
  const [summary, setSummary] = useState(null);   // Monthly Summary

  // Edit States
  const [editDate, setEditDate] = useState(null);
  const [editStatus, setEditStatus] = useState('present');
  const [shortLeaveHours, setShortLeaveHours] = useState(''); // Hours Input State

  useEffect(() => {
    fetchYearlyStats();
  }, [employee, viewYear]);

  // Auto switch logic
  useEffect(() => {
    if(viewMode === 'calendar') {
        fetchMonthlyLog();
    }
  }, [viewMonth, viewYear, viewMode]);

  const fetchYearlyStats = async () => {
    try {
      const res = await axios.get(`http://localhost:8000/attendance/stats/${employee.id}/${viewYear}`);
      setStats(res.data);
    } catch (err) { console.error(err); }
  };

  const fetchMonthlyLog = async () => {
      try {
          const res = await axios.get(`http://localhost:8000/attendance/employee/${employee.id}/${viewMonth}/${viewYear}`);
          setMonthlyLog(res.data.calendar);
          setSummary(res.data.summary);
      } catch(err) { console.error(err); }
  };

  const handleUpdateAttendance = async () => {
      if(!editDate) return;
      try {
          let type = 'present'; let isPaid = true;
          
          if(editStatus === 'Absent') { type = 'absent'; isPaid = false; }
          if(editStatus === 'Sick Leave') { type = 'sick_leave'; isPaid = true; }
          if(editStatus === 'Casual Leave') { type = 'casual_leave'; isPaid = true; }
          if(editStatus === 'Annual Leave') { type = 'annual_leave'; isPaid = true; }
          
          if(editStatus === 'Short Leave') { 
              type = 'short_leave'; 
              isPaid = false; 
              if(!shortLeaveHours) return alert("Please enter hours for Short Leave");
          }

          await axios.post('http://localhost:8000/daily/attendance', {
              employee_id: employee.id, 
              date: editDate, 
              action_type: type, 
              is_paid: isPaid,
              short_leave_hours: parseFloat(shortLeaveHours) || 0 
          });
          
          alert("Record Updated Successfully");
          setEditDate(null);
          setShortLeaveHours(''); 
          
          // Refresh both data sources
          fetchYearlyStats();
          if(viewMode === 'calendar') fetchMonthlyLog();
      } catch(err) { alert("Failed to update"); }
  };

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-slate-900/80 backdrop-blur-md">
      <div className="bg-white w-full max-w-6xl h-[90vh] rounded-3xl shadow-2xl overflow-hidden flex flex-col relative animate-in zoom-in-95 duration-300">
        
        {/* --- HEADER --- */}
        <div className="bg-slate-900 text-white p-6 shrink-0 flex flex-col md:flex-row justify-between items-center gap-4">
            <div className="flex items-center gap-4 w-full md:w-auto">
                {viewMode === 'calendar' && (
                    <button onClick={() => setViewMode('overview')} className="bg-white/10 hover:bg-white/20 p-2 rounded-full transition mr-2">
                        <ArrowLeft size={20}/>
                    </button>
                )}
                
                <div className="w-14 h-14 rounded-full bg-slate-700 border-2 border-slate-500 overflow-hidden shadow-lg">
                      {employee.image_url ? <img src={`http://localhost:8000/${employee.image_url}`} className="w-full h-full object-cover"/> : <div className="p-4 text-xs text-center">No Img</div>}
                </div>
                <div>
                    <h2 className="text-xl font-bold tracking-tight">{employee.name}</h2>
                    <p className="text-slate-400 text-xs font-medium">{employee.designation} • #{employee.token_no}</p>
                </div>
            </div>

            {/* FILTERS */}
            <div className="flex items-center gap-3">
                <select 
                    value={viewMonth} 
                    onChange={(e) => { setViewMonth(e.target.value); setViewMode('calendar'); }} 
                    className="bg-slate-800 border border-slate-700 text-white font-bold p-2.5 rounded-lg outline-none cursor-pointer hover:bg-slate-700 transition text-sm"
                >
                    {['January','February','March','April','May','June','July','August','September','October','November','December'].map(m => <option key={m} value={m}>{m}</option>)}
                </select>

                <select 
                    value={viewYear} 
                    onChange={(e) => setViewYear(Number(e.target.value))}
                    className="bg-slate-800 border border-slate-700 text-white font-bold p-2.5 rounded-lg outline-none cursor-pointer hover:bg-slate-700 transition text-sm"
                >
                    {[2023, 2024, 2025, 2026].map(y => <option key={y} value={y}>{y}</option>)}
                </select>

                <button onClick={onClose} className="bg-white/10 hover:bg-white/20 p-2 rounded-full transition ml-2"><X size={20}/></button>
            </div>
        </div>

        {/* --- BODY CONTENT --- */}
        <div className="flex-1 overflow-y-auto bg-slate-50 p-6 md:p-8">
            
            {/* VIEW 1: OVERVIEW (QUOTAS) */}
            {viewMode === 'overview' && (
                <div className="animate-in fade-in slide-in-from-left-4">
                    <div className="mb-8">
                        <div className="flex justify-between items-center mb-4">
                            <h3 className="text-sm font-bold text-slate-500 uppercase flex items-center gap-2"><PieChart size={16}/> Annual Leave Balance ({viewYear})</h3>
                            <button onClick={() => setViewMode('calendar')} className="text-blue-600 text-sm font-bold hover:underline flex items-center gap-1">
                                View Monthly Calendar <Grid size={14}/>
                            </button>
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                            <QuotaCard title="Sick Leaves" color="orange" data={stats?.sick} icon={<AlertCircle size={20}/>} />
                            <QuotaCard title="Casual Leaves" color="blue" data={stats?.casual} icon={<Clock size={20}/>} />
                            <QuotaCard title="Annual Leaves" color="purple" data={stats?.annual} icon={<Calendar size={20}/>} />
                        </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
                        <div className="md:col-span-4 bg-white p-6 rounded-2xl shadow-sm border border-slate-200">
                             <div className="flex items-center gap-2 mb-4 text-slate-800 border-b pb-3">
                                <div className="p-2 bg-slate-100 rounded-lg"><Edit2 size={18}/></div>
                                <h3 className="font-bold">Correction Console</h3>
                             </div>
                             <div className="space-y-4">
                                <input type="date" className="w-full border rounded-lg p-2.5 font-bold text-slate-700" onChange={(e) => setEditDate(e.target.value)} />
                                {editDate && (
                                    <>
                                    <select className="w-full border rounded-lg p-2.5 bg-white font-medium" onChange={(e) => setEditStatus(e.target.value)}>
                                        <option>Present</option><option>Absent</option><option>Sick Leave</option>
                                        <option>Casual Leave</option><option>Annual Leave</option><option>Short Leave</option>
                                    </select>
                                    
                                    {editStatus === 'Short Leave' && (
                                        <div className="bg-yellow-50 p-3 rounded-lg border border-yellow-200 animate-in fade-in">
                                            <label className="text-xs font-bold text-yellow-700 uppercase mb-1 block">Hours (e.g. 1.5)</label>
                                            <input 
                                                type="number" 
                                                step="0.5"
                                                className="w-full border border-yellow-300 rounded p-2 text-sm font-bold"
                                                placeholder="Enter Hours..."
                                                value={shortLeaveHours}
                                                onChange={(e) => setShortLeaveHours(e.target.value)}
                                            />
                                        </div>
                                    )}

                                    <button onClick={handleUpdateAttendance} className="w-full bg-slate-900 text-white font-bold py-3 rounded-xl hover:bg-black transition">Update Record</button>
                                    </>
                                )}
                             </div>
                        </div>
                        
                        <div className="md:col-span-8 bg-white p-6 rounded-2xl shadow-sm border border-slate-200">
                             <h3 className="font-bold text-slate-800 mb-6 flex items-center gap-2"><CheckCircle size={18} className="text-green-600"/> Attendance Performance</h3>
                             <div className="space-y-6">
                                <ProgressBar label="Sick Leaves Consumed" value={stats?.sick.used} total={stats?.sick.total} color="bg-orange-500" bg="bg-orange-100" />
                                <ProgressBar label="Casual Leaves Consumed" value={stats?.casual.used} total={stats?.casual.total} color="bg-blue-500" bg="bg-blue-100" />
                             </div>
                        </div>
                    </div>
                </div>
            )}

            {/* VIEW 2: MONTHLY CALENDAR */}
            {viewMode === 'calendar' && monthlyLog && (
                <div className="animate-in fade-in zoom-in-95">
                    <div className="bg-white p-4 rounded-2xl shadow-sm border border-slate-200 mb-6 flex flex-wrap gap-6 items-center justify-between">
                        <div>
                            <h3 className="text-2xl font-extrabold text-slate-800">{viewMonth} {viewYear}</h3>
                            <p className="text-slate-400 text-xs font-bold uppercase tracking-wider">Attendance Log</p>
                        </div>
                        <div className="flex gap-4">
                            <SummaryBadge label="Presents" count={summary?.P} color="bg-green-100 text-green-700" />
                            <SummaryBadge label="Absents" count={summary?.A} color="bg-red-100 text-red-700" />
                            <SummaryBadge label="Leaves" count={summary?.L + summary?.SL} color="bg-purple-100 text-purple-700" />
                        </div>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-7 gap-3">
                        {monthlyLog.map((day) => (
                            <div 
                                key={day.day} 
                                className={`
                                    relative p-3 h-24 rounded-xl border transition hover:scale-105 hover:shadow-md cursor-pointer
                                    ${day.color === 'green' ? 'bg-white border-green-200 hover:bg-green-50' : ''}
                                    ${day.color === 'red' ? 'bg-red-50 border-red-200' : ''}
                                    ${day.color === 'purple' ? 'bg-purple-50 border-purple-200' : ''}
                                    ${day.color === 'yellow' ? 'bg-yellow-50 border-yellow-200' : ''}
                                    ${day.color === 'blue' ? 'bg-blue-50 border-blue-200' : ''} 
                                    ${day.color === 'gray' ? 'bg-slate-50 border-slate-100 opacity-60' : ''}
                                `}
                                onClick={() => { setEditDate(day.full_date); setViewMode('overview'); }} 
                            >
                                <div className="flex justify-between items-start">
                                    <span className="text-lg font-extrabold text-slate-700">{day.day}</span>
                                    <span className="text-[10px] uppercase font-bold text-slate-400">{day.day_name}</span>
                                </div>
                                
                                <div className="absolute bottom-3 left-3">
                                    <StatusPill code={day.code} color={day.color} />
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            )}
        </div>
      </div>
    </div>
  );
}

// --- SUB COMPONENTS ---
const QuotaCard = ({ title, color, data, icon }) => {
    const colors = { orange: "bg-orange-50 text-orange-600 border-orange-100", blue: "bg-blue-50 text-blue-600 border-blue-100", purple: "bg-purple-50 text-purple-600 border-purple-100" };
    
    // 🔥 FIXED: Calculate Remaining Manually
    // Backend se sirf 'total' aur 'used' aa raha hai, 'remaining' shayad miss ho raha hai
    const total = data?.total || 0;
    const used = data?.used || 0;
    const remaining = total - used;
    
    const percent = total > 0 ? (used / total) * 100 : 0;
    const barColor = color === 'orange' ? 'bg-orange-500' : color === 'blue' ? 'bg-blue-500' : 'bg-purple-500';
    
    return (
        <div className={`p-5 rounded-2xl border ${colors[color]} relative overflow-hidden group hover:shadow-md transition`}>
            <div className="flex justify-between items-start mb-3 relative z-10">
                <div>
                    <p className="text-[10px] font-extrabold uppercase opacity-70 tracking-widest">{title}</p>
                    {/* 🔥 SHOW CALCULATED REMAINING */}
                    <p className="text-3xl font-extrabold mt-1">{remaining} <span className="text-sm font-medium opacity-60">left</span></p>
                </div>
                <div className="p-2.5 bg-white/60 rounded-xl backdrop-blur-sm shadow-sm">{icon}</div>
            </div>
            <div className="relative z-10"><div className="w-full bg-black/5 h-2 rounded-full overflow-hidden"><div className={`h-full ${barColor}`} style={{width: `${percent}%`}}></div></div></div>
        </div>
    );
};

const ProgressBar = ({ label, value, total, color, bg }) => (
    <div><div className="flex justify-between text-xs font-bold text-slate-500 mb-1.5 uppercase tracking-wide"><span>{label}</span><span>{value} / {total} Days</span></div><div className={`w-full ${bg} h-3 rounded-full overflow-hidden`}><div className={`h-full ${color}`} style={{width: `${(value/total)*100}%`}}></div></div></div>
);

const SummaryBadge = ({ label, count, color }) => (
    <div className={`px-4 py-2 rounded-xl flex flex-col items-center ${color}`}>
        <span className="text-xl font-extrabold">{count}</span>
        <span className="text-[10px] uppercase font-bold opacity-80">{label}</span>
    </div>
);

const StatusPill = ({ code, color }) => {
    let bg = "bg-slate-200 text-slate-600";
    if(color === 'green') bg = "bg-green-500 text-white";
    if(color === 'red') bg = "bg-red-500 text-white";
    if(color === 'purple') bg = "bg-purple-500 text-white";
    if(color === 'yellow') bg = "bg-yellow-500 text-white";
    if(color === 'blue') bg = "bg-blue-500 text-white"; 
    
    return <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${bg}`}>{code}</span>;
};