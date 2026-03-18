import React from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { LayoutDashboard, Users, Truck, Banknote, Home, Calculator, X } from 'lucide-react';
import { useSelection } from '../context/SelectionContext';
import { Draggable } from './Draggable';

export const Layout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const navigate = useNavigate();
  const location = useLocation();
  const { isSelectionMode, toggleSelectionMode, totalAmount } = useSelection();
  
  const navItems = [
    { path: '/', icon: LayoutDashboard, label: 'Home' },
    { path: '/customers', icon: Users, label: 'Customers' },
    { path: '/suppliers', icon: Truck, label: 'Suppliers' },
    { path: '/sales', icon: Banknote, label: 'Sales' },
    { path: '/home', icon: Home, label: 'Expense' },
  ];

  // Handler for the single floating button
  const handleFloatingClick = (e: React.MouseEvent) => {
      // Toggle only if it's the icon mode or empty
      if (!isSelectionMode || totalAmount === 0) {
          toggleSelectionMode();
      }
  };

  const handleDoubleClick = () => {
      if (isSelectionMode && totalAmount > 0) {
          toggleSelectionMode();
      }
  }

  // Safe initial position calculation
  const initialX = typeof window !== 'undefined' ? window.innerWidth - 80 : 20;
  const initialY = typeof window !== 'undefined' ? window.innerHeight - 180 : 500;

  return (
    <div className="min-h-screen bg-slate-100 pb-20">
      <div className="max-w-2xl mx-auto min-h-screen bg-white shadow-2xl relative">
        {children}
        
        {/* Combined Movable Button (Calculator / Close / Total) */}
        <Draggable initialPos={{ x: initialX, y: initialY }}>
            <div 
                onClick={handleFloatingClick}
                onDoubleClick={handleDoubleClick}
                className={`rounded-full shadow-2xl transition-all flex items-center justify-center border-2 border-white/20 backdrop-blur-md overflow-hidden cursor-pointer
                    ${isSelectionMode && totalAmount > 0 
                        ? 'bg-blue-600 px-4 py-2 min-w-[120px] w-auto h-auto min-h-[56px]' // Expanded pill for value
                        : 'bg-blue-600 w-14 h-14 rounded-full' // Circle otherwise
                    }
                `}
            >
                {!isSelectionMode && (
                    <Calculator className="w-7 h-7 text-white" strokeWidth={2.5} />
                )}

                {isSelectionMode && totalAmount === 0 && (
                    <X className="w-8 h-8 text-white" strokeWidth={3} />
                )}

                {isSelectionMode && totalAmount > 0 && (
                     <div className="text-white flex flex-col items-center justify-center whitespace-nowrap">
                        <span className="font-black text-xl tracking-tight leading-none">
                            ₹{totalAmount.toLocaleString()}
                        </span>
                        <span className="text-[9px] font-normal opacity-80 mt-0.5">Double tap close</span>
                     </div>
                )}
            </div>
        </Draggable>

        {/* Bottom Navigation */}
        <nav className="fixed bottom-0 left-0 right-0 bg-slate-900 border-t border-slate-800 pb-safe z-40">
          <div className="max-w-2xl mx-auto flex justify-around items-center h-16">
            {navItems.map((item) => {
              const isActive = location.pathname === item.path || (item.path !== '/' && location.pathname.startsWith(item.path));
              return (
                <button 
                  key={item.path} 
                  onClick={() => navigate(item.path)}
                  className={`flex flex-col items-center justify-center w-full h-full space-y-1 transition-colors ${isActive ? 'text-blue-400' : 'text-slate-500 hover:text-slate-300'}`}
                >
                  <item.icon className={`w-5 h-5 ${isActive ? 'fill-current opacity-20' : ''}`} strokeWidth={isActive ? 2.5 : 2} />
                  <span className="text-[10px] font-medium tracking-wide">{item.label}</span>
                </button>
              );
            })}
          </div>
        </nav>
      </div>
    </div>
  );
};