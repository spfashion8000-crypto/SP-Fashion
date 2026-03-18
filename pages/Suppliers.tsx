import React, { useState, useRef, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { getAppData, addSupplier, addSupplierTransaction, updateSupplierTransaction, updateSupplierDetails, subscribe } from '../services/storage';
import { Transaction } from '../types';
import { Card, Input, Button, Modal, Badge } from '../components/UI';
import { Truck, Plus, ArrowUpRight, ArrowDownLeft, Phone, Camera, Edit2, Image as ImageIcon, X, ZoomIn, ZoomOut, CheckCircle, ArrowLeft, Loader2, Trash2 } from 'lucide-react';
import { useSelection } from '../context/SelectionContext';

// --- Image Compression Utility ---
const compressImage = (file: File): Promise<string> => {
    return new Promise((resolve) => {
        const reader = new FileReader();
        reader.readAsDataURL(file);
        reader.onload = (event) => {
            const img = new Image();
            img.src = event.target?.result as string;
            img.onload = () => {
                const canvas = document.createElement('canvas');
                // Resize to max 800px width/height to keep size small
                const MAX_SIZE = 800;
                let width = img.width;
                let height = img.height;
                
                if (width > height) {
                    if (width > MAX_SIZE) {
                        height *= MAX_SIZE / width;
                        width = MAX_SIZE;
                    }
                } else {
                    if (height > MAX_SIZE) {
                        width *= MAX_SIZE / height;
                        height = MAX_SIZE;
                    }
                }
                
                canvas.width = width;
                canvas.height = height;
                const ctx = canvas.getContext('2d');
                ctx?.drawImage(img, 0, 0, width, height);
                // Compress to JPEG 0.7 quality
                const dataUrl = canvas.toDataURL('image/jpeg', 0.7);
                resolve(dataUrl);
            }
        }
    });
};

// --- Zoomable Image Viewer Component ---
const ImageViewer: React.FC<{ src: string; onClose: () => void }> = ({ src, onClose }) => {
  const [scale, setScale] = useState(1);
  const [position, setPosition] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });
  const [lastTouchDist, setLastTouchDist] = useState<number | null>(null);

  const containerRef = useRef<HTMLDivElement>(null);

  const handleTouchStart = (e: React.TouchEvent) => {
    if (e.touches.length === 2) {
      // Pinch start
      const dist = Math.hypot(
        e.touches[0].clientX - e.touches[1].clientX,
        e.touches[0].clientY - e.touches[1].clientY
      );
      setLastTouchDist(dist);
    } else if (e.touches.length === 1) {
      // Pan start
      setIsDragging(true);
      setDragStart({ x: e.touches[0].clientX - position.x, y: e.touches[0].clientY - position.y });
    }
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (e.touches.length === 2 && lastTouchDist) {
      // Pinch Zoom
      const dist = Math.hypot(
        e.touches[0].clientX - e.touches[1].clientX,
        e.touches[0].clientY - e.touches[1].clientY
      );
      const delta = dist / lastTouchDist;
      setScale(prev => Math.min(Math.max(prev * delta, 1), 4));
      setLastTouchDist(dist);
    } else if (e.touches.length === 1 && isDragging) {
      // Pan
      e.preventDefault();
      setPosition({
        x: e.touches[0].clientX - dragStart.x,
        y: e.touches[0].clientY - dragStart.y
      });
    }
  };

  const handleTouchEnd = () => {
    setIsDragging(false);
    setLastTouchDist(null);
  };

  return (
    <div className="fixed inset-0 z-[100] bg-black flex flex-col justify-center items-center overflow-hidden touch-none">
      <button onClick={onClose} className="absolute top-4 right-4 z-10 bg-black/50 p-2 rounded-full text-white">
        <X className="w-8 h-8" />
      </button>
      <div 
        ref={containerRef}
        className="relative w-full h-full flex items-center justify-center overflow-hidden"
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
      >
        <img 
          src={src} 
          alt="Full view" 
          className="max-w-full max-h-full object-contain transition-transform duration-75 ease-out"
          style={{ 
            transform: `translate(${position.x}px, ${position.y}px) scale(${scale})`,
            cursor: isDragging ? 'grabbing' : 'grab'
          }}
          draggable={false}
        />
      </div>
      <div className="absolute bottom-10 flex gap-4 bg-black/50 p-2 rounded-xl">
          <button onClick={() => setScale(s => Math.max(s - 0.5, 1))} className="text-white p-2"><ZoomOut/></button>
          <span className="text-white font-bold self-center">{Math.round(scale * 100)}%</span>
          <button onClick={() => setScale(s => Math.min(s + 0.5, 4))} className="text-white p-2"><ZoomIn/></button>
      </div>
      <p className="absolute bottom-4 text-gray-400 text-xs">Pinch to zoom • Drag to pan</p>
    </div>
  );
};

