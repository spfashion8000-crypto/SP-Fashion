import React, { useState, useEffect } from 'react';
import { HashRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Layout } from './components/Layout';
import { Dashboard } from './pages/Dashboard';
import { CustomerList, CustomerDetail } from './pages/Customers';
import { SupplierList, SupplierDetail } from './pages/Suppliers';
import { DailySales } from './pages/DailySales';
import { HomeSystem } from './pages/HomeSystem';
import { Login } from './pages/Login';
import { Welcome } from './pages/Welcome';
import { Settings } from './pages/Settings';
import { getAppData } from './services/storage';
import { SelectionProvider } from './context/SelectionContext';

const App: React.FC = () => {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [showWelcome, setShowWelcome] = useState(true);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const data = getAppData();
    if (data.currentUser) {
        setIsAuthenticated(true);
        setShowWelcome(false); 
    }
    setIsLoading(false);
  }, []);

  const handleLogin = () => {
    setIsAuthenticated(true);
  };

  const handleStart = () => {
      setShowWelcome(false);
  };

  if (isLoading) return null;

  if (!isAuthenticated) {
     if (showWelcome) {
         return <Welcome onStart={handleStart} />;
     }
     return <Login onLogin={handleLogin} />;
  }

  return (
    <SelectionProvider>
        <HashRouter>
          <Layout>
            <Routes>
              <Route path="/" element={<Dashboard />} />
              <Route path="/customers" element={<CustomerList />} />
              <Route path="/customers/:id" element={<CustomerDetail />} />
              <Route path="/suppliers" element={<SupplierList />} />
              <Route path="/suppliers/:id" element={<SupplierDetail />} />
              <Route path="/sales" element={<DailySales />} />
              <Route path="/home" element={<HomeSystem />} />
              <Route path="/settings" element={<Settings />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </Layout>
        </HashRouter>
    </SelectionProvider>
  );
};

export default App;