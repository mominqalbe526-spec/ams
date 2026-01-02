import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { 
    Clock, DollarSign, Calendar, X, CheckCircle, 
    User, Activity, PieChart, AlertCircle, Power 
} from 'lucide-react';
import toast from 'react-hot-toast'; // 🔥 1. IMPORT TOAST

export default function Dashboard() {
  const [employees, setEmployees] = useState([]);
  const [selectedEmp, setSelectedEmp] = useState('');
  const [empStats, setEmpStats] = useState(null); 
  const [actionDate, setActionDate] = useState(new Date().toISOString().split('T')[0]);
  const [showModal, setShowModal] = useState(false);
  const [modalType, setModalType] = useState(null); 
  const [loading, setLoading] = useState(false);
  
  // Attendance States
  const [attStatus, setAttStatus] = useState('present'); 
  const [shortLeaveHours, setShortLeaveHours] = useState(''); 
  
  // Advance State
  const [advanceAmt, setAdvanceAmt] = useState('');

  // --- ROLE CHECK ---
  const role = localStorage.getItem('userRole') || 'viewer';
  const isAdmin = role === 'admin'; 

  useEffect(() => { fetchInitialData(); }, []);

  const fetchInitialData = async () => {
      try {
        const res = await axios.get('http://localhost:8000/employees/');
        setEmployees(res.data);
      } catch (err) { console.error(err); }
  };

  const refreshStats = async (empId) => {
      if (!empId) return;
      try {
          const currentYear = new Date().getFullYear();
          const res = await axios.get(`http://localhost:8000/attendance/stats/${empId}/${currentYear}`);
          setEmpStats(res.data);
      } catch (err) { console.error("Quota error", err); }
  };

  const handleEmpSelect = async (e) => {
      const empId = e.target.value;
      setSelectedEmp(empId);
      setEmpStats(null); 
      if (empId) refreshStats(empId);
  };

  const openModal = (type) => {
    if(!selectedEmp) return toast.error("Please Select an Employee first!"); // 🔥 TOAST ERROR
    setModalType(type);
    setAttStatus('present'); 
    setShortLeaveHours(''); 
    setShowModal(true);
  };

  // 🔥 NEW: BEAUTIFUL SHUTDOWN TOAST UI
  const handleShutdown = () => {
      toast((t) => (
          <div className="flex flex-col gap-2">
              <p className="font-bold text-slate-800">
                  ⚠️ Mark Company Shutdown for {actionDate}?
              </p>
              <div className="flex gap-2 justify-end">
                  <button 
                    onClick={() => toast.dismiss(t.id)}
                    className="px-3 py-1 text-sm font-bold text-slate-500 bg-slate-100 rounded hover:bg-slate-200"
                  >
                    Cancel
                  </button>
                  <button 
                    onClick={() => {
                        toast.dismiss(t.id);
                        confirmShutdownAPI();
                    }}
                    className="px-3 py-1 text-sm font-bold text-white bg-red-600 rounded hover:bg-red-700"
                  >
                    Confirm Shutdown
                  </button>
              </div>
          </div>
      ), { duration: 6000, icon: '🛑' });
  };

  const confirmShutdownAPI = async () => {
      try {
          const formData = new FormData();
          formData.append('date_val', actionDate);
          formData.append('reason', "Admin Marked Shutdown");

          await axios.post('http://localhost:8000/daily/shutdown', formData);
          toast.success("Shutdown Marked Successfully! 🛑", { duration: 4000 }); // 🔥 SUCCESS
      } catch (err) {
          toast.error("Error: " + (err.response?.data?.detail || "Failed"));
      }
  };

  const handleSubmit = async () => {
    setLoading(true);
    try {
        if(modalType === 'attendance') {
            let actionType = 'present'; let isPaid = true;
            
            if (attStatus === 'present') { actionType = 'present'; isPaid = true; }
            else if (attStatus === 'absent') { actionType = 'absent'; isPaid = false; } 
            else if (attStatus === 'sick') { actionType = 'sick_leave'; isPaid = true; }
            else if (attStatus === 'casual') { actionType = 'casual_leave'; isPaid = true; }
            else if (attStatus === 'annual') { actionType = 'annual_leave'; isPaid = true; }
            else if (attStatus === 'short') { 
                actionType = 'short_leave'; 
                isPaid = false; 
                if(!shortLeaveHours) {
                    setLoading(false);
                    return toast.error("Please enter hours for Short Leave!"); // 🔥 TOAST
                }
            }

            await axios.post('http://localhost:8000/daily/attendance', {
                employee_id: selectedEmp, 
                action_type: actionType, 
                date: actionDate, 
                is_paid: isPaid,
                short_leave_hours: parseFloat(shortLeaveHours) || 0 
            });
            toast.success("Attendance Marked Successfully! ✅"); // 🔥 TOAST
        } else {
            if(!advanceAmt) {
                setLoading(false);
                return toast.error("Please enter amount");
            }
            await axios.post('http://localhost:8000/daily/advance', {
                employee_id: selectedEmp, amount: parseFloat(advanceAmt), reason: "Casual Daily Advance"
            });
            toast.success("Cash Advance Issued! 💸"); // 🔥 TOAST
        }
        setShowModal(false);
        setAdvanceAmt('');
        setShortLeaveHours('');
        refreshStats(selectedEmp); 
    } catch(err) {
        toast.error(err.response?.data?.detail || "Error occurred"); // 🔥 TOAST
    } finally {
        setLoading(false);
    }
  };

  return (
    <div className="p-6 md:p-8 bg-slate-50 min-h-screen relative font-sans">
      <div className="mb-8 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
            <h1 className="text-3xl font-extrabold text-slate-800 tracking-tight">Daily Operations</h1>
            <p className="text-slate-500 font-medium">
                {isAdmin ? "Mark Attendance, Shutdown & Issue Cash" : "Mark Daily Staff Attendance"}
            </p>
        </div>
        
        {/* SHUTDOWN BUTTON */}
        {isAdmin && (
            <button onClick={handleShutdown} className="bg-red-100 text-red-700 px-6 py-3 rounded-xl font-bold flex items-center gap-2 hover:bg-red-200 transition border border-red-200 shadow-sm active:scale-95">
                <Power size={20} /> Mark Company Shutdown
            </button>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <QuickStat icon={<CheckCircle size={24}/>} label="System Status" value="Operational" color="green"/>
          <QuickStat icon={<Calendar size={24}/>} label="Action Date" value={actionDate} color="blue"/>
          <QuickStat icon={<Activity size={24}/>} label="User Role" value={isAdmin ? "Administrator" : "Supervisor"} color="orange"/>
      </div>
      
      <div className="bg-white p-8 rounded-3xl shadow-xl border border-slate-200 max-w-5xl mx-auto relative overflow-hidden">
        <div className="absolute top-0 right-0 w-64 h-64 bg-blue-50 rounded-full mix-blend-multiply filter blur-3xl opacity-50 -mr-16 -mt-16"></div>

        <div className={`relative z-10 grid grid-cols-1 ${isAdmin ? 'lg:grid-cols-2' : 'lg:grid-cols-1'} gap-10`}>
            
            {/* LEFT SIDE: SELECTION */}
            <div className="space-y-6">
                <div>
                    <label className="flex items-center gap-2 text-sm font-bold text-slate-600 mb-2 uppercase tracking-wider"><Calendar size={16}/> Select Date</label>
                    <input type="date" value={actionDate} onChange={(e) => setActionDate(e.target.value)} className="w-full p-4 border border-slate-300 rounded-xl outline-none focus:ring-2 focus:ring-blue-500 bg-slate-50 font-bold text-slate-700 shadow-sm"/>
                </div>

                <div>
                    <label className="flex items-center gap-2 text-sm font-bold text-slate-600 mb-2 uppercase tracking-wider"><User size={16}/> Select Employee</label>
                    <select className="w-full p-4 border border-slate-300 rounded-xl outline-none focus:ring-2 focus:ring-blue-500 bg-slate-50 text-lg font-medium shadow-sm" onChange={handleEmpSelect} value={selectedEmp}>
                        <option value="">-- Choose Staff Member --</option>
                        {employees.map(e => <option key={e.id} value={e.id}>{e.name} — {e.designation}</option>)}
                    </select>
                </div>

                {empStats && (
                    <div className="bg-blue-50/50 p-4 rounded-xl border border-blue-100 animate-in fade-in slide-in-from-left-4">
                        <h4 className="text-xs font-extrabold text-blue-700 uppercase mb-3 flex items-center gap-2"><PieChart size={14}/> Available Leave Balance</h4>
                        <div className="flex gap-4">
                            <QuotaBadge label="Sick" count={empStats.sick.remaining} total={empStats.sick.total} color="orange" />
                            <QuotaBadge label="Casual" count={empStats.casual.remaining} total={empStats.casual.total} color="blue" />
                            <QuotaBadge label="Annual" count={empStats.annual.remaining} total={empStats.annual.total} color="purple" />
                        </div>
                    </div>
                )}
            </div>

            {/* RIGHT SIDE: ACTIONS */}
            <div className="flex flex-col gap-4 justify-center">
                <button onClick={() => openModal('attendance')} className="group relative p-6 bg-gradient-to-r from-blue-600 to-indigo-700 text-white rounded-2xl shadow-lg hover:shadow-2xl transition-all transform hover:-translate-y-1 overflow-hidden">
                    <div className="absolute inset-0 bg-white/10 opacity-0 group-hover:opacity-100 transition-opacity"></div>
                    <div className="flex items-center justify-between">
                        <div><h3 className="text-2xl font-bold">Mark Attendance</h3><p className="text-blue-100 text-sm mt-1">Present, Absent, Sick, Short...</p></div>
                        <div className="p-3 bg-white/20 rounded-full"><Clock size={32} className="text-white"/></div>
                    </div>
                </button>

                {isAdmin && (
                    <button onClick={() => openModal('advance')} className="group relative p-6 bg-white border-2 border-slate-100 text-slate-700 rounded-2xl shadow-sm hover:border-green-500 hover:shadow-lg transition-all transform hover:-translate-y-1">
                        <div className="flex items-center justify-between">
                            <div><h3 className="text-2xl font-bold group-hover:text-green-600 transition-colors">Issue Cash</h3><p className="text-slate-400 text-sm mt-1">Daily Casual Advance</p></div>
                            <div className="p-3 bg-slate-100 group-hover:bg-green-100 rounded-full transition-colors"><DollarSign size={32} className="text-slate-400 group-hover:text-green-600"/></div>
                        </div>
                    </button>
                )}
            </div>
        </div>
      </div>

      {/* MODAL */}
      {showModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex justify-center items-center z-50 p-4 animate-in zoom-in-95 duration-200">
            <div className="bg-white w-full max-w-lg rounded-2xl shadow-2xl overflow-hidden scale-100 transition-transform">
                <div className={`${modalType === 'attendance' ? 'bg-indigo-600' : 'bg-green-600'} p-5 text-white flex justify-between items-center`}>
                    <h3 className="text-xl font-bold flex items-center gap-2">{modalType === 'attendance' ? <Clock/> : <DollarSign/>}{modalType === 'attendance' ? 'Update Status' : 'Issue Cash'}</h3>
                    <button onClick={() => setShowModal(false)} className="hover:bg-white/20 p-1 rounded-full"><X size={20}/></button>
                </div>

                <div className="p-6 space-y-6">
                    {modalType === 'attendance' ? (
                        <div className="space-y-4">
                            <p className="text-sm text-slate-500 font-bold uppercase mb-2">Select Category</p>
                            <div className="grid grid-cols-1 gap-3">
                                <label className={`flex items-center p-4 border rounded-xl cursor-pointer transition ${attStatus === 'present' ? 'border-green-500 bg-green-50 ring-1 ring-green-500' : 'border-slate-200 hover:bg-slate-50'}`}>
                                    <input type="radio" name="att" value="present" checked={attStatus === 'present'} onChange={(e) => setAttStatus(e.target.value)} className="w-5 h-5 text-green-600 accent-green-600"/>
                                    <div className="ml-3"><span className="block font-bold text-slate-800">Present (Hazir)</span><span className="text-xs text-green-600 font-bold">Standard Day</span></div>
                                </label>
                                <div className="grid grid-cols-3 gap-2">
                                    <StatusOption value="sick" label="Sick" sub="Medical" selected={attStatus} onSelect={setAttStatus} color="orange" left={empStats?.sick.remaining}/>
                                    <StatusOption value="casual" label="Casual" sub="Personal" selected={attStatus} onSelect={setAttStatus} color="blue" left={empStats?.casual.remaining}/>
                                    <StatusOption value="annual" label="Annual" sub="Yearly" selected={attStatus} onSelect={setAttStatus} color="purple" left={empStats?.annual.remaining}/>
                                </div>
                                <div className="grid grid-cols-2 gap-2 mt-2">
                                    <label className={`flex items-center p-3 border rounded-xl cursor-pointer transition ${attStatus === 'absent' ? 'border-red-500 bg-red-50 ring-1 ring-red-500' : 'border-slate-200 hover:bg-slate-50'}`}>
                                        <input type="radio" name="att" value="absent" checked={attStatus === 'absent'} onChange={(e) => setAttStatus(e.target.value)} className="w-4 h-4 accent-red-600"/>
                                        <div className="ml-2"><span className="block font-bold text-red-700 text-sm">Absent</span><span className="text-[10px] text-red-500">Unpaid</span></div>
                                    </label>
                                    <label className={`flex items-center p-3 border rounded-xl cursor-pointer transition ${attStatus === 'short' ? 'border-yellow-500 bg-yellow-50 ring-1 ring-yellow-500' : 'border-slate-200 hover:bg-slate-50'}`}>
                                        <input type="radio" name="att" value="short" checked={attStatus === 'short'} onChange={(e) => setAttStatus(e.target.value)} className="w-4 h-4 accent-yellow-600"/>
                                        <div className="ml-2"><span className="block font-bold text-yellow-700 text-sm">Short Leave</span><span className="text-[10px] text-yellow-600">Hourly Cut</span></div>
                                    </label>
                                </div>

                                {/* HOURS INPUT */}
                                {attStatus === 'short' && (
                                    <div className="animate-in fade-in slide-in-from-top-2 bg-yellow-50 p-4 rounded-xl border border-yellow-200">
                                        <label className="block text-xs font-bold text-yellow-800 uppercase mb-2">Duration (Hours)</label>
                                        <input 
                                            type="number" 
                                            step="0.5" 
                                            placeholder="e.g. 2.5" 
                                            className="w-full p-2 border border-yellow-300 rounded-lg text-lg font-bold text-slate-700 outline-none focus:ring-2 focus:ring-yellow-500"
                                            value={shortLeaveHours}
                                            onChange={(e) => setShortLeaveHours(e.target.value)}
                                        />
                                        <p className="text-[10px] text-yellow-600 mt-1">Salary will be deducted based on hourly rate.</p>
                                    </div>
                                )}
                            </div>
                        </div>
                    ) : (
                        <div>
                            <label className="block text-sm font-medium text-slate-500 mb-2">Amount (PKR)</label>
                            <div className="relative"><span className="absolute left-4 top-3.5 text-slate-400 font-bold">Rs.</span><input type="number" className="w-full pl-12 pr-4 py-3 border border-slate-300 rounded-xl text-lg font-bold text-slate-700 focus:ring-2 focus:ring-green-500 outline-none" placeholder="500" value={advanceAmt} onChange={(e) => setAdvanceAmt(e.target.value)}/></div>
                            <p className="text-xs text-slate-400 mt-2 bg-slate-100 p-2 rounded flex gap-2 items-center"><AlertCircle size={12}/> Will be deducted from next salary.</p>
                        </div>
                    )}
                    <button onClick={handleSubmit} disabled={loading} className={`w-full py-4 rounded-xl text-white font-bold shadow-lg transition transform active:scale-95 text-lg ${modalType === 'attendance' ? 'bg-indigo-600 hover:bg-indigo-700' : 'bg-green-600 hover:bg-green-700'}`}>
                        {loading ? 'Processing...' : 'Confirm Action'}
                    </button>
                </div>
            </div>
        </div>
      )}
    </div>
  );
}

const QuickStat = ({ icon, label, value, color }) => {
    const colors = { green: "bg-green-50 text-green-600", blue: "bg-blue-50 text-blue-600", orange: "bg-orange-50 text-orange-600" };
    return (<div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-100 flex items-center gap-4"><div className={`p-3 rounded-xl ${colors[color]}`}>{icon}</div><div><p className="text-xs font-bold text-slate-400 uppercase">{label}</p><p className="text-lg font-bold text-slate-800">{value}</p></div></div>);
}

const QuotaBadge = ({ label, count, total, color }) => {
    const colors = { orange: "bg-orange-100 text-orange-700 border-orange-200", blue: "bg-blue-100 text-blue-700 border-blue-200", purple: "bg-purple-100 text-purple-700 border-purple-200" };
    return (<div className={`px-3 py-2 rounded-lg border ${colors[color]} flex flex-col items-center flex-1`}><span className="text-[10px] font-bold uppercase tracking-wider">{label}</span><span className="font-extrabold text-lg leading-none mt-1">{count}<span className="text-[10px] opacity-60">/{total}</span></span></div>);
};

const StatusOption = ({ value, label, sub, selected, onSelect, color, left }) => {
    const colors = { orange: "text-orange-600 border-orange-500 bg-orange-50", blue: "text-blue-600 border-blue-500 bg-blue-50", purple: "text-purple-600 border-purple-500 bg-purple-50" };
    const isSelected = selected === value;
    return (<label className={`flex flex-col items-center justify-center p-3 border rounded-xl cursor-pointer transition text-center h-24 relative ${isSelected ? `ring-1 ${colors[color]}` : 'border-slate-200 hover:bg-slate-50'}`}><input type="radio" name="att" value={value} checked={isSelected} onChange={(e) => onSelect(e.target.value)} className="hidden"/><span className={`font-bold text-sm ${isSelected ? '' : 'text-slate-700'}`}>{label}</span><span className="text-[10px] text-slate-400">{sub}</span>{left !== undefined && (<span className={`absolute bottom-2 text-[10px] font-extrabold px-2 py-0.5 rounded-full ${left > 0 ? 'bg-slate-100 text-slate-600' : 'bg-red-100 text-red-600'}`}>{left} Left</span>)}</label>);
};