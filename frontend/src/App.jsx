import React, { useState, useEffect } from 'react';
import { Toaster } from 'react-hot-toast'; // 🔥 1. IMPORT TOASTER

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
import Reports from './components/Reports'; 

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

  // 🔥 SPECIAL VIEW: If URL is exactly "/company-profile", show it without login
  if (window.location.pathname === '/company-profile') {
      return <AdminProfile publicView={true} />;
  }

  // If not logged in, show Login Screen
  if (!isAuthenticated) {
    return (
        <>
            {/* 🔥 Toaster added here too for Login errors */}
            <Toaster position="top-center" reverseOrder={false} />
            <Login onLogin={handleLogin} />
        </>
    );
  }

  return (
    <div className="flex h-screen overflow-hidden bg-slate-50 font-sans text-slate-900">
      
      {/* 🔥 2. GLOBAL TOASTER CONFIGURATION */}
      <Toaster 
        position="top-center" 
        reverseOrder={false} 
        toastOptions={{
            duration: 4000,
            style: {
                background: '#333',
                color: '#fff',
                borderRadius: '10px',
                fontWeight: 'bold',
            },
            success: {
                style: {
                    background: '#10B981', // Green for Success
                },
            },
            error: {
                style: {
                    background: '#EF4444', // Red for Error
                },
            },
        }}
      />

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