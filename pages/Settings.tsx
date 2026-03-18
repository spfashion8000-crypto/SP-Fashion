import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { getAppData, logoutUser, registerUser, updateUser, deleteUser, subscribe, uploadAllDataToCloud } from '../services/storage';
import { Button, Input, Card, Modal, Badge } from '../components/UI';
import { UserPlus, LogOut, Shield, ShieldCheck, Trash2, Edit2, User as UserIcon, Lock, Cloud, UploadCloud, Wifi, ArrowLeft } from 'lucide-react';
import { User } from '../types';

export const Settings: React.FC = () => {
  const [data, setData] = useState(getAppData());
  const [isModalOpen, setModalOpen] = useState(false);
  const [isEditMode, setEditMode] = useState(false);
  const navigate = useNavigate();
  
  // User Form
  const [formUsername, setFormUsername] = useState('');
  const [formPassword, setFormPassword] = useState('');
  const [formRole, setFormRole] = useState<'ADMIN' | 'STAFF' | 'OWNER'>('STAFF');
  const [msg, setMsg] = useState('');

  React.useEffect(() => subscribe(() => setData(getAppData())), []);

  const isMasterAdmin = data.currentUser?.username === 'spfashion88';
  
  const handleLogout = () => {
    logoutUser();
    // Force reload to reset App state and show Welcome screen
    window.location.href = '/'; 
    window.location.reload();
  };

  const openAddModal = () => {
      setFormUsername('');
      setFormPassword('');
      setFormRole('STAFF');
      setEditMode(false);
      setMsg('');
      setModalOpen(true);
  };

  const openEditModal = (user: User) => {
      setFormUsername(user.username);
      setFormPassword(user.password || '');
      setFormRole(user.role);
      setEditMode(true);
      setMsg('');
      setModalOpen(true);
  }

  const handleSaveUser = () => {
    if(!formUsername || !formPassword) {
        setMsg("Please fill all fields");
        return;
    }
    try {
        if (isEditMode) {
            updateUser(formUsername, formPassword, formRole);
            setMsg("User updated successfully");
        } else {
            registerUser(formUsername, formPassword, formRole);
            setMsg("User created successfully");
        }
        setModalOpen(false);
    } catch (e: any) {
        setMsg(e.message);
    }
  };

  const handleDelete = (username: string) => {
      if(confirm(`Are you sure you want to delete ${username}?`)) {
          deleteUser(username);
      }
  }

  return (
    <div className="min-h-screen bg-slate-50">
        <header className="bg-slate-900 text-white p-6 pb-10 rounded-b-3xl shadow-lg">
            <div className="flex items-center gap-3 mb-2">
                <button onClick={() => navigate(-1)} className="p-2 bg-slate-800 hover:bg-slate-700 rounded-full transition-colors text-slate-300 hover:text-white">
                    <ArrowLeft className="w-6 h-6 stroke-[3]" />
                </button>
                <h1 className="text-xl font-bold">Settings</h1>
            </div>
            <div className="flex items-center gap-4 mt-4">
                <div className="w-16 h-16 bg-slate-800 rounded-full flex items-center justify-center text-2xl border-2 border-indigo-500 text-indigo-400 font-bold">
                    {data.currentUser?.username.charAt(0).toUpperCase()}
                </div>
                <div>
                    <h2 className="text-lg font-bold">{data.currentUser?.username}</h2>
                    <p className="text-xs text-indigo-400 flex items-center gap-1">
                        {isMasterAdmin ? <ShieldCheck className="w-3 h-3 text-yellow-400" /> : <Shield className="w-3 h-3" />}
                        {isMasterAdmin ? 'Master Admin' : data.currentUser?.role}
                    </p>
                </div>
            </div>
        </header>

        <div className="p-4 -mt-6 space-y-4">

            {/* Cloud Sync Status */}
            <Card className="border-t-4 border-t-green-500">
                <div className="flex justify-between items-start mb-4">
                    <h3 className="font-bold text-slate-800 flex items-center gap-2">
                        <Cloud className="w-5 h-5 text-green-500" /> 
                        Cloud Sync
                    </h3>
                    <Badge color="green">Live</Badge>
                </div>
                
                <div className="bg-green-50 p-3 rounded-lg flex items-center gap-3 mb-4 border border-green-100">
                    <Wifi className="w-5 h-5 text-green-600" />
                    <div className="text-xs text-green-800">
                        <p className="font-bold">Connected to Database</p>
                        <p>Changes are syncing automatically.</p>
                    </div>
                </div>

                <Button onClick={uploadAllDataToCloud} className="w-full bg-indigo-600 text-xs">
                    <UploadCloud className="w-4 h-4" /> Force Upload Local Data
                </Button>
            </Card>
            
            {/* Master Admin Controls */}
            {isMasterAdmin && (
                <>
                    <Button onClick={openAddModal} className="w-full bg-indigo-600 hover:bg-indigo-700 shadow-lg mb-4">
                        <UserPlus className="w-5 h-5" /> Add New Account
                    </Button>

                    <Card>
                        <h3 className="font-bold text-slate-800 mb-4">Managed Accounts</h3>
                        <div className="space-y-3">
                            {data.users.map(user => (
                                <div key={user.username} className="flex justify-between items-center bg-gray-50 p-3 rounded-lg border border-gray-100">
                                    <div className="flex items-center gap-3">
                                        <div className="bg-white p-2 rounded-full border border-gray-200">
                                            <UserIcon className="w-4 h-4 text-gray-500" />
                                        </div>
                                        <div>
                                            <p className="font-bold text-sm text-gray-800">{user.username}</p>
                                            <p className="text-[10px] text-gray-500 uppercase font-bold">{user.role}</p>
                                        </div>
                                    </div>
                                    {user.username !== 'spfashion88' ? (
                                        <div className="flex gap-2">
                                            <button onClick={() => openEditModal(user)} className="p-2 text-blue-600 bg-blue-50 rounded hover:bg-blue-100"><Edit2 className="w-4 h-4" /></button>
                                            <button onClick={() => handleDelete(user.username)} className="p-2 text-red-600 bg-red-50 rounded hover:bg-red-100"><Trash2 className="w-4 h-4" /></button>
                                        </div>
                                    ) : (
                                        <span className="text-[10px] bg-yellow-100 text-yellow-800 px-2 py-1 rounded font-bold flex items-center gap-1"><Lock className="w-3 h-3"/> Master</span>
                                    )}
                                </div>
                            ))}
                        </div>
                    </Card>
                </>
            )}

            {!isMasterAdmin && (
                <div className="bg-blue-50 border border-blue-200 p-4 rounded-xl text-sm text-blue-800">
                    <p className="font-bold flex items-center gap-2"><Lock className="w-4 h-4"/> Account Management Locked</p>
                    <p className="mt-1">Only the Master Admin (spfashion88) can add or manage users.</p>
                </div>
            )}

            <Button onClick={handleLogout} variant="danger" className="w-full flex items-center justify-center gap-2 shadow-lg mt-6">
                <LogOut className="w-5 h-5" /> Logout
            </Button>
            
            <div className="mt-8 text-center text-xs text-slate-400">
                <p>App Version 2.2.0 (Sync Fixed)</p>
                <p>Device ID: {navigator.userAgent.slice(0, 20)}...</p>
            </div>
        </div>

        {/* User Modal */}
        <Modal isOpen={isModalOpen} onClose={() => setModalOpen(false)} title={isEditMode ? "Edit Account" : "Add Account"}>
            <div className="space-y-4">
                <Input 
                    label="Username" 
                    value={formUsername} 
                    onChange={e => setFormUsername(e.target.value)} 
                    disabled={isEditMode}
                />
                <Input 
                    label="Password" 
                    type="text"
                    value={formPassword} 
                    onChange={e => setFormPassword(e.target.value)} 
                />
                <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Role</label>
                    <div className="flex gap-2">
                        {(['STAFF', 'OWNER', 'ADMIN'] as const).map(role => (
                            <button 
                                key={role}
                                onClick={() => setFormRole(role)}
                                className={`flex-1 py-2 text-xs font-bold rounded border ${formRole === role ? 'bg-indigo-600 text-white border-indigo-600' : 'bg-white text-gray-600 border-gray-300'}`}
                            >
                                {role}
                            </button>
                        ))}
                    </div>
                </div>
                {msg && <p className="text-red-500 text-xs">{msg}</p>}
                <Button onClick={handleSaveUser} className="w-full">
                    {isEditMode ? "Update Account" : "Create Account"}
                </Button>
            </div>
        </Modal>
    </div>
  );
};