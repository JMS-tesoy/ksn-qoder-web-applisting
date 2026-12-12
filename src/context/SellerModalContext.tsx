import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';
import { SellerModal } from '../components/SellerModal';

interface SellerModalContextValue {
  openSellerModal: () => void;
}

const SellerModalContext = createContext<SellerModalContextValue | null>(null);

export function SellerModalProvider({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);

  const openSellerModal = useCallback(() => setOpen(true), []);
  const closeSellerModal = useCallback(() => setOpen(false), []);

  const value = useMemo(() => ({ openSellerModal }), [openSellerModal]);

  return (
    <SellerModalContext.Provider value={value}>
      {children}
      <SellerModal onClose={closeSellerModal} open={open} />
    </SellerModalContext.Provider>
  );
}

export function useSellerModal() {
  const context = useContext(SellerModalContext);
  if (!context) throw new Error('useSellerModal must be used within SellerModalProvider');
  return context;
}
