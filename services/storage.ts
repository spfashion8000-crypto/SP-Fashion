import { AppState, Customer, Supplier, DailySaleEntry, HomeEntry, Transaction, User, FirebaseConfig } from '../types';
import * as firebaseApp from "firebase/app";
import type { FirebaseApp } from "firebase/app";
import { getFirestore, initializeFirestore, collection, doc, setDoc, deleteDoc, onSnapshot, writeBatch, Firestore } from "firebase/firestore";
import { getStorage, ref, uploadString, getDownloadURL, FirebaseStorage } from "firebase/storage";

const STORAGE_KEY = 'SP_FASHION_DB_V2';

// --- HARDCODED CONFIG ---
const FIREBASE_CONFIG: FirebaseConfig = {
  apiKey: "AIzaSyD_xzEM0Jl5MyjvuefGik7EMtwnW01u8RI",
  authDomain: "sp-fashion-88.firebaseapp.com",
  projectId: "sp-fashion-88",
  storageBucket: "sp-fashion-88.firebasestorage.app",
  messagingSenderId: "509522036860",
  appId: "1:509522036860:web:182511cd86ecc18bbee1f9",
  measurementId: "G-TTC7ELPNNY"
};

const defaultAdmin: User = {
  username: 'spfashion88',
  password: '887514sp', 
  role: 'ADMIN',
  createdAt: new Date().toISOString()
};

const initialData: AppState = {
  users: [defaultAdmin],
  currentUser: null,
  customers: [],
  suppliers: [],
  dailySales: [],
  homeEntries: [],
  cloudConfig: FIREBASE_CONFIG
};

// Singleton to hold state in memory
let appState: AppState = initialData;
const listeners: Set<() => void> = new Set();

// Firebase Instances
let app: FirebaseApp | null = null;
let db: Firestore | null = null; 
let storage: FirebaseStorage | null = null;

// --- Load Initial Data ---
try {
  const localData = localStorage.getItem(STORAGE_KEY);
  if (localData) {
    const parsed = JSON.parse(localData);
    if (!parsed.users || !parsed.users.find((u: User) => u.username === 'spfashion88')) {
        parsed.users = [defaultAdmin, ...(parsed.users || [])];
    }
    appState = { ...initialData, ...parsed, cloudConfig: FIREBASE_CONFIG };
  }
  // Initialize Firebase immediately
  setTimeout(() => initializeCloudSync(FIREBASE_CONFIG), 100);
} catch (e) {
  console.error("Failed to load local data", e);
}

// --- Subscription ---
export const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
};

const notify = () => {
  listeners.forEach(l => l());
};

const saveLocal = () => {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(appState));
    notify();
  } catch (e) {
    console.error("Local Save Error", e);
  }
};

export const getAppData = (): AppState => {
  return appState;
};

// --- Cloud Sync Logic (Modular API) ---

