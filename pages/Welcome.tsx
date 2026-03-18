import React from 'react';
import { Button } from '../components/UI';
import { Store, ArrowRight } from 'lucide-react';

export const Welcome: React.FC<{ onStart: () => void }> = ({ onStart }) => {
  return (
    <div className="min-h-screen bg-slate-900 text-white flex flex-col relative overflow-hidden">
      {/* Background Decor */}
      <div className="absolute top-0 right-0 w-64 h-64 bg-indigo-600 rounded-full blur-[80px] opacity-20 -translate-y-1/2 translate-x-1/2"></div>
      <div className="absolute bottom-0 left-0 w-64 h-64 bg-purple-600 rounded-full blur-[80px] opacity-20 translate-y-1/2 -translate-x-1/2"></div>

      <div className="flex-1 flex flex-col items-center justify-center p-8 z-10">
        <div className="w-24 h-24 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-3xl flex items-center justify-center shadow-2xl mb-8 animate-in zoom-in duration-500">
           <Store className="w-12 h-12 text-white" />
        </div>
        
        <h1 className="text-4xl font-black tracking-tight text-center mb-2">
          SP Fashion
        </h1>
        <p className="text-slate-400 text-lg text-center mb-12 max-w-xs">
          Professional Shop Management System
        </p>

        <div className="space-y-4 w-full max-w-xs">
            <div className="flex items-center gap-3 bg-slate-800/80 p-4 rounded-xl border border-slate-700 backdrop-blur-sm">
                <div className="w-3 h-3 rounded-full bg-green-500 shadow-[0_0_10px_rgba(34,197,94,0.5)]"></div>
                <p className="text-sm font-bold text-slate-200">Cloud Sync Active</p>
            </div>
            
            <Button onClick={onStart} size="lg" className="w-full bg-blue-600 hover:bg-blue-500 text-white font-black text-lg py-6 shadow-xl shadow-blue-900/50 group border border-blue-400/20">
                Get Started <ArrowRight className="w-6 h-6 ml-2 group-hover:translate-x-1 transition-transform stroke-[3]" />
            </Button>
        </div>
      </div>

      <div className="p-6 text-center z-10">
          <p className="text-[10px] text-slate-600 uppercase tracking-widest font-bold">Powered by Shravan Jangid</p>
      </div>
    </div>
  );
};