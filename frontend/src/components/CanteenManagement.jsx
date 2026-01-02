import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { 
    ClipboardCheck, ShoppingCart, Plus, CheckCircle, History, FileText, 
    Download, Calendar, Thermometer, Snowflake, Flame, Droplets, Trash2, 
    BookOpen, Upload, ShieldCheck 
} from 'lucide-react';
import toast from 'react-hot-toast'; // 🔥 IMPORT TOAST

export default function CanteenManagement() {
  const [activeTab, setActiveTab] = useState('inspection'); 
  const [stats, setStats] = useState({ daily_expense: 0, last_inspection: 'N/A' });
  
  // Forms Data
  const [stockForm, setStockForm] = useState({ item_name: '', quantity: '', unit: 'kg', price: '' });
  
  // 🔥 UPDATED TEMP FORM (Added milk_quality_percentage)
  const [tempForm, setTempForm] = useState({
      deep_freezer: '', fridge_upper: '', fridge_lower: '',
      cooking: '', serving: '', washing: '', 
      milk_lr: '', milk_quality_percentage: '', // Manual Input now
      remarks: ''
  });
  
  const [instructionText, setInstructionText] = useState('');
  
  // Certificates Data
  const [certTitle, setCertTitle] = useState('');
  const [certFile, setCertFile] = useState(null);
  const [certificates, setCertificates] = useState([]);

  // Lists
  const [stockList, setStockList] = useState([]);
  const [tempList, setTempList] = useState([]);
  const [instructionsList, setInstructionsList] = useState([]);
  
  const [inspectionData, setInspectionData] = useState({});
  const [remarks, setRemarks] = useState('');

  // Reports
  const [reportDates, setReportDates] = useState({
      start: new Date().toISOString().split('T')[0],
      end: new Date().toISOString().split('T')[0]
  });

  // --- CHECKLIST ---
  const checklistItems = [
    { id: '1', label: 'ہیئر نیٹ پہنا گیا ہے۔' },
    { id: '2', label: 'داڑھی کے کور اور ماسک کا استعمال کیا گیا ہے۔' },
    { id: '3', label: 'یونیفارم صاف ستھرا اور درست ہے۔' },
    { id: '4', label: 'ناخن چھوٹے اور صاف ہیں۔' },
    { id: '5', label: 'اسٹاف کے ہاتھ چوٹ اور زخم سے پاک ہیں۔' },
    { id: '6', label: 'کھانے سے پہلے اور بعد میں مناسب ہاتھ دھونا ضروری ہے۔' },
    { id: '7', label: 'آلات اور برتن صاف ہیں۔' },
    { id: '8', label: 'برتن صاف اور خشک ہیں۔' },
    { id: '9', label: 'برتن محفوظ طریقے سے رکھے گئے ہیں۔' },
    { id: '10', label: 'کام کرنے کی جگہیں صاف ہیں۔' },
    { id: '11', label: 'تھر مو میٹر دستیاب اور درست ہیں۔' },
    { id: '12', label: 'درازیں اور ریک صاف ہیں۔' },
    { id: '13', label: 'فرش اور نکاسی کا نظام صاف ہے۔' },
    { id: '14', label: 'گہری صفائی (Deep Cleaning) کی گئی ہے۔' },
    { id: '15', label: 'موپ اور برش درست حالت میں ہیں۔' },
    { id: '16', label: 'کینٹین ایریا صاف ہے۔' },
    { id: '17', label: 'دیواروں اور سوئچ بورڈز صاف ہیں۔' },
    { id: '18', label: 'کوڑے کے ڈبے صاف ہیں۔' },
    { id: '19', label: 'کوڑا مناسب جگہ پر رکھا گیا ہے۔' },
    { id: '20', label: 'کیڑے مکوڑوں کا کنٹرول موجود ہے۔' },
    { id: '21', label: 'سوراخ اور دراڑیں بند ہیں۔' },
    { id: '22', label: 'ریکارڈز محفوظ ہیں۔' },
    { id: '23', label: 'کھانے پر ایکسپائری ڈیٹ درج ہے۔' },
    { id: '24', label: 'کھانا محفوظ رکھا گیا ہے۔' },
    { id: '25', label: 'درجہ حرارت کی نگرانی کی جاتی ہے۔' },
    { id: '26', label: 'کھانا فرش سے اوپر ہے۔' },
    { id: '27', label: 'کیمیکلز الگ رکھے گئے ہیں۔' },
    { id: '28', label: 'اسٹوریج میں 5S اصول لاگو ہے۔' },
    { id: '29', label: 'کچا اور پکا کھانا الگ ہے۔' },
    { id: '30', label: 'فرج صاف ہے۔' },
    { id: '31', label: 'کھانا 75°C پر گرم کیا گیا۔' },
    { id: '32', label: 'گرم کھانا > 63°C ہے۔' },
    { id: '33', label: 'ٹھنڈا کھانا < 4°C ہے۔' },
    { id: '34', label: 'میڈیکل سرٹیفکیٹس اپ ٹو ڈیٹ ہیں۔' },
  ];

  useEffect(() => { fetchData(); }, []);

  const fetchData = async () => {
      try {
          const sRes = await axios.get('http://localhost:8000/canteen/stats');
          setStats(sRes.data);
          const lRes = await axios.get('http://localhost:8000/canteen/stock');
          setStockList(lRes.data);
          const tRes = await axios.get('http://localhost:8000/canteen/temperature/list');
          setTempList(tRes.data);
          const iRes = await axios.get('http://localhost:8000/canteen/instructions');
          setInstructionsList(iRes.data);
          const cRes = await axios.get('http://localhost:8000/canteen/certificates');
          setCertificates(cRes.data);
      } catch(err) { console.error(err); }
  };

  // --- ACTIONS ---
  const submitInspection = async () => {
      const passedCount = Object.values(inspectionData).filter(Boolean).length;
      const status = passedCount >= 30 ? "Pass" : "Fail";
      try {
          await axios.post('http://localhost:8000/canteen/inspect', {
              inspector_name: "Supervisor", checks: inspectionData, remarks: remarks, status: status
          });
          toast.success(`Inspection Submitted: ${status}`); // 🔥 TOAST
          setInspectionData({}); setRemarks(''); fetchData();
      } catch(err) { toast.error("Error submitting inspection"); }
  };

  const submitStock = async () => {
      if(!stockForm.item_name || !stockForm.price) return toast.error("Please fill required fields");
      try {
          await axios.post('http://localhost:8000/canteen/stock', {
              item_name: stockForm.item_name, quantity: parseFloat(stockForm.quantity),
              unit: stockForm.unit, price_per_unit: parseFloat(stockForm.price), added_by: "Admin"
          });
          toast.success("Stock Added Successfully"); // 🔥 TOAST
          setStockForm({ item_name: '', quantity: '', unit: 'kg', price: '' }); fetchData();
      } catch(err) { toast.error("Error adding stock"); }
  };

  // 🔥 TOAST CONFIRMATION: DELETE STOCK
  const deleteStock = (id) => {
      toast((t) => (
          <div className="flex flex-col gap-2">
              <p className="font-bold text-slate-800 text-sm">Delete this item?</p>
              <div className="flex gap-2 justify-end">
                  <button onClick={() => toast.dismiss(t.id)} className="px-3 py-1 bg-slate-100 rounded text-xs font-bold text-slate-500">Cancel</button>
                  <button onClick={async () => {
                      toast.dismiss(t.id);
                      try { await axios.delete(`http://localhost:8000/canteen/stock/${id}`); fetchData(); toast.success("Item Deleted"); }
                      catch(err) { toast.error("Error deleting item"); }
                  }} className="px-3 py-1 bg-red-600 text-white rounded text-xs font-bold">Delete</button>
              </div>
          </div>
      ));
  };

  const submitTempLog = async () => {
      try {
          await axios.post('http://localhost:8000/canteen/temperature', {
              ...tempForm, 
              inspector: "Supervisor"
          });
          toast.success("Readings Saved Successfully!"); // 🔥 TOAST
          
          // Reset form
          setTempForm({ 
              deep_freezer: '', fridge_upper: '', fridge_lower: '', 
              cooking: '', serving: '', washing: '', 
              milk_lr: '', milk_quality_percentage: '', 
              remarks: '' 
          }); 
          fetchData();
      } catch(err) { toast.error("Error saving log"); }
  };

  const addInstruction = async () => {
      if(!instructionText) return;
      try {
          await axios.post('http://localhost:8000/canteen/instructions', { text: instructionText });
          toast.success("Instruction Added"); // 🔥 TOAST
          setInstructionText(''); fetchData();
      } catch(err) { toast.error("Error adding instruction"); }
  };

  // 🔥 TOAST CONFIRMATION: DELETE INSTRUCTION
  const deleteInstruction = (id) => {
      toast((t) => (
          <div className="flex flex-col gap-2">
              <p className="font-bold text-slate-800 text-sm">Delete this Instruction?</p>
              <div className="flex gap-2 justify-end">
                  <button onClick={() => toast.dismiss(t.id)} className="px-3 py-1 bg-slate-100 rounded text-xs font-bold text-slate-500">Cancel</button>
                  <button onClick={async () => {
                      toast.dismiss(t.id);
                      try { await axios.delete(`http://localhost:8000/canteen/instructions/${id}`); fetchData(); toast.success("Instruction Deleted"); }
                      catch(err) { toast.error("Error deleting"); }
                  }} className="px-3 py-1 bg-red-600 text-white rounded text-xs font-bold">Delete</button>
              </div>
          </div>
      ));
  };

  const uploadCertificate = async () => {
      if(!certTitle || !certFile) return toast.error("Select File and Title");
      
      const formData = new FormData();
      formData.append('title', certTitle);
      formData.append('file', certFile);

      try {
          await axios.post('http://localhost:8000/canteen/certificates', formData, {
              headers: { 'Content-Type': 'multipart/form-data' }
          });
          toast.success("Certificate Uploaded!"); // 🔥 TOAST
          setCertTitle(''); setCertFile(null); fetchData();
      } catch(err) { toast.error("Error Uploading"); }
  };

  // 🔥 TOAST CONFIRMATION: DELETE CERTIFICATE
  const deleteCertificate = (id) => {
      toast((t) => (
          <div className="flex flex-col gap-2">
              <p className="font-bold text-slate-800 text-sm">Delete this Certificate?</p>
              <div className="flex gap-2 justify-end">
                  <button onClick={() => toast.dismiss(t.id)} className="px-3 py-1 bg-slate-100 rounded text-xs font-bold text-slate-500">Cancel</button>
                  <button onClick={async () => {
                      toast.dismiss(t.id);
                      try { await axios.delete(`http://localhost:8000/canteen/certificates/${id}`); fetchData(); toast.success("Certificate Deleted"); }
                      catch(err) { toast.error("Error Deleting"); }
                  }} className="px-3 py-1 bg-red-600 text-white rounded text-xs font-bold">Delete</button>
              </div>
          </div>
      ));
  };

  const downloadReport = async (type) => {
      if(!reportDates.start || !reportDates.end) return toast.error("Select dates first");
      try {
          const res = await axios.get(`http://localhost:8000/canteen/report/${type}?start_date=${reportDates.start}&end_date=${reportDates.end}`);
          window.open(res.data.url, '_blank');
          toast.success("Report Generated");
      } catch(err) { toast.error("Error generating PDF"); }
  };

  const formatDate = (d) => { if(!d) return "-"; const dt = new Date(d); return `${dt.getDate().toString().padStart(2,'0')}/${(dt.getMonth()+1).toString().padStart(2,'0')}/${dt.getFullYear()}`; };
  const stockTotal = (parseFloat(stockForm.quantity)||0) * (parseFloat(stockForm.price)||0);

  return (
    <div className="p-6 bg-slate-50 min-h-screen font-sans">
      <style>{`@import url('https://fonts.googleapis.com/css2?family=Noto+Nastaliq+Urdu:wght@400;700&display=swap'); .font-urdu { font-family: 'Noto Nastaliq Urdu', serif; line-height: 2; }`}</style>

      {/* HEADER */}
      <div className="mb-8 flex flex-col md:flex-row justify-between items-end gap-4">
          <div><h1 className="text-3xl font-extrabold text-slate-800">Canteen Operations</h1><p className="text-slate-500 font-medium">Daily Hygiene & Inventory Log</p></div>
          <div className="flex bg-white p-1 rounded-xl shadow-sm border border-slate-200 overflow-x-auto">
              <button onClick={() => setActiveTab('inspection')} className={`px-4 py-2 rounded-lg text-sm font-bold transition whitespace-nowrap ${activeTab === 'inspection' ? 'bg-blue-600 text-white' : 'text-slate-500'}`}>Inspection</button>
              <button onClick={() => setActiveTab('stock')} className={`px-4 py-2 rounded-lg text-sm font-bold transition whitespace-nowrap ${activeTab === 'stock' ? 'bg-blue-600 text-white' : 'text-slate-500'}`}>Stock</button>
              <button onClick={() => setActiveTab('temp')} className={`px-4 py-2 rounded-lg text-sm font-bold transition whitespace-nowrap ${activeTab === 'temp' ? 'bg-blue-600 text-white' : 'text-slate-500'}`}>Temp & LR</button>
              <button onClick={() => setActiveTab('instructions')} className={`px-4 py-2 rounded-lg text-sm font-bold transition whitespace-nowrap ${activeTab === 'instructions' ? 'bg-blue-600 text-white' : 'text-slate-500'}`}>Instructions</button>
              <button onClick={() => setActiveTab('certificates')} className={`px-4 py-2 rounded-lg text-sm font-bold transition whitespace-nowrap ${activeTab === 'certificates' ? 'bg-blue-600 text-white' : 'text-slate-500'}`}>Certificates</button>
              <button onClick={() => setActiveTab('reports')} className={`px-4 py-2 rounded-lg text-sm font-bold transition whitespace-nowrap ${activeTab === 'reports' ? 'bg-blue-600 text-white' : 'text-slate-500'}`}>Reports</button>
          </div>
      </div>

      {/* STATS */}
      {activeTab === 'inspection' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
            <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200 flex justify-between"><div><p className="text-xs font-bold text-slate-400">TODAY'S EXPENSE</p><p className="text-3xl font-extrabold text-slate-800">Rs. {stats.daily_expense.toLocaleString()}</p></div><div className="p-3 bg-green-50 text-green-600 rounded-xl"><ShoppingCart/></div></div>
            <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200 flex justify-between"><div><p className="text-xs font-bold text-slate-400">LAST CHECK</p><p className={`text-3xl font-extrabold ${stats.last_inspection === 'Pass' ? 'text-green-600' : 'text-red-600'}`}>{stats.last_inspection}</p></div><div className="p-3 bg-orange-50 text-orange-600 rounded-xl"><ClipboardCheck/></div></div>
        </div>
      )}

      {/* --- TAB 1: INSPECTION --- */}
      {activeTab === 'inspection' && (
          <div className="bg-white p-8 rounded-3xl shadow-xl border border-slate-200 max-w-5xl mx-auto">
              <h2 className="text-xl font-bold text-slate-800 mb-6 flex items-center gap-2 border-b pb-4"><ClipboardCheck/> <span>Daily Hygiene Checklist</span></h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {checklistItems.map((item) => (
                      <div key={item.id} onClick={() => setInspectionData(p => ({ ...p, [item.id]: !p[item.id] }))} className={`p-4 rounded-xl border-2 cursor-pointer flex flex-row-reverse justify-between items-start gap-4 transition-all ${inspectionData[item.id] ? 'border-green-500 bg-green-50 shadow-md' : 'border-slate-100 hover:border-blue-200'}`}>
                          <span className="font-medium text-right w-full text-base font-urdu text-slate-800 leading-relaxed">{item.label}</span>
                          <div className={`w-6 h-6 shrink-0 rounded-full border-2 flex items-center justify-center mt-1 ${inspectionData[item.id] ? 'bg-green-500 border-green-500' : 'border-slate-300'}`}>{inspectionData[item.id] && <CheckCircle size={14} className="text-white"/>}</div>
                      </div>
                  ))}
              </div>
              <textarea className="w-full mt-6 border p-4 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none" placeholder="Supervisor Remarks..." value={remarks} onChange={e => setRemarks(e.target.value)}></textarea>
              <button onClick={submitInspection} className="w-full mt-6 bg-slate-900 text-white font-bold py-4 rounded-xl shadow-lg hover:bg-black transition">Submit Inspection Report</button>
          </div>
      )}

      {/* --- TAB 2: STOCK (With Delete) --- */}
      {activeTab === 'stock' && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
              <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200 h-fit">
                  <h3 className="font-bold text-lg mb-4 flex items-center gap-2"><Plus size={18}/> Add Item</h3>
                  <div className="space-y-4">
                      <input type="text" placeholder="Item Name" className="w-full border p-3 rounded-xl font-bold" value={stockForm.item_name} onChange={e => setStockForm({...stockForm, item_name: e.target.value})}/>
                      <div className="grid grid-cols-2 gap-2">
                          <input type="number" placeholder="Qty" className="w-full border p-3 rounded-xl" value={stockForm.quantity} onChange={e => setStockForm({...stockForm, quantity: e.target.value})}/>
                          <select className="w-full border p-3 rounded-xl bg-white" value={stockForm.unit} onChange={e => setStockForm({...stockForm, unit: e.target.value})}><option>kg</option><option>liters</option><option>packets</option><option>dozen</option></select>
                      </div>
                      <input type="number" placeholder="Price per Unit" className="w-full border p-3 rounded-xl" value={stockForm.price} onChange={e => setStockForm({...stockForm, price: e.target.value})}/>
                      <div className="bg-slate-100 p-4 rounded-xl flex justify-between font-bold"><span>Total</span><span>Rs. {stockTotal.toLocaleString()}</span></div>
                      <button onClick={submitStock} className="w-full bg-blue-600 text-white font-bold py-3 rounded-xl">Save</button>
                  </div>
              </div>
              <div className="lg:col-span-2 bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
                  <div className="p-4 bg-slate-50 font-bold border-b text-slate-700">Stock History</div>
                  <table className="w-full text-left text-sm"><thead className="bg-slate-50 text-slate-500 font-bold"><tr><th className="p-4">Date</th><th className="p-4">Item</th><th className="p-4">Qty</th><th className="p-4 text-right">Price</th><th className="p-4">Action</th></tr></thead>
                      <tbody className="divide-y divide-slate-100">{stockList.map(item => (
                          <tr key={item.id} className="hover:bg-slate-50">
                              <td className="p-4 text-slate-500">{formatDate(item.purchase_date)}</td>
                              <td className="p-4 font-bold">{item.item_name}</td>
                              <td className="p-4">{item.quantity} {item.unit}</td>
                              <td className="p-4 text-right font-bold text-green-700">Rs. {item.total_price.toLocaleString()}</td>
                              <td className="p-4"><button onClick={() => deleteStock(item.id)} className="text-red-500 hover:bg-red-50 p-2 rounded-lg"><Trash2 size={16}/></button></td>
                          </tr>))}
                      </tbody>
                  </table>
              </div>
          </div>
      )}

      {/* --- TAB 3: TEMP & LR (MANUAL INPUT) --- */}
      {activeTab === 'temp' && (
          <div className="bg-white p-8 rounded-3xl shadow-xl border border-slate-200 max-w-5xl mx-auto animate-in fade-in">
              <h2 className="text-2xl font-extrabold text-slate-800 mb-6 flex items-center gap-3 border-b pb-4"><Thermometer className="text-blue-600" size={28}/> <span>Temperature & Quality</span></h2>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
                  <div className="bg-blue-50 p-6 rounded-2xl border border-blue-100">
                      <div className="flex items-center gap-2 mb-4 text-blue-700"><Snowflake size={20}/><h3 className="font-bold text-lg">Cold Storage</h3></div>
                      <div className="space-y-4">
                          <div><label className="text-xs font-bold text-blue-400 uppercase">Deep Freezer (-18°C)</label><input type="text" className="w-full border-2 border-blue-200 p-2 rounded-lg focus:border-blue-500 outline-none font-mono" placeholder="e.g. -18" value={tempForm.deep_freezer} onChange={e => setTempForm({...tempForm, deep_freezer: e.target.value})}/></div>
                          <div><label className="text-xs font-bold text-blue-400 uppercase">Fridge Upper (-1°C)</label><input type="text" className="w-full border-2 border-blue-200 p-2 rounded-lg focus:border-blue-500 outline-none font-mono" placeholder="e.g. -2" value={tempForm.fridge_upper} onChange={e => setTempForm({...tempForm, fridge_upper: e.target.value})}/></div>
                          <div><label className="text-xs font-bold text-blue-400 uppercase">Fridge Lower (5°C)</label><input type="text" className="w-full border-2 border-blue-200 p-2 rounded-lg focus:border-blue-500 outline-none font-mono" placeholder="e.g. 4" value={tempForm.fridge_lower} onChange={e => setTempForm({...tempForm, fridge_lower: e.target.value})}/></div>
                      </div>
                  </div>
                  <div className="bg-orange-50 p-6 rounded-2xl border border-orange-100">
                      <div className="flex items-center gap-2 mb-4 text-orange-700"><Flame size={20}/><h3 className="font-bold text-lg">Hot Food</h3></div>
                      <div className="space-y-4">
                          <div><label className="text-xs font-bold text-orange-400 uppercase">Cooking Temp (&gt; 70°C)</label><input type="text" className="w-full border-2 border-orange-200 p-2 rounded-lg focus:border-orange-500 outline-none font-mono" placeholder="e.g. 75" value={tempForm.cooking} onChange={e => setTempForm({...tempForm, cooking: e.target.value})}/></div>
                          <div><label className="text-xs font-bold text-orange-400 uppercase">Serving Temp (&gt; 63°C)</label><input type="text" className="w-full border-2 border-orange-200 p-2 rounded-lg focus:border-orange-500 outline-none font-mono" placeholder="e.g. 65" value={tempForm.serving} onChange={e => setTempForm({...tempForm, serving: e.target.value})}/></div>
                      </div>
                  </div>
                  <div className="bg-green-50 p-6 rounded-2xl border border-green-100">
                      <div className="flex items-center gap-2 mb-4 text-green-700"><Droplets size={20}/><h3 className="font-bold text-lg">Quality</h3></div>
                      <div className="space-y-4">
                          <div><label className="text-xs font-bold text-green-500 uppercase">Washing Temp (45-50°C)</label><input type="text" className="w-full border-2 border-green-200 p-2 rounded-lg focus:border-green-500 outline-none font-mono" placeholder="e.g. 48" value={tempForm.washing} onChange={e => setTempForm({...tempForm, washing: e.target.value})}/></div>
                          <div className="pt-2 border-t border-green-200">
                              <label className="text-xs font-bold text-slate-800 uppercase flex justify-between"><span>Milk LR</span><span className="text-slate-400">Target: 32+</span></label>
                              <div className="flex gap-2">
                                  {/* LR INPUT */}
                                  <input type="text" className="w-1/2 border-2 border-slate-300 p-3 rounded-lg mt-1 font-bold text-lg text-center outline-none" placeholder="LR" value={tempForm.milk_lr} onChange={e => setTempForm({...tempForm, milk_lr: e.target.value})}/>
                                  
                                  {/* 🔥 MANUAL PERCENTAGE INPUT */}
                                  <div className="w-1/2 mt-1">
                                      <input 
                                        type="number"
                                        placeholder="Purity %" 
                                        className="w-full border-2 border-green-300 p-3 rounded-lg font-bold text-lg text-center outline-none text-green-700" 
                                        value={tempForm.milk_quality_percentage} 
                                        onChange={e => setTempForm({...tempForm, milk_quality_percentage: e.target.value})}
                                      />
                                  </div>
                              </div>
                          </div>
                      </div>
                  </div>
              </div>
              <div className="flex flex-col md:flex-row gap-4 items-center">
                  <textarea className="flex-1 border p-4 rounded-xl w-full focus:ring-2 focus:ring-blue-500 outline-none" placeholder="Any deviation or remarks..." value={tempForm.remarks} onChange={e => setTempForm({...tempForm, remarks: e.target.value})}></textarea>
                  <button onClick={submitTempLog} className="w-full md:w-auto px-8 bg-slate-900 text-white font-bold py-4 rounded-xl shadow-lg hover:bg-black transition whitespace-nowrap">Save Readings</button>
              </div>
              <div className="mt-10 border-t pt-6"><h3 className="font-bold text-sm text-slate-500 mb-4 uppercase tracking-wider">Recent Monitoring Logs</h3>
                  <div className="overflow-hidden rounded-xl border border-slate-200"><table className="w-full text-sm text-left"><thead className="bg-slate-50 font-bold text-slate-600 border-b"><tr><th className="p-4">Date</th><th className="p-4">Time</th><th className="p-4">Freezer</th><th className="p-4">Cooking</th><th className="p-4">Milk LR</th><th className="p-4">Purity %</th><th className="p-4">Inspector</th></tr></thead><tbody className="divide-y divide-slate-100">{tempList.map(t => (<tr key={t.id} className="hover:bg-slate-50"><td className="p-4 font-mono text-slate-500">{formatDate(t.date)}</td><td className="p-4 font-mono text-slate-400">{t.time.slice(0,5)}</td><td className="p-4 font-bold text-blue-600">{t.deep_freezer_temp}°C</td><td className="p-4 font-bold text-orange-600">{t.cooking_temp}°C</td><td className="p-4 font-bold">{t.milk_lr}</td><td className="p-4 font-bold text-green-600">{t.milk_quality_percentage}%</td><td className="p-4 text-xs text-slate-500">{t.checked_by}</td></tr>))}</tbody></table></div>
              </div>
          </div>
      )}

      {/* --- TAB 4: INSTRUCTIONS (NEW) --- */}
      {activeTab === 'instructions' && (
          <div className="max-w-4xl mx-auto">
              <div className="bg-white p-6 rounded-2xl shadow-lg border border-slate-200 mb-8">
                  <h3 className="font-bold text-lg mb-4 flex items-center gap-2"><BookOpen size={20}/> Add New Instruction</h3>
                  <div className="flex gap-4">
                      <input type="text" placeholder="Write instruction in Urdu..." className="flex-1 border-2 border-slate-200 p-4 rounded-xl font-urdu text-right text-lg focus:border-blue-500 outline-none" value={instructionText} onChange={e => setInstructionText(e.target.value)} dir="rtl"/>
                      <button onClick={addInstruction} className="bg-blue-600 text-white px-6 rounded-xl font-bold hover:bg-blue-700 transition">Add</button>
                  </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {instructionsList.map(ins => (
                      <div key={ins.id} className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200 relative group hover:border-blue-300 transition">
                          <p className="font-urdu text-right text-xl leading-loose text-slate-800">{ins.instruction_text}</p>
                          <div className="flex justify-between items-center mt-4 pt-4 border-t border-slate-100">
                              <span className="text-xs font-bold text-slate-400">{formatDate(ins.added_date)}</span>
                              <button onClick={() => deleteInstruction(ins.id)} className="text-red-400 hover:text-red-600 hover:bg-red-50 p-2 rounded-full transition"><Trash2 size={16}/></button>
                          </div>
                      </div>
                  ))}
                  {instructionsList.length === 0 && <div className="col-span-full text-center py-20 text-slate-400">No instructions added yet.</div>}
              </div>
          </div>
      )}

      {/* --- TAB 5: CERTIFICATES (NEW) --- */}
      {activeTab === 'certificates' && (
          <div className="max-w-4xl mx-auto">
              <div className="bg-white p-8 rounded-3xl shadow-xl border border-slate-200 mb-8">
                  <h3 className="font-bold text-xl mb-6 flex items-center gap-2 text-slate-800"><ShieldCheck className="text-blue-600"/> Upload Certificates</h3>
                  <div className="flex flex-col md:flex-row gap-4 items-end">
                      <div className="flex-1 w-full">
                          <label className="text-xs font-bold text-slate-400 uppercase mb-1 block">Certificate Title</label>
                          <input type="text" placeholder="e.g. Medical Certificate - Ali" className="w-full border-2 border-slate-200 p-3 rounded-xl font-bold" value={certTitle} onChange={e => setCertTitle(e.target.value)}/>
                      </div>
                      <div className="flex-1 w-full">
                          <label className="text-xs font-bold text-slate-400 uppercase mb-1 block">PDF / Image File</label>
                          <input type="file" className="w-full border-2 border-slate-200 p-2 rounded-xl bg-slate-50" onChange={e => setCertFile(e.target.files[0])}/>
                      </div>
                      <button onClick={uploadCertificate} className="bg-slate-900 text-white px-8 py-3.5 rounded-xl font-bold hover:bg-black transition flex items-center gap-2"><Upload size={18}/> Upload</button>
                  </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {certificates.map(cert => (
                      <div key={cert.id} className="bg-white p-5 rounded-2xl border border-slate-200 hover:border-blue-400 transition flex items-center justify-between shadow-sm">
                          <div className="flex items-center gap-4">
                              <div className="bg-blue-50 p-3 rounded-xl text-blue-600"><FileText size={24}/></div>
                              <div>
                                  <h4 className="font-bold text-slate-800">{cert.title}</h4>
                                  <p className="text-xs text-slate-400">{formatDate(cert.upload_date)}</p>
                              </div>
                          </div>
                          <div className="flex gap-2">
                              <a href={`http://localhost:8000/${cert.file_path}`} target="_blank" rel="noreferrer" className="p-2 bg-slate-100 hover:bg-blue-100 text-slate-600 hover:text-blue-600 rounded-lg transition"><Download size={18}/></a>
                              <button onClick={() => deleteCertificate(cert.id)} className="p-2 bg-red-50 hover:bg-red-100 text-red-500 rounded-lg transition"><Trash2 size={18}/></button>
                          </div>
                      </div>
                  ))}
                  {certificates.length === 0 && <div className="col-span-full text-center py-20 text-slate-400">No certificates uploaded yet.</div>}
              </div>
          </div>
      )}

      {/* --- TAB 6: REPORTS --- */}
      {activeTab === 'reports' && (
          <div className="bg-white p-8 rounded-3xl shadow-xl border border-slate-200 max-w-3xl mx-auto text-center">
              <div className="mb-8"><h2 className="text-2xl font-extrabold text-slate-800">Reports Center</h2><p className="text-slate-500">Generate PDF records.</p></div>
              <div className="bg-slate-50 p-6 rounded-2xl mb-8 flex justify-center gap-4">
                  <div><label className="block text-xs font-bold text-slate-400">From</label><input type="date" className="p-3 rounded-lg border font-bold" value={reportDates.start} onChange={e => setReportDates({...reportDates, start: e.target.value})} /><p className="text-[10px] text-blue-600 mt-1">{formatDate(reportDates.start)}</p></div>
                  <div><label className="block text-xs font-bold text-slate-400">To</label><input type="date" className="p-3 rounded-lg border font-bold" value={reportDates.end} onChange={e => setReportDates({...reportDates, end: e.target.value})} /><p className="text-[10px] text-blue-600 mt-1">{formatDate(reportDates.end)}</p></div>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="p-6 border rounded-2xl hover:border-blue-500 cursor-pointer" onClick={() => downloadReport('stock')}><h3 className="font-bold">Inventory Report</h3><p className="text-xs text-slate-400 mt-1">Stock history</p></div>
                  <div className="p-6 border rounded-2xl hover:border-green-500 cursor-pointer" onClick={() => downloadReport('inspection')}><h3 className="font-bold">Inspection Report</h3><p className="text-xs text-slate-400 mt-1">Hygiene logs</p></div>
                  <div className="p-6 border rounded-2xl hover:border-purple-500 cursor-pointer" onClick={() => downloadReport('temperature')}><h3 className="font-bold">Temp & LR Report</h3><p className="text-xs text-slate-400 mt-1">Temperature logs</p></div>
              </div>
          </div>
      )}
    </div>
  );
}