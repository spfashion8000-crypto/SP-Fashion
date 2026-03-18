import React, { useState, useEffect } from 'react';
import { getAppData, updateDailySale, subscribe } from '../services/storage';
import { DailySaleEntry } from '../types';
import { Card, Input, Button, Modal } from '../components/UI';
import { Calendar, Save, Banknote, CreditCard, Receipt, Lock, CheckCircle } from 'lucide-react';
import { useSelection } from '../context/SelectionContext';

export const DailySales: React.FC = () => {
  const [data, setData] = useState(getAppData());
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);
  const [form, setForm] = useState<DailySaleEntry | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const { isSelectionMode, selectedItems, toggleItem } = useSelection();

  React.useEffect(() => subscribe(() => setData(getAppData())), []);
  
  const isAdmin = data.currentUser?.role === 'ADMIN';
  const isStaff = data.currentUser?.role === 'STAFF';

  // Find entry for selected date or create mock default
  const currentEntry = data.dailySales.find(d => d.date === selectedDate) || {
    id: '', date: selectedDate, cashSales: 0, onlineSales: 0, expenses: 0, notes: '', lastUpdated: ''
  };

  const handleEdit = () => {
    // Logic: Staff can only edit today's entry. Admin can edit any date.
    const isToday = selectedDate === new Date().toISOString().split('T')[0];
    
    if (!isAdmin && !isToday) {
        alert("Only Admin can edit past records.");
        return;
    }
    
    if (!isAdmin && !isStaff) {
        alert("View Only Access");
        return;
    }

    setForm({ ...currentEntry });
    setIsEditing(true);
  };

  const handleSave = () => {
    if (form) {
      updateDailySale(form);
      setIsEditing(false);
    }
  };

  return (
    <div className="p-4 space-y-4 pb-24">
      <div className="flex items-center justify-between">
         <h1 className="text-2xl font-bold">Daily Sales</h1>
         <input 
           type="date" 
           value={selectedDate} 
           onChange={e => setSelectedDate(e.target.value)}
           className="bg-white border rounded-lg px-3 py-2 text-sm"
         />
      </div>

      <Card className="bg-gradient-to-br from-blue-600 to-blue-800 text-white border-none pb-8 pt-6">
          <div className="text-center">
              <p className="text-blue-200 mb-1 text-sm font-medium">Total Collection</p>
              <h2 className="text-5xl font-bold">₹{((currentEntry.cashSales || 0) + (currentEntry.onlineSales || 0)).toLocaleString()}</h2>
          </div>
          <div className="grid grid-cols-2 gap-4 mt-8 px-2">
              <div className="bg-white/10 rounded-lg p-3 backdrop-blur-sm">
                  <div className="flex items-center gap-2 mb-1 text-blue-100 text-xs uppercase tracking-wide">
                      <Banknote className="w-4 h-4" /> Cash
                  </div>
                  <p className="text-xl font-bold">₹{currentEntry.cashSales}</p>
              </div>
              <div className="bg-white/10 rounded-lg p-3 backdrop-blur-sm">
                  <div className="flex items-center gap-2 mb-1 text-blue-100 text-xs uppercase tracking-wide">
                      <CreditCard className="w-4 h-4" /> Online
                  </div>
                  <p className="text-xl font-bold">₹{currentEntry.onlineSales}</p>
              </div>
          </div>
          <Button onClick={handleEdit} className="w-full mt-6 bg-white text-blue-700 font-bold shadow-lg">
              {currentEntry.id ? 'Edit Entry' : 'Add Entry'}
          </Button>
      </Card>

      <div className="space-y-3">
          <h3 className="font-semibold text-gray-700 flex items-center gap-2"><Receipt className="w-4 h-4" /> Expenses & Notes</h3>
          <Card className="bg-white">
               <div className="flex justify-between py-2 border-b border-gray-100">
                   <span className="text-gray-600">Shop Expenses</span>
                   <span className="font-bold text-red-600">-₹{currentEntry.expenses}</span>
               </div>
               <div className="pt-2">
                   <p className="text-xs text-gray-400 mb-1">Notes</p>
                   <p className="text-sm text-gray-800">{currentEntry.notes || "No notes added."}</p>
               </div>
          </Card>
      </div>
      
      {/* Historical List */}
      <div className="mt-8">
          <div className="flex justify-between items-center mb-3">
             <h3 className="font-semibold text-gray-700">History</h3>
          </div>
          
          {isSelectionMode && (
              <div className="bg-indigo-50 border-b border-indigo-100 p-2 text-center text-indigo-700 font-bold text-sm mb-2 rounded">
                  Tap items to add to total
              </div>
          )}
          
          <div className="space-y-2">
              {/* Removed filter to show all entries including today's if exists */}
              {data.dailySales.map(entry => (
                  <div 
                    key={entry.id} 
                    onClick={() => isSelectionMode ? toggleItem(entry.id, (entry.cashSales + entry.onlineSales)) : setSelectedDate(entry.date)} 
                    className={`flex justify-between items-center p-3 bg-white rounded-lg border border-gray-100 cursor-pointer transition-all ${isSelectionMode && selectedItems.has(entry.id) ? 'bg-blue-50 border-blue-500' : 'hover:bg-gray-50'}`}
                  >
                      <div className="flex items-center gap-3">
                          {isSelectionMode && (
                             <div className={`w-4 h-4 rounded border flex items-center justify-center ${selectedItems.has(entry.id) ? 'bg-blue-600 border-blue-600' : 'border-gray-300 bg-white'}`}>
                                 {selectedItems.has(entry.id) && <CheckCircle className="w-3 h-3 text-white" />}
                             </div>
                          )}
                          <div className={`p-2 rounded text-xs font-bold w-12 text-center ${entry.date === selectedDate ? 'bg-blue-600 text-white' : 'bg-gray-100 text-gray-600'}`}>
                              {new Date(entry.date).getDate()} <br/> {new Date(entry.date).toLocaleDateString('en-US', {month:'short'})}
                          </div>
                          <div>
                             <p className="font-semibold">₹{(entry.cashSales + entry.onlineSales).toLocaleString()}</p>
                             <p className="text-xs text-gray-400">Exp: ₹{entry.expenses}</p>
                          </div>
                      </div>
                      {!isSelectionMode && <span className="text-gray-400">→</span>}
                  </div>
              ))}
          </div>
      </div>

      <Modal isOpen={isEditing} onClose={() => setIsEditing(false)} title={`Entry for ${new Date(selectedDate).toDateString()}`}>
         {form && (
             <div className="space-y-4">
                 <div className="grid grid-cols-2 gap-4">
                     <Input 
                        label="Cash Sales" 
                        type="number" 
                        value={form.cashSales} 
                        onChange={e => setForm({...form, cashSales: parseFloat(e.target.value) || 0})} 
                        className="font-bold text-lg"
                     />
                     <Input 
                        label="Online Sales" 
                        type="number" 
                        value={form.onlineSales} 
                        onChange={e => setForm({...form, onlineSales: parseFloat(e.target.value) || 0})} 
                        className="font-bold text-lg"
                     />
                 </div>
                 <Input 
                    label="Daily Expenses" 
                    type="number" 
                    value={form.expenses} 
                    onChange={e => setForm({...form, expenses: parseFloat(e.target.value) || 0})} 
                 />
                 <div className="flex flex-col gap-1.5">
                     <label className="text-sm font-medium text-gray-700">Notes</label>
                     <textarea 
                        className="w-full p-3 bg-gray-50 border border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                        rows={3}
                        value={form.notes}
                        onChange={e => setForm({...form, notes: e.target.value})}
                     />
                 </div>
                 <Button onClick={handleSave} className="w-full gap-2">
                     <Save className="w-4 h-4" /> Save Entry
                 </Button>
             </div>
         )}
      </Modal>
    </div>
  );
};