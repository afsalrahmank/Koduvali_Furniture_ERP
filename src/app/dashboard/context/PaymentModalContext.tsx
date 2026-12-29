'use client';

import React, { createContext, useContext, useState, ReactNode } from 'react';

type ModalType = 'ADD_SERVICE' | 'ADD_EXPENSE' | null;

interface PaymentModalContextType {
  isOpen: boolean;
  modalType: ModalType;
  openAddServiceModal: () => void;
  openAddExpenseModal: () => void;
  closeModal: () => void;
}

const PaymentModalContext = createContext<PaymentModalContextType | undefined>(undefined);

export const PaymentModalProvider = ({ children }: { children: ReactNode }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [modalType, setModalType] = useState<ModalType>(null);

  const openAddServiceModal = () => {
    setModalType('ADD_SERVICE');
    setIsOpen(true);
  };

  const openAddExpenseModal = () => {
    setModalType('ADD_EXPENSE');
    setIsOpen(true);
  };

  const closeModal = () => {
    setIsOpen(false);
    setTimeout(() => setModalType(null), 300); // Delay clearing type for animation
  };

  return (
    <PaymentModalContext.Provider
      value={{
        isOpen,
        modalType,
        openAddServiceModal,
        openAddExpenseModal,
        closeModal,
      }}
    >
      {children}
    </PaymentModalContext.Provider>
  );
};

export const usePaymentModal = () => {
  const context = useContext(PaymentModalContext);
  if (context === undefined) {
    throw new Error('usePaymentModal must be used within a PaymentModalProvider');
  }
  return context;
};
