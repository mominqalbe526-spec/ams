import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { FileSpreadsheet, Calendar, User, Download } from 'lucide-react';

export default function Reports() {
  const [employees, setEmployees] = useState([]);
  const [filters, setFilters] = useState({
      startDate: '',
      endDate: '',
      empId: ''
  });
  const [loading, setLoading] = useState(false);

  useEffect(() => {
      axios.get('http://localhost:8000/employees/').then(res => setEmployees(res.data));
  }, []);

  const handleDownload = async () => {
      if(!filters.startDate || !filters.endDate) return alert("Please select dates");
      setLoading(true);
      try {
          // Construct URL params
          let url = `http://localhost:8000/reports/export/excel?start_date=${filters.startDate}&end_date=${filters.endDate}`;
          if(filters.empId) url += `&emp_id=${filters.empId}`;

          const res = await axios.get(url, { responseType: 'blob' });
          
          // Create download link
          const href = window.URL.createObjectURL(res.data);
          const link = document.createElement('a');
          link.href = href;
          link.setAttribute('download', `AMS_Report_${filters.startDate}_${filters.endDate}.xlsx`);
          document.body.appendChild(link);
          link.click();
          document.body.removeChild(link);
      } catch(err) {
          alert("Error generating report");
      } finally {
          setLoading(false);
      }
  };

  return (
    <div className="p-8 bg-slate-50 min-h-screen">
      <div className="mb-8">
        <h1 className="text-3xl font-extrabold text-slate-800">Reports & Analytics</h1>
        <p className="text-slate-500">Export attendance and performance data.</p>
      </div>

      <div className="bg-white p-8 rounded-3xl shadow-xl border border-slate-200 max-w-2xl mx-auto">
          <div className="flex items-center gap-3 mb-6 pb-4 border-b border-slate-100">
              <div className="p-3 bg-green-50 text-green-600 rounded-xl"><FileSpreadsheet size={24}/></div>
              <div>
                  <h3 className="text-lg font-bold text-slate-800">Excel Export Wizard</h3>
                  <p className="text-xs text-slate-400">Generate detailed spreadsheets</p>
              </div>
          </div>

          <div className="space-y-6">
              <div className="grid grid-cols-2 gap-4">
                  <div>
                      <label className="text-xs font-bold text-slate-500 uppercase mb-1 block">From Date</label>
                      <input type="date" className="w-full p-3 border rounded-xl outline-none focus:ring-2 focus:ring-blue-500 bg-slate-50" 
                          onChange={(e) => setFilters({...filters, startDate: e.target.value})}
                      />
                  </div>
                  <div>
                      <label className="text-xs font-bold text-slate-500 uppercase mb-1 block">To Date</label>
                      <input type="date" className="w-full p-3 border rounded-xl outline-none focus:ring-2 focus:ring-blue-500 bg-slate-50"
                          onChange={(e) => setFilters({...filters, endDate: e.target.value})}
                      />
                  </div>
              </div>

              <div>
                  <label className="text-xs font-bold text-slate-500 uppercase mb-1 block">Filter by Employee (Optional)</label>
                  <select className="w-full p-3 border rounded-xl outline-none focus:ring-2 focus:ring-blue-500 bg-slate-50"
                      onChange={(e) => setFilters({...filters, empId: e.target.value})}
                  >
                      <option value="">All Employees</option>
                      {employees.map(e => <option key={e.id} value={e.id}>{e.name} ({e.designation})</option>)}
                  </select>
              </div>

              <button 
                  onClick={handleDownload}
                  disabled={loading}
                  className="w-full bg-green-600 hover:bg-green-700 text-white font-bold py-4 rounded-xl shadow-lg transition flex items-center justify-center gap-2"
              >
                  {loading ? 'Generating File...' : <><Download size={20}/> Download Excel Report</>}
              </button>
          </div>
      </div>
    </div>
  );
}