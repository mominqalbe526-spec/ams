import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { 
    Plus, Search, User, Edit, DollarSign, Users, Wallet, 
    TrendingUp, TrendingDown, X, Phone, Mail, MapPin, 
    Calendar, Briefcase, CreditCard, Trash2, ShieldCheck, 
    Clock, Building2, ChevronRight, Download
} from 'lucide-react';
import AddEmployeeModal from './AddEmployeeModal';

export default function EmployeeTable() {
  const [employees, setEmployees] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  
  // Modals State
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [editingEmp, setEditingEmp] = useState(null);
  
  // Profile Viewer State
  const [selectedEmp, setSelectedEmp] = useState(null);
  
  // Loan Modal State
  const [loanModalOpen, setLoanModalOpen] = useState(false);
  const [loanEmp, setLoanEmp] = useState(null);
  const [loanForm, setLoanForm] = useState({ amount: '', installment: '' });

  // Stats
  const [stats, setStats] = useState({ totalStaff: 0, salaryLiability: 0, totalLoanGiven: 0, totalLoanRecovered: 0 });

  useEffect(() => { fetchEmployees(); }, []);

  const fetchEmployees = async () => {
    try {
      const res = await axios.get('http://localhost:8000/employees/');
      setEmployees(res.data);
      calculateStats(res.data);
    } catch (err) { console.error(err); }
  };

  const calculateStats = (data) => {
    let salarySum = 0, loanGiven = 0, loanRecov = 0;
    data.forEach(emp => {
        salarySum += emp.basic_salary || 0;
        if (emp.loans) emp.loans.forEach(l => { loanGiven += l.total_amount; loanRecov += l.paid_amount; });
    });
    setStats({ totalStaff: data.length, salaryLiability: salarySum, totalLoanGiven: loanGiven, totalLoanRecovered: loanRecov });
  };

  // --- ACTIONS ---
  const handleEditFromProfile = (emp) => {
      setSelectedEmp(null); // Close Profile First
      setEditingEmp(emp);   // Set Data
      setIsAddModalOpen(true); // Open Edit Modal
  };

  const handleTerminate = async (empId) => {
      if(!window.confirm("CRITICAL ACTION: Are you sure you want to fire/terminate this employee?")) return;
      try {
          await axios.delete(`http://localhost:8000/employees/${empId}?reason=Administrative_Action`);
          alert("Employee Terminated Successfully");
          setSelectedEmp(null); 
          fetchEmployees();
      } catch(err) { alert("Error terminating"); }
  };

  const submitLoan = async () => {
      if(!loanForm.amount || !loanForm.installment) return alert("Fill all fields");
      try {
          await axios.post('http://localhost:8000/loans/apply', {
              employee_id: loanEmp.id,
              total_amount: parseFloat(loanForm.amount),
              monthly_installment: parseFloat(loanForm.installment)
          });
          alert("Loan Approved & Disbursed!");
          setLoanModalOpen(false);
          setLoanForm({ amount: '', installment: '' });
          fetchEmployees();
      } catch(err) { alert(err.response?.data?.detail); }
  };

  const filtered = employees.filter(emp => emp.name.toLowerCase().includes(searchTerm.toLowerCase()));

  return (
    <div className="flex-1 p-6 md:p-8 h-screen overflow-y-auto bg-slate-50 relative font-sans">
      
      {/* Edit/Add Modal */}
      <AddEmployeeModal isOpen={isAddModalOpen} onClose={() => setIsAddModalOpen(false)} onRefresh={fetchEmployees} employeeToEdit={editingEmp} />

      {/* --- 1. LOAN POPUP (Clean Professional) --- */}
      {loanModalOpen && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-[60] flex items-center justify-center p-4">
            <div className="bg-white w-full max-w-md rounded-2xl shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200">
                <div className="bg-gradient-to-r from-green-600 to-emerald-600 p-5 text-white flex justify-between items-center">
                    <h3 className="text-lg font-bold flex items-center gap-2"><Wallet className="text-white/80"/> Loan Disbursement</h3>
                    <button onClick={() => setLoanModalOpen(false)} className="hover:bg-white/20 p-1 rounded-full"><X size={20}/></button>
                </div>
                <div className="p-6 space-y-5">
                    <div className="flex items-center gap-3 bg-green-50 p-3 rounded-lg border border-green-100">
                        <User className="text-green-600"/>
                        <div>
                            <p className="text-xs text-green-600 font-bold uppercase">Applicant</p>
                            <p className="font-bold text-slate-800 text-lg">{loanEmp?.name}</p>
                        </div>
                    </div>
                    <div>
                        <label className="text-xs font-bold text-slate-500 uppercase ml-1">Loan Amount</label>
                        <div className="relative mt-1">
                            <span className="absolute left-3 top-3 text-slate-400">PKR</span>
                            <input type="number" className="w-full pl-12 border border-slate-300 rounded-xl p-3 outline-none focus:ring-2 focus:ring-green-500 font-bold text-lg" placeholder="50000" value={loanForm.amount} onChange={e => setLoanForm({...loanForm, amount: e.target.value})} />
                        </div>
                    </div>
                    <div>
                        <label className="text-xs font-bold text-slate-500 uppercase ml-1">Monthly Installment</label>
                        <div className="relative mt-1">
                            <span className="absolute left-3 top-3 text-slate-400">PKR</span>
                            <input type="number" className="w-full pl-12 border border-slate-300 rounded-xl p-3 outline-none focus:ring-2 focus:ring-green-500 font-bold text-lg" placeholder="5000" value={loanForm.installment} onChange={e => setLoanForm({...loanForm, installment: e.target.value})} />
                        </div>
                    </div>
                    <button onClick={submitLoan} className="w-full bg-slate-900 hover:bg-black text-white font-bold py-3.5 rounded-xl shadow-lg transition transform active:scale-95">Confirm & Issue</button>
                </div>
            </div>
        </div>
      )}

      {/* --- 2. PREMIUM EMPLOYEE PROFILE MODAL (FIXED LAYOUT) --- */}
      {selectedEmp && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-slate-900/70 backdrop-blur-md">
            {/* Main Card Container */}
            <div className="bg-white w-full max-w-5xl rounded-3xl shadow-2xl overflow-hidden animate-in slide-in-from-bottom-5 duration-300 relative flex flex-col max-h-[90vh]">
                
                {/* Floating Close Button (Always visible) */}
                <button 
                    onClick={() => setSelectedEmp(null)} 
                    className="absolute top-4 right-4 z-50 bg-black/20 hover:bg-black/40 text-white p-2 rounded-full backdrop-blur-md transition shadow-lg"
                >
                    <X size={24}/>
                </button>

                {/* SCROLLABLE CONTENT AREA (Banner + Info) */}
                <div className="overflow-y-auto flex-1 bg-slate-50">
                    
                    {/* Banner Image */}
                    <div className="h-32 bg-gradient-to-r from-blue-900 via-blue-800 to-indigo-900 w-full relative">
                        <div className="absolute inset-0 bg-white/5 pattern-grid-lg"></div> {/* Pattern effect */}
                    </div>

                    <div className="px-8 pb-10">
                        {/* Profile Header (Overlapping Banner) */}
                        <div className="flex flex-col md:flex-row gap-6 items-end -mt-12 mb-8 relative z-10">
                            
                            {/* Profile Picture */}
                            <div className="w-32 h-32 rounded-full bg-white p-1.5 shadow-2xl border-4 border-white">
                                <div className="w-full h-full rounded-full overflow-hidden bg-slate-200">
                                    {selectedEmp.image_url ? (
                                        <img src={`http://localhost:8000/${selectedEmp.image_url}`} className="w-full h-full object-cover"/>
                                    ) : (
                                        <div className="w-full h-full flex items-center justify-center bg-slate-100 text-slate-300">
                                            <User size={48}/>
                                        </div>
                                    )}
                                </div>
                            </div>

                            {/* Name & Details */}
                            <div className="flex-1 mb-2 pt-2 text-center md:text-left">
                                <h2 className="text-3xl font-extrabold text-slate-800 tracking-tight">{selectedEmp.name}</h2>
                                <div className="flex items-center justify-center md:justify-start gap-3 mt-1 text-slate-500 font-medium">
                                    <span className="flex items-center gap-1 bg-blue-50 text-blue-700 px-2 py-0.5 rounded text-xs uppercase font-bold tracking-wide border border-blue-100">
                                        {selectedEmp.designation}
                                    </span>
                                    <span className="text-sm">Token #{selectedEmp.token_no}</span>
                                </div>
                            </div>

                            {/* Buttons */}
                            <div className="flex gap-3 mb-2 w-full md:w-auto justify-center">
                                <button onClick={() => handleEditFromProfile(selectedEmp)} className="px-5 py-2.5 bg-slate-900 text-white font-bold rounded-xl hover:bg-slate-700 shadow-lg flex items-center gap-2 transition active:scale-95 text-sm">
                                    <Edit size={16}/> Edit
                                </button>
                                <button onClick={() => handleTerminate(selectedEmp.id)} className="px-5 py-2.5 bg-white border border-red-200 text-red-600 font-bold rounded-xl hover:bg-red-50 shadow-sm flex items-center gap-2 transition active:scale-95 text-sm">
                                    <Trash2 size={16}/> Fire
                                </button>
                            </div>
                        </div>

                        {/* Info Grid */}
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                            
                            {/* Card 1: Personal Bio */}
                            <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200">
                                <h3 className="text-xs font-bold text-blue-600 uppercase tracking-wider mb-4 flex items-center gap-2"><User size={16}/> Personal Information</h3>
                                <div className="space-y-4">
                                    <InfoRow label="Father Name" value={selectedEmp.father_name} />
                                    <InfoRow label="CNIC ID" value={selectedEmp.cnic} copy />
                                    <InfoRow label="Gender" value={selectedEmp.gender} />
                                    <InfoRow label="Family Status" value={`${selectedEmp.marital_status} (${selectedEmp.kids_count} Children)`} />
                                    <InfoRow label="Date of Birth" value={selectedEmp.date_of_birth} />
                                </div>
                            </div>

                            {/* Card 2: Contact & Official */}
                            <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200">
                                <h3 className="text-xs font-bold text-orange-600 uppercase tracking-wider mb-4 flex items-center gap-2"><Building2 size={16}/> Official Record</h3>
                                <div className="space-y-4">
                                    <InfoRow label="Joining Date" value={selectedEmp.joining_date} />
                                    <InfoRow label="Mobile Number" value={selectedEmp.mobile_no} />
                                    <InfoRow label="Email" value={selectedEmp.email || 'N/A'} />
                                    <InfoRow label="Address" value={selectedEmp.address} truncate />
                                    <div className="pt-2">
                                        <div className="bg-orange-50 rounded-lg p-3 border border-orange-100 flex items-center justify-between">
                                            <div>
                                                <p className="text-[10px] text-orange-400 font-bold uppercase">Service Expiry</p>
                                                <p className="font-bold text-orange-800 text-sm">{selectedEmp.contract_end_date}</p>
                                            </div>
                                            <Clock className="text-orange-300" size={20}/>
                                        </div>
                                    </div>
                                </div>
                            </div>

                            {/* Card 3: Financials */}
                            <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200 relative overflow-hidden">
                                <div className="absolute top-0 right-0 w-16 h-16 bg-green-50 rounded-bl-full -mr-4 -mt-4"></div>
                                <h3 className="text-xs font-bold text-green-600 uppercase tracking-wider mb-4 flex items-center gap-2 relative z-10"><Wallet size={16}/> Financial Overview</h3>
                                <div className="space-y-4 relative z-10">
                                    <div>
                                        <p className="text-xs text-slate-400 font-bold uppercase">Basic Salary</p>
                                        <p className="text-3xl font-extrabold text-slate-800">Rs. {selectedEmp.basic_salary?.toLocaleString()}</p>
                                    </div>
                                    <div className="h-px bg-slate-100 my-2"></div>
                                    <InfoRow label="Bank Name" value={selectedEmp.bank_name || "Cash"} />
                                    <InfoRow label="Account Number" value={selectedEmp.bank_account || "-"} />
                                    <InfoRow label="EOBI / SS No" value={`${selectedEmp.eobi_no || '-'} / ${selectedEmp.ss_no || '-'}`} />
                                </div>
                            </div>

                        </div>

                        {/* Loan History Section */}
                        <div className="mt-8">
                            <h3 className="text-lg font-bold text-slate-800 mb-4 flex items-center gap-2">
                                <CreditCard className="text-blue-600"/> Financial History & Loans
                            </h3>
                            {selectedEmp.loans && selectedEmp.loans.length > 0 ? (
                                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                                    {selectedEmp.loans.map(loan => (
                                        <div key={loan.id} className={`p-5 rounded-2xl border transition hover:shadow-md ${loan.is_active ? 'bg-white border-blue-200 ring-1 ring-blue-100' : 'bg-slate-50 border-slate-200 opacity-60'}`}>
                                            <div className="flex justify-between items-start mb-2">
                                                <div>
                                                    <p className="text-xs text-slate-400 font-bold uppercase">Loan Amount</p>
                                                    <p className="font-bold text-slate-800 text-lg">{loan.total_amount.toLocaleString()}</p>
                                                </div>
                                                <span className={`text-[10px] font-bold px-2 py-1 rounded-full ${loan.is_active ? 'bg-blue-100 text-blue-700' : 'bg-slate-200 text-slate-500'}`}>
                                                    {loan.is_active ? 'ACTIVE' : 'CLOSED'}
                                                </span>
                                            </div>
                                            <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden mb-2">
                                                <div className="bg-blue-600 h-full transition-all duration-500" style={{width: `${(loan.paid_amount / loan.total_amount) * 100}%`}}></div>
                                            </div>
                                            <div className="flex justify-between text-xs font-medium text-slate-500">
                                                <span>Paid: {loan.paid_amount.toLocaleString()}</span>
                                                <span className="text-red-500">Bal: {loan.remaining_amount.toLocaleString()}</span>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            ) : (
                                <div className="bg-slate-50 border-2 border-dashed border-slate-200 rounded-xl p-8 text-center">
                                    <p className="text-slate-400 font-medium">No active or past loans found for this employee.</p>
                                </div>
                            )}
                        </div>

                    </div>
                </div>
            </div>
        </div>
      )}

      {/* --- DASHBOARD HEADER --- */}
      <div className="flex flex-col md:flex-row justify-between items-end mb-8 gap-4">
        <div>
          <h2 className="text-3xl font-extrabold text-slate-800 tracking-tight">HR Dashboard</h2>
          <p className="text-slate-500 font-medium">Manage Staff, Payroll & Financials</p>
        </div>
        <button onClick={() => { setEditingEmp(null); setIsAddModalOpen(true); }} className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-3 rounded-xl shadow-lg shadow-blue-200 flex items-center gap-2 font-bold transition transform active:scale-95">
          <Plus size={20} /> New Hire
        </button>
      </div>

      {/* --- STATS CARDS --- */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <StatCard icon={<Users/>} label="Total Workforce" value={stats.totalStaff} color="blue" />
        <StatCard icon={<Wallet/>} label="Salary Liability" value={stats.salaryLiability.toLocaleString()} color="green" prefix="Rs." />
        <StatCard icon={<TrendingUp/>} label="Loans Disbursed" value={stats.totalLoanGiven.toLocaleString()} color="orange" prefix="Rs." />
        <StatCard icon={<TrendingDown/>} label="Loans Recovered" value={stats.totalLoanRecovered.toLocaleString()} color="purple" prefix="Rs." />
      </div>

      {/* --- MAIN TABLE --- */}
      <div className="bg-white rounded-2xl shadow-xl shadow-slate-200/50 border border-slate-100 overflow-hidden">
        <div className="p-5 border-b border-slate-100 flex items-center gap-3 bg-slate-50/50">
            <Search size={20} className="text-slate-400"/>
            <input type="text" placeholder="Search by name, token ID or designation..." className="bg-transparent outline-none text-sm w-full font-medium text-slate-700" onChange={(e) => setSearchTerm(e.target.value)} />
        </div>
        <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
            <thead>
                <tr className="bg-slate-50 text-slate-500 text-xs uppercase tracking-wider font-bold">
                <th className="p-5 border-b">Employee Profile</th>
                <th className="p-5 border-b">Designation</th>
                <th className="p-5 border-b">Salary</th>
                <th className="p-5 border-b text-center">Active Loan</th>
                <th className="p-5 border-b text-center">Quick Actions</th>
                </tr>
            </thead>
            <tbody className="text-sm text-slate-700 divide-y divide-slate-100">
                {filtered.map(emp => {
                    const activeLoan = emp.loans?.find(l => l.is_active);
                    return (
                    <tr key={emp.id} onClick={() => setSelectedEmp(emp)} className="hover:bg-blue-50/50 transition cursor-pointer group">
                        <td className="p-5">
                            <div className="flex items-center gap-4">
                                <div className="w-12 h-12 rounded-full overflow-hidden bg-slate-200 border border-slate-300 shadow-sm relative">
                                    {emp.image_url ? <img src={`http://localhost:8000/${emp.image_url}`} className="w-full h-full object-cover"/> : <User className="w-full h-full p-3 text-slate-400"/>}
                                </div>
                                <div>
                                    <p className="font-bold text-slate-800 text-base">{emp.name}</p>
                                    <span className="text-[10px] font-bold bg-slate-100 border border-slate-200 text-slate-500 px-2 py-0.5 rounded-md">#{emp.token_no}</span>
                                </div>
                            </div>
                        </td>
                        <td className="p-5">
                            <span className="font-bold text-blue-900 bg-blue-50 px-2 py-1 rounded-lg text-xs">{emp.designation}</span>
                            <p className="text-xs text-slate-400 mt-1">{emp.mobile_no || 'No Contact'}</p>
                        </td>
                        <td className="p-5 font-bold text-slate-700">Rs. {emp.basic_salary.toLocaleString()}</td>
                        <td className="p-5 text-center">
                            {activeLoan ? (
                                <div className="inline-block bg-orange-50 border border-orange-100 px-3 py-1 rounded-lg">
                                    <p className="text-xs text-orange-600 font-bold">Bal: {activeLoan.remaining_amount.toLocaleString()}</p>
                                </div>
                            ) : <span className="text-slate-300 text-xs">-</span>}
                        </td>
                        <td className="p-5 text-center" onClick={(e) => e.stopPropagation()}>
                            <button onClick={() => { setLoanEmp(emp); setLoanModalOpen(true); }} className="p-2 text-slate-400 hover:text-green-600 hover:bg-green-50 rounded-lg transition" title="Give Loan">
                                <DollarSign size={20} />
                            </button>
                            <button onClick={() => handleEditFromProfile(emp)} className="p-2 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition" title="Edit">
                                <Edit size={20} />
                            </button>
                        </td>
                    </tr>
                )})}
            </tbody>
            </table>
        </div>
      </div>
    </div>
  );
}

// --- HELPER COMPONENTS ---
const InfoRow = ({ label, value, truncate, copy }) => (
    <div className="flex justify-between items-center py-1 border-b border-slate-50 last:border-0">
        <span className="text-xs font-bold text-slate-400 uppercase">{label}</span>
        <span className={`font-medium text-slate-700 text-sm ${truncate ? 'truncate max-w-[150px]' : ''} ${copy ? 'font-mono' : ''}`}>
            {value || 'N/A'}
        </span>
    </div>
);

const StatCard = ({ icon, label, value, color, prefix }) => {
    const colors = {
        blue: 'bg-blue-50 text-blue-600', green: 'bg-green-50 text-green-600',
        orange: 'bg-orange-50 text-orange-600', purple: 'bg-purple-50 text-purple-600'
    };
    return (
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 flex items-center gap-4 hover:shadow-md transition">
            <div className={`p-4 rounded-xl ${colors[color]}`}>{icon}</div>
            <div>
                <p className="text-slate-400 text-[10px] font-bold uppercase tracking-widest">{label}</p>
                <p className="text-2xl font-extrabold text-slate-800">{prefix} {value}</p>
            </div>
        </div>
    );
};