export const initializeCloudSync = async (config: FirebaseConfig) => {
  if (app) return; // Already initialized locally

  try {
    // Check if app already initialized in global scope (hot reload fix)
    const existingApps = firebaseApp.getApps();
    if (existingApps.length > 0) {
        app = firebaseApp.getApp();
        // Use existing firestore instance if available, or initialize
        db = getFirestore(app);
    } else {
        app = firebaseApp.initializeApp(config);
        // Force long polling to avoid timeout/network issues in some environments
        db = initializeFirestore(app, { experimentalForceLongPolling: true });
    }

    storage = getStorage(app);
    console.log("🔥 Firebase Connected (Modular API)");
    
    // Listen to collections
    const collections = ['customers', 'suppliers', 'dailySales', 'homeEntries', 'users'];
    
    collections.forEach(colName => {
       const colRef = collection(db!, colName);
       onSnapshot(colRef, (snapshot) => {
          let updated = false;
          snapshot.docChanges().forEach((change) => {
             const data = change.doc.data();
             if (change.type === "added" || change.type === "modified") {
                if (colName === 'customers') {
                    const idx = appState.customers.findIndex(c => c.id === data.id);
                    if (idx > -1) appState.customers[idx] = data as Customer;
                    else appState.customers.push(data as Customer);
                } else if (colName === 'suppliers') {
                    const idx = appState.suppliers.findIndex(s => s.id === data.id);
                    if (idx > -1) appState.suppliers[idx] = data as Supplier;
                    else appState.suppliers.push(data as Supplier);
                } else if (colName === 'dailySales') {
                    const idx = appState.dailySales.findIndex(d => d.id === data.id);
                    if (idx > -1) appState.dailySales[idx] = data as DailySaleEntry;
                    else appState.dailySales.push(data as DailySaleEntry);
                } else if (colName === 'homeEntries') {
                    const idx = appState.homeEntries.findIndex(h => h.id === data.id);
                    if (idx > -1) appState.homeEntries[idx] = data as HomeEntry;
                    else appState.homeEntries.push(data as HomeEntry);
                } else if (colName === 'users') {
                    if (data.username !== 'spfashion88') { 
                        const idx = appState.users.findIndex(u => u.username === data.username);
                        if (idx > -1) appState.users[idx] = data as User;
                        else appState.users.push(data as User);
                    }
                }
                updated = true;
             } else if (change.type === "removed") {
                 // Handle remote deletions if needed
                 if (colName === 'homeEntries') {
                     appState.homeEntries = appState.homeEntries.filter(h => h.id !== data.id);
                     updated = true;
                 }
             }
          });
          if (updated) saveLocal();
       }, (error) => {
           console.error(`Sync Error [${colName}]:`, error);
       });
    });

  } catch (e) {
    console.error("Firebase Init Error", e);
  }
};

// Helper to save to cloud if connected
const syncDoc = (colName: string, docId: string, data: any) => {
  if (db) {
    const docRef = doc(db, colName, docId);
    setDoc(docRef, data, { merge: true }).catch(console.error);
  }
};

// Helper to delete from cloud
const deleteCloudDoc = (colName: string, docId: string) => {
    if (db) {
        deleteDoc(doc(db, colName, docId)).catch(console.error);
    }
}

// --- Storage Helpers ---
const uploadImageToStorage = async (base64String: string, path: string): Promise<string> => {
    if (!storage) return base64String; 
    try {
        const storageRef = ref(storage, path);
        // Clean base64 string if it contains metadata prefix
        await uploadString(storageRef, base64String, 'data_url');
        const url = await getDownloadURL(storageRef);
        return url;
    } catch (e) {
        console.error("Image Upload Failed", e);
        return base64String; // Fallback
    }
}

// --- Action Wrappers ---

export const loginUser = (username: string, pass: string): boolean => {
  const user = appState.users.find(u => u.username === username && u.password === pass);
  if (user) {
    appState.currentUser = user;
    saveLocal();
    return true;
  }
  return false;
};

export const logoutUser = () => {
  appState.currentUser = null;
  saveLocal();
};

export const registerUser = (username: string, pass: string, role: 'ADMIN' | 'STAFF' | 'OWNER') => {
  if (appState.users.find(u => u.username === username)) {
      throw new Error("User already exists");
  }
  const newUser: User = { username, password: pass, role, createdAt: new Date().toISOString() };
  appState.users.push(newUser);
  saveLocal();
  syncDoc('users', username, newUser);
};

export const updateUser = (username: string, newPass: string, newRole: 'ADMIN' | 'STAFF' | 'OWNER') => {
  const idx = appState.users.findIndex(u => u.username === username);
  if (idx > -1) {
    appState.users[idx].password = newPass;
    appState.users[idx].role = newRole;
    saveLocal();
    syncDoc('users', username, appState.users[idx]);
  }
};

export const deleteUser = (username: string) => {
  if (username === 'spfashion88') return;
  appState.users = appState.users.filter(u => u.username !== username);
  saveLocal();
  deleteCloudDoc('users', username);
};

// --- Customer Actions ---

export const addCustomer = (name: string, phone: string) => {
  const newCustomer: Customer = {
    id: crypto.randomUUID(),
    name,
    phone,
    balance: 0,
    transactions: [],
    lastUpdated: new Date().toISOString()
  };
  appState.customers.push(newCustomer);
  saveLocal();
  syncDoc('customers', newCustomer.id, newCustomer);
};

