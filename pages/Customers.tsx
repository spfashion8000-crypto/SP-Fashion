import React, { useState, useMemo, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { getAppData, addCustomer, addCustomerTransaction, updateCustomerTransaction, updateCustomerDetails, subscribe } from '../services/storage';
import { Transaction, Customer } from '../types';
import { Card, Input, Button, Modal, Badge } from '../components/UI';
import { Search, Plus, User, Phone, ArrowDownLeft, ArrowUpRight, ShoppingBag, Edit2, CheckCircle, ArrowLeft } from 'lucide-react';
import { useSelection } from '../context/SelectionContext';

// --- Customer List Component ---
const CustomerList: React.FC = () => {
  const [data, setData] = useState(getAppData());
  const [searchTerm, setSearchTerm] = useState('');
  const [isAddModalOpen, setAddModalOpen] = useState(false);
  const [newCustomer, setNewCustomer] = useState({ name: '', phone: '' });
  const navigate = useNavigate();

  React.useEffect(() => subscribe(() => setData(getAppData())), []);

  const isAdmin = data.currentUser?.role === 'ADMIN';
  const isStaff = data.currentUser?.role === 'STAFF';
  const canAdd = isAdmin || isStaff;

  const filteredCustomers = useMemo(() => {
    return data.customers.filter(c => 
      c.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
      c.phone.includes(searchTerm)
    ).sort((a, b) => new Date(b.lastUpdated).getTime() - new Date(a.lastUpdated).getTime());
  }, [data.customers, searchTerm]);

  const handleAddCustomer = () => {
    if (newCustomer.name && newCustomer.phone) {
      addCustomer(newCustomer.name, newCustomer.phone);
      setAddModalOpen(false);
      setNewCustomer({ name: '', phone: '' });
    }
  };

  return (
    <div className="p-4 space-y-4">
      <div className="flex justify-between items-center sticky top-0 bg-gray-50 py-2 z-10">
        <h1 className="text-2xl font-bold">Customers</h1>
        {canAdd && (
            <Button onClick={() => setAddModalOpen(true)} className="rounded-full w-12 h-12 p-0 shadow-lg bg-blue-600 hover:bg-blue-700 flex items-center justify-center">
                <Plus className="w-7 h-7 text-white" strokeWidth={3} />
            </Button>
        )}
      </div>

      <Input 
        icon={Search} 
        placeholder="Search name or phone..." 
        value={searchTerm}
        onChange={(e) => setSearchTerm(e.target.value)}
        className="bg-white shadow-sm"
      />

      <div className="space-y-3 pb-20">
        {filteredCustomers.map(customer => (
          <Card key={customer.id} onClick={() => navigate(`/customers/${customer.id}`)} className="flex justify-between items-center active:bg-gray-50">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-blue-100 text-blue-700 flex items-center justify-center font-bold text-lg">
                {customer.name.charAt(0).toUpperCase()}
              </div>
              <div>
                <h3 className="font-semibold text-gray-900">{customer.name}</h3>
                <p className="text-xs text-gray-500 flex items-center gap-1">
                  <Phone className="w-3 h-3" /> {customer.phone}
                </p>
              </div>
            </div>
            <div className="text-right">
              <p className={`font-bold ${customer.balance > 0 ? 'text-red-600' : 'text-green-600'}`}>
                ₹{Math.abs(customer.balance).toLocaleString()}
              </p>
              <p className="text-[10px] text-gray-400">
                {customer.balance > 0 ? 'Due' : 'Advance'}
              </p>
            </div>
          </Card>
        ))}
        {filteredCustomers.length === 0 && (
          <div className="text-center text-gray-400 py-10">No customers found</div>
        )}
      </div>

      <Modal isOpen={isAddModalOpen} onClose={() => setAddModalOpen(false)} title="Add New Customer">
        <div className="space-y-4">
          <Input label="Name" value={newCustomer.name} onChange={e => setNewCustomer({...newCustomer, name: e.target.value})} />
          <Input label="Phone Number" type="tel" value={newCustomer.phone} onChange={e => setNewCustomer({...newCustomer, phone: e.target.value})} />
          <Button onClick={handleAddCustomer} className="w-full mt-4">Create Account</Button>
        </div>
      </Modal>
    </div>
  );
};

// --- Customer Detail Component ---
const CustomerDetail: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const [data, setData] = useState(getAppData());
  const [txnModal, setTxnModal] = useState<'CREDIT' | 'PAYMENT' | null>(null);
  const navigate = useNavigate();
  const { isSelectionMode, selectedItems, toggleItem } = useSelection();
  
  // Edit Txn State
  const [editTxn, setEditTxn] = useState<Transaction | null>(null);
  
  // Edit Profile State
  const [isEditProfileOpen, setEditProfileOpen] = useState(false);
  const [profileName, setProfileName] = useState('');
  const [profilePhone, setProfilePhone] = useState('');

  // Form State
  const [amount, setAmount] = useState('');
  const [desc, setDesc] = useState('');
  const [date, setDate] = useState('');

  React.useEffect(() => subscribe(() => setData(getAppData())), []);
  
  const isAdmin = data.currentUser?.role === 'ADMIN';
  const canEdit = isAdmin;
  const canAdd = isAdmin || data.currentUser?.role === 'STAFF';

  const customer = data.customers.find(c => c.id === id);

  if (!customer) return <div className="p-4">Customer not found</div>;

  const handleTransaction = () => {
    if (txnModal && amount) {
      addCustomerTransaction(customer.id, txnModal, parseFloat(amount), desc);
      setTxnModal(null);
      setAmount('');
      setDesc('');
    }
  };

  const openEditModal = (txn: Transaction) => {
      setEditTxn(txn);
      setAmount(txn.amount.toString());
      setDesc(txn.description || '');
      setDate(new Date(txn.date).toISOString().slice(0, 16)); 
  };

  const handleUpdate = () => {
      if(editTxn && amount) {
          updateCustomerTransaction(customer.id, editTxn.id, {
              amount: parseFloat(amount),
              description: desc,
              date: new Date(date).toISOString()
          });
          setEditTxn(null);
      }
  };
  
  const handleEditProfile = () => {
      updateCustomerDetails(customer.id, { name: profileName, phone: profilePhone });
      setEditProfileOpen(false);
  }
  
  const openEditProfile = () => {
      setProfileName(customer.name);
      setProfilePhone(customer.phone);
      setEditProfileOpen(true);
  }

  return (
    <div className="min-h-screen bg-white pb-32">
      {/* Header */}
      <div className="bg-blue-600 text-white p-6 pb-12 rounded-b-[2rem] shadow-xl relative z-10">
         <div className="flex items-center gap-4 mb-4">
            <button onClick={() => navigate(-1)} className="p-2 bg-white/20 hover:bg-white/30 rounded-full transition-colors">
                <ArrowLeft className="w-6 h-6 stroke-[3]" />
            </button>
            <h1 className="text-xl font-bold flex-1">{customer.name}</h1>
            <div className="flex gap-2">
                {isAdmin && (
                    <button onClick={openEditProfile} className="p-2 bg-white/20 rounded-full"><Edit2 className="w-4 h-4" /></button>
                )}
                <a href={`tel:${customer.phone}`} className="p-2 bg-white/20 rounded-full"><Phone className="w-4 h-4" /></a>
            </div>
         </div>
         <div className="text-center">
             <p className="text-blue-100 text-sm mb-1">Current Balance</p>
             <h2 className="text-4xl font-bold">₹{customer.balance.toLocaleString()}</h2>
             <span className="text-xs bg-white/20 px-2 py-1 rounded-full mt-2 inline-block">
               {customer.balance > 0 ? 'You will receive' : 'You need to give'}
             </span>
         </div>
      </div>

      {/* Action Buttons - Hide in select mode */}
      {canAdd && !isSelectionMode && (
          <div className="flex justify-center gap-4 -mt-6 relative z-20 px-4">
            <Button onClick={() => setTxnModal('CREDIT')} className="flex-1 shadow-lg bg-red-600 hover:bg-red-700 py-3 flex-col h-auto gap-1">
                <ShoppingBag className="w-5 h-5" /> Give Items
            </Button>
            <Button onClick={() => setTxnModal('PAYMENT')} className="flex-1 shadow-lg bg-green-600 hover:bg-green-700 py-3 flex-col h-auto gap-1">
                <ArrowDownLeft className="w-5 h-5" /> Got Payment
            </Button>
         </div>
      )}
      
      {isSelectionMode && (
          <div className="bg-indigo-50 border-b border-indigo-100 p-2 text-center text-indigo-700 font-bold text-sm relative z-20">
              Tap items to add to total
          </div>
      )}

      {/* History Header */}
      <div className="px-4 mt-8 flex justify-between items-center">
         <h3 className="font-bold text-gray-700">History</h3>
      </div>

      {/* History List */}
      <div className="p-4 pt-2">
         <div className="space-y-4 relative border-l-2 border-gray-100 ml-4 pl-6">
             {customer.transactions.map((txn) => (
                 <div 
                    key={txn.id} 
                    className={`relative mb-6 group cursor-pointer rounded transition-colors ${isSelectionMode && selectedItems.has(txn.id) ? 'bg-blue-50 p-2 -ml-2' : ''}`}
                    onClick={() => isSelectionMode && toggleItem(txn.id, txn.amount)}
                 >
                     <div className={`absolute -left-[2.1rem] top-1 w-4 h-4 rounded-full border-2 border-white ${txn.type === 'CREDIT' ? 'bg-red-500' : 'bg-green-500'} ${isSelectionMode ? 'hidden' : ''}`} />
                     
                     {isSelectionMode && (
                        <div className={`absolute -left-[2.3rem] top-1 w-5 h-5 rounded-full border flex items-center justify-center ${selectedItems.has(txn.id) ? 'bg-blue-600 border-blue-600' : 'border-gray-300 bg-white'}`}>
                            {selectedItems.has(txn.id) && <CheckCircle className="w-3 h-3 text-white" />}
                        </div>
                     )}

                     <div className="flex justify-between items-start">
                         <div className="flex-1">
                             <div className="flex items-center gap-2">
                                <p className="font-semibold text-gray-900">{txn.description || (txn.type === 'CREDIT' ? 'Items Purchased' : 'Cash Payment')}</p>
                                {canEdit && !isSelectionMode && (
                                    <button onClick={(e) => { e.stopPropagation(); openEditModal(txn); }} className="text-gray-300 hover:text-blue-600">
                                        <Edit2 className="w-3 h-3" />
                                    </button>
                                )}
                             </div>
                             <p className="text-xs text-gray-400">{new Date(txn.date).toLocaleString()}</p>
                             {txn.items && txn.items.length > 0 && (
                                <div className="mt-1 pl-2 border-l-2 border-gray-200">
                                   {txn.items.map((item, idx) => (
                                     <p key={idx} className="text-xs text-gray-600">{item.qty} x {item.name}</p>
                                   ))}
                                </div>
                             )}
                         </div>
                         <span className={`font-bold ${txn.type === 'CREDIT' ? 'text-red-600' : 'text-green-600'}`}>
                             {txn.type === 'CREDIT' ? '+' : '-'}₹{txn.amount}
                         </span>
                     </div>
                 </div>
             ))}
             {customer.transactions.length === 0 && (
                <p className="text-gray-400 text-sm">No transactions yet.</p>
             )}
         </div>
      </div>
      
      {/* Add Modal */}
      <Modal isOpen={!!txnModal} onClose={() => setTxnModal(null)} title={txnModal === 'CREDIT' ? 'Record Items Given' : 'Record Payment'}>
          <div className="space-y-4">
              <Input 
                label="Amount" 
                type="number" 
                autoFocus
                className="text-2xl font-bold text-center" 
                value={amount} 
                onChange={e => setAmount(e.target.value)} 
              />
              <Input 
                label="Description / Items" 
                value={desc} 
                onChange={e => setDesc(e.target.value)} 
                placeholder={txnModal === 'CREDIT' ? "e.g. 2kg Rice, 1 Oil" : "e.g. Google Pay"}
              />
              <Button onClick={handleTransaction} className={`w-full ${txnModal === 'CREDIT' ? 'bg-red-600' : 'bg-green-600'}`}>
                  Confirm {txnModal === 'CREDIT' ? 'Entry' : 'Payment'}
              </Button>
          </div>
      </Modal>

      {/* Edit Modal (Admin Only) */}
      <Modal isOpen={!!editTxn} onClose={() => setEditTxn(null)} title="Edit Transaction">
          <div className="space-y-4">
              <Input 
                label="Amount" 
                type="number" 
                value={amount} 
                onChange={e => setAmount(e.target.value)} 
              />
              <Input 
                label="Description" 
                value={desc} 
                onChange={e => setDesc(e.target.value)} 
              />
              <Input 
                label="Date & Time" 
                type="datetime-local"
                value={date} 
                onChange={e => setDate(e.target.value)} 
              />
              <Button onClick={handleUpdate} className="w-full bg-blue-600">
                  Update Transaction
              </Button>
          </div>
      </Modal>
      
      {/* Edit Profile Modal */}
      <Modal isOpen={isEditProfileOpen} onClose={() => setEditProfileOpen(false)} title="Edit Profile">
          <div className="space-y-4">
              <Input label="Name" value={profileName} onChange={e => setProfileName(e.target.value)} />
              <Input label="Phone" value={profilePhone} onChange={e => setProfilePhone(e.target.value)} />
              <Button onClick={handleEditProfile} className="w-full">Save Changes</Button>
          </div>
      </Modal>
    </div>
  );
};

export { CustomerList, CustomerDetail };