import React, { useState } from 'react';
import { getAppData, addHomeEntry, updateHomeEntry, subscribe } from '../services/storage';
import { Card, Button, Input, Modal, Badge } from '../components/UI';
import { Home, ArrowUp, ArrowDown, ShoppingBag, Banknote, Filter, Edit2, CheckCircle } from 'lucide-react';
import { HomeEntry } from '../types';
import { useSelection } from '../context/SelectionContext';

export const HomeSystem: React.FC = () => {
  const [data, setData] = useState(getAppData());
  const [isModalOpen, setModalOpen] = useState(false);
  const { isSelectionMode, selectedItems, toggleItem } = useSelection();
  
  // Create / Edit state
  const [editId, setEditId] = useState<string | null>(null);
  const [type, setType] = useState<'MONEY_IN' | 'MONEY_OUT' | 'ITEM_OUT'>('MONEY_IN');
  const [amount, setAmount] = useState('');
  const [desc, setDesc] = useState('');
  const [date, setDate] = useState('');
  
  // Filter state
  const [filter, setFilter] = useState<'ALL' | 'MONEY_IN' | 'MONEY_OUT' | 'ITEM_OUT'>('ALL');

  React.useEffect(() => subscribe(() => setData(getAppData())), []);
  
  const isAdmin = data.currentUser?.role === 'ADMIN';
  const canEntry = isAdmin || data.currentUser?.role === 'STAFF';

  const handleSave = () => {
    if (amount) {
      if (editId) {
          updateHomeEntry(editId, {
              amount: parseFloat(amount),
              description: desc,
              date: new Date(date).toISOString()
          });
      } else {
          addHomeEntry(type, parseFloat(amount), desc);
      }
      setModalOpen(false);
      setAmount('');
      setDesc('');
      setEditId(null);
    }
  };

  const openAddModal = (t: typeof type) => {
    setEditId(null);
    setType(t);
    setAmount('');
    setDesc('');
    setModalOpen(true);
  };

  const openEditModal = (entry: HomeEntry) => {
      setEditId(entry.id);
      setType(entry.type);
      setAmount(entry.amount.toString());
      setDesc(entry.description);
      setDate(new Date(entry.date).toISOString().slice(0, 16));
      setModalOpen(true);
  }

  // Calculations
  const totalGivenToHome = data.homeEntries.filter(e => e.type === 'MONEY_OUT').reduce((acc, e) => acc + e.amount, 0);
  const totalReceivedFromHome = data.homeEntries.filter(e => e.type === 'MONEY_IN').reduce((acc, e) => acc + e.amount, 0);
  const totalItemsCost = data.homeEntries.filter(e => e.type === 'ITEM_OUT').reduce((acc, e) => acc + e.amount, 0);

  // Filter Logic
  const filteredEntries = data.homeEntries.filter(e => {
      if (filter === 'ALL') return true;
      return e.type === filter;
  });

  return (
    <div className="min-h-screen bg-slate-50 pb-20">
      <div className="bg-slate-900 text-white p-6 pb-8 shadow-lg">
          <h1 className="text-xl font-bold flex items-center gap-2"><Home className="text-purple-400" /> Home Account</h1>
          <p className="text-slate-400 text-xs">Track Personal & Home Expenses</p>
      </div>

      <div className="p-4 -mt-6 space-y-4">
        
        {isSelectionMode && (
          <div className="bg-indigo-50 border-b border-indigo-100 p-2 text-center text-indigo-700 font-bold text-sm rounded">
             Tap items to add to total
          </div>
        )}

        {/* Stats Grid - Hide in selection mode for cleaner view? Optional, keeping it for context. */}
        <div className="grid grid-cols-3 gap-2">
            <Card className="bg-white border-t-4 border-t-red-500 p-3 shadow-md">
                <p className="text-[10px] text-slate-500 font-bold uppercase leading-tight">Given<br/>Money</p>
                <p className="text-lg font-bold text-slate-900 mt-1">₹{totalGivenToHome.toLocaleString()}</p>
            </Card>
            <Card className="bg-white border-t-4 border-t-orange-500 p-3 shadow-md">
                <p className="text-[10px] text-slate-500 font-bold uppercase leading-tight">Items<br/>Cost</p>
                <p className="text-lg font-bold text-slate-900 mt-1">₹{totalItemsCost.toLocaleString()}</p>
            </Card>
            <Card className="bg-white border-t-4 border-t-green-500 p-3 shadow-md">
                <p className="text-[10px] text-slate-500 font-bold uppercase leading-tight">Received<br/>Back</p>
                <p className="text-lg font-bold text-slate-900 mt-1">₹{totalReceivedFromHome.toLocaleString()}</p>
            </Card>
        </div>

        {/* Actions - Hide in selection mode */}
        {canEntry && !isSelectionMode && (
            <div className="grid grid-cols-3 gap-2">
                <Button onClick={() => openAddModal('MONEY_OUT')} className="bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 text-xs flex-col h-16 gap-1 p-1">
                    <ArrowUp className="w-5 h-5" /> Give Money
                </Button>
                <Button onClick={() => openAddModal('ITEM_OUT')} className="bg-orange-50 hover:bg-orange-100 text-orange-700 border border-orange-200 text-xs flex-col h-16 gap-1 p-1">
                    <ShoppingBag className="w-5 h-5" /> Give Item
                </Button>
                <Button onClick={() => openAddModal('MONEY_IN')} className="bg-green-50 hover:bg-green-100 text-green-700 border border-green-200 text-xs flex-col h-16 gap-1 p-1">
                    <ArrowDown className="w-5 h-5" /> Receive
                </Button>
            </div>
        )}

        {/* History Section with Filters */}
        <div className="mt-6">
            <div className="flex justify-between items-center mb-3">
                <h3 className="font-bold text-slate-800">History</h3>
                {!isSelectionMode && (
                    <div className="bg-white rounded-lg p-1 flex shadow-sm border border-gray-200">
                        {(['ALL', 'MONEY_OUT', 'ITEM_OUT', 'MONEY_IN'] as const).map((f) => (
                            <button 
                                key={f}
                                onClick={() => setFilter(f)}
                                className={`px-3 py-1 text-[10px] font-bold rounded-md transition-all ${filter === f ? 'bg-slate-800 text-white shadow' : 'text-slate-500 hover:bg-slate-50'}`}
                            >
                                {f === 'ALL' ? 'All' : f === 'MONEY_OUT' ? 'Give' : f === 'ITEM_OUT' ? 'Items' : 'Recv'}
                            </button>
                        ))}
                    </div>
                )}
            </div>

            <div className="space-y-3">
                {filteredEntries.map(entry => (
                    <div 
                        key={entry.id} 
                        onClick={() => isSelectionMode && toggleItem(entry.id, entry.amount)}
                        className={`flex justify-between items-center p-3 rounded-lg border shadow-sm transition-all
                            ${isSelectionMode 
                                ? selectedItems.has(entry.id) 
                                    ? 'bg-blue-50 border-blue-500' 
                                    : 'bg-white border-slate-200 hover:bg-slate-50 cursor-pointer'
                                : 'bg-white border-slate-200'
                            }
                        `}
                    >
                        <div className="flex items-center gap-3">
                             {/* Selection Checkbox */}
                             {isSelectionMode && (
                                <div className={`w-5 h-5 rounded-full border flex items-center justify-center ${selectedItems.has(entry.id) ? 'bg-blue-600 border-blue-600' : 'border-gray-300 bg-white'}`}>
                                    {selectedItems.has(entry.id) && <CheckCircle className="w-3 h-3 text-white" />}
                                </div>
                             )}

                            <div className={`w-10 h-10 rounded-full flex items-center justify-center ${
                                entry.type === 'MONEY_OUT' ? 'bg-red-100 text-red-600' : 
                                entry.type === 'MONEY_IN' ? 'bg-green-100 text-green-600' : 
                                'bg-orange-100 text-orange-600'
                            }`}>
                                {entry.type === 'ITEM_OUT' ? <ShoppingBag className="w-5 h-5" /> : <Banknote className="w-5 h-5" />}
                            </div>
                            <div>
                                <div className="flex items-center gap-2">
                                    <p className="font-bold text-slate-800 text-sm">
                                        {entry.type === 'MONEY_OUT' ? 'Given Cash' : entry.type === 'MONEY_IN' ? 'Received Cash' : 'Items Sent'}
                                    </p>
                                    {isAdmin && !isSelectionMode && <button onClick={() => openEditModal(entry)} className="text-blue-500"><Edit2 className="w-3 h-3" /></button>}
                                </div>
                                <p className="text-xs text-slate-500">{entry.description || 'No description'}</p>
                                <p className="text-[10px] text-slate-400">{new Date(entry.date).toLocaleDateString()} {new Date(entry.date).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}</p>
                            </div>
                        </div>
                        <span className={`font-bold text-sm ${entry.type === 'MONEY_IN' ? 'text-green-600' : 'text-red-600'}`}>
                            {entry.type === 'MONEY_IN' ? '+' : '-'}₹{entry.amount}
                        </span>
                    </div>
                ))}
                {filteredEntries.length === 0 && <p className="text-center text-slate-400 py-6 text-sm">No records found for this filter.</p>}
            </div>
        </div>
      </div>

      <Modal isOpen={isModalOpen} onClose={() => setModalOpen(false)} title={editId ? "Edit Entry" : "New Entry"}>
          <div className="space-y-4">
              {editId && <p className="text-xs text-red-500 font-bold bg-red-50 p-2 rounded border border-red-100 text-center">Set amount to 0 to delete this entry.</p>}
              <Input 
                label={type === 'ITEM_OUT' ? "Value of Items" : "Amount"} 
                type="number" 
                value={amount} 
                onChange={e => setAmount(e.target.value)} 
                autoFocus
              />
              <Input 
                label="Description / Items List" 
                value={desc} 
                onChange={e => setDesc(e.target.value)} 
                placeholder={type === 'ITEM_OUT' ? "e.g. 5kg Rice, Milk" : "Optional note"}
              />
              {editId && (
                  <Input 
                    label="Date"
                    type="datetime-local"
                    value={date}
                    onChange={e => setDate(e.target.value)}
                  />
              )}
              <Button onClick={handleSave} className="w-full bg-indigo-600 hover:bg-indigo-700">
                  {editId ? "Update Entry" : "Confirm Entry"}
              </Button>
          </div>
      </Modal>
    </div>
  );
};