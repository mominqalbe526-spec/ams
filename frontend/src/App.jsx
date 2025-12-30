import React, { useState, useEffect } from 'react';

// --- CORE LAYOUT COMPONENTS ---
import Sidebar from './components/Sidebar';
import Header from './components/Header';
import Login from './components/Login';
import AdminChat from './components/AdminChat'; 

// --- MODULE COMPONENTS ---
import AdminProfile from './components/AdminProfile';
import Dashboard from './components/Dashboard';       // Daily Operations (Attendance/Cash)
import AdminDashboard from './components/AdminDashboard'; // Financials & Audit
import EmployeeTable from './components/EmployeeTable';
import AttendanceRegister from './components/AttendanceRegister';
import PayrollManager from './components/PayrollManager';
import CanteenManagement from './components/CanteenManagement';
import ClinicalInventory from './components/ClinicalInventory';
import VehicleTransport from './components/VehicleTransport';
import Reports from './components/Reports'; // Make sure you have this component, or create a placeholder

function App() {
  // --- STATE MANAGEMENT ---
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [userRole, setUserRole] = useState('viewer');
  const [activeTab, setActiveTab] = useState('dashboard');
  const [isSidebarOpen, setIsSidebarOpen] = useState(true); // For responsive toggle

  // 1. Check Login Status on Load
  useEffect(() => {
    const token = localStorage.getItem('token');
    const role = localStorage.getItem('userRole');
    if (token) {
        setIsAuthenticated(true);
        setUserRole(role || 'viewer');
    }
  }, []);

  // 2. Handle Login
  const handleLogin = (role) => {
    setIsAuthenticated(true);
    setUserRole(role);
    localStorage.setItem('userRole', role);
    setActiveTab('dashboard'); // Reset to home on login
  };

  // 3. Handle Logout
  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('userRole');
    setIsAuthenticated(false);
    setUserRole('viewer');
    setActiveTab('dashboard');
  };

  // If not logged in, show Login Screen
  if (!isAuthenticated) {
    return <Login onLogin={handleLogin} />;
  }

  return (
    <div className="flex h-screen overflow-hidden bg-slate-50 font-sans text-slate-900">
      
      {/* --- SIDEBAR (Responsive) --- */}
      <div className={`${isSidebarOpen ? 'translate-x-0' : '-translate-x-full'} md:translate-x-0 fixed md:relative z-50 transition-transform duration-300 ease-in-out h-full`}>
          <Sidebar 
            activeTab={activeTab} 
            onTabChange={setActiveTab} 
            onLogout={handleLogout} 
            userRole={userRole}
          />
      </div>
      
      {/* --- MAIN CONTENT AREA --- */}
      <div className="flex-1 flex flex-col h-screen overflow-hidden relative w-full">
        
        {/* TOP HEADER (Search, Clock, Profile) */}
        <Header 
            userRole={userRole} 
            onTabChange={setActiveTab} // This connects the Global Search to navigation
            activeTab={activeTab}
            toggleSidebar={() => setIsSidebarOpen(!isSidebarOpen)}
        />

        {/* DYNAMIC MODULE RENDERING */}
        <main className="flex-1 overflow-y-auto scroll-smooth bg-slate-50 p-0 relative">
            
            {/* Main Dashboards */}
            {activeTab === 'dashboard' && <Dashboard />}
            {activeTab === 'admin' && <AdminDashboard />}
            
            {/* HR & Staff Modules */}
            {activeTab === 'attendance' && <AttendanceRegister />}
            {activeTab === 'employees' && <EmployeeTable />}
            {activeTab === 'payroll' && <PayrollManager />}
            
            {/* Operations Modules */}
            {activeTab === 'canteen' && <CanteenManagement />}
            {activeTab === 'clinical' && <ClinicalInventory />}
            {activeTab === 'vehicles' && <VehicleTransport />} 
            
            {/* Analytics */}
            {activeTab === 'reports' && <Reports />}
            {/* ... Baki Modules ... */}
            {activeTab === 'profile' && <AdminProfile />} 

        </main>

        {/* AI CHATBOT (Floating Overlay) */}
        <div className="fixed bottom-6 right-6 z-50">
            <AdminChat />
        </div>

      </div>
    </div>
  );
}

export default App;