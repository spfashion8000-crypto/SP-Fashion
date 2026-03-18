export interface User {
  username: string;
  password?: string; // Optional for security in display
  role: 'ADMIN' | 'STAFF' | 'OWNER';
  createdAt: string;
}

export interface Transaction {
  id: string;
  amount: number;
  type: 'CREDIT' | 'PAYMENT' | 'PURCHASE' | 'RETURN';
  date: string; // ISO string
  description?: string;
  items?: { name: string; qty: number; rate: number }[];
  billPhotos?: string[]; // Array of Base64 strings
  createdBy?: string;
}

export interface Customer {
  id: string;
  name: string;
  phone: string;
  balance: number; // Positive means customer owes shop
  transactions: Transaction[];
  lastUpdated: string;
}

export interface Supplier {
  id: string;
  shopName: string;
  contactPerson?: string;
  phone?: string;
  balance: number; // Positive means shop owes supplier
  transactions: Transaction[];
  lastUpdated: string;
}

export interface DailySaleEntry {
  id: string;
  date: string; // YYYY-MM-DD
  cashSales: number;
  onlineSales: number;
  expenses: number;
  notes: string;
  lastUpdated: string;
}

export interface HomeEntry {
  id: string;
  type: 'MONEY_IN' | 'MONEY_OUT' | 'ITEM_OUT';
  amount: number; // Value for items or cash amount
  description: string;
  date: string;
}

export interface FirebaseConfig {
  apiKey: string;
  authDomain: string;
  projectId: string;
  storageBucket: string;
  messagingSenderId: string;
  appId: string;
  measurementId?: string;
}

export interface AppState {
  users: User[];
  currentUser: User | null;
  customers: Customer[];
  suppliers: Supplier[];
  dailySales: DailySaleEntry[];
  homeEntries: HomeEntry[];
  cloudConfig?: FirebaseConfig; // New field for storing keys
}

export type ViewState = 'DASHBOARD' | 'CUSTOMERS' | 'SUPPLIERS' | 'SALES' | 'HOME' | 'LOGIN' | 'SETTINGS';