const SupplierList: React.FC = () => {
  const [data, setData] = useState(getAppData());
  const [isModalOpen, setModalOpen] = useState(false);
  const [newSup, setNewSup] = useState({ shopName: '', contact: '', phone: '' });
  const navigate = useNavigate();

  React.useEffect(() => subscribe(() => setData(getAppData())), []);
  
  const canAdd = data.currentUser?.role === 'ADMIN' || data.currentUser?.role === 'STAFF';

  const handleAdd = () => {
    if (newSup.shopName) {
      addSupplier(newSup.shopName, newSup.contact, newSup.phone);
      setModalOpen(false);
      setNewSup({ shopName: '', contact: '', phone: '' });
    }
  };

  return (
    <div className="p-4 space-y-4">
       <div className="flex justify-between items-center mb-4">
        <h1 className="text-2xl font-bold flex items-center gap-2"><Truck className="text-blue-600" /> Suppliers</h1>
        {canAdd && (
            <Button onClick={() => setModalOpen(true)} className="rounded-full w-12 h-12 p-0 shadow-lg bg-blue-600 hover:bg-blue-700 flex items-center justify-center">
                <Plus className="w-7 h-7 text-white" strokeWidth={3} />
            </Button>
        )}
      </div>

      <div className="grid grid-cols-1 gap-3">
        {data.suppliers.map(sup => (
            <Card key={sup.id} onClick={() => navigate(`/suppliers/${sup.id}`)} className="flex justify-between items-center border-l-4 border-l-orange-400 active:bg-orange-50">
                <div>
                    <h3 className="font-bold text-gray-800">{sup.shopName}</h3>
                    <p className="text-xs text-gray-500">{sup.contactPerson} • {sup.phone}</p>
                </div>
                <div className="text-right">
                    <p className="font-bold text-orange-600">₹{sup.balance.toLocaleString()}</p>
                    <p className="text-[10px] text-gray-400">Payable</p>
                </div>
            </Card>
        ))}
        {data.suppliers.length === 0 && <div className="text-center text-gray-400">No suppliers added yet.</div>}
      </div>

      <Modal isOpen={isModalOpen} onClose={() => setModalOpen(false)} title="Add Supplier">
          <div className="space-y-4">
              <Input label="Shop / Company Name" value={newSup.shopName} onChange={e => setNewSup({...newSup, shopName: e.target.value})} />
              <Input label="Contact Person" value={newSup.contact} onChange={e => setNewSup({...newSup, contact: e.target.value})} />
              <Input label="Phone" type="tel" value={newSup.phone} onChange={e => setNewSup({...newSup, phone: e.target.value})} />
              <Button onClick={handleAdd} className="w-full mt-2">Save Supplier</Button>
          </div>
      </Modal>
    </div>
  );
};

