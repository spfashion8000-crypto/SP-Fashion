import React, { useState, useEffect } from 'react';
import { AppState } from '../types';
import { getAppData, subscribe } from '../services/storage';
import { Card, Button, Badge } from '../components/UI';
import { TrendingUp, TrendingDown, Settings as SettingsIcon, Store, CreditCard, Coins } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

export const Dashboard: React.FC = () => {
  const [data, setData] = useState<AppState>(getAppData());
  const navigate = useNavigate();

  useEffect(() => {
    return subscribe(() => setData(getAppData()));
  }, []);

  const totalReceivable = data.customers.reduce((acc, c) => acc + c.balance, 0);
  
  const totalPaidToSuppliers = data.suppliers.reduce((acc, s) => {
      const payments = s.transactions.filter(t => t.type === 'PAYMENT').reduce((sum, t) => sum + t.amount, 0);
      return acc + payments;
  }, 0);

  const totalSupplierDue = data.suppliers.reduce((acc, s) => acc + s.balance, 0);

  // Total Lifetime Collection (Cash + Online from Daily Sales)
  const totalLifetimeCollection = data.dailySales.reduce((acc, ds) => acc + (ds.cashSales || 0) + (ds.onlineSales || 0), 0);

  const todaysSales = data.dailySales.find(d => d.date === new Date().toISOString().split('T')[0]);
  const totalToday = (todaysSales?.cashSales || 0) + (todaysSales?.onlineSales || 0);

  return (
    <div className="min-h-screen bg-slate-100">
      {/* Dark Header */}
      <header className="bg-slate-900 text-white p-6 pb-20 rounded-b-[2.5rem] shadow-xl relative overflow-hidden">
        <div className="absolute top-0 right-0 p-10 bg-white/5 rounded-full blur-3xl w-40 h-40 pointer-events-none"></div>
        <div className="flex justify-between items-start mb-6 relative z-10">
          <div>
            <h1 className="text-2xl font-black tracking-tight flex items-center gap-2">
                <Store className="text-indigo-400" /> SP Fashion
            </h1>
            <p className="text-slate-400 text-xs mt-1">Logged in as {data.currentUser?.username}</p>
          </div>
          <button onClick={() => navigate('/settings')} className="bg-slate-800 p-2.5 rounded-xl border border-slate-700 hover:bg-slate-700 transition-colors">
             <SettingsIcon className="w-5 h-5 text-slate-300" />
          </button>
        </div>

        {/* Today's Sales Hero */}
        <div className="relative z-10">
            <p className="text-slate-400 text-xs font-bold uppercase tracking-wider mb-1">Today's Collection</p>
            <div className="flex items-baseline gap-2">
                <span className="text-4xl font-bold text-white">₹{totalToday.toLocaleString()}</span>
                <Badge color="green">Active</Badge>
            </div>
        </div>
      </header>

      <div className="px-4 -mt-14 relative z-20 space-y-4 pb-10">
        
        {/* 0. Total Collection (Lifetime) */}
        <Card className="bg-gradient-to-r from-blue-600 to-indigo-700 text-white border-none shadow-lg">
             <div className="flex justify-between items-center">
                <div>
                    <p className="text-blue-200 text-xs font-bold uppercase mb-1">Total Lifetime Collection</p>
                    <h2 className="text-2xl font-bold">₹{totalLifetimeCollection.toLocaleString()}</h2>
                </div>
                <div className="bg-white/20 p-3 rounded-full">
                    <Coins className="w-6 h-6 text-white" />
                </div>
            </div>
        </Card>

        {/* 1. Customer Udhar (To Collect) */}
        <Card className="bg-white border-l-4 border-l-indigo-600 shadow-lg">
            <div className="flex justify-between items-start">
                <div>
                    <p className="text-slate-500 text-xs font-bold uppercase mb-1">Customer Udhar (Pending)</p>
                    <h2 className="text-2xl font-bold text-slate-800">₹{totalReceivable.toLocaleString()}</h2>
                    <p className="text-[10px] text-slate-400 mt-1">From {data.customers.filter(c => c.balance > 0).length} Customers</p>
                </div>
                <div className="bg-indigo-50 p-3 rounded-full">
                    <TrendingDown className="w-6 h-6 text-indigo-600" />
                </div>
            </div>
            <Button onClick={() => navigate('/customers')} variant="ghost" className="w-full mt-3 text-xs h-8 border border-slate-100">
                View Customer List
            </Button>
        </Card>

        {/* 2. Paid to Suppliers History */}
        <Card className="bg-white border-l-4 border-l-emerald-500 shadow-lg">
             <div className="flex justify-between items-start">
                <div>
                    <p className="text-slate-500 text-xs font-bold uppercase mb-1">Total Paid (Suppliers)</p>
                    <h2 className="text-2xl font-bold text-slate-800">₹{totalPaidToSuppliers.toLocaleString()}</h2>
                    <p className="text-[10px] text-slate-400 mt-1">Lifetime payments made</p>
                </div>
                <div className="bg-emerald-50 p-3 rounded-full">
                    <CreditCard className="w-6 h-6 text-emerald-600" />
                </div>
            </div>
        </Card>

        {/* 3. Supplier Pending (Udhar Section) */}
        <Card className="bg-white border-l-4 border-l-rose-500 shadow-lg">
             <div className="flex justify-between items-start">
                <div>
                    <p className="text-slate-500 text-xs font-bold uppercase mb-1">Supplier Dues (Pending)</p>
                    <h2 className="text-2xl font-bold text-slate-800">₹{totalSupplierDue.toLocaleString()}</h2>
                    <p className="text-[10px] text-slate-400 mt-1">To be paid to {data.suppliers.filter(s => s.balance > 0).length} Suppliers</p>
                </div>
                <div className="bg-rose-50 p-3 rounded-full">
                    <TrendingUp className="w-6 h-6 text-rose-600" />
                </div>
            </div>
            <Button onClick={() => navigate('/suppliers')} variant="ghost" className="w-full mt-3 text-xs h-8 border border-slate-100 text-rose-600 hover:text-rose-700">
                Manage Supplier Payments
            </Button>
        </Card>

        {/* Quick Links */}
        <div className="grid grid-cols-2 gap-3 mt-4">
             <Button onClick={() => navigate('/sales')} className="bg-slate-800 text-white shadow-lg">
                Daily Sales Entry
             </Button>
             <Button onClick={() => navigate('/home')} className="bg-white text-slate-800 border border-slate-200 shadow-sm hover:bg-slate-50">
                Home / Expenses
             </Button>
        </div>
      </div>
    </div>
  );
};