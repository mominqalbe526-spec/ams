import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { 
    LayoutDashboard, Users, Wallet, TrendingUp, Building, 
    Truck, Activity, Download, Plus, Trash2, UserCheck, 
    Coffee, Stethoscope, FileText, CheckSquare, PlusCircle 
} from 'lucide-react';
import toast from 'react-hot-toast'; // 🔥 IMPORT ADDED

export default function AdminDashboard() {
  const [stats, setStats] = useState(null);
  const [users, setUsers] = useState([]);
  
  // --- REPORT CONFIGURATION ---
  const [reportDates, setReportDates] = useState({
      start: new Date().toISOString().split('T')[0],
      end: new Date().toISOString().split('T')[0]
  });
  const [reportConfig, setReportConfig] = useState({
      payroll: true, canteen: true, clinical: true, transport: true
  });

  const [newUser, setNewUser] = useState({ username: '', password: '', role: 'hr' });

  useEffect(() => { fetchStats(); fetchUsers(); }, []);

  const fetchStats = async () => {
      try { 
          const res = await axios.get('http://localhost:8000/admin/financial-stats'); 
          setStats(res.data); 
      } catch(err) { console.error("Admin stats error:", err); }
  };

  const fetchUsers = async () => {
      try { const res = await axios.get('http://localhost:8000/users/list'); setUsers(res.data); } catch(err) { console.error(err); }
  };

  const downloadReport = async () => {
      try {
          const query = `start_date=${reportDates.start}&end_date=${reportDates.end}&inc_payroll=${reportConfig.payroll}&inc_canteen=${reportConfig.canteen}&inc_clinical=${reportConfig.clinical}&inc_transport=${reportConfig.transport}`;
          const res = await axios.get(`http://localhost:8000/admin/custom-report?${query}`);
          window.open(res.data.url, '_blank');
          toast.success("Report Generated Successfully!"); // 🔥 TOAST
      } catch(err) { toast.error("Error generating report"); } // 🔥 TOAST
  };

  const addUser = async () => {
      if(!newUser.username || !newUser.password) return toast.error("Fill all fields"); // 🔥 TOAST
      try {
          await axios.post('http://localhost:8000/users/create', newUser);
          toast.success("User Created!"); // 🔥 TOAST
          setNewUser({ username: '', password: '', role: 'hr' }); fetchUsers();
      } catch(err) { toast.error("Error: Username might exist"); } // 🔥 TOAST
  };

  // 🔥 CUSTOM TOAST CONFIRMATION FOR DELETE
  const deleteUser = (id) => {
      toast((t) => (
          <div className="flex flex-col gap-2">
              <p className="font-bold text-slate-800 text-sm">Delete this user?</p>
              <div className="flex gap-2 justify-end">
                  <button onClick={() => toast.dismiss(t.id)} className="px-3 py-1 bg-slate-200 text-slate-600 rounded text-xs font-bold">Cancel</button>
                  <button onClick={async () => {
                      toast.dismiss(t.id);
                      try { 
                          await axios.delete(`http://localhost:8000/users/${id}`); 
                          fetchUsers(); 
                          toast.success("User deleted");
                      } catch(err) { toast.error("Error deleting user"); }
                  }} className="px-3 py-1 bg-red-600 text-white rounded text-xs font-bold">Delete</button>
              </div>
          </div>
      ));
  };

  if (!stats) return <div className="p-10 text-center">Loading Admin Data...</div>;

  return (
    <div className="p-6 md:p-8 bg-slate-50 min-h-screen font-sans text-slate-900">
      
      {/* HEADER */}
      <div className="mb-10 flex flex-col md:flex-row justify-between items-end gap-4">
          <div>
            <h1 className="text-3xl font-extrabold text-slate-800 flex items-center gap-3">
                <LayoutDashboard className="text-blue-700" size={32}/> Admin Command Center
            </h1>
            <p className="text-slate-500 font-medium ml-12">Financial Control & Audit System</p>
          </div>
          <div className="bg-white px-4 py-2 rounded-xl shadow-sm border border-slate-200">
              <span className="text-xs font-bold text-slate-400 uppercase">System Status</span>
              <div className="flex items-center gap-2">
                  <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
                  <span className="font-bold text-green-700 text-sm">All Modules Active</span>
              </div>
          </div>
      </div>

      {/* 1. KEY METRICS CARDS */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <StatCard label="Total Expense" value={`Rs. ${stats.total_expense.toLocaleString()}`} icon={<Wallet/>} color="bg-red-50 text-red-600"/>
          <StatCard label="Active Workforce" value={stats.active_employees} icon={<Users/>} color="bg-blue-50 text-blue-600"/>
          <StatCard label="Payroll Liability" value={`Rs. ${stats.breakdown.Payroll.toLocaleString()}`} icon={<TrendingUp/>} color="bg-indigo-50 text-indigo-600"/>
          <StatCard label="Transport Cost" value={`Rs. ${stats.breakdown.Transport.toLocaleString()}`} icon={<Truck/>} color="bg-orange-50 text-orange-600"/>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          
          {/* 2. ADVANCED REPORT GENERATOR */}
          <div className="lg:col-span-2 space-y-8">
              
              {/* Report Controls */}
              <div className="bg-white p-8 rounded-3xl shadow-lg border border-slate-200 relative overflow-hidden">
                  <div className="absolute top-0 right-0 p-6 opacity-5"><FileText size={150}/></div>
                  <h3 className="font-bold text-xl mb-6 flex items-center gap-2 z-10 relative"><Building className="text-slate-600"/> Audit Report Generator</h3>
                  
                  {/* Date Selection */}
                  <div className="flex gap-4 mb-6 z-10 relative">
                      <div className="flex-1"><label className="text-xs font-bold text-slate-400 uppercase">From Date</label><input type="date" className="w-full p-3 rounded-xl border-2 border-slate-100 font-bold focus:border-blue-500 outline-none" value={reportDates.start} onChange={e => setReportDates({...reportDates, start: e.target.value})}/></div>
                      <div className="flex-1"><label className="text-xs font-bold text-slate-400 uppercase">To Date</label><input type="date" className="w-full p-3 rounded-xl border-2 border-slate-100 font-bold focus:border-blue-500 outline-none" value={reportDates.end} onChange={e => setReportDates({...reportDates, end: e.target.value})}/></div>
                  </div>

                  {/* Category Selection */}
                  <div className="mb-8 z-10 relative">
                      <p className="text-xs font-bold text-slate-400 uppercase mb-3">Include in Report</p>
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                          <FilterToggle label="Payroll" icon={<Users size={14}/>} active={reportConfig.payroll} onClick={() => setReportConfig({...reportConfig, payroll: !reportConfig.payroll})} />
                          <FilterToggle label="Canteen" icon={<Coffee size={14}/>} active={reportConfig.canteen} onClick={() => setReportConfig({...reportConfig, canteen: !reportConfig.canteen})} />
                          <FilterToggle label="Clinical" icon={<Stethoscope size={14}/>} active={reportConfig.clinical} onClick={() => setReportConfig({...reportConfig, clinical: !reportConfig.clinical})} />
                          <FilterToggle label="Transport" icon={<Truck size={14}/>} active={reportConfig.transport} onClick={() => setReportConfig({...reportConfig, transport: !reportConfig.transport})} />
                      </div>
                  </div>

                  <button onClick={downloadReport} className="w-full bg-slate-900 text-white py-4 rounded-xl font-bold flex justify-center items-center gap-2 hover:bg-black transition shadow-xl z-10 relative">
                      <Download size={20}/> Generate & Download PDF
                  </button>
              </div>

              {/* Recent Activity Log */}
              <div className="bg-white p-6 rounded-3xl shadow-sm border border-slate-200">
                  <h3 className="font-bold text-lg mb-4 flex items-center gap-2"><Activity className="text-blue-600"/> Recent Financial Activity</h3>
                  <div className="space-y-0">
                      {stats.recent_activity.map((act, idx) => (
                          <div key={idx} className="flex justify-between items-center p-4 border-b border-slate-50 last:border-0 hover:bg-slate-50 transition">
                              <div className="flex items-center gap-4">
                                  <div className={`p-2 rounded-lg ${act.type === 'Payroll' ? 'bg-indigo-100 text-indigo-600' : act.type === 'Canteen' ? 'bg-green-100 text-green-600' : 'bg-orange-100 text-orange-600'}`}>
                                      {act.type === 'Payroll' ? <Users size={16}/> : act.type === 'Canteen' ? <Coffee size={16}/> : <Truck size={16}/>}
                                  </div>
                                  <div>
                                      <p className="font-bold text-sm text-slate-700">{act.desc}</p>
                                      <p className="text-xs text-slate-400">{act.date}</p>
                                  </div>
                              </div>
                              <span className="font-mono font-bold text-slate-700">Rs. {act.amount.toLocaleString()}</span>
                          </div>
                      ))}
                      {stats.recent_activity.length === 0 && <p className="text-slate-400 text-sm text-center py-4">No recent data found.</p>}
                  </div>
              </div>
          </div>

          {/* 3. USER MANAGEMENT PANEL */}
          <div className="bg-white p-6 rounded-3xl shadow-lg border border-slate-200 h-fit">
              <h3 className="font-bold text-lg mb-6 flex items-center gap-2"><UserCheck className="text-green-600"/> User Access Control</h3>
              
              <div className="bg-green-50 p-5 rounded-2xl mb-6 border border-green-100">
                  <h4 className="text-xs font-bold text-green-700 uppercase mb-3">Create New Supervisor</h4>
                  <div className="space-y-3">
                      <input type="text" placeholder="Username" className="w-full p-3 border border-green-200 rounded-xl bg-white focus:ring-2 focus:ring-green-500 outline-none" value={newUser.username} onChange={e => setNewUser({...newUser, username: e.target.value})}/>
                      <input type="password" placeholder="Password" className="w-full p-3 border border-green-200 rounded-xl bg-white focus:ring-2 focus:ring-green-500 outline-none" value={newUser.password} onChange={e => setNewUser({...newUser, password: e.target.value})}/>
                      <select className="w-full p-3 border border-green-200 rounded-xl bg-white focus:ring-2 focus:ring-green-500 outline-none" value={newUser.role} onChange={e => setNewUser({...newUser, role: e.target.value})}>
                          <option value="hr">HR Manager</option>
                          <option value="canteen">Canteen Manager</option>
                          <option value="transport">Transport Manager</option>
                          <option value="admin">Super Admin</option>
                      </select>
                      <button onClick={addUser} className="w-full bg-green-600 text-white font-bold py-3 rounded-xl hover:bg-green-700 transition flex justify-center items-center gap-2 shadow-lg shadow-green-200"><Plus size={18}/> Create User</button>
                  </div>
              </div>

              <h4 className="text-xs font-bold text-slate-400 uppercase mb-3 px-2">System Users</h4>
              <div className="space-y-2 max-h-64 overflow-y-auto custom-scrollbar pr-1">
                  {users.map(u => (
                      <div key={u.id} className="flex justify-between items-center p-3 border border-slate-100 rounded-xl hover:bg-slate-50 transition group">
                          <div className="flex items-center gap-3">
                              <div className="w-8 h-8 rounded-full bg-slate-200 flex items-center justify-center font-bold text-slate-500 text-xs">{u.username.charAt(0).toUpperCase()}</div>
                              <div>
                                  <p className="font-bold text-sm text-slate-700 leading-none">{u.username}</p>
                                  <span className="text-[10px] font-bold uppercase text-slate-400">{u.role}</span>
                              </div>
                          </div>
                          {u.role !== 'admin' && (
                              <button onClick={() => deleteUser(u.id)} className="p-2 text-slate-300 hover:text-red-500 hover:bg-red-50 rounded-lg transition"><Trash2 size={16}/></button>
                          )}
                      </div>
                  ))}
              </div>
          </div>
      </div>

      {/* --- NEW SECTION: REVENUE & INVOICE LEDGER --- */}
      <InvoiceLedger />

    </div>
  );
}

// --- SUB-COMPONENTS ---

function InvoiceLedger() {
    const [invoices, setInvoices] = useState([]);
    const [form, setForm] = useState({
        id: null, po_number: '', date: new Date().toISOString().split('T')[0],
        invoice_number: '', description: '', base_amount: '', 
        tax_type: 'GST', tax_amount: '', wht_amount: '', status: 'Pending'
    });
    const [isFormOpen, setIsFormOpen] = useState(false);

    useEffect(() => { fetchInvoices(); }, []);

    const fetchInvoices = async () => {
        try { const res = await axios.get('http://localhost:8000/admin/invoices/list'); setInvoices(res.data); } 
        catch (err) { console.error(err); }
    };

    const handleSave = async () => {
        if(!form.invoice_number || !form.base_amount) return toast.error("Please fill details"); // 🔥 TOAST
        const payload = {
            ...form,
            base_amount: parseFloat(form.base_amount || 0),
            tax_amount: parseFloat(form.tax_amount || 0),
            wht_amount: parseFloat(form.wht_amount || 0)
        };

        try {
            const url = form.id 
                ? `http://localhost:8000/admin/invoices/save?id=${form.id}` 
                : 'http://localhost:8000/admin/invoices/save';
            await axios.post(url, payload);
            toast.success(form.id ? "Invoice Updated!" : "Invoice Created!"); // 🔥 TOAST
            resetForm(); fetchInvoices();
        } catch(err) { toast.error("Error saving invoice"); } // 🔥 TOAST
    };

    // 🔥 UPDATED DELETE INVOICE WITH CONFIRMATION
    const handleDelete = (id) => {
        toast((t) => (
            <div className="flex flex-col gap-2">
                <p className="font-bold text-slate-800 text-sm">Delete this Invoice?</p>
                <div className="flex gap-2 justify-end">
                    <button onClick={() => toast.dismiss(t.id)} className="px-3 py-1 bg-slate-200 text-slate-600 rounded text-xs font-bold">Cancel</button>
                    <button onClick={async () => {
                        toast.dismiss(t.id);
                        try { 
                            await axios.delete(`http://localhost:8000/admin/invoices/${id}`); 
                            fetchInvoices(); 
                            toast.success("Invoice Deleted");
                        } 
                        catch(err) { toast.error("Error deleting invoice"); }
                    }} className="px-3 py-1 bg-red-600 text-white rounded text-xs font-bold">Delete</button>
                </div>
            </div>
        ));
    };

    const handleEdit = (inv) => {
        setForm({
            id: inv.id, po_number: inv.po_number, date: inv.date,
            invoice_number: inv.invoice_number, description: inv.description,
            base_amount: inv.base_amount, tax_type: inv.tax_type,
            tax_amount: inv.tax_amount, wht_amount: inv.wht_amount, status: inv.status
        });
        setIsFormOpen(true);
        window.scrollTo({ top: document.body.scrollHeight, behavior: 'smooth' });
    };

    const resetForm = () => {
        setIsFormOpen(false);
        setForm({ 
            id: null, po_number: '', date: new Date().toISOString().split('T')[0], 
            invoice_number: '', description: '', base_amount: '', 
            tax_type: 'GST', tax_amount: '', wht_amount: '', status: 'Pending' 
        });
    };

    const downloadLedger = async () => {
        try {
            const res = await axios.get('http://localhost:8000/admin/invoices/pdf');
            window.open(res.data.url, '_blank');
            toast.success("PDF Generated Successfully"); // 🔥 TOAST
        } catch(err) { toast.error("Error generating PDF"); } // 🔥 TOAST
    };

    // 🔥 FORMULA UPDATE IN FRONTEND (Display Only)
    const base = parseFloat(form.base_amount || 0);
    const tax = parseFloat(form.tax_amount || 0);
    const wht = parseFloat(form.wht_amount || 0);
    const gross = base + tax;
    
    // 🔥 Net Income = (Gross - WHT) - Tax
    const net = (gross - wht) - tax; 

    const totalNetRevenue = invoices.reduce((sum, inv) => sum + inv.net_total, 0);

    return (
        <div className="mt-12 bg-white rounded-3xl shadow-xl border border-slate-200 overflow-hidden mb-20">
            {/* Header */}
            <div className="bg-slate-900 p-6 flex flex-col md:flex-row justify-between items-center gap-4">
                <div>
                    <h3 className="text-xl font-bold text-white flex items-center gap-2">
                        <FileText className="text-green-400"/> Revenue Ledger & Tax
                    </h3>
                    <p className="text-slate-400 text-sm">Manage Invoices, GST/PRL & WHT</p>
                </div>
                <div className="flex gap-3">
                    <button onClick={downloadLedger} className="px-4 py-2 bg-slate-700 text-white rounded-xl hover:bg-slate-600 flex items-center gap-2 text-sm font-bold border border-slate-600">
                        <Download size={16}/> PDF Report
                    </button>
                    <button onClick={() => { resetForm(); setIsFormOpen(!isFormOpen); }} className="px-4 py-2 bg-green-600 text-white rounded-xl hover:bg-green-700 flex items-center gap-2 text-sm font-bold shadow-lg shadow-green-900/20">
                        <PlusCircle size={16}/> {isFormOpen ? 'Close Form' : 'New Invoice'}
                    </button>
                </div>
            </div>

            {/* Total Strip */}
            <div className="bg-green-50 p-4 text-center border-b border-green-100">
                <p className="text-xs font-bold text-green-600 uppercase">Total Net Revenue (Actual Income)</p>
                <p className="text-2xl font-extrabold text-green-800">PKR {totalNetRevenue.toLocaleString()}</p>
            </div>

            {/* FORM */}
            {isFormOpen && (
                <div className="p-6 bg-blue-50/50 border-b border-blue-100 animate-in slide-in-from-top-2">
                    <div className="flex justify-between items-center mb-4">
                        <h4 className="text-sm font-bold text-blue-800 uppercase">{form.id ? 'Edit Invoice' : 'Add New Invoice'}</h4>
                        {form.id && <button onClick={resetForm} className="text-xs text-red-500 font-bold underline">Cancel Edit</button>}
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-4">
                        <input type="text" placeholder="PO #" className="p-3 rounded-xl border border-slate-300" value={form.po_number} onChange={e => setForm({...form, po_number: e.target.value})} />
                        <input type="date" className="p-3 rounded-xl border border-slate-300" value={form.date} onChange={e => setForm({...form, date: e.target.value})} />
                        <input type="text" placeholder="Invoice #" className="p-3 rounded-xl border border-slate-300" value={form.invoice_number} onChange={e => setForm({...form, invoice_number: e.target.value})} />
                        <select className="p-3 rounded-xl border border-slate-300" value={form.status} onChange={e => setForm({...form, status: e.target.value})}>
                            <option value="Pending">Pending Payment</option>
                            <option value="Received">Payment Received</option>
                        </select>
                        <input type="text" placeholder="Description" className="md:col-span-4 p-3 rounded-xl border border-slate-300" value={form.description} onChange={e => setForm({...form, description: e.target.value})} />
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-5 gap-4 bg-white p-4 rounded-xl border border-slate-200">
                        <div><label className="text-[10px] font-bold text-slate-400 uppercase">Base Amount</label><input type="number" className="w-full p-2 border-b-2 font-bold" value={form.base_amount} onChange={e => setForm({...form, base_amount: e.target.value})} /></div>
                        <div className="flex gap-2"><div className="w-1/3"><label className="text-[10px] font-bold text-slate-400 uppercase">Tax</label><select className="w-full p-2 border-b-2 text-sm font-bold" value={form.tax_type} onChange={e => setForm({...form, tax_type: e.target.value})}><option value="GST">GST</option><option value="PRL">PRL</option></select></div><div className="w-2/3"><label className="text-[10px] font-bold text-slate-400 uppercase">Amount (+)</label><input type="number" className="w-full p-2 border-b-2 text-green-600 font-bold" value={form.tax_amount} onChange={e => setForm({...form, tax_amount: e.target.value})} /></div></div>
                        <div className="bg-slate-50 p-2 rounded"><label className="text-[10px] font-bold text-slate-400 uppercase">Gross</label><p className="font-bold text-slate-700">{gross.toLocaleString()}</p></div>
                        <div><label className="text-[10px] font-bold text-slate-400 uppercase">WHT (-)</label><input type="number" className="w-full p-2 border-b-2 text-red-500 font-bold" value={form.wht_amount} onChange={e => setForm({...form, wht_amount: e.target.value})} /></div>
                        <div className="bg-green-100 p-2 rounded border border-green-200"><label className="text-[10px] font-bold text-green-700 uppercase">Net Income</label><p className="font-extrabold text-green-900 text-lg">{net.toLocaleString()}</p></div>
                    </div>
                    <div className="mt-4 flex justify-end"><button onClick={handleSave} className="px-8 py-3 bg-blue-600 text-white font-bold rounded-xl hover:bg-blue-700 shadow-lg">{form.id ? 'Update' : 'Save'}</button></div>
                </div>
            )}

            {/* TABLE */}
            <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                    <thead className="bg-slate-100 text-slate-500 text-xs uppercase font-bold">
                        <tr>
                            <th className="p-4 border-b">Date</th><th className="p-4 border-b">Inv #</th><th className="p-4 border-b">PO #</th>
                            <th className="p-4 border-b text-right">Base</th><th className="p-4 border-b text-right">Tax (+)</th><th className="p-4 border-b text-right">Gross</th>
                            <th className="p-4 border-b text-right text-red-500">WHT (-)</th><th className="p-4 border-b text-right text-green-700">Net Income</th>
                            <th className="p-4 border-b text-center">Status</th><th className="p-4 border-b text-center">Actions</th>
                        </tr>
                    </thead>
                    <tbody className="text-sm divide-y divide-slate-100">
                        {invoices.map((inv) => (
                            <tr key={inv.id} className="hover:bg-slate-50">
                                <td className="p-4 text-slate-500">{inv.date}</td>
                                <td className="p-4 font-bold text-slate-700">{inv.invoice_number}</td>
                                <td className="p-4 text-slate-500">{inv.po_number}</td>
                                <td className="p-4 text-right font-mono text-slate-600">{inv.base_amount.toLocaleString()}</td>
                                <td className="p-4 text-right font-mono text-xs"><span className="font-bold">{inv.tax_amount.toLocaleString()}</span><br/><span className="text-slate-400">{inv.tax_type}</span></td>
                                <td className="p-4 text-right font-mono font-bold text-slate-800">{inv.gross_amount.toLocaleString()}</td>
                                <td className="p-4 text-right font-mono text-red-500 font-bold">-{inv.wht_amount.toLocaleString()}</td>
                                <td className="p-4 text-right font-mono font-extrabold text-green-700">{inv.net_total.toLocaleString()}</td>
                                <td className="p-4 text-center"><span className={`px-2 py-1 rounded text-[10px] font-bold uppercase ${inv.status === 'Received' ? 'bg-green-100 text-green-700' : 'bg-yellow-100 text-yellow-700'}`}>{inv.status}</span></td>
                                <td className="p-4 text-center flex justify-center gap-2">
                                    <button onClick={() => handleEdit(inv)} className="p-2 bg-blue-50 text-blue-600 rounded-lg hover:bg-blue-100"><FileText size={16} /></button>
                                    <button onClick={() => handleDelete(inv.id)} className="p-2 bg-red-50 text-red-600 rounded-lg hover:bg-red-100"><Trash2 size={16} /></button>
                                </td>
                            </tr>
                        ))}
                        {invoices.length === 0 && <tr><td colSpan="10" className="p-8 text-center text-slate-400">No invoices yet.</td></tr>}
                    </tbody>
                </table>
            </div>
        </div>
    );
}

// --- HELPERS ---
const StatCard = ({ label, value, icon, color }) => (
    <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200 flex items-center gap-4 transition hover:shadow-md">
        <div className={`p-4 rounded-xl ${color}`}>{icon}</div>
        <div>
            <p className="text-xs font-bold text-slate-400 uppercase tracking-wide">{label}</p>
            <h3 className="text-2xl font-extrabold text-slate-800 mt-1">{value}</h3>
        </div>
    </div>
);

const FilterToggle = ({ label, icon, active, onClick }) => (
    <div onClick={onClick} className={`cursor-pointer border-2 rounded-xl p-3 flex flex-col items-center justify-center gap-2 transition-all ${active ? 'border-blue-500 bg-blue-50 text-blue-700' : 'border-slate-100 text-slate-400 hover:border-slate-300'}`}>
        <div className={`p-1.5 rounded-full ${active ? 'bg-blue-200' : 'bg-slate-100'}`}>{icon}</div>
        <span className="text-xs font-bold">{label}</span>
        {active && <div className="absolute top-2 right-2"><CheckSquare size={12} className="text-blue-600"/></div>}
    </div>
);