const SupplierDetail: React.FC = () => {
    const { id } = useParams<{ id: string }>();
    const [data, setData] = useState(getAppData());
    const [txnModal, setTxnModal] = useState<'PURCHASE' | 'PAYMENT' | null>(null);
    const [amount, setAmount] = useState('');
    const [desc, setDesc] = useState('');
    const [photos, setPhotos] = useState<string[]>([]);
    const [isProcessingImg, setIsProcessingImg] = useState(false);

    const { isSelectionMode, selectedItems, toggleItem } = useSelection();
    
    // View/Edit States
    const [viewTxn, setViewTxn] = useState<Transaction | null>(null);
    const [fullScreenImage, setFullScreenImage] = useState<string | null>(null);

    const [editTxn, setEditTxn] = useState<Transaction | null>(null);
    const [editAmount, setEditAmount] = useState('');
    const [editDesc, setEditDesc] = useState('');
    const [editDate, setEditDate] = useState('');
    const [editPhotos, setEditPhotos] = useState<string[]>([]); // New state for editing photos

    // Profile Edit State
    const [isEditProfileOpen, setEditProfileOpen] = useState(false);
    const [profileName, setProfileName] = useState('');
    const [profileContact, setProfileContact] = useState('');
    const [profilePhone, setProfilePhone] = useState('');
    
    const navigate = useNavigate();
  
    React.useEffect(() => subscribe(() => setData(getAppData())), []);
  
    const supplier = data.suppliers.find(s => s.id === id);
    if (!supplier) return <div>Not Found</div>;

    const isAdmin = data.currentUser?.role === 'ADMIN';
    const canEntry = isAdmin || data.currentUser?.role === 'STAFF';

    const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files && e.target.files.length > 0) {
            setIsProcessingImg(true);
            const files = Array.from(e.target.files);
            
            try {
                // Use the compressImage function
                const compressedPromises = files.map(file => compressImage(file));
                const compressedBase64 = await Promise.all(compressedPromises);
                setPhotos(prev => [...prev, ...compressedBase64]);
            } catch (err) {
                console.error("Image compression error", err);
                alert("Failed to process image.");
            } finally {
                setIsProcessingImg(false);
            }
        }
    };

    const handleFileChangeForEdit = async (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files && e.target.files.length > 0) {
            setIsProcessingImg(true);
            const files = Array.from(e.target.files);
            
            try {
                const compressedPromises = files.map(file => compressImage(file));
                const compressedBase64 = await Promise.all(compressedPromises);
                setEditPhotos(prev => [...prev, ...compressedBase64]);
            } catch (err) {
                console.error("Image compression error", err);
            } finally {
                setIsProcessingImg(false);
            }
        }
    };

    const handleTxn = async () => {
        if (amount) {
            await addSupplierTransaction(supplier.id, txnModal!, parseFloat(amount), desc, photos);
            setTxnModal(null);
            setAmount('');
            setDesc('');
            setPhotos([]);
        }
    }

    const openEditModal = (txn: Transaction) => {
        setEditTxn(txn);
        setEditAmount(txn.amount.toString());
        setEditDesc(txn.description || '');
        setEditDate(new Date(txn.date).toISOString().slice(0, 16));
        setEditPhotos(txn.billPhotos || []);
        setViewTxn(null); // Close view modal if open
    }

    const handleUpdate = async () => {
        if(editTxn && editAmount) {
            await updateSupplierTransaction(supplier.id, editTxn.id, {
                amount: parseFloat(editAmount),
                description: editDesc,
                date: new Date(editDate).toISOString(),
                billPhotos: editPhotos
            });
            setEditTxn(null);
        }
    }

    const removeEditPhoto = (index: number) => {
        setEditPhotos(prev => prev.filter((_, i) => i !== index));
    }

    const handleEditProfile = () => {
        updateSupplierDetails(supplier.id, { shopName: profileName, contactPerson: profileContact, phone: profilePhone });
        setEditProfileOpen(false);
    }

    const openEditProfile = () => {
        setProfileName(supplier.shopName);
        setProfileContact(supplier.contactPerson || '');
        setProfilePhone(supplier.phone || '');
        setEditProfileOpen(true);
    }

    return (
        <div className="min-h-screen bg-gray-50 pb-32">
             {fullScreenImage && <ImageViewer src={fullScreenImage} onClose={() => setFullScreenImage(null)} />}

             <div className="bg-white p-4 shadow-sm sticky top-0 z-10 flex items-center gap-4">
                 <button onClick={() => navigate(-1)} className="p-2 bg-gray-100 hover:bg-gray-200 rounded-full transition-colors">
                    <ArrowLeft className="w-6 h-6 stroke-[3] text-gray-600" />
                 </button>
                 <div className="flex-1">
                     <h1 className="text-lg font-bold">{supplier.shopName}</h1>
                     <p className="text-xs text-gray-500">Balance: ₹{supplier.balance.toLocaleString()}</p>
                 </div>
                 {isAdmin && (
                    <button onClick={openEditProfile} className="p-2 bg-gray-100 rounded-full"><Edit2 className="w-4 h-4" /></button>
                 )}
             </div>

             <div className="p-4 space-y-4">
                 {canEntry && !isSelectionMode && (
                    <div className="grid grid-cols-2 gap-3">
                        <Button onClick={() => setTxnModal('PURCHASE')} variant="secondary" className="border-orange-200 bg-orange-50 text-orange-800 flex-col py-4 gap-1">
                            <Plus className="w-6 h-6 mb-1" />
                            Add Purchase
                        </Button>
                        <Button onClick={() => setTxnModal('PAYMENT')} className="bg-green-600 text-white flex-col py-4 gap-1">
                            <ArrowUpRight className="w-6 h-6 mb-1" />
                            Give Payment
                        </Button>
                    </div>
                 )}
                 
                 {isSelectionMode && (
                    <div className="bg-indigo-50 border-b border-indigo-100 p-2 text-center text-indigo-700 font-bold text-sm">
                        Tap items to add to total
                    </div>
                 )}
                 
                 <div className="flex justify-between items-center mt-6">
                     <h3 className="font-semibold text-gray-700">Transaction History</h3>
                 </div>

                 <div className="space-y-2">
                     {supplier.transactions.map(txn => (
                         <div 
                            key={txn.id} 
                            onClick={() => isSelectionMode ? toggleItem(txn.id, txn.amount) : setViewTxn(txn)} 
                            className={`bg-white p-3 rounded-lg border border-gray-100 flex justify-between cursor-pointer active:bg-gray-50 transition-all ${isSelectionMode && selectedItems.has(txn.id) ? 'border-orange-500 bg-orange-50' : ''}`}
                         >
                             <div className="flex items-center gap-2">
                                 {isSelectionMode && (
                                     <div className={`w-4 h-4 rounded border flex items-center justify-center ${selectedItems.has(txn.id) ? 'bg-orange-600 border-orange-600' : 'border-gray-300'}`}>
                                         {selectedItems.has(txn.id) && <CheckCircle className="w-3 h-3 text-white" />}
                                     </div>
                                 )}
                                 <div>
                                     <p className="text-sm font-medium flex items-center gap-2">
                                         {txn.type === 'PURCHASE' ? 'Bill/Items Received' : 'Payment Given'}
                                         {txn.billPhotos && txn.billPhotos.length > 0 && <ImageIcon className="w-3 h-3 text-blue-500" />}
                                     </p>
                                     <p className="text-xs text-gray-400">{new Date(txn.date).toLocaleDateString()}</p>
                                     {txn.description && <p className="text-xs text-gray-600 mt-1 truncate max-w-[150px]">{txn.description}</p>}
                                 </div>
                             </div>
                             <span className={`font-bold ${txn.type === 'PURCHASE' ? 'text-orange-600' : 'text-green-600'}`}>
                                 {txn.type === 'PURCHASE' ? '+' : '-'}₹{txn.amount}
                             </span>
                         </div>
                     ))}
                 </div>
             </div>
             
             {/* Add Modal */}
             <Modal isOpen={!!txnModal} onClose={() => setTxnModal(null)} title={txnModal === 'PURCHASE' ? 'Add Purchase Bill' : 'Record Payment'}>
                 <div className="space-y-4">
                     <Input label="Amount" type="number" value={amount} onChange={e => setAmount(e.target.value)} />
                     <Input label={txnModal === 'PURCHASE' ? "Items / Bill No" : "Payment Method / Notes"} value={desc} onChange={e => setDesc(e.target.value)} />
                     
                     {txnModal === 'PURCHASE' && (
                         <div className="border-2 border-dashed border-gray-300 rounded-lg p-4 text-center">
                             <input type="file" multiple accept="image/*" onChange={handleFileChange} className="hidden" id="bill-upload" />
                             <label htmlFor="bill-upload" className="flex flex-col items-center gap-2 cursor-pointer text-gray-500">
                                 {isProcessingImg ? <Loader2 className="w-6 h-6 animate-spin text-blue-600"/> : <Camera className="w-6 h-6" />}
                                 <span className="text-xs">{isProcessingImg ? "Compressing..." : "Upload Bill Photos"}</span>
                             </label>
                             {photos.length > 0 && <p className="text-xs text-green-600 mt-2">{photos.length} photos added (Compressed)</p>}
                         </div>
                     )}
                     
                     <Button onClick={handleTxn} className="w-full" disabled={isProcessingImg}>
                         {isProcessingImg ? "Processing..." : "Save"}
                     </Button>
                 </div>
             </Modal>

             {/* Detail View Modal */}
             {viewTxn && (
                 <Modal isOpen={!!viewTxn} onClose={() => setViewTxn(null)} title="Transaction Details">
                     <div className="space-y-4">
                         <div className="flex justify-between items-center">
                             <span className="text-gray-500 text-sm">Amount</span>
                             <span className="text-2xl font-bold">₹{viewTxn.amount}</span>
                         </div>
                         <div className="bg-gray-50 p-3 rounded-lg">
                             <p className="text-xs text-gray-500 uppercase font-bold">Type</p>
                             <p>{viewTxn.type}</p>
                             <p className="text-xs text-gray-500 uppercase font-bold mt-2">Date</p>
                             <p>{new Date(viewTxn.date).toLocaleString()}</p>
                             <p className="text-xs text-gray-500 uppercase font-bold mt-2">Description</p>
                             <p>{viewTxn.description || '-'}</p>
                             <p className="text-xs text-gray-500 uppercase font-bold mt-2">Entry By</p>
                             <p>{viewTxn.createdBy || 'Unknown'}</p>
                         </div>
                         
                         {viewTxn.billPhotos && viewTxn.billPhotos.length > 0 && (
                             <div>
                                 <p className="font-bold text-sm mb-2">Attached Bills</p>
                                 <div className="flex gap-2 overflow-x-auto pb-2">
                                     {viewTxn.billPhotos.map((photo, idx) => (
                                         <div key={idx} className="relative group cursor-pointer" onClick={() => setFullScreenImage(photo)}>
                                             <img src={photo} alt="bill" className="h-32 w-auto rounded border border-gray-200" />
                                             <div className="absolute inset-0 bg-black/0 group-hover:bg-black/10 transition-colors flex items-center justify-center">
                                                <ZoomIn className="text-white opacity-0 group-hover:opacity-100" />
                                             </div>
                                         </div>
                                     ))}
                                 </div>
                                 <p className="text-[10px] text-gray-400 mt-1">Tap image to zoom</p>
                             </div>
                         )}

                         {isAdmin && (
                             <Button onClick={() => openEditModal(viewTxn)} className="w-full bg-blue-600 mt-4">
                                 <Edit2 className="w-4 h-4" /> Edit Transaction
                             </Button>
                         )}
                     </div>
                 </Modal>
             )}

             {/* Edit Modal (Admin) */}
             <Modal isOpen={!!editTxn} onClose={() => setEditTxn(null)} title="Edit Transaction">
                <div className="space-y-4">
                    <p className="text-xs text-red-500 font-bold bg-red-50 p-2 rounded border border-red-100 text-center">Set amount to 0 to delete this transaction.</p>
                    <Input label="Amount" type="number" value={editAmount} onChange={e => setEditAmount(e.target.value)} />
                    <Input label="Description" value={editDesc} onChange={e => setEditDesc(e.target.value)} />
                    <Input label="Date" type="datetime-local" value={editDate} onChange={e => setEditDate(e.target.value)} />
                    
                    {/* Image Editing Section */}
                    <div className="border border-gray-200 rounded-lg p-3">
                         <h4 className="text-sm font-bold text-gray-700 mb-2">Bill Photos</h4>
                         <div className="grid grid-cols-3 gap-2 mb-3">
                             {editPhotos.map((photo, idx) => (
                                 <div key={idx} className="relative group aspect-square">
                                     <img src={photo} alt="bill" className="w-full h-full object-cover rounded border border-gray-200" />
                                     <button 
                                        onClick={() => removeEditPhoto(idx)}
                                        className="absolute -top-1 -right-1 bg-red-500 text-white rounded-full p-1 shadow-sm"
                                     >
                                        <X className="w-3 h-3" />
                                     </button>
                                 </div>
                             ))}
                         </div>
                         <div className="text-center">
                            <input type="file" multiple accept="image/*" onChange={handleFileChangeForEdit} className="hidden" id="edit-bill-upload" />
                            <label htmlFor="edit-bill-upload" className="inline-flex items-center justify-center gap-2 cursor-pointer bg-gray-50 hover:bg-gray-100 border border-gray-200 px-4 py-2 rounded-lg text-xs font-bold text-gray-600 w-full">
                                {isProcessingImg ? <Loader2 className="w-4 h-4 animate-spin"/> : <Plus className="w-4 h-4" />}
                                {isProcessingImg ? "Processing..." : "Add More Photos"}
                            </label>
                         </div>
                    </div>

                    <Button onClick={handleUpdate} className="w-full" disabled={isProcessingImg}>
                        {isProcessingImg ? "Saving Images..." : "Update Transaction"}
                    </Button>
                </div>
             </Modal>

             {/* Edit Profile Modal */}
             <Modal isOpen={isEditProfileOpen} onClose={() => setEditProfileOpen(false)} title="Edit Supplier Details">
                 <div className="space-y-4">
                     <Input label="Shop Name" value={profileName} onChange={e => setProfileName(e.target.value)} />
                     <Input label="Contact Person" value={profileContact} onChange={e => setProfileContact(e.target.value)} />
                     <Input label="Phone" value={profilePhone} onChange={e => setProfilePhone(e.target.value)} />
                     <Button onClick={handleEditProfile} className="w-full">Save Changes</Button>
                 </div>
             </Modal>
        </div>
    );
};

export { SupplierList, SupplierDetail };