export const updateCustomerDetails = (id: string, updates: Partial<Customer>) => {
    const idx = appState.customers.findIndex(c => c.id === id);
    if (idx > -1) {
        appState.customers[idx] = { ...appState.customers[idx], ...updates, lastUpdated: new Date().toISOString() };
        saveLocal();
        syncDoc('customers', id, appState.customers[idx]);
    }
};

export const addCustomerTransaction = (customerId: string, type: 'CREDIT' | 'PAYMENT', amount: number, description: string, items: any[] = []) => {
  const customer = appState.customers.find(c => c.id === customerId);
  if (customer) {
    const transaction: Transaction = {
      id: crypto.randomUUID(),
      type,
      amount,
      description,
      items,
      date: new Date().toISOString(),
      createdBy: appState.currentUser?.username
    };
    customer.transactions.unshift(transaction);
    customer.balance += (type === 'CREDIT' ? amount : -amount);
    customer.lastUpdated = new Date().toISOString();
    saveLocal();
    syncDoc('customers', customer.id, customer);
  }
};

export const updateCustomerTransaction = (customerId: string, txnId: string, updates: Partial<Transaction>) => {
    const customer = appState.customers.find(c => c.id === customerId);
    if (!customer) return;
    const txnIndex = customer.transactions.findIndex(t => t.id === txnId);
    if (txnIndex === -1) return;
    const oldTxn = customer.transactions[txnIndex];
    
    // Revert old balance
    customer.balance -= (oldTxn.type === 'CREDIT' ? oldTxn.amount : -oldTxn.amount);

    if (updates.amount === 0) {
        // Delete transaction if amount is 0
        customer.transactions.splice(txnIndex, 1);
    } else {
        // Update transaction
        const newTxn = { ...oldTxn, ...updates };
        customer.transactions[txnIndex] = newTxn;
        // Apply new balance
        customer.balance += (newTxn.type === 'CREDIT' ? newTxn.amount : -newTxn.amount);
    }
    
    customer.lastUpdated = new Date().toISOString();
    saveLocal();
    syncDoc('customers', customer.id, customer);
};

// --- Supplier Actions ---

export const addSupplier = (shopName: string, contactPerson: string, phone: string) => {
  const newSupplier: Supplier = {
    id: crypto.randomUUID(),
    shopName,
    contactPerson,
    phone,
    balance: 0,
    transactions: [],
    lastUpdated: new Date().toISOString()
  };
  appState.suppliers.push(newSupplier);
  saveLocal();
  syncDoc('suppliers', newSupplier.id, newSupplier);
};

export const updateSupplierDetails = (id: string, updates: Partial<Supplier>) => {
    const idx = appState.suppliers.findIndex(s => s.id === id);
    if (idx > -1) {
        appState.suppliers[idx] = { ...appState.suppliers[idx], ...updates, lastUpdated: new Date().toISOString() };
        saveLocal();
        syncDoc('suppliers', id, appState.suppliers[idx]);
    }
};

export const addSupplierTransaction = async (supplierId: string, type: 'PURCHASE' | 'PAYMENT', amount: number, description: string, photos: string[] = []) => {
  const supplier = appState.suppliers.find(s => s.id === supplierId);
  if (supplier) {
    
    // Upload Photos first
    const uploadedPhotos: string[] = [];
    if (photos.length > 0) {
        for (let i = 0; i < photos.length; i++) {
            // Check if it's already a URL (existing) or Base64 (new)
            if (photos[i].startsWith('http')) {
                uploadedPhotos.push(photos[i]);
            } else {
                const url = await uploadImageToStorage(photos[i], `suppliers/${supplierId}/${Date.now()}_${i}.jpg`);
                uploadedPhotos.push(url);
            }
        }
    } else {
        uploadedPhotos.push(...photos);
    }

    const transaction: Transaction = {
      id: crypto.randomUUID(),
      type,
      amount,
      description,
      date: new Date().toISOString(),
      billPhotos: uploadedPhotos,
      createdBy: appState.currentUser?.username
    };
    supplier.transactions.unshift(transaction);
    supplier.balance += (type === 'PURCHASE' ? amount : -amount);
    supplier.lastUpdated = new Date().toISOString();
    saveLocal();
    syncDoc('suppliers', supplier.id, supplier);
  }
};

