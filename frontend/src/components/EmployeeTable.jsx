import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { 
    Plus, Search, User, Edit, DollarSign, Users, Wallet, 
    TrendingUp, TrendingDown, X, Phone, Mail, MapPin, 
    Calendar, Briefcase, CreditCard, Trash2, ShieldCheck, 
    Clock, Building2, ChevronRight, Download, Printer 
} from 'lucide-react';
import AddEmployeeModal from './AddEmployeeModal';
import toast from 'react-hot-toast'; // 🔥 IMPORT TOAST

export default function EmployeeTable() {
  const [employees, setEmployees] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  
  // Modals State
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [editingEmp, setEditingEmp] = useState(null);
  
  // Profile Viewer State
  const [selectedEmp, setSelectedEmp] = useState(null);
  
  // Loan Modal State (New vs Edit)
  const [loanModalOpen, setLoanModalOpen] = useState(false);
  const [isEditingLoan, setIsEditingLoan] = useState(false);
  const [loanEmp, setLoanEmp] = useState(null);
  const [currentLoanId, setCurrentLoanId] = useState(null); 
  const [loanForm, setLoanForm] = useState({ amount: '', installment: '' });

  // Stats
  const [stats, setStats] = useState({ totalStaff: 0, salaryLiability: 0, totalLoanGiven: 0, totalLoanRecovered: 0 });

  useEffect(() => { fetchEmployees(); }, []);

  const fetchEmployees = async () => {
    try {
      const res = await axios.get('http://localhost:8000/employees/');
      setEmployees(res.data);
      calculateStats(res.data);
      
      if(selectedEmp) {
          const updatedEmp = res.data.find(e => e.id === selectedEmp.id);
          if(updatedEmp) setSelectedEmp(updatedEmp);
      }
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
      setSelectedEmp(null); 
      setEditingEmp(emp);   
      setIsAddModalOpen(true); 
  };

  // 🔥 TERMINATE WITH TOAST CONFIRMATION
  const handleTerminate = (empId) => {
      toast((t) => (
          <div className="flex flex-col gap-2">
              <p className="font-bold text-slate-800 text-sm">⚠️ CRITICAL: Fire this employee?</p>
              <div className="flex gap-2 justify-end">
                  <button onClick={() => toast.dismiss(t.id)} className="px-3 py-1 bg-slate-100 rounded text-xs font-bold text-slate-500">Cancel</button>
                  <button onClick={async () => {
                      toast.dismiss(t.id);
                      try {
                          await axios.delete(`http://localhost:8000/employees/${empId}?reason=Administrative_Action`);
                          toast.success("Employee Terminated Successfully"); // 🔥 TOAST
                          setSelectedEmp(null); 
                          fetchEmployees();
                      } catch(err) { toast.error("Error terminating employee"); }
                  }} className="px-3 py-1 bg-red-600 text-white rounded text-xs font-bold">Confirm Fire</button>
              </div>
          </div>
      ), { duration: 6000, icon: '🔥' });
  };

  const openEditLoanModal = (loan) => {
      setIsEditingLoan(true);
      setCurrentLoanId(loan.id);
      setLoanForm({ amount: loan.total_amount, installment: loan.monthly_installment });
      setLoanModalOpen(true);
  };

  const openNewLoanModal = (emp) => {
      setIsEditingLoan(false);
      setLoanEmp(emp);
      setLoanForm({ amount: '', installment: '' });
      setLoanModalOpen(true);
  };

  const submitLoan = async () => {
      if(!loanForm.amount || !loanForm.installment) return toast.error("Fill all fields"); // 🔥 TOAST
      try {
          if(isEditingLoan) {
              const formData = new FormData();
              formData.append('total_amount', parseFloat(loanForm.amount));
              formData.append('monthly_installment', parseFloat(loanForm.installment));
              
              await axios.put(`http://localhost:8000/loans/update/${currentLoanId}`, formData);
              toast.success("Loan Updated Successfully!"); // 🔥 TOAST
          } else {
              await axios.post('http://localhost:8000/loans/apply', {
                  employee_id: loanEmp.id,
                  total_amount: parseFloat(loanForm.amount),
                  monthly_installment: parseFloat(loanForm.installment)
              });
              toast.success("Loan Approved & Disbursed!"); // 🔥 TOAST
          }
          setLoanModalOpen(false);
          setLoanForm({ amount: '', installment: '' });
          fetchEmployees();
      } catch(err) { toast.error(err.response?.data?.detail || "Error processing loan"); } // 🔥 TOAST
  };

  // 🔥 PRINT PROFILE FUNCTION
  const handlePrintProfile = () => {
      const printWindow = window.open('', '_blank');
      const emp = selectedEmp;
      const imageUrl = emp.image_url ? `http://localhost:8000/${emp.image_url}` : 'https://via.placeholder.com/150';

      printWindow.document.write(`
        <html>
          <head>
            <title>Employee Profile - ${emp.name}</title>
            <style>
              body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; padding: 40px; color: #333; }
              .header { text-align: center; border-bottom: 2px solid #000; padding-bottom: 20px; margin-bottom: 30px; }
              .header h1 { margin: 0; text-transform: uppercase; letter-spacing: 2px; }
              .header p { margin: 5px 0 0; color: #666; font-size: 14px; }
              
              .profile-header { display: flex; gap: 30px; align-items: center; margin-bottom: 40px; }
              .photo { width: 120px; height: 120px; border-radius: 10px; border: 1px solid #ddd; object-fit: cover; }
              .main-info h2 { margin: 0; font-size: 28px; text-transform: uppercase; }
              .designation { background: #eee; padding: 5px 10px; border-radius: 4px; font-weight: bold; font-size: 14px; display: inline-block; margin-top: 5px; }
              
              .section { margin-bottom: 30px; }
              .section-title { font-size: 16px; font-weight: bold; text-transform: uppercase; border-bottom: 1px solid #ddd; padding-bottom: 5px; margin-bottom: 15px; color: #444; }
              
              .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 15px; }
              .row { display: flex; flex-direction: column; }
              .label { font-size: 11px; color: #888; font-weight: bold; text-transform: uppercase; }
              .value { font-size: 14px; font-weight: 500; border-bottom: 1px dotted #ccc; padding-bottom: 2px; }

              .footer { margin-top: 50px; display: flex; justify-content: space-between; text-align: center; }
              .sign-line { width: 200px; border-top: 1px solid #000; margin-bottom: 5px; }
              .sign-label { font-size: 12px; font-weight: bold; }

              @media print {
                @page { margin: 0.5cm; }
                body { padding: 20px; }
              }
            </style>
          </head>
          <body>
            <div class="header">
              <h1>AMS Abdul Majeed & Sons</h1>
              <p>OFFICIAL EMPLOYEE RECORD</p>
            </div>

            <div class="profile-header">
              <img src="${imageUrl}" class="photo" />
              <div class="main-info">
                <h2>${emp.name}</h2>
                <div class="designation">${emp.designation}</div>
                <div style="margin-top: 5px; font-size: 14px; color: #555;">Token ID: <strong>#${emp.token_no}</strong></div>
              </div>
            </div>

            <div class="section">
              <div class="section-title">Personal Details</div>
              <div class="grid">
                <div class="row"><span class="label">Father Name</span><span class="value">${emp.father_name || '-'}</span></div>
                <div class="row"><span class="label">CNIC Number</span><span class="value">${emp.cnic}</span></div>
                <div class="row"><span class="label">Gender</span><span class="value">${emp.gender}</span></div>
                <div class="row"><span class="label">Marital Status</span><span class="value">${emp.marital_status} (${emp.kids_count} Children)</span></div>
                <div class="row"><span class="label">Date of Birth</span><span class="value">${emp.date_of_birth || '-'}</span></div>
                <div class="row"><span class="label">Contact No</span><span class="value">${emp.mobile_no || '-'}</span></div>
                <div class="row" style="grid-column: span 2;"><span class="label">Address</span><span class="value">${emp.address || '-'}</span></div>
              </div>
            </div>

            <div class="section">
              <div class="section-title">Job & Financials</div>
              <div class="grid">
                <div class="row"><span class="label">Date of Joining</span><span class="value">${emp.joining_date || '-'}</span></div>
                <div class="row"><span class="label">Contract Expiry</span><span class="value">${emp.contract_end_date || '-'}</span></div>
                <div class="row"><span class="label">EOBI Number</span><span class="value">${emp.eobi_no || '-'}</span></div>
                <div class="row"><span class="label">Social Security</span><span class="value">${emp.ss_no || '-'}</span></div>
                <div class="row"><span class="label">Basic Salary</span><span class="value">PKR ${emp.basic_salary?.toLocaleString()}</span></div>
                <div class="row"><span class="label">Bank Account</span><span class="value">${emp.bank_name} - ${emp.bank_account || 'Cash'}</span></div>
              </div>
            </div>

            <div class="footer">
              <div>
                <div class="sign-line"></div>
                <div class="sign-label">Employee Signature</div>
              </div>
              <div>
                <div class="sign-line"></div>
                <div class="sign-label">HR / Admin Signature</div>
              </div>
            </div>
            
            <script>
                window.onload = function() { window.print(); window.close(); }
            </script>
          </body>
        </html>
      `);
      printWindow.document.close();
  };

  const filtered = employees.filter(emp => emp.name.toLowerCase().includes(searchTerm.toLowerCase()));

  return (
    <div className="flex-1 p-6 md:p-8 h-screen overflow-y-auto bg-slate-50 relative font-sans">
      
      {/* Edit/Add Modal */}
      <AddEmployeeModal isOpen={isAddModalOpen} onClose={() => setIsAddModalOpen(false)} onRefresh={fetchEmployees} employeeToEdit={editingEmp} />

      {/* --- 1. LOAN POPUP --- */}
      {loanModalOpen && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-[60] flex items-center justify-center p-4">
            <div className="bg-white w-full max-w-md rounded-2xl shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200">
                <div className={`bg-gradient-to-r ${isEditingLoan ? 'from-blue-600 to-indigo-600' : 'from-green-600 to-emerald-600'} p-5 text-white flex justify-between items-center`}>
                    <h3 className="text-lg font-bold flex items-center gap-2"><Wallet className="text-white/80"/> {isEditingLoan ? 'Update Loan Terms' : 'Loan Disbursement'}</h3>
                    <button onClick={() => setLoanModalOpen(false)} className="hover:bg-white/20 p-1 rounded-full"><X size={20}/></button>
                </div>
                <div className="p-6 space-y-5">
                    {!isEditingLoan && (
                        <div className="flex items-center gap-3 bg-green-50 p-3 rounded-lg border border-green-100">
                            <User className="text-green-600"/>
                            <div>
                                <p className="text-xs text-green-600 font-bold uppercase">Applicant</p>
                                <p className="font-bold text-slate-800 text-lg">{loanEmp?.name}</p>
                            </div>
                        </div>
                    )}
                    
                    {isEditingLoan && (
                        <div className="bg-blue-50 p-3 rounded-lg border border-blue-100 text-xs text-blue-700 font-medium">
                            <p>Editing Loan ID: #{currentLoanId}</p>
                            <p>Note: Remaining balance will be auto-calculated.</p>
                        </div>
                    )}

                    <div>
                        <label className="text-xs font-bold text-slate-500 uppercase ml-1">Total Loan Amount</label>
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
                    <button onClick={submitLoan} className={`w-full text-white font-bold py-3.5 rounded-xl shadow-lg transition transform active:scale-95 ${isEditingLoan ? 'bg-blue-600 hover:bg-blue-700' : 'bg-slate-900 hover:bg-black'}`}>
                        {isEditingLoan ? 'Update Loan' : 'Confirm & Issue'}
                    </button>
                </div>
            </div>
        </div>
      )}

      {/* --- 2. PREMIUM EMPLOYEE PROFILE MODAL --- */}
      {selectedEmp && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-slate-900/70 backdrop-blur-md">
            {/* Main Card Container */}
            <div className="bg-white w-full max-w-5xl rounded-3xl shadow-2xl overflow-hidden animate-in slide-in-from-bottom-5 duration-300 relative flex flex-col max-h-[90vh]">
                
                {/* Floating Close Button */}
                <button 
                    onClick={() => setSelectedEmp(null)} 
                    className="absolute top-4 right-4 z-50 bg-black/20 hover:bg-black/40 text-white p-2 rounded-full backdrop-blur-md transition shadow-lg"
                >
                    <X size={24}/>
                </button>

                {/* SCROLLABLE CONTENT AREA */}
                <div className="overflow-y-auto flex-1 bg-slate-50">
                    
                    {/* Banner */}
                    <div className="h-32 bg-gradient-to-r from-blue-900 via-blue-800 to-indigo-900 w-full relative">
                        <div className="absolute inset-0 bg-white/5 pattern-grid-lg"></div>
                    </div>

                    <div className="px-8 pb-10">
                        {/* Profile Header */}
                        <div className="flex flex-col md:flex-row gap-6 items-end -mt-12 mb-8 relative z-10">
                            
                            {/* Photo */}
                            <div className="w-32 h-32 rounded-full bg-white p-1.5 shadow-2xl border-4 border-white">
                                <div className="w-full h-full rounded-full overflow-hidden bg-slate-200">
                                    {selectedEmp.image_url ? (
                                        <img src={`http://localhost:8000/${selectedEmp.image_url}`} className="w-full h-full object-cover"/>
                                    ) : (
                                        <div className="w-full h-full flex items-center justify-center bg-slate-100 text-slate-300">
                                            <span className="text-3xl font-bold">{selectedEmp.name.charAt(0)}</span>
                                        </div>
                                    )}
                                </div>
                            </div>

                            {/* Details */}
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
                                {/* 🔥 NEW: PRINT BUTTON */}
                                <button onClick={handlePrintProfile} className="px-5 py-2.5 bg-white border border-slate-300 text-slate-700 font-bold rounded-xl hover:bg-slate-50 shadow-sm flex items-center gap-2 transition active:scale-95 text-sm">
                                    <Printer size={16}/> Print Profile
                                </button>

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
                            
                            {/* Card 1 */}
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

                            {/* Card 2 */}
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

                            {/* Card 3 */}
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
                                    
                                    {selectedEmp.eobi_amount > 0 && (
                                        <div className="bg-green-50 text-green-700 px-2 py-1 rounded text-xs font-bold mt-2 inline-block border border-green-100">
                                            EOBI Deduction: Rs. {selectedEmp.eobi_amount}
                                        </div>
                                    )}
                                </div>
                            </div>

                        </div>

                        {/* Loan History */}
                        <div className="mt-8">
                            <h3 className="text-lg font-bold text-slate-800 mb-4 flex items-center gap-2">
                                <CreditCard className="text-blue-600"/> Financial History & Loans
                            </h3>
                            {selectedEmp.loans && selectedEmp.loans.length > 0 ? (
                                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                                    {selectedEmp.loans.map(loan => (
                                        <div key={loan.id} className={`p-5 rounded-2xl border transition hover:shadow-md relative group ${loan.is_active ? 'bg-white border-blue-200 ring-1 ring-blue-100' : 'bg-slate-50 border-slate-200 opacity-60'}`}>
                                            
                                            {/* Edit Loan Button */}
                                            {loan.is_active && (
                                                <button 
                                                    onClick={() => openEditLoanModal(loan)} 
                                                    className="absolute top-3 right-3 p-1.5 bg-blue-100 text-blue-600 rounded-lg opacity-0 group-hover:opacity-100 transition hover:bg-blue-200"
                                                    title="Edit Loan Details"
                                                >
                                                    <Edit size={14}/>
                                                </button>
                                            )}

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
                                            <div className="mt-2 text-[10px] text-slate-400 font-mono text-center bg-slate-50 py-1 rounded border border-slate-100">
                                                Installment: {loan.monthly_installment.toLocaleString()} / month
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

      {/* --- MAIN TABLE (Modern Card Layout) --- */}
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
                    <tr key={emp.id} onClick={() => setSelectedEmp(emp)} className="hover:bg-blue-50/50 transition cursor-pointer group hover:shadow-sm">
                        <td className="p-5">
                            <div className="flex items-center gap-4">
                                <div className="w-12 h-12 rounded-full overflow-hidden bg-white border-2 border-slate-100 shadow-sm relative flex items-center justify-center text-slate-400 font-bold text-lg">
                                    {emp.image_url ? <img src={`http://localhost:8000/${emp.image_url}`} className="w-full h-full object-cover"/> : emp.name.charAt(0)}
                                </div>
                                <div>
                                    <p className="font-bold text-slate-800 text-base group-hover:text-blue-700 transition">{emp.name}</p>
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
                            <div className="flex justify-center gap-2">
                                <button onClick={() => openNewLoanModal(emp)} className="p-2 bg-green-50 text-green-600 hover:bg-green-100 rounded-lg transition" title="Give Loan">
                                    <DollarSign size={18} />
                                </button>
                                <button onClick={() => handleEditFromProfile(emp)} className="p-2 bg-blue-50 text-blue-600 hover:bg-blue-100 rounded-lg transition" title="Edit">
                                    <Edit size={18} />
                                </button>
                            </div>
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
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 flex items-center gap-4 hover:shadow-md transition cursor-default">
            <div className={`p-4 rounded-xl ${colors[color]}`}>{icon}</div>
            <div>
                <p className="text-slate-400 text-[10px] font-bold uppercase tracking-widest">{label}</p>
                <p className="text-2xl font-extrabold text-slate-800">{prefix} {value}</p>
            </div>
        </div>
    );
};