import React from 'react';
import { 
  MapPin, Phone, Mail, Award, TrendingUp, Users, 
  Quote, Calendar, ShieldCheck, Globe, ArrowLeft 
} from 'lucide-react';

// 🔥 Receive Prop: publicView
export default function AdminProfile({ publicView = false }) {
  
  // Dynamic Back Handler
  const handleBack = () => {
      if (publicView) {
          window.location.href = '/login'; // Go to Login if public
      } else {
          // Just reload or navigate back (In App.jsx, activeTab handles it)
          window.location.reload(); 
      }
  };

  return (
    <div className="min-h-screen bg-slate-50 font-sans pb-20 animate-in fade-in duration-500 relative">
      
      {/* --- HERO BANNER (Royal Tribute Style) --- */}
      <div className="relative h-80 bg-gradient-to-r from-slate-900 via-blue-900 to-slate-900 overflow-hidden">
        
        {/* 🔥 BACK BUTTON (Absolute Position) */}
        <button 
            onClick={() => window.location.href = publicView ? '/' : '/'} // Simple redirect
            className="absolute top-6 left-6 z-50 flex items-center gap-2 text-white/80 hover:text-white bg-white/10 hover:bg-white/20 px-4 py-2 rounded-full transition backdrop-blur-md"
        >
            <ArrowLeft size={18}/>
            <span className="text-sm font-bold">{publicView ? "Back to Login" : "Back to Dashboard"}</span>
        </button>

        {/* Abstract Background Patterns */}
        <div className="absolute inset-0 opacity-20 bg-[url('https://www.transparenttextures.com/patterns/cubes.png')]"></div>
        <div className="absolute top-0 right-0 w-96 h-96 bg-blue-500 rounded-full mix-blend-overlay filter blur-3xl opacity-20 -mr-20 -mt-20"></div>
        <div className="absolute bottom-0 left-0 w-72 h-72 bg-amber-500 rounded-full mix-blend-overlay filter blur-3xl opacity-10 -ml-20 -mb-20"></div>

        <div className="absolute inset-0 flex flex-col items-center justify-center text-center z-10 pt-10">
            <h1 className="text-4xl md:text-5xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-amber-200 to-yellow-500 tracking-tight mb-2 drop-shadow-sm">
                ABDUL MAJEED & SONS
            </h1>
            <p className="text-blue-200 text-sm md:text-base font-medium tracking-[0.3em] uppercase opacity-80">
                Legacy of Excellence Since 1990
            </p>
        </div>
      </div>

      {/* --- PROFILE CONTAINER --- */}
      <div className="max-w-5xl mx-auto px-6 -mt-32 relative z-20">
        
        {/* Main Card */}
        <div className="bg-white rounded-3xl shadow-2xl border border-slate-100 overflow-hidden">
            
            {/* Header: Photo & Name */}
            <div className="flex flex-col md:flex-row items-center md:items-end gap-6 p-8 pb-0 md:pl-12">
                
                {/* PROFILE PICTURE (The Tribute) */}
                <div className="relative group">
                    <div className="w-48 h-48 rounded-full border-4 border-white shadow-2xl bg-slate-200 overflow-hidden relative z-10">
                        {/* ----------------------------------------------------------- */}
                        {/* NOTE: Yahan Owner ki Original Picture lagani hai 'src' mein */}
                        {/* ----------------------------------------------------------- */}
                        <img 
                            src="https://img.freepik.com/free-photo/portrait-senior-man-looking-camera_23-2148036668.jpg" 
                            alt="Founder" 
                            className="w-full h-full object-cover transition transform group-hover:scale-110 duration-700"
                        />
                    </div>
                    {/* Gold Badge */}
                    <div className="absolute bottom-4 right-2 z-20 bg-amber-500 text-white p-2 rounded-full shadow-lg border-2 border-white">
                        <Award size={24} />
                    </div>
                </div>

                {/* Name & Title */}
                <div className="text-center md:text-left pb-8 flex-1">
                    <h2 className="text-3xl font-extrabold text-slate-800">Mr. Abdul Majeed</h2>
                    <p className="text-blue-600 font-bold text-lg mb-4">Founder & Chairman</p>
                    
                    <div className="flex flex-wrap justify-center md:justify-start gap-3">
                        <Badge icon={<ShieldCheck size={14}/>} label="Visionary Leader" color="bg-slate-100 text-slate-600"/>
                        <Badge icon={<Globe size={14}/>} label="Enterprise Owner" color="bg-blue-50 text-blue-600"/>
                        <Badge icon={<Award size={14}/>} label="35+ Years Service" color="bg-amber-50 text-amber-600"/>
                    </div>
                </div>
            </div>

            <hr className="border-slate-100 my-6 mx-8"/>

            {/* --- FOUNDER'S MESSAGE / TRIBUTE TEXT --- */}
            <div className="px-8 md:px-12 pb-10">
                <div className="relative bg-slate-50 p-8 rounded-2xl border border-slate-100">
                    <Quote className="absolute top-4 left-4 text-slate-200" size={40} />
                    <p className="text-slate-600 text-lg italic text-center relative z-10 leading-relaxed font-medium">
                        "Success is not just about building a business; it's about building a family of dedicated people. 
                        Our journey started with a simple vision: <span className="text-slate-900 font-bold">Honesty, Quality, and Discipline.</span> 
                        Today, AMS stands as a testament to that promise. Every employee here is part of my legacy."
                    </p>
                    <div className="mt-4 text-center">
                        <span className="font-signature text-2xl text-slate-400">Abdul Majeed</span>
                    </div>
                </div>
            </div>

        </div>

        {/* --- COMPANY STATS (The Empire) --- */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-8">
            <InfoCard 
                icon={<Users className="text-blue-500"/>} 
                label="Total Workforce" 
                value="150+" 
                desc="Dedicated Professionals"
            />
            <InfoCard 
                icon={<Calendar className="text-green-500"/>} 
                label="Established In" 
                value="1990" 
                desc="3 Decades of Trust"
            />
            <InfoCard 
                icon={<TrendingUp className="text-amber-500"/>} 
                label="Business Growth" 
                value="AAA+" 
                desc="Top Rated Enterprise"
            />
        </div>

        {/* --- CONTACT & FOOTER --- */}
        <div className="mt-8 bg-slate-900 rounded-3xl p-8 text-white shadow-2xl relative overflow-hidden">
            <div className="absolute top-0 right-0 p-10 opacity-5">
                <Globe size={200} />
            </div>
            
            <div className="relative z-10 flex flex-col md:flex-row justify-between items-center gap-8">
                <div>
                    <h3 className="text-2xl font-bold mb-2">Contact Head Office</h3>
                    <p className="text-slate-400 text-sm">Abdul Majeed & Sons Enterprise</p>
                </div>
                
                <div className="flex flex-col md:flex-row gap-6">
                    <ContactItem icon={<Phone/>} text="+92 300 1234567" label="Direct Line" />
                    <ContactItem icon={<Mail/>} text="chairman@ams-group.com" label="Official Email" />
                    <ContactItem icon={<MapPin/>} text="Industrial Estate, Pakistan" label="Headquarters" />
                </div>
            </div>
            
            <div className="mt-8 pt-6 border-t border-slate-700 text-center md:text-left flex flex-col md:flex-row justify-between items-center text-xs text-slate-500">
                <p>&copy; 2025 AMS ERP System. All Rights Reserved.</p>
                <p>Designed with ❤️ for AMS Legacy</p>
            </div>
        </div>

      </div>
    </div>
  );
}

// --- HELPER COMPONENTS ---
const Badge = ({ icon, label, color }) => (
    <span className={`px-3 py-1.5 rounded-full text-xs font-bold uppercase tracking-wider flex items-center gap-2 ${color}`}>
        {icon} {label}
    </span>
);

const InfoCard = ({ icon, label, value, desc }) => (
    <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 flex items-center gap-5 hover:shadow-md transition duration-300">
        <div className="p-4 bg-slate-50 rounded-xl">{icon}</div>
        <div>
            <p className="text-xs font-bold text-slate-400 uppercase">{label}</p>
            <h4 className="text-2xl font-extrabold text-slate-800">{value}</h4>
            <p className="text-xs text-slate-500">{desc}</p>
        </div>
    </div>
);

const ContactItem = ({ icon, text, label }) => (
    <div className="flex items-center gap-3">
        <div className="p-2 bg-white/10 rounded-lg text-amber-400">{icon}</div>
        <div>
            <p className="text-[10px] font-bold text-slate-400 uppercase">{label}</p>
            <p className="font-bold text-sm">{text}</p>
        </div>
    </div>
);