import React, { useState, useRef } from 'react';

interface DraggableProps {
  children: React.ReactNode;
  initialPos?: { x: number; y: number };
  className?: string;
}

export const Draggable: React.FC<DraggableProps> = ({ children, initialPos = { x: 20, y: 100 }, className = '' }) => {
  const [pos, setPos] = useState(initialPos);
  const [isDragging, setIsDragging] = useState(false);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [startTouch, setStartTouch] = useState({ x: 0, y: 0 }); // Track initial touch to distinguish tap vs drag
  const ref = useRef<HTMLDivElement>(null);

  // --- Touch Events (Mobile) ---
  const handleTouchStart = (e: React.TouchEvent) => {
    setIsDragging(true);
    setStartTouch({ x: e.touches[0].clientX, y: e.touches[0].clientY });
    if (ref.current) {
        const rect = ref.current.getBoundingClientRect();
        setOffset({
            x: e.touches[0].clientX - rect.left,
            y: e.touches[0].clientY - rect.top
        });
    }
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (!isDragging) return;
    
    // Check distance moved
    const moveX = Math.abs(e.touches[0].clientX - startTouch.x);
    const moveY = Math.abs(e.touches[0].clientY - startTouch.y);
    
    // If movement is small (jitter), treat as tap (don't move, don't prevent default)
    if (moveX < 5 && moveY < 5) return;

    e.preventDefault(); 
    
    const x = e.touches[0].clientX - offset.x;
    const y = e.touches[0].clientY - offset.y;
    
    updatePosition(x, y);
  };

  const handleTouchEnd = () => {
    setIsDragging(false);
  };

  // --- Mouse Events (Desktop) ---
  const handleMouseDown = (e: React.MouseEvent) => {
      setIsDragging(true);
      if (ref.current) {
          const rect = ref.current.getBoundingClientRect();
          setOffset({
              x: e.clientX - rect.left,
              y: e.clientY - rect.top
          });
      }
  };

  const handleMouseMove = (e: React.MouseEvent) => {
      if (!isDragging) return;
      e.preventDefault();
      const x = e.clientX - offset.x;
      const y = e.clientY - offset.y;
      updatePosition(x, y);
  };

  const handleMouseUp = () => {
      setIsDragging(false);
  };
  
  const handleMouseLeave = () => {
      if (isDragging) setIsDragging(false);
  }

  // --- Helper ---
  const updatePosition = (x: number, y: number) => {
      const maxX = window.innerWidth - (ref.current?.offsetWidth || 0);
      const maxY = window.innerHeight - (ref.current?.offsetHeight || 0);

      setPos({
          x: Math.max(0, Math.min(x, maxX)),
          y: Math.max(0, Math.min(y, maxY))
      });
  }

  return (
    <div 
      ref={ref}
      style={{ 
          position: 'fixed', 
          left: pos.x, 
          top: pos.y, 
          zIndex: 1000, // Ensure it's always on top
          touchAction: 'none',
          cursor: isDragging ? 'grabbing' : 'grab'
      }}
      className={className}
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
      onMouseDown={handleMouseDown}
      onMouseMove={handleMouseMove}
      onMouseUp={handleMouseUp}
      onMouseLeave={handleMouseLeave}
    >
      {children}
    </div>
  );
};