export const updateSupplierTransaction = async (supplierId: string, txnId: string, updates: Partial<Transaction>) => {
    const supplier = appState.suppliers.find(s => s.id === supplierId);
    if (!supplier) return;
    const txnIndex = supplier.transactions.findIndex(t => t.id === txnId);
    if (txnIndex === -1) return;
    const oldTxn = supplier.transactions[txnIndex];
    
    // Revert old balance
    supplier.balance -= (oldTxn.type === 'PURCHASE' ? oldTxn.amount : -oldTxn.amount);

    if (updates.amount === 0) {
        // Delete transaction
        supplier.transactions.splice(txnIndex, 1);
    } else {
        // Handle photo updates if present
        let finalPhotos = oldTxn.billPhotos || [];
        if (updates.billPhotos) {
            const processedPhotos: string[] = [];
            for (let i = 0; i < updates.billPhotos.length; i++) {
                const p = updates.billPhotos[i];
                if (p.startsWith('data:')) {
                    // New photo, upload it
                    const url = await uploadImageToStorage(p, `suppliers/${supplierId}/${Date.now()}_edit_${i}.jpg`);
                    processedPhotos.push(url);
                } else {
                    // Existing url
                    processedPhotos.push(p);
                }
            }
            finalPhotos = processedPhotos;
        }

        const newTxn = { ...oldTxn, ...updates, billPhotos: finalPhotos };
        supplier.transactions[txnIndex] = newTxn;
        // Apply new balance
        supplier.balance += (newTxn.type === 'PURCHASE' ? newTxn.amount : -newTxn.amount);
    }

    supplier.lastUpdated = new Date().toISOString();
    saveLocal();
    syncDoc('suppliers', supplier.id, supplier);
};

// --- Sales & Home Actions ---

export const updateDailySale = (entry: DailySaleEntry) => {
  const index = appState.dailySales.findIndex(d => d.date === entry.date);
  let finalEntry = entry;
  if (index >= 0) {
    finalEntry = { ...entry, lastUpdated: new Date().toISOString() };
    appState.dailySales[index] = finalEntry;
  } else {
    finalEntry = { ...entry, id: crypto.randomUUID(), lastUpdated: new Date().toISOString() };
    appState.dailySales.push(finalEntry);
  }
  appState.dailySales.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  saveLocal();
  syncDoc('dailySales', finalEntry.id, finalEntry);
};

export const addHomeEntry = (type: HomeEntry['type'], amount: number, description: string) => {
  const entry: HomeEntry = {
    id: crypto.randomUUID(),
    type,
    amount,
    description,
    date: new Date().toISOString()
  };
  appState.homeEntries.unshift(entry);
  saveLocal();
  syncDoc('homeEntries', entry.id, entry);
};

export const updateHomeEntry = (id: string, updates: Partial<HomeEntry>) => {
    const idx = appState.homeEntries.findIndex(h => h.id === id);
    if (idx > -1) {
        if (updates.amount === 0) {
            // Delete entry
            appState.homeEntries.splice(idx, 1);
            saveLocal();
            deleteCloudDoc('homeEntries', id);
        } else {
            const updated = { ...appState.homeEntries[idx], ...updates };
            appState.homeEntries[idx] = updated;
            saveLocal();
            syncDoc('homeEntries', id, updated);
        }
    }
};

// --- Upload All (Utility) ---
export const uploadAllDataToCloud = async () => {
    if (!db) return alert("Not Connected to Firebase");
    
    // Simple batch upload for all current local data
    const collectionsData = {
        'customers': appState.customers,
        'suppliers': appState.suppliers,
        'dailySales': appState.dailySales,
        'homeEntries': appState.homeEntries,
        'users': appState.users
    };

    try {
        let batch = writeBatch(db);
        let count = 0;

        for (const [colName, items] of Object.entries(collectionsData)) {
            for (const item of items as any[]) {
                const docRef = doc(db, colName, item.id || item.username); 
                batch.set(docRef, item);
                count++;
                if (count >= 490) { 
                    await batch.commit();
                    batch = writeBatch(db); // Create new batch after commit
                    count = 0;
                }
            }
        }
        if (count > 0) {
            await batch.commit();
        }
        alert("Upload Complete! All data is now in the cloud.");
    } catch(e) {
        console.error(e);
        alert("Upload Failed. Check console.");
    }
}