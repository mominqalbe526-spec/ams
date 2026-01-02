import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Archive, Plus, FileText, Download, TrendingUp, DollarSign, Calendar, PenTool, Droplet, Box, Search, Calculator } from 'lucide-react';
import toast from 'react-hot-toast'; // 🔥 IMPORT TOAST

export default function ClinicalInventory() {
  const [items, setItems] = useState([]);
  const [stats, setStats] = useState({ total_value: 0, total_items: 0, today_expense: 0 });
  const [form, setForm] = useState({ item_name: '', category: 'General', quantity: '', unit: 'Pcs', price: '' });
  const [searchTerm, setSearchTerm] = useState('');
  
  // Report Dates
  const [dates, setDates] = useState({
      start: new Date().toISOString().split('T')[0],
      end: new Date().toISOString().split('T')[0]
  });

  useEffect(() => { fetchData(); }, []);

  const fetchData = async () => {
      try {
          const listRes = await axios.get('http://localhost:8000/clinical/list');
          setItems(listRes.data);
          const statRes = await axios.get('http://localhost:8000/clinical/stats');
          setStats(statRes.data);
      } catch(err) { console.error(err); }
  };

  const handleSubmit = async () => {
      if(!form.item_name || !form.price) return toast.error("Please fill details"); // 🔥 TOAST ERROR
      try {
          await axios.post('http://localhost:8000/clinical/add', {
              ...form, quantity: parseFloat(form.quantity), price: parseFloat(form.price), added_by: "Admin"
          });
          toast.success("Item Added Successfully!"); // 🔥 TOAST SUCCESS
          setForm({ item_name: '', category: 'General', quantity: '', unit: 'Pcs', price: '' }); 
          fetchData();
      } catch(err) { toast.error("Error adding item"); } // 🔥 TOAST ERROR
  };

  const downloadReport = async () => {
      try {
          const res = await axios.get(`http://localhost:8000/clinical/report?start_date=${dates.start}&end_date=${dates.end}`);
          window.open(res.data.url, '_blank');
          toast.success("Report Generated Successfully"); // 🔥 TOAST SUCCESS
      } catch(err) { toast.error("Error generating PDF"); } // 🔥 TOAST ERROR
  };

  const formatDate = (d) => { if(!d) return "-"; const dt = new Date(d); return `${dt.getDate().toString().padStart(2,'0')}/${(dt.getMonth()+1).toString().padStart(2,'0')}/${dt.getFullYear()}`; };
  
  // Filter logic
  const filteredItems = items.filter(i => i.item_name.toLowerCase().includes(searchTerm.toLowerCase()));

  // Calculate Total Live
  const calculatedTotal = (parseFloat(form.quantity) || 0) * (parseFloat(form.price) || 0);

  return (
    <div className="p-6 bg-slate-50 min-h-screen font-sans text-slate-900">
      
      {/* HEADER WITH GRADIENT TEXT */}
      <div className="mb-8">
          <h1 className="text-4xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-indigo-600 to-blue-500 flex items-center gap-3">
              <Archive className="text-indigo-600"/> Store & Maintenance
          </h1>
          <p className="text-slate-500 font-medium ml-12">Hardware, Cleaning Supplies & General Store Inventory.</p>
      </div>

      {/* CREATIVE STATS CARDS */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          
          <div className="relative overflow-hidden bg-gradient-to-br from-indigo-500 to-purple-600 p-6 rounded-3xl shadow-lg text-white">
              <div className="relative z-10">
                  <p className="text-xs font-bold opacity-70 uppercase tracking-widest">Total Inventory Value</p>
                  <p className="text-3xl font-extrabold mt-2">Rs. {stats.total_value.toLocaleString()}</p>
              </div>
              <div className="absolute right-[-20px] bottom-[-20px] opacity-20 rotate-12"><DollarSign size={100}/></div>
          </div>

          <div className="relative overflow-hidden bg-white p-6 rounded-3xl shadow-sm border border-slate-200">
              <div className="flex justify-between items-start">
                  <div>
                      <p className="text-xs font-bold text-slate-400 uppercase tracking-widest">Today's Purchase</p>
                      <p className="text-3xl font-extrabold text-slate-800 mt-2">Rs. {stats.today_expense.toLocaleString()}</p>
                  </div>
                  <div className="p-3 bg-green-50 text-green-600 rounded-2xl"><TrendingUp/></div>
              </div>
          </div>

          <div className="relative overflow-hidden bg-white p-6 rounded-3xl shadow-sm border border-slate-200">
               <div className="flex justify-between items-start">
                  <div>
                      <p className="text-xs font-bold text-slate-400 uppercase tracking-widest">Total Items</p>
                      <p className="text-3xl font-extrabold text-slate-800 mt-2">{stats.total_items} <span className="text-sm text-slate-400 font-normal">units</span></p>
                  </div>
                  <div className="p-3 bg-orange-50 text-orange-600 rounded-2xl"><Box/></div>
              </div>
          </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          
          {/* LEFT: FORM & REPORT */}
          <div className="space-y-8">
              
              {/* ADD ITEM FORM */}
              <div className="bg-white p-6 rounded-3xl shadow-lg border border-indigo-50">
                  <h3 className="font-bold text-xl mb-6 flex items-center gap-2 text-slate-800 border-b pb-4">
                      <Plus className="bg-indigo-600 text-white rounded-full p-1" size={24}/> Add New Supply
                  </h3>
                  
                  <div className="space-y-5">
                      {/* Name */}
                      <div>
                          <label className="text-xs font-bold text-slate-400 uppercase ml-1">Item Name</label>
                          <input type="text" placeholder="e.g. Harpic / LED Bulb" className="w-full bg-slate-50 border-none p-4 rounded-2xl font-bold text-slate-700 focus:ring-2 focus:ring-indigo-500 transition" value={form.item_name} onChange={e => setForm({...form, item_name: e.target.value})}/>
                      </div>
                      
                      {/* Category */}
                      <div>
                          <label className="text-xs font-bold text-slate-400 uppercase ml-1">Category</label>
                          <div className="grid grid-cols-3 gap-2">
                              {['Cleaning', 'Hardware', 'Stationary'].map(cat => (
                                  <div key={cat} onClick={() => setForm({...form, category: cat})} 
                                      className={`cursor-pointer p-3 rounded-xl text-center text-xs font-bold transition border-2 ${form.category === cat ? 'border-indigo-500 bg-indigo-50 text-indigo-700' : 'border-slate-100 text-slate-500 hover:border-indigo-200'}`}>
                                      {cat}
                                  </div>
                              ))}
                          </div>
                      </div>

                      <div className="grid grid-cols-2 gap-3">
                          <div>
                              <label className="text-xs font-bold text-slate-400 uppercase ml-1">Qty</label>
                              <input type="number" placeholder="0" className="w-full bg-slate-50 border-none p-4 rounded-2xl font-bold focus:ring-2 focus:ring-indigo-500" value={form.quantity} onChange={e => setForm({...form, quantity: e.target.value})}/>
                          </div>
                          <div>
                              <label className="text-xs font-bold text-slate-400 uppercase ml-1">Unit</label>
                              <select className="w-full bg-slate-50 border-none p-4 rounded-2xl font-bold focus:ring-2 focus:ring-indigo-500" value={form.unit} onChange={e => setForm({...form, unit: e.target.value})}>
                                  <option>Pcs</option><option>Box</option><option>Kg</option><option>Liters</option><option>Pack</option>
                              </select>
                          </div>
                      </div>
                      
                      {/* Price */}
                      <div>
                          <label className="text-xs font-bold text-slate-400 uppercase ml-1">Price per Unit</label>
                          <input type="number" placeholder="Rs." className="w-full bg-slate-50 border-none p-4 rounded-2xl font-bold focus:ring-2 focus:ring-indigo-500" value={form.price} onChange={e => setForm({...form, price: e.target.value})}/>
                      </div>

                      {/* NEW: Total Price Field (Read Only) */}
                      <div>
                          <label className="text-xs font-bold text-indigo-400 uppercase ml-1 flex items-center gap-1"><Calculator size={12}/> Total Cost (Auto)</label>
                          <input 
                            type="text" 
                            readOnly
                            value={`Rs. ${calculatedTotal.toLocaleString()}`}
                            className="w-full bg-indigo-50 border-2 border-indigo-100 p-4 rounded-2xl font-extrabold text-indigo-700 cursor-default"
                          />
                      </div>
                      
                      <button onClick={handleSubmit} className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-4 rounded-2xl shadow-xl shadow-indigo-200 transition transform active:scale-95">
                          Add to Store
                      </button>
                  </div>
              </div>

              {/* REPORT CARD */}
              <div className="bg-slate-900 text-white p-6 rounded-3xl shadow-xl relative overflow-hidden">
                  <div className="absolute top-0 right-0 p-10 opacity-10"><FileText size={120}/></div>
                  <h3 className="font-bold text-lg mb-4 flex items-center gap-2 relative z-10"><FileText/> Audit Report</h3>
                  
                  <div className="flex gap-3 mb-6 relative z-10 text-slate-900">
                      <input type="date" className="p-2 rounded-lg text-xs font-bold w-full" value={dates.start} onChange={e => setDates({...dates, start: e.target.value})}/>
                      <input type="date" className="p-2 rounded-lg text-xs font-bold w-full" value={dates.end} onChange={e => setDates({...dates, end: e.target.value})}/>
                  </div>
                  
                  <button onClick={downloadReport} className="w-full bg-white text-slate-900 font-bold py-3 rounded-xl hover:bg-slate-200 transition flex items-center justify-center gap-2 relative z-10">
                      <Download size={18}/> Generate PDF
                  </button>
              </div>
          </div>

          {/* RIGHT: LIST TABLE */}
          <div className="lg:col-span-2 space-y-4">
              {/* Search Bar */}
              <div className="bg-white p-2 pl-4 rounded-2xl shadow-sm border border-slate-200 flex items-center">
                  <Search className="text-slate-400"/>
                  <input type="text" placeholder="Search items (e.g. Brush, Bulb...)" className="w-full p-2 outline-none font-medium text-slate-600" value={searchTerm} onChange={e => setSearchTerm(e.target.value)}/>
              </div>

              <div className="bg-white rounded-3xl shadow-sm border border-slate-200 overflow-hidden min-h-[500px]">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm">
                        <thead className="bg-slate-50 text-slate-500 font-bold text-xs uppercase tracking-wider">
                            <tr>
                                <th className="p-5">Date</th>
                                <th className="p-5">Item Details</th>
                                <th className="p-5">Category</th>
                                <th className="p-5 text-right">Cost</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                            {filteredItems.map(item => (
                                <tr key={item.id} className="hover:bg-indigo-50/30 transition group">
                                    <td className="p-5 text-slate-400 font-mono text-xs">{formatDate(item.purchase_date)}</td>
                                    <td className="p-5">
                                        <div className="font-bold text-slate-800 text-base">{item.item_name}</div>
                                        <div className="text-xs text-slate-400 font-medium">{item.quantity} {item.unit} @ {item.price}/unit</div>
                                    </td>
                                    <td className="p-5">
                                        <span className={`px-3 py-1 rounded-full text-xs font-bold border ${
                                            item.category === 'Cleaning' ? 'bg-teal-50 text-teal-600 border-teal-100' :
                                            item.category === 'Hardware' ? 'bg-orange-50 text-orange-600 border-orange-100' :
                                            'bg-slate-100 text-slate-600 border-slate-200'
                                        }`}>
                                            {item.category === 'Cleaning' && <Droplet size={10} className="inline mr-1"/>}
                                            {item.category === 'Hardware' && <PenTool size={10} className="inline mr-1"/>}
                                            {item.category || 'General'}
                                        </span>
                                    </td>
                                    <td className="p-5 text-right font-bold text-slate-800">
                                        Rs. {item.total_price.toLocaleString()}
                                    </td>
                                </tr>
                            ))}
                            {filteredItems.length === 0 && (
                                <tr><td colSpan="4" className="p-10 text-center text-slate-400 italic">No inventory records found.</td></tr>
                            )}
                        </tbody>
                    </table>
                  </div>
              </div>
          </div>
      </div>
    </div>
  );
}