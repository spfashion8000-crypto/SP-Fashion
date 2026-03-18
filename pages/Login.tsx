import React, { useState } from 'react';
import { Button } from '../components/UI';
import { Lock, User } from 'lucide-react';
import { loginUser } from '../services/storage';

export const Login: React.FC<{ onLogin: () => void }> = ({ onLogin }) => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const success = loginUser(username, password);
    if (success) {
      onLogin();
    } else {
      setError('Invalid ID or Password');
    }
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-slate-900 p-6 text-white">
      <div className="w-full max-w-sm space-y-8">
        <div className="text-center space-y-2">
          <div className="w-20 h-20 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-2xl flex items-center justify-center mx-auto mb-6 shadow-xl border border-white/10">
             <User className="w-10 h-10 text-white" />
          </div>
          <h1 className="text-3xl font-bold tracking-tight">SP Fashion</h1>
          <p className="text-slate-400 text-sm">Professional Management System</p>
        </div>

        <form onSubmit={handleSubmit} className="bg-slate-800 p-8 rounded-2xl shadow-2xl space-y-5 border border-slate-700">
          <div className="space-y-4">
             <div>
                <label className="block text-xs uppercase font-bold text-slate-400 mb-2">User ID</label>
                <input 
                  type="text" 
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="w-full px-4 py-3 rounded-lg bg-slate-900 border border-slate-700 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 outline-none text-white placeholder-slate-600 transition-all"
                  placeholder="Enter ID"
                />
             </div>
             <div>
                <label className="block text-xs uppercase font-bold text-slate-400 mb-2">Password</label>
                <input 
                  type="password" 
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full px-4 py-3 rounded-lg bg-slate-900 border border-slate-700 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 outline-none text-white placeholder-slate-600 transition-all"
                  placeholder="Enter Password"
                />
             </div>
          </div>
          
          {error && <p className="text-red-400 text-xs text-center bg-red-900/30 py-2 rounded">{error}</p>}
          
          <Button type="submit" className="w-full py-4 text-lg bg-indigo-600 hover:bg-indigo-700 text-white font-bold shadow-lg shadow-indigo-900/50">
              <Lock className="w-4 h-4 mr-2" /> Secure Login
          </Button>
        </form>
        
        <p className="text-center text-slate-500 text-xs mt-8">
            Database Sync Enabled (Local Mode)<br/>
            Version 2.0.1
        </p>
      </div>
    </div>
  );
};
