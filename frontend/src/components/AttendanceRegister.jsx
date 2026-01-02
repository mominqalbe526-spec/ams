import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { Calendar, ChevronLeft, ChevronRight, Clock, Info } from 'lucide-react';
import AttendanceProfileModal from '../components/AttendanceProfileModal'; // Correct Path check kr lena

export default function AttendanceRegister() {
  // --- 1. SMART DATE LOGIC (Auto Current Month) ---
  const dateObj = new Date();
  const currentMonthName = dateObj.toLocaleString('default', { month: 'long' });
  const currentYearNum = dateObj.getFullYear();
  const currentDay = dateObj.getDate(); 

  const [month, setMonth] = useState(currentMonthName);
  const [year, setYear] = useState(currentYearNum);
  const [data, setData] = useState(null);
  const [selectedEmp, setSelectedEmp] = useState(null);

  useEffect(() => {
    fetchRegister();
  }, [month, year]);

  const fetchRegister = async () => {
    try {
        const res = await axios.get(`http://localhost:8000/attendance/register/${month}/${year}`);
        setData(res.data);
    } catch(err) { console.error(err); }
  };

  const daysArray = data ? Array.from({length: data.total_days}, (_, i) => i + 1) : [];

  // --- PROGRESS BAR CALCULATION ---
  const totalDaysInMonth = data ? data.total_days : 30;
  const progressPercent = (currentDay / totalDaysInMonth) * 100;

  return (
    <div className="p-6 bg-slate-50 min-h-screen relative font-sans">
      
      {/* MODAL for Marking Attendance */}
      <AttendanceProfileModal 
         isOpen={!!selectedEmp} 
         onClose={() => { setSelectedEmp(null); fetchRegister(); }} // Refresh on Close
         employee={selectedEmp}
         initialMonth={month} 
         initialYear={year}
      />

      {/* HEADER & CONTROLS */}
      <div className="flex flex-col md:flex-row justify-between items-center mb-6 bg-white p-5 rounded-2xl shadow-sm border border-slate-100">
        <div>
            <h2 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
                <Calendar className="text-blue-600"/> Monthly Register
            </h2>
            <p className="text-slate-500 text-sm mt-1">Track daily attendance, leaves & hours.</p>
        </div>
        
        <div className="flex items-center gap-3 bg-slate-100 p-1.5 rounded-xl mt-4 md:mt-0">
             <select value={month} onChange={e => setMonth(e.target.value)} className="bg-transparent p-2 font-bold text-slate-700 outline-none cursor-pointer hover:text-blue-600 transition">
                {['January','February','March','April','May','June','July','August','September','October','November','December'].map(m => <option key={m} value={m}>{m}</option>)}
             </select>
             <div className="w-px h-6 bg-slate-300"></div>
             <select value={year} onChange={e => setYear(Number(e.target.value))} className="bg-transparent p-2 font-bold text-slate-700 outline-none cursor-pointer hover:text-blue-600 transition">
                {[2023, 2024, 2025, 2026].map(y => <option key={y} value={y}>{y}</option>)}
             </select>
        </div>
      </div>

      {/* --- MONTH PROGRESS BAR --- */}
      {month === currentMonthName && year === currentYearNum && (
          <div className="mb-6 bg-white p-4 rounded-xl shadow-sm border border-slate-100 flex items-center gap-6">
              <div className="p-3 bg-blue-50 text-blue-600 rounded-full">
                  <Clock size={24} />
              </div>
              <div className="flex-1">
                  <div className="flex justify-between items-end mb-2">
                      <div>
                          <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Month Progress</p>
                          <p className="text-slate-800 font-bold">Today is {month} {currentDay}, {year}</p>
                      </div>
                      <p className="text-xs font-bold text-blue-600">{totalDaysInMonth - currentDay} Days Remaining</p>
                  </div>
                  <div className="w-full bg-slate-100 h-3 rounded-full overflow-hidden">
                      <div className="bg-gradient-to-r from-blue-500 to-indigo-600 h-full rounded-full transition-all duration-1000 shadow-[0_0_10px_rgba(59,130,246,0.5)]" style={{width: `${progressPercent}%`}}></div>
                  </div>
              </div>
          </div>
      )}

      {/* --- MAIN TABLE --- */}
      {data && (
      <div className="bg-white rounded-2xl shadow-xl shadow-slate-200/50 border border-slate-200 overflow-hidden">
        <div className="overflow-x-auto pb-2">
            <table className="w-full text-center border-collapse text-xs">
                <thead>
                    <tr className="bg-slate-900 text-white h-12">
                        <th className="p-3 text-left sticky left-0 bg-slate-900 z-20 w-56 border-r border-slate-700 shadow-xl">Employee Name</th>
                        {daysArray.map(d => (
                            <th key={d} className={`min-w-[30px] border-l border-slate-700/50 ${d === currentDay && month === currentMonthName ? 'bg-blue-600 font-extrabold text-white' : ''}`}>
                                {d}
                            </th>
                        ))}
                        <th className="px-2 bg-slate-800 border-l border-slate-700 w-10 text-green-400">P</th>
                        <th className="px-2 bg-slate-800 w-10 text-red-400">A</th>
                        <th className="px-2 bg-slate-800 w-10 text-yellow-400">SL</th>
                    </tr>
                </thead>
                <tbody>
                    {data.register.map((row, idx) => (
                        <tr key={idx} className="border-b border-slate-50 hover:bg-blue-50/30 transition group h-10">
                            <td 
                                onClick={() => setSelectedEmp(row.employee)} 
                                className="p-3 text-left font-bold text-slate-700 sticky left-0 bg-white border-r border-slate-100 cursor-pointer group-hover:text-blue-600 transition z-10 shadow-sm"
                            >
                                <div className="flex items-center gap-2">
                                    <div className="w-6 h-6 rounded-full bg-slate-200 overflow-hidden">
                                        {row.employee.image_url ? <img src={`http://localhost:8000/${row.employee.image_url}`} className="w-full h-full object-cover"/> : null}
                                    </div>
                                    {row.employee.name}
                                </div>
                            </td>
                            
                            {daysArray.map(d => {
                                const status = row.days[d];
                                let style = "text-slate-300"; 
                                let display = "•";
                                
                                if(status === 'P') { style = "text-green-600 font-bold"; display = "•"; }
                                if(status === 'A') { style = "bg-red-50 text-red-600 font-bold"; display = "A"; }
                                if(status === 'L') { style = "bg-purple-50 text-purple-600 font-bold"; display = "L"; }
                                if(status === 'CL') { style = "bg-purple-50 text-purple-600 font-bold"; display = "CL"; }
                                if(status === 'H') { style = "bg-slate-100 text-slate-400"; display = "H"; }
                                
                                // 🔥 NEW STATUSES
                                if(status === 'OFF') { style = "bg-blue-100 text-blue-600 font-bold"; display = "OFF"; } // Shutdown
                                if(status && status.startsWith('SL')) { 
                                   style = "bg-yellow-50 text-yellow-600 font-bold text-[9px]"; 
                                   display = status; // Shows "SL-2h"
                                }

                                const isToday = d === currentDay && month === currentMonthName;

                                return (
                                    <td key={d} className={`border-l border-slate-50 ${style} ${isToday ? 'bg-blue-50 border-x-blue-200' : ''}`}>
                                        {display}
                                    </td>
                                );
                            })}

                            <td className="font-bold text-green-700 bg-green-50/30 border-l border-slate-100">{row.summary.presents}</td>
                            <td className="font-bold text-red-700 bg-red-50/30">{row.summary.absents}</td>
                            <td className="font-bold text-yellow-700 bg-yellow-50/30">{row.summary.short_leaves}</td>
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
      </div>
      )}
    </div>
  );
}