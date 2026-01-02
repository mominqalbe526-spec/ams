import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { 
    Truck, Droplet, Wrench, Plus, AlertTriangle, FileText, Download, 
    ArrowLeft, Fuel, Activity, Calendar, DollarSign, Disc, Bell 
} from 'lucide-react';
import toast from 'react-hot-toast'; // 🔥 IMPORT TOAST

export default function VehicleTransport() {
  const [activeTab, setActiveTab] = useState('fleet');
  const [cars, setCars] = useState([]);
  const [healthData, setHealthData] = useState([]);
  
  // Alerts State
  const [alerts, setAlerts] = useState([]);
  const [showAlerts, setShowAlerts] = useState(false);

  // Profile Data
  const [selectedCarId, setSelectedCarId] = useState(null);
  const [carDetails, setCarDetails] = useState(null);

  // Report Filters
  const [reportDates, setReportDates] = useState({
      start: new Date().toISOString().split('T')[0],
      end: new Date().toISOString().split('T')[0]
  });
  const [reportType, setReportType] = useState('all');

  // Forms
  const [newCar, setNewCar] = useState({ make: '', model: '', plate_no: '', driver: '', current_odometer: '', expected_avg: '' });
  const [fuelForm, setFuelForm] = useState({ vehicle_id: '', odometer: '', liters: '', price_per_liter: '' });
  
  // UPDATED MAINTENANCE FORM (Added current_reading & target_km)
  const [maintForm, setMaintForm] = useState({ 
    vehicle_id: '', work_type: 'Oil Change', cost: '', 
    workshop: '', desc: '', current_reading: '', target_km: '' 
  });

  useEffect(() => { 
    fetchData(); 
    fetchAlerts(); // Check alerts on load
  }, []);

  const fetchData = async () => {
      try {
          const cRes = await axios.get('http://localhost:8000/vehicles/list');
          setCars(cRes.data);
          const hRes = await axios.get('http://localhost:8000/vehicles/health');
          setHealthData(hRes.data);
      } catch(err) { console.error(err); }
  };

  // --- NEW: FETCH ALERTS ---
  const fetchAlerts = async () => {
    try {
      const res = await axios.get('http://localhost:8000/vehicles/alerts/check');
      setAlerts(res.data);
    } catch(err) { console.error(err); }
  };

  const openProfile = async (carId) => {
      try {
          const res = await axios.get(`http://localhost:8000/vehicles/${carId}`);
          setCarDetails(res.data);
          setSelectedCarId(carId);
          setActiveTab('profile');
      } catch(err) { toast.error("Error loading history"); } // 🔥 TOAST
  };

  // --- ACTIONS ---
  const registerCar = async () => {
      if(!newCar.plate_no) return toast.error("Please fill required fields"); // 🔥 TOAST
      try {
          await axios.post('http://localhost:8000/vehicles/add', { ...newCar, current_odometer: parseInt(newCar.current_odometer), expected_avg: parseFloat(newCar.expected_avg) });
          toast.success("Vehicle Registered Successfully!"); // 🔥 TOAST
          setNewCar({ make: '', model: '', plate_no: '', driver: '', current_odometer: '', expected_avg: '' }); fetchData(); setActiveTab('fleet');
      } catch(err) { toast.error("Error registering vehicle"); } // 🔥 TOAST
  };

  const addFuel = async () => {
      try {
          const res = await axios.post('http://localhost:8000/vehicles/fuel', { ...fuelForm, vehicle_id: parseInt(fuelForm.vehicle_id), odometer: parseInt(fuelForm.odometer), liters: parseFloat(fuelForm.liters), price_per_liter: parseFloat(fuelForm.price_per_liter) });
          toast.success(`Fuel Logged! Avg: ${res.data.average} km/l`); // 🔥 TOAST SUCCESS
          setFuelForm({ vehicle_id: '', odometer: '', liters: '', price_per_liter: '' }); fetchData(); 
      } catch(err) { toast.error(err.response?.data?.detail || "Error adding fuel"); } // 🔥 TOAST ERROR
  };

  // --- UPDATED: ADD MAINTENANCE ---
  const addMaintenance = async () => {
      try {
          const formData = new FormData();
          formData.append('vehicle_id', maintForm.vehicle_id);
          formData.append('work_type', maintForm.work_type);
          formData.append('cost', maintForm.cost);
          formData.append('current_reading', maintForm.current_reading); // NEW
          formData.append('target_km', maintForm.target_km || 0);        // NEW
          formData.append('workshop', maintForm.workshop);
          formData.append('desc', maintForm.desc);

          await axios.post('http://localhost:8000/vehicles/maintenance', formData, {
            headers: { 'Content-Type': 'multipart/form-data' }
          });
          
          toast.success("Maintenance Recorded & Meter Updated!"); // 🔥 TOAST SUCCESS
          setMaintForm({ vehicle_id: '', work_type: 'Oil Change', cost: '', workshop: '', desc: '', current_reading: '', target_km: '' }); 
          fetchData(); 
          fetchAlerts(); // Refresh alerts
      } catch(err) { toast.error("Error recording maintenance"); console.error(err); } // 🔥 TOAST ERROR
  };

  // --- REPORTS & CALCS ---
  const downloadReport = async () => {
      if(!reportDates.start || !reportDates.end) return toast.error("Select Dates first"); // 🔥 TOAST
      try {
          const url = `http://localhost:8000/vehicles/report/download?vehicle_id=${selectedCarId}&start_date=${reportDates.start}&end_date=${reportDates.end}&report_type=${reportType}`;
          const res = await axios.get(url);
          window.open(res.data.url, '_blank');
          toast.success("Report Generated"); // 🔥 TOAST
      } catch(err) { toast.error("Error generating PDF"); } // 🔥 TOAST
  };

  const calculateCPK = () => {
      if(!carDetails) return 0;
      const totalFuel = carDetails.fuel_logs.reduce((acc, log) => acc + log.total_cost, 0);
      const totalMaint = carDetails.maintenance_logs.reduce((acc, log) => acc + log.cost, 0);
      if(carDetails.fuel_logs.length === 0) return 0;
      const startOdo = carDetails.fuel_logs[carDetails.fuel_logs.length - 1].odometer; 
      const currentOdo = carDetails.info.current_odometer;
      const kmRun = currentOdo - startOdo;
      if(kmRun <= 0) return 0;
      return (totalFuel + totalMaint) / kmRun;
  };

  return (
    <div className="p-6 bg-slate-50 min-h-screen font-sans text-slate-900">
      
      {/* HEADER (With Alert Bell) */}
      <div className="mb-8 flex flex-col md:flex-row justify-between items-end gap-4 relative z-50">
          <div className="flex items-center gap-6 w-full md:w-auto">
            <div>
              <h1 className="text-3xl font-extrabold text-slate-800 flex items-center gap-3">
                  <Truck className="text-blue-600" size={32}/> Transport Command Center
              </h1>
              <p className="text-slate-500 font-medium ml-11">Fleet Tracking & Smart Analytics</p>
            </div>
            
            {/* ALERT BELL */}
            <div className="relative ml-auto md:ml-0">
               <button onClick={() => setShowAlerts(!showAlerts)} className="p-3 bg-white rounded-full shadow-sm border border-slate-200 hover:bg-slate-50 relative">
                 <Bell className="text-slate-600" size={24} />
                 {alerts.length > 0 && (
                   <span className="absolute -top-1 -right-1 h-5 w-5 bg-red-500 text-white text-xs font-bold flex items-center justify-center rounded-full animate-pulse border-2 border-white">
                     {alerts.length}
                   </span>
                 )}
               </button>

               {/* ALERT DROPDOWN */}
               {showAlerts && (
                 <div className="absolute left-0 md:left-auto md:right-0 mt-3 w-80 bg-white rounded-xl shadow-2xl border border-slate-100 overflow-hidden transform transition-all z-50">
                    <div className="bg-slate-900 text-white p-3 text-sm font-bold flex justify-between">
                      <span>Maintenance Alerts</span>
                      <span className="bg-white/20 px-2 rounded text-xs">{alerts.length}</span>
                    </div>
                    <div className="max-h-60 overflow-y-auto">
                      {alerts.length === 0 ? (
                        <div className="p-6 text-center text-slate-400 text-sm">No Pending Alerts</div>
                      ) : (
                        alerts.map((alert, i) => (
                          <div key={i} className="p-3 border-b border-slate-50 hover:bg-slate-50">
                             <div className="flex justify-between font-bold text-sm text-slate-800">
                               <span>{alert.plate_no}</span>
                               <span className={`text-[10px] px-2 rounded-full ${alert.status === 'OVERDUE' ? 'bg-red-100 text-red-600' : 'bg-yellow-100 text-yellow-700'}`}>{alert.status}</span>
                             </div>
                             <p className="text-xs text-slate-500 mt-1">{alert.work_type}</p>
                             <p className={`text-xs font-bold mt-1 ${alert.remaining < 0 ? 'text-red-500' : 'text-blue-600'}`}>
                               {alert.remaining < 0 ? `${Math.abs(alert.remaining)} km Overdue!` : `${alert.remaining} km left`}
                             </p>
                          </div>
                        ))
                      )}
                    </div>
                 </div>
               )}
            </div>
          </div>
          
          {activeTab !== 'profile' && (
              <div className="flex bg-white p-1 rounded-xl shadow-sm border border-slate-200 overflow-x-auto">
                  <button onClick={() => setActiveTab('fleet')} className={`px-4 py-2 rounded-lg text-sm font-bold transition whitespace-nowrap ${activeTab === 'fleet' ? 'bg-blue-600 text-white' : 'text-slate-500 hover:bg-slate-100'}`}>Fleet Status</button>
                  <button onClick={() => setActiveTab('fuel')} className={`px-4 py-2 rounded-lg text-sm font-bold transition whitespace-nowrap ${activeTab === 'fuel' ? 'bg-blue-600 text-white' : 'text-slate-500 hover:bg-slate-100'}`}>Add Fuel</button>
                  <button onClick={() => setActiveTab('maintenance')} className={`px-4 py-2 rounded-lg text-sm font-bold transition whitespace-nowrap ${activeTab === 'maintenance' ? 'bg-blue-600 text-white' : 'text-slate-500 hover:bg-slate-100'}`}>Maintenance</button>
                  <button onClick={() => setActiveTab('register')} className={`px-4 py-2 rounded-lg text-sm font-bold transition whitespace-nowrap ${activeTab === 'register' ? 'bg-blue-600 text-white' : 'text-slate-500 hover:bg-slate-100'}`}>New Vehicle</button>
              </div>
          )}
      </div>

      {/* DASHBOARD GRID */}
      {activeTab === 'fleet' && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 animate-in fade-in">
              {healthData.map(car => (
                  <div key={car.id} onClick={() => openProfile(car.id)} className={`bg-white p-6 rounded-3xl shadow-lg border relative overflow-hidden cursor-pointer hover:shadow-2xl transition group ${car.status === 'Critical' ? 'border-red-400 ring-2 ring-red-100' : 'border-slate-100 hover:border-blue-500'}`}>
                      <div className={`absolute top-0 right-0 px-3 py-1 rounded-bl-xl text-[10px] font-bold uppercase tracking-wider ${car.status === 'Critical' ? 'bg-red-600 text-white' : car.status === 'Due Soon' ? 'bg-orange-500 text-white' : 'bg-green-500 text-white'}`}>{car.status}</div>
                      <div className="flex justify-between items-start mb-4 mt-2">
                          <div><h3 className="font-bold text-lg text-slate-800 group-hover:text-blue-600 transition">{car.name}</h3><p className="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1 mt-1"><Truck size={12}/> {car.driver}</p></div>
                          <div className="bg-slate-100 px-3 py-1 rounded-lg text-xs font-bold font-mono text-slate-600">{car.odometer.toLocaleString()} km</div>
                      </div>
                      <div className="space-y-4">
                          <div><div className="flex justify-between text-xs font-bold mb-1"><span className="text-slate-500">Engine Oil</span><span className={car.oil_health < 20 ? "text-red-500" : "text-green-600"}>{car.oil_health}%</span></div><div className="w-full bg-slate-100 h-2 rounded-full"><div className={`h-full rounded-full ${car.oil_health < 20 ? 'bg-red-500' : 'bg-green-500'}`} style={{width: `${car.oil_health}%`}}></div></div></div>
                          <div><div className="flex justify-between text-xs font-bold mb-1"><span className="text-slate-500">Tuning</span><span className={car.tuning_health < 20 ? "text-orange-500" : "text-blue-500"}>{car.tuning_health}%</span></div><div className="w-full bg-slate-100 h-2 rounded-full"><div className={`h-full rounded-full ${car.tuning_health < 20 ? 'bg-orange-500' : 'bg-blue-500'}`} style={{width: `${car.tuning_health}%`}}></div></div></div>
                          <div><div className="flex justify-between text-xs font-bold mb-1"><span className="text-slate-500 flex items-center gap-1"><Disc size={10}/> Tyres</span><span className={car.tyre_health < 20 ? "text-red-500" : "text-purple-500"}>{car.tyre_health}%</span></div><div className="w-full bg-slate-100 h-2 rounded-full"><div className={`h-full rounded-full ${car.tyre_health < 20 ? 'bg-red-500' : 'bg-purple-500'}`} style={{width: `${car.tyre_health}%`}}></div></div></div>
                      </div>
                  </div>
              ))}
          </div>
      )}

      {/* PROFILE TAB */}
      {activeTab === 'profile' && carDetails && (
          <div className="animate-in fade-in slide-in-from-bottom-4">
              <button onClick={() => setActiveTab('fleet')} className="mb-6 flex items-center gap-2 text-slate-500 font-bold hover:text-blue-600 transition bg-white px-4 py-2 rounded-lg shadow-sm border border-slate-200"><ArrowLeft size={18}/> Back to Fleet</button>
              
              <div className="bg-white p-8 rounded-3xl shadow-lg border border-slate-200 mb-8 flex flex-col lg:flex-row justify-between items-start lg:items-center relative overflow-hidden gap-6">
                  <div className="relative z-10">
                      <h2 className="text-4xl font-extrabold text-slate-800">{carDetails.info.make} {carDetails.info.model}</h2>
                      <p className="text-slate-500 font-medium text-lg mt-2 flex items-center gap-2">Plate: <span className="bg-slate-900 text-white px-2 py-0.5 rounded-md font-mono">{carDetails.info.plate_no}</span></p>
                  </div>
                  
                  <div className="relative z-10 bg-slate-50 p-4 rounded-2xl border border-slate-200 w-full lg:w-auto">
                      <h4 className="text-xs font-bold text-slate-400 uppercase mb-3 flex items-center gap-1"><FileText size={12}/> Generate Report</h4>
                      <div className="flex flex-col md:flex-row gap-3">
                          <input type="date" className="p-2 rounded-lg border text-sm font-bold" value={reportDates.start} onChange={e => setReportDates({...reportDates, start: e.target.value})}/>
                          <input type="date" className="p-2 rounded-lg border text-sm font-bold" value={reportDates.end} onChange={e => setReportDates({...reportDates, end: e.target.value})}/>
                          <select className="p-2 rounded-lg border text-sm font-bold bg-white" value={reportType} onChange={e => setReportType(e.target.value)}>
                              <option value="all">All Logs</option>
                              <option value="fuel">Fuel Only</option>
                              <option value="maintenance">Maintenance</option>
                          </select>
                          <button onClick={downloadReport} className="bg-blue-600 text-white px-4 py-2 rounded-lg font-bold flex items-center justify-center gap-2 hover:bg-blue-700 transition"><Download size={16}/> PDF</button>
                      </div>
                  </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
                  <div className="bg-blue-50 p-6 rounded-2xl border border-blue-100"><div className="flex items-center gap-2 mb-2 text-blue-700"><Fuel size={20}/><span className="font-bold text-xs uppercase">Fuel Cost</span></div><p className="text-xl font-extrabold text-slate-800">Rs. {carDetails.fuel_logs.reduce((acc, log) => acc + log.total_cost, 0).toLocaleString()}</p></div>
                  <div className="bg-orange-50 p-6 rounded-2xl border border-orange-100"><div className="flex items-center gap-2 mb-2 text-orange-700"><Wrench size={20}/><span className="font-bold text-xs uppercase">Maintenance</span></div><p className="text-xl font-extrabold text-slate-800">Rs. {carDetails.maintenance_logs.reduce((acc, log) => acc + log.cost, 0).toLocaleString()}</p></div>
                  <div className="bg-purple-50 p-6 rounded-2xl border border-purple-100"><div className="flex items-center gap-2 mb-2 text-purple-700"><Activity size={20}/><span className="font-bold text-xs uppercase">Cost / KM</span></div><p className="text-xl font-extrabold text-slate-800">Rs. {calculateCPK().toFixed(2)}</p></div>
                  <div className="bg-green-50 p-6 rounded-2xl border border-green-100"><div className="flex items-center gap-2 mb-2 text-green-700"><FileText size={20}/><span className="font-bold text-xs uppercase">Total Logs</span></div><p className="text-xl font-extrabold text-slate-800">{carDetails.fuel_logs.length + carDetails.maintenance_logs.length}</p></div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                  <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden h-96 overflow-y-auto">
                      <div className="p-4 bg-slate-50 font-bold text-slate-700 border-b sticky top-0">Fuel History</div>
                      <table className="w-full text-sm text-left"><thead className="bg-white text-slate-500 font-bold text-xs uppercase sticky top-0"><tr><th className="p-3">Date</th><th className="p-3">Odo</th><th className="p-3">Avg</th><th className="p-3 text-right">Cost</th></tr></thead>
                          <tbody className="divide-y divide-slate-100">{carDetails.fuel_logs.map(log => (<tr key={log.id}><td className="p-3 text-slate-500">{log.date}</td><td className="p-3 font-mono">{log.odometer}</td><td className={`p-3 font-bold ${log.calculated_average < carDetails.info.expected_average - 2 ? 'text-red-500' : 'text-green-600'}`}>{log.calculated_average}</td><td className="p-3 text-right font-bold">Rs. {log.total_cost.toLocaleString()}</td></tr>))}</tbody></table>
                  </div>
                  <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden h-96 overflow-y-auto">
                      <div className="p-4 bg-slate-50 font-bold text-slate-700 border-b sticky top-0">Maintenance History</div>
                      <table className="w-full text-sm text-left"><thead className="bg-white text-slate-500 font-bold text-xs uppercase sticky top-0"><tr><th className="p-3">Date</th><th className="p-3">Type</th><th className="p-3">Workshop</th><th className="p-3 text-right">Cost</th></tr></thead>
                          <tbody className="divide-y divide-slate-100">{carDetails.maintenance_logs.map(log => (<tr key={log.id}><td className="p-3 text-slate-500">{log.date}</td><td className="p-3 font-bold">{log.work_type}</td><td className="p-3 text-xs">{log.workshop_name}</td><td className="p-3 text-right font-bold text-orange-600">Rs. {log.cost.toLocaleString()}</td></tr>))}</tbody></table>
                  </div>
              </div>
          </div>
      )}

      {/* ADD FUEL FORM */}
      {activeTab === 'fuel' && (
          <div className="max-w-2xl mx-auto bg-white p-8 rounded-3xl shadow-xl border border-blue-50 mt-10 animate-in fade-in zoom-in">
              <h2 className="text-xl font-bold text-slate-800 mb-6 flex items-center gap-2"><Droplet className="text-blue-500"/> Fuel Entry</h2>
              <div className="space-y-4">
                  <select className="w-full border p-3 rounded-xl bg-slate-50 font-bold" value={fuelForm.vehicle_id} onChange={e => setFuelForm({...fuelForm, vehicle_id: e.target.value})}><option value="">-- Select Vehicle --</option>{cars.map(c => <option key={c.id} value={c.id}>{c.make} {c.model} - {c.plate_no}</option>)}</select>
                  <div className="grid grid-cols-2 gap-4"><input type="number" className="w-full border p-3 rounded-xl" placeholder="Odometer" value={fuelForm.odometer} onChange={e => setFuelForm({...fuelForm, odometer: e.target.value})}/><input type="number" className="w-full border p-3 rounded-xl" placeholder="Liters" value={fuelForm.liters} onChange={e => setFuelForm({...fuelForm, liters: e.target.value})}/></div>
                  <input type="number" className="w-full border p-3 rounded-xl" placeholder="Price per Liter" value={fuelForm.price_per_liter} onChange={e => setFuelForm({...fuelForm, price_per_liter: e.target.value})}/>
                  <button onClick={addFuel} className="w-full bg-blue-600 text-white font-bold py-4 rounded-xl shadow-lg">Save Fuel Log</button>
              </div>
          </div>
      )}

      {/* ADD MAINTENANCE FORM (UPDATED) */}
      {activeTab === 'maintenance' && (
          <div className="max-w-2xl mx-auto bg-white p-8 rounded-3xl shadow-xl border border-orange-50 mt-10 animate-in fade-in zoom-in">
              <h2 className="text-xl font-bold text-slate-800 mb-6 flex items-center gap-2"><Wrench className="text-orange-500"/> Record Maintenance</h2>
              <div className="space-y-4">
                  <select className="w-full border p-3 rounded-xl bg-slate-50 font-bold" value={maintForm.vehicle_id} onChange={e => setMaintForm({...maintForm, vehicle_id: e.target.value})}><option value="">-- Select Vehicle --</option>{cars.map(c => <option key={c.id} value={c.id}>{c.make} {c.model} ({c.plate_no})</option>)}</select>
                  
                  {/* New Inputs for Alerts Logic */}
                  <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="text-xs font-bold text-slate-500 ml-1">Current Meter Reading</label>
                        <input type="number" className="w-full border p-3 rounded-xl" placeholder="e.g. 50000" value={maintForm.current_reading} onChange={e => setMaintForm({...maintForm, current_reading: e.target.value})}/>
                      </div>
                      <div>
                        <label className="text-xs font-bold text-slate-500 ml-1">Alert Target (KM)</label>
                        <input type="number" className="w-full border p-3 rounded-xl" placeholder="e.g. 5000 (Next Oil Change)" value={maintForm.target_km} onChange={e => setMaintForm({...maintForm, target_km: e.target.value})}/>
                      </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                      <select className="w-full border p-3 rounded-xl bg-white" value={maintForm.work_type} onChange={e => setMaintForm({...maintForm, work_type: e.target.value})}><option>Oil Change</option><option>Tuning</option><option>Tyre Change</option><option>General Repair</option></select>
                      <input type="number" className="w-full border p-3 rounded-xl" placeholder="Cost" value={maintForm.cost} onChange={e => setMaintForm({...maintForm, cost: e.target.value})}/>
                  </div>
                  <input type="text" className="w-full border p-3 rounded-xl" placeholder="Workshop Name" value={maintForm.workshop} onChange={e => setMaintForm({...maintForm, workshop: e.target.value})}/>
                  <textarea className="w-full border p-3 rounded-xl" placeholder="Details..." value={maintForm.desc} onChange={e => setMaintForm({...maintForm, desc: e.target.value})}/>
                  <button onClick={addMaintenance} className="w-full bg-orange-500 text-white font-bold py-4 rounded-xl shadow-lg">Save & Set Alert</button>
              </div>
          </div>
      )}

      {/* REGISTER CAR FORM */}
      {activeTab === 'register' && (
          <div className="max-w-xl mx-auto bg-white p-8 rounded-3xl shadow-xl mt-10 animate-in fade-in zoom-in">
              <h3 className="font-bold text-lg mb-4">Register New Vehicle</h3>
              <div className="space-y-3">
                  <input type="text" placeholder="Make" className="w-full border p-3 rounded-xl" value={newCar.make} onChange={e => setNewCar({...newCar, make: e.target.value})}/>
                  <input type="text" placeholder="Model" className="w-full border p-3 rounded-xl" value={newCar.model} onChange={e => setNewCar({...newCar, model: e.target.value})}/>
                  <input type="text" placeholder="Plate No" className="w-full border p-3 rounded-xl" value={newCar.plate_no} onChange={e => setNewCar({...newCar, plate_no: e.target.value})}/>
                  <input type="text" placeholder="Driver" className="w-full border p-3 rounded-xl" value={newCar.driver} onChange={e => setNewCar({...newCar, driver: e.target.value})}/>
                  <div className="grid grid-cols-2 gap-3"><input type="number" placeholder="Odometer" className="w-full border p-3 rounded-xl" value={newCar.current_odometer} onChange={e => setNewCar({...newCar, current_odometer: e.target.value})}/><input type="number" placeholder="Exp Avg" className="w-full border p-3 rounded-xl" value={newCar.expected_avg} onChange={e => setNewCar({...newCar, expected_avg: e.target.value})}/></div>
                  <button onClick={registerCar} className="w-full bg-slate-900 text-white font-bold py-3 rounded-xl mt-4">Register</button>
              </div>
          </div>
      )}
    </div>
  );
}