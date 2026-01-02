import React, { useState, useRef, useEffect } from 'react';
import axios from 'axios';
import { MessageSquare, X, Send, Bot, User, Mic, MicOff, Loader2, Bell } from 'lucide-react';

export default function AdminChat() {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState([
      { sender: 'bot', text: 'Salam Sir! Main AMS AI hun. Aap mujh se Salary, Loans ya Staff k baray mein kuch bhi puch sakte hain.' }
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [isListening, setIsListening] = useState(false);
  
  // 🔥 NEW: ALERTS STATE
  const [alertCount, setAlertCount] = useState(0);
  const [pendingAlerts, setPendingAlerts] = useState([]);

  const scrollRef = useRef(null);

  // ROLE CHECK: Only Admin can see this
  const role = localStorage.getItem('userRole');
  if (role !== 'admin') return null;

  useEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollIntoView({ behavior: "smooth" });
  }, [messages, isOpen, isListening]);

  // 🔥 POLL FOR VEHICLE ALERTS EVERY 30 SECONDS
  useEffect(() => {
      checkAlerts(); // Check immediately on load
      const interval = setInterval(checkAlerts, 30000); // Then every 30 sec
      return () => clearInterval(interval);
  }, []);

  const checkAlerts = async () => {
      try {
          const res = await axios.get('http://localhost:8000/vehicles/alerts/check');
          if (res.data.length > 0) {
              setPendingAlerts(res.data);
              setAlertCount(res.data.length);
          }
      } catch (err) {
          console.error("Silent Alert Check Failed");
      }
  };

  // 🔥 HANDLE CHAT OPEN (Inject Alerts)
  const toggleChat = () => {
      const opening = !isOpen;
      setIsOpen(opening);

      if (opening && pendingAlerts.length > 0) {
          // Format the alert message
          const alertMsg = "⚠️ **Maintenance Alert:**\n" + pendingAlerts.map(a => 
              `• ${a.plate_no}: ${a.work_type} (${a.remaining < 0 ? Math.abs(a.remaining) + ' km OVERDUE' : a.remaining + ' km left'})`
          ).join('\n');

          // Add to chat
          setMessages(prev => [...prev, { sender: 'bot', text: alertMsg }]);
          
          // Clear badge
          setAlertCount(0);
          setPendingAlerts([]);
      }
  };

  // --- 🎤 VOICE RECOGNITION LOGIC ---
  const handleVoiceInput = () => {
      const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
      
      if (!SpeechRecognition) {
          alert("Apka browser voice support nahi karta. Chrome use karein.");
          return;
      }

      const recognition = new SpeechRecognition();
      recognition.lang = 'en-US'; 
      recognition.interimResults = false;
      recognition.maxAlternatives = 1;

      recognition.onstart = () => setIsListening(true);
      
      recognition.onresult = (event) => {
          const transcript = event.results[0][0].transcript;
          setInput(transcript);
          setIsListening(false);
      };

      recognition.onerror = (event) => {
          console.error(event.error);
          setIsListening(false);
      };

      recognition.onend = () => setIsListening(false);

      recognition.start();
  };

  const handleSend = async () => {
      if(!input.trim()) return;
      
      const userMsg = { sender: 'user', text: input };
      setMessages(prev => [...prev, userMsg]);
      setInput('');
      setLoading(true);

      try {
          const res = await axios.post('http://localhost:8000/ai/ask', { question: userMsg.text });
          const botMsg = { sender: 'bot', text: res.data.answer };
          setMessages(prev => [...prev, botMsg]);
      } catch(err) {
          setMessages(prev => [...prev, { sender: 'bot', text: "Server error. Check backend connection." }]);
      } finally {
          setLoading(false);
      }
  };

  return (
    <div className="fixed bottom-6 right-6 z-[100] font-sans">
      
      {/* CHAT BUTTON (Floating) */}
      {!isOpen && (
          <button 
            onClick={toggleChat}
            className="relative w-16 h-16 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white rounded-full shadow-2xl flex items-center justify-center transition-all hover:scale-110 active:scale-95 animate-bounce-slow ring-4 ring-blue-100"
          >
              <Bot size={32} />
              
              {/* 🔥 RED NOTIFICATION BADGE */}
              {alertCount > 0 && (
                  <span className="absolute -top-1 -right-1 h-6 w-6 bg-red-600 text-white text-xs font-bold flex items-center justify-center rounded-full border-2 border-white animate-pulse shadow-sm">
                      {alertCount}
                  </span>
              )}
          </button>
      )}

      {/* CHAT WINDOW */}
      {isOpen && (
          <div className="bg-white w-80 md:w-96 h-[550px] rounded-2xl shadow-2xl flex flex-col overflow-hidden border border-slate-200 animate-in slide-in-from-bottom-10 fade-in duration-300">
              
              {/* Header */}
              <div className="bg-slate-900 p-4 flex justify-between items-center text-white shadow-md">
                  <div className="flex items-center gap-3">
                      <div className="relative">
                          <div className="p-2 bg-gradient-to-tr from-green-400 to-blue-500 rounded-full">
                              <Bot size={20} className="text-white"/>
                          </div>
                          <span className="absolute bottom-0 right-0 w-2.5 h-2.5 bg-green-500 border-2 border-slate-900 rounded-full"></span>
                      </div>
                      <div>
                          <h3 className="font-bold text-sm tracking-wide">AMS Intelligence</h3>
                          <p className="text-[10px] text-slate-300">System Active</p>
                      </div>
                  </div>
                  <button onClick={toggleChat} className="hover:bg-white/10 p-1.5 rounded-full transition"><X size={20}/></button>
              </div>

              {/* Messages Area */}
              <div className="flex-1 overflow-y-auto p-4 bg-slate-50 space-y-4">
                  {messages.map((msg, idx) => (
                      <div key={idx} className={`flex ${msg.sender === 'user' ? 'justify-end' : 'justify-start'} animate-in slide-in-from-bottom-2 duration-300`}>
                          <div className={`max-w-[85%] p-3.5 rounded-2xl text-sm shadow-sm leading-relaxed whitespace-pre-wrap ${
                              msg.sender === 'user' 
                              ? 'bg-blue-600 text-white rounded-br-none' 
                              : 'bg-white text-slate-700 border border-slate-200 rounded-bl-none'
                          }`}>
                              {/* Icon for Alerts */}
                              {msg.text.includes("Maintenance Alert") && <Bell size={16} className="inline mr-2 text-red-500 mb-1"/>}
                              {msg.text}
                          </div>
                      </div>
                  ))}
                  
                  {loading && (
                      <div className="flex justify-start">
                          <div className="bg-white border border-slate-100 p-3 rounded-2xl rounded-bl-none shadow-sm flex items-center gap-2">
                              <Loader2 size={16} className="animate-spin text-blue-600"/>
                              <span className="text-xs text-slate-400 font-medium">Thinking...</span>
                          </div>
                      </div>
                  )}
                  <div ref={scrollRef}></div>
              </div>

              {/* Listening Indicator (Overlay) */}
              {isListening && (
                  <div className="absolute inset-x-0 bottom-[70px] flex justify-center items-center pointer-events-none">
                      <div className="bg-red-500/90 backdrop-blur text-white px-4 py-2 rounded-full text-xs font-bold flex items-center gap-2 animate-pulse shadow-lg">
                          <Mic size={14}/> Listening... Speak Now
                      </div>
                  </div>
              )}

              {/* Input Area */}
              <div className="p-3 bg-white border-t border-slate-100">
                  <div className="flex items-center gap-2 bg-slate-100 px-2 py-2 rounded-full border border-slate-200 focus-within:border-blue-300 focus-within:ring-2 focus-within:ring-blue-100 transition-all">
                      
                      {/* MIC BUTTON */}
                      <button 
                          onClick={handleVoiceInput}
                          className={`p-2 rounded-full transition-all duration-300 ${
                              isListening 
                              ? 'bg-red-500 text-white scale-110 shadow-md animate-pulse' 
                              : 'bg-white text-slate-500 hover:text-blue-600 hover:bg-blue-50'
                          }`}
                          title="Speak to AI"
                      >
                          {isListening ? <MicOff size={18}/> : <Mic size={18}/>}
                      </button>

                      <input 
                        type="text" 
                        placeholder={isListening ? "Listening..." : "Type or use Mic..."}
                        className="flex-1 bg-transparent border-none outline-none text-sm font-medium text-slate-700 placeholder:text-slate-400"
                        value={input}
                        onChange={(e) => setInput(e.target.value)}
                        onKeyPress={(e) => e.key === 'Enter' && handleSend()}
                        disabled={isListening}
                      />
                      
                      <button 
                        onClick={handleSend}
                        disabled={loading || !input.trim()}
                        className="p-2 bg-blue-600 hover:bg-blue-700 text-white rounded-full transition disabled:opacity-50 disabled:cursor-not-allowed shadow-md"
                      >
                          <Send size={16}/>
                      </button>
                  </div>
                  <p className="text-[10px] text-center text-slate-400 mt-2">
                      Made by SJ • Data is Confidential
                  </p>
              </div>
          </div>
      )}
    </div>
  );
}