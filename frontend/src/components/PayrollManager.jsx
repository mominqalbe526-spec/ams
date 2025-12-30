import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { 
    DollarSign, Printer, Download, Search, Filter, 
    CheckCircle, XCircle, AlertCircle, Plus, Calculator, 
    History, X, Eye, FileText
} from 'lucide-react';

export default function PayrollManager() {
  const [employees, setEmployees] = useState([]);
  const [slips, setSlips] = useState([]);
  const [loading, setLoading] = useState(false);
  
  const dateObj = new Date();
  const [month, setMonth] = useState(dateObj.toLocaleString('default', { month: 'long' }));
  const [year, setYear] = useState(dateObj.getFullYear());

  // Wizard State
  const [showWizard, setShowWizard] = useState(false);
  const [selectedEmp, setSelectedEmp] = useState(null);
  
  // History Modal State
  const [showHistory, setShowHistory] = useState(false);
  const [historyData, setHistoryData] = useState([]);
  const [historyYear, setHistoryYear] = useState(year);

  const [salaryForm, setSalaryForm] = useState({
      bonus: 0,
      other_deductions: 0,
      status: 'Generated'
  });

  useEffect(() => { fetchData(); }, [month, year]);

  const fetchData = async () => {
    try {
        const [empRes, slipRes] = await Promise.all([
            axios.get('http://localhost:8000/employees/'),
            axios.get(`http://localhost:8000/payroll/list/${month}/${year}`)
        ]);
        setEmployees(empRes.data);
        setSlips(slipRes.data);
    } catch (err) { console.error(err); }
  };

  // --- WIZARD LOGIC (FIXED: PRE-FILL FORM) ---
  const openWizard = (emp) => {
      setSelectedEmp(emp);
      
      // CHECK IF SLIP EXISTS
      const existingSlip = slips.find(s => s.employee_id === emp.id);
      
      if (existingSlip) {
          // Fill with existing data so it doesn't reset to zero
          setSalaryForm({
              bonus: existingSlip.bonus_amount || 0,
              other_deductions: existingSlip.other_deductions || 0,
              status: existingSlip.status || 'Generated'
          });
      } else {
          // Fresh form
          setSalaryForm({ bonus: 0, other_deductions: 0, status: 'Generated' });
      }
      setShowWizard(true);
  };

  const handleGenerate = async () => {
      if(!selectedEmp) return;
      setLoading(true);
      try {
          await axios.post('http://localhost:8000/salary/calculate/', {
              employee_id: selectedEmp.id,
              month: month,
              year: year,
              bonus: parseFloat(salaryForm.bonus || 0),
              other_deductions: parseFloat(salaryForm.other_deductions || 0),
              status: salaryForm.status
          });
          alert("Salary Slip Saved Successfully!");
          setShowWizard(false);
          fetchData(); 
      } catch(err) { alert("Error generating slip"); }
      finally { setLoading(false); }
  };

  // --- HISTORY LOGIC ---
  const openHistory = async (emp) => {
      setSelectedEmp(emp);
      setShowHistory(true);
      fetchHistory(emp.id, historyYear);
  };

  const fetchHistory = async (empId, yr) => {
      try {
          const res = await axios.get(`http://localhost:8000/payroll/history/${empId}/${yr}`);
          setHistoryData(res.data);
      } catch(err) { console.error(err); }
  };

  const handleDownload = async (slipId) => {
      try {
          const res = await axios.get(`http://localhost:8000/salary/pdf/${slipId}`);
          window.open(res.data.url, '_blank');
      } catch(err) { alert("PDF Error"); }
  };

  // Stats
  const totalPayout = slips.reduce((sum, s) => sum + s.net_payable, 0);
  const paidCount = slips.filter(s => s.status === 'Paid').length;
  const pendingCount = employees.length - slips.length;

  return (
    <div className="p-6 md:p-8 bg-slate-50 min-h-screen font-sans">
      
      <div className="flex flex-col md:flex-row justify-between items-end mb-8 gap-4">
        <div><h2 className="text-3xl font-extrabold text-slate-800 tracking-tight">Payroll & Salary</h2><p className="text-slate-500 font-medium">Generate Monthly Slips & Manage Payouts</p></div>
        <div className="flex items-center gap-2 bg-white p-2 rounded-xl shadow-sm border border-slate-200">
             <select value={month} onChange={e => setMonth(e.target.value)} className="bg-transparent font-bold text-slate-700 p-2 outline-none">{['January','February','March','April','May','June','July','August','September','October','November','December'].map(m => <option key={m} value={m}>{m}</option>)}</select>
             <select value={year} onChange={e => setYear(Number(e.target.value))} className="bg-transparent font-bold text-slate-700 p-2 outline-none">{[2023, 2024, 2025, 2026].map(y => <option key={y} value={y}>{y}</option>)}</select>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <StatCard label="Total Payout Generated" value={totalPayout.toLocaleString()} prefix="Rs." color="blue" icon={<DollarSign/>}/>
          <StatCard label="Slips Paid" value={paidCount} sub={`Out of ${slips.length} generated`} color="green" icon={<CheckCircle/>}/>
          <StatCard label="Pending Generations" value={pendingCount} sub="Employees waiting" color="orange" icon={<AlertCircle/>}/>
      </div>

      <div className="bg-white rounded-2xl shadow-xl shadow-slate-200/60 border border-slate-100 overflow-hidden">
        <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
                <thead><tr className="bg-slate-900 text-white text-xs uppercase tracking-wider font-bold"><th className="p-5">Employee</th><th className="p-5">Basic Salary</th><th className="p-5">Status</th><th className="p-5">Net Payable</th><th className="p-5 text-right">Actions</th></tr></thead>
                <tbody className="text-sm text-slate-700 divide-y divide-slate-100">
                    {employees.map(emp => {
                        const slip = slips.find(s => s.employee_id === emp.id);
                        return (
                        <tr key={emp.id} className="hover:bg-blue-50/40 transition group">
                            <td className="p-5 font-bold text-slate-800 flex items-center gap-3 cursor-pointer" onClick={() => openHistory(emp)}>
                                <div className="w-8 h-8 rounded-full bg-slate-200 flex items-center justify-center text-xs font-bold">{emp.name.charAt(0)}</div>
                                <div>{emp.name}<span className="block text-[10px] text-slate-400 font-normal">{emp.designation}</span></div>
                            </td>
                            <td className="p-5 font-mono">Rs. {emp.basic_salary.toLocaleString()}</td>
                            <td className="p-5">{slip ? (<span className={`px-3 py-1 rounded-full text-[10px] font-extrabold uppercase ${slip.status === 'Paid' ? 'bg-green-100 text-green-700' : 'bg-blue-100 text-blue-700'}`}>{slip.status}</span>) : (<span className="px-3 py-1 rounded-full text-[10px] font-bold uppercase bg-slate-100 text-slate-400">Not Generated</span>)}</td>
                            <td className="p-5 font-mono font-bold text-lg">{slip ? `Rs. ${slip.net_payable.toLocaleString()}` : '-'}</td>
                            <td className="p-5 text-right">
                                {slip ? (
                                    <div className="flex justify-end gap-2">
                                        <button onClick={() => handleDownload(slip.id)} className="p-2 text-slate-500 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition" title="Download PDF"><Printer size={18}/></button>
                                        <button onClick={() => openWizard(emp)} className="p-2 text-slate-500 hover:text-orange-600 hover:bg-orange-50 rounded-lg transition" title="Edit Slip"><Calculator size={18}/></button>
                                        <button onClick={() => openHistory(emp)} className="p-2 text-slate-500 hover:text-purple-600 hover:bg-purple-50 rounded-lg transition" title="History"><History size={18}/></button>
                                    </div>
                                ) : (
                                    <button onClick={() => openWizard(emp)} className="bg-slate-900 text-white px-4 py-2 rounded-lg text-xs font-bold hover:bg-black transition shadow-md">Generate</button>
                                )}
                            </td>
                        </tr>
                    )})}
                </tbody>
            </table>
        </div>
      </div>

      {/* --- SALARY CALCULATOR WIZARD --- */}
      {showWizard && selectedEmp && (
          <div className="fixed inset-0 bg-slate-900/70 backdrop-blur-sm z-50 flex items-center justify-center p-4 animate-in zoom-in-95">
              <div className="bg-white w-full max-w-lg rounded-2xl shadow-2xl overflow-hidden">
                  <div className="bg-slate-900 p-5 text-white flex justify-between items-center">
                      <h3 className="font-bold flex items-center gap-2"><Calculator size={18}/> Salary Calculator</h3>
                      <button onClick={() => setShowWizard(false)} className="hover:bg-white/20 p-1 rounded-full"><XCircle/></button>
                  </div>
                  <div className="p-6 space-y-5">
                      <div className="flex items-center gap-4 bg-slate-50 p-4 rounded-xl border border-slate-100">
                          <div className="w-12 h-12 rounded-full bg-blue-100 flex items-center justify-center text-blue-600 font-bold text-lg">{selectedEmp.name.charAt(0)}</div>
                          <div><h4 className="font-bold text-slate-800">{selectedEmp.name}</h4><p className="text-xs text-slate-500">{selectedEmp.designation} • Basic: Rs. {selectedEmp.basic_salary.toLocaleString()}</p></div>
                      </div>
                      <div className="grid grid-cols-2 gap-4">
                          <div><label className="text-xs font-bold text-green-600 uppercase mb-1 block">Bonus</label><input type="number" className="w-full border border-slate-300 rounded-lg p-3 font-bold text-slate-700" value={salaryForm.bonus} onChange={e => setSalaryForm({...salaryForm, bonus: e.target.value})}/></div>
                          <div><label className="text-xs font-bold text-red-500 uppercase mb-1 block">Other Deductions</label><input type="number" className="w-full border border-slate-300 rounded-lg p-3 font-bold text-slate-700" value={salaryForm.other_deductions} onChange={e => setSalaryForm({...salaryForm, other_deductions: e.target.value})}/></div>
                      </div>
                      <div>
                          <label className="text-xs font-bold text-slate-400 uppercase mb-1 block">Payment Status</label>
                          <select className="w-full p-3 border border-slate-300 rounded-lg font-medium outline-none" value={salaryForm.status} onChange={e => setSalaryForm({...salaryForm, status: e.target.value})}>
                              <option value="Generated">Generated (Pending Payment)</option>
                              <option value="Paid">Paid (Disbursed)</option>
                          </select>
                      </div>
                      <div className="bg-slate-900 text-white p-4 rounded-xl flex justify-between items-center shadow-lg">
                          <div><p className="text-xs text-slate-400 font-bold uppercase">Estimated Net Pay</p></div>
                          <p className="text-2xl font-mono font-bold">Rs. {(selectedEmp.basic_salary + Number(salaryForm.bonus || 0) - Number(salaryForm.other_deductions || 0)).toLocaleString()}</p>
                      </div>
                      <button onClick={handleGenerate} disabled={loading} className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-3.5 rounded-xl transition shadow-lg flex items-center justify-center gap-2">{loading ? 'Calculating...' : <><Printer size={18}/> Save & Generate</>}</button>
                  </div>
              </div>
          </div>
      )}

      {/* --- HISTORY MODAL --- */}
      {showHistory && selectedEmp && (
          <div className="fixed inset-0 bg-slate-900/80 backdrop-blur-md z-[60] flex items-center justify-center p-4 animate-in zoom-in-95">
              <div className="bg-white w-full max-w-4xl rounded-3xl shadow-2xl overflow-hidden flex flex-col h-[80vh]">
                  <div className="bg-slate-900 text-white p-6 flex justify-between items-center shrink-0">
                      <div className="flex items-center gap-4">
                           <div className="w-12 h-12 rounded-full bg-slate-700 flex items-center justify-center font-bold text-xl">{selectedEmp.name.charAt(0)}</div>
                           <div><h2 className="text-2xl font-bold">{selectedEmp.name}</h2><p className="text-slate-400 text-sm">Salary History Record</p></div>
                      </div>
                      <div className="flex items-center gap-3">
                          <select value={historyYear} onChange={(e) => { setHistoryYear(Number(e.target.value)); fetchHistory(selectedEmp.id, Number(e.target.value)); }} className="bg-slate-800 border border-slate-700 text-white font-bold p-2 rounded-lg cursor-pointer">
                                {[2023, 2024, 2025, 2026].map(y => <option key={y} value={y}>{y}</option>)}
                          </select>
                          <button onClick={() => setShowHistory(false)} className="bg-white/10 hover:bg-white/20 p-2 rounded-full transition"><X size={24}/></button>
                      </div>
                  </div>
                  
                  <div className="flex-1 overflow-y-auto p-8 bg-slate-50">
                      <h3 className="text-sm font-bold text-slate-400 uppercase mb-4 flex items-center gap-2"><History size={16}/> Record for {historyYear}</h3>
                      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                          {['January','February','March','April','May','June','July','August','September','October','November','December'].map(m => {
                              const slip = historyData.find(s => s.month === m);
                              return (
                                  <div key={m} className={`p-5 rounded-2xl border transition ${slip ? 'bg-white border-slate-200 shadow-sm hover:shadow-md' : 'bg-slate-100 border-slate-100 opacity-60'}`}>
                                      <div className="flex justify-between items-center mb-3">
                                          <h4 className="font-bold text-slate-800">{m}</h4>
                                          {slip ? (
                                              <span className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded ${slip.status === 'Paid' ? 'bg-green-100 text-green-700' : 'bg-blue-100 text-blue-700'}`}>{slip.status}</span>
                                          ) : <span className="text-[10px] font-bold uppercase bg-slate-200 text-slate-500 px-2 py-0.5 rounded">N/A</span>}
                                      </div>
                                      {slip ? (
                                          <div>
                                              <p className="text-2xl font-mono font-bold text-slate-800">Rs. {slip.net_payable.toLocaleString()}</p>
                                              <div className="flex gap-2 mt-3">
                                                  <button onClick={() => handleDownload(slip.id)} className="flex-1 bg-slate-50 hover:bg-blue-50 text-slate-600 hover:text-blue-600 py-2 rounded-lg text-xs font-bold border border-slate-200 transition flex items-center justify-center gap-1"><Download size={14}/> PDF</button>
                                              </div>
                                          </div>
                                      ) : (
                                          <div className="h-16 flex items-center justify-center border-2 border-dashed border-slate-200 rounded-lg">
                                              <p className="text-xs text-slate-400 font-medium">Not Generated</p>
                                          </div>
                                      )}
                                  </div>
                              );
                          })}
                      </div>
                  </div>
              </div>
          </div>
      )}

    </div>
  );
}

const StatCard = ({ label, value, prefix, sub, color, icon }) => {
    const colors = { blue: "bg-blue-50 text-blue-600", green: "bg-green-50 text-green-600", orange: "bg-orange-50 text-orange-600" };
    return (<div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 flex items-center gap-4"><div className={`p-4 rounded-xl ${colors[color]}`}>{icon}</div><div><p className="text-xs font-bold text-slate-400 uppercase tracking-wide">{label}</p><p className="text-2xl font-extrabold text-slate-800 mt-1">{prefix} {value}</p>{sub && <p className="text-xs text-slate-400 font-medium mt-1">{sub}</p>}</div></div>);
};