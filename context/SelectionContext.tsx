import React, { createContext, useContext, useState } from 'react';

interface SelectedItem {
    id: string;
    amount: number;
}

interface SelectionContextType {
  isSelectionMode: boolean;
  selectedItems: Map<string, number>; // ID -> Amount (Absolute)
  totalAmount: number;
  toggleSelectionMode: () => void;
  toggleItem: (id: string, amount: number) => void;
  clearSelection: () => void;
}

const SelectionContext = createContext<SelectionContextType | undefined>(undefined);

export const SelectionProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [isSelectionMode, setIsSelectionMode] = useState(false);
  const [selectedItems, setSelectedItems] = useState<Map<string, number>>(new Map());

  const toggleSelectionMode = () => {
      setIsSelectionMode(prev => {
          if (prev) {
              // If turning off, clear selection immediately as per requirement
              setSelectedItems(new Map());
              return false;
          }
          return true;
      });
  };

  const toggleItem = (id: string, amount: number) => {
      setSelectedItems(prev => {
          const newMap = new Map(prev);
          if (newMap.has(id)) {
              newMap.delete(id);
          } else {
              // Always store absolute value as requested: "Add all history, no subtraction"
              newMap.set(id, Math.abs(amount));
          }
          return newMap;
      });
  };

  const clearSelection = () => {
      setSelectedItems(new Map());
  }

  const totalAmount = Array.from<number>(selectedItems.values()).reduce((acc, val) => acc + val, 0);

  return (
    <SelectionContext.Provider value={{ isSelectionMode, selectedItems, totalAmount, toggleSelectionMode, toggleItem, clearSelection }}>
      {children}
    </SelectionContext.Provider>
  );
};

export const useSelection = () => {
  const context = useContext(SelectionContext);
  if (context === undefined) {
    throw new Error('useSelection must be used within a SelectionProvider');
  }
  return context;
};