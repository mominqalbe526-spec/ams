import React, { useState, useRef, useEffect } from 'react';
import axios from 'axios';
import { MessageSquare, X, Send, Bot, User } from 'lucide-react';

export default function AdminChat() {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState([
      { sender: 'bot', text: 'Salam Sir! Main AMS AI hun. Aap mujh se Salary, Loans ya Staff k baray mein kuch bhi puch sakte hain.' }
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const scrollRef = useRef(null);

  // ROLE CHECK: Only Admin can see this
  const role = localStorage.getItem('userRole');
  if (role !== 'admin') return null;

  useEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollIntoView({ behavior: "smooth" });
  }, [messages, isOpen]);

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
          setMessages(prev => [...prev, { sender: 'bot', text: "Error connecting to AI server." }]);
      } finally {
          setLoading(false);
      }
  };

  return (
    <div className="fixed bottom-6 right-6 z-[100] font-sans">
      
      {/* CHAT BUTTON */}
      {!isOpen && (
          <button 
            onClick={() => setIsOpen(true)}
            className="w-16 h-16 bg-blue-600 hover:bg-blue-700 text-white rounded-full shadow-2xl flex items-center justify-center transition-transform hover:scale-110 animate-bounce"
          >
              <Bot size={32} />
          </button>
      )}

      {/* CHAT WINDOW */}
      {isOpen && (
          <div className="bg-white w-80 md:w-96 h-[500px] rounded-2xl shadow-2xl flex flex-col overflow-hidden border border-slate-200 animate-in slide-in-from-bottom-10">
              
              {/* Header */}
              <div className="bg-slate-900 p-4 flex justify-between items-center text-white">
                  <div className="flex items-center gap-2">
                      <div className="p-1.5 bg-green-500 rounded-lg"><Bot size={18}/></div>
                      <div>
                          <h3 className="font-bold text-sm">AMS Assistant</h3>
                          <p className="text-[10px] text-green-400 flex items-center gap-1"><span className="w-1.5 h-1.5 bg-green-400 rounded-full"></span> Online</p>
                      </div>
                  </div>
                  <button onClick={() => setIsOpen(false)} className="hover:bg-white/20 p-1 rounded-full"><X size={18}/></button>
              </div>

              {/* Messages Area */}
              <div className="flex-1 overflow-y-auto p-4 bg-slate-50 space-y-3">
                  {messages.map((msg, idx) => (
                      <div key={idx} className={`flex ${msg.sender === 'user' ? 'justify-end' : 'justify-start'}`}>
                          <div className={`max-w-[80%] p-3 rounded-2xl text-sm shadow-sm ${
                              msg.sender === 'user' 
                              ? 'bg-blue-600 text-white rounded-tr-none' 
                              : 'bg-white text-slate-700 border border-slate-200 rounded-tl-none'
                          }`}>
                              {msg.text}
                          </div>
                      </div>
                  ))}
                  {loading && (
                      <div className="flex justify-start">
                          <div className="bg-slate-200 text-slate-500 text-xs px-3 py-2 rounded-full animate-pulse">
                              Thinking...
                          </div>
                      </div>
                  )}
                  <div ref={scrollRef}></div>
              </div>

              {/* Input Area */}
              <div className="p-3 bg-white border-t border-slate-100 flex gap-2">
                  <input 
                    type="text" 
                    placeholder="Ask about salary, loans..." 
                    className="flex-1 bg-slate-100 border-none outline-none px-4 py-2 rounded-full text-sm font-medium focus:ring-2 focus:ring-blue-500"
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    onKeyPress={(e) => e.key === 'Enter' && handleSend()}
                  />
                  <button 
                    onClick={handleSend}
                    disabled={loading}
                    className="p-2 bg-blue-600 hover:bg-blue-700 text-white rounded-full transition disabled:opacity-50"
                  >
                      <Send size={18}/>
                  </button>
              </div>
          </div>
      )}
    </div>
  );
}