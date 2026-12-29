'use client';

import React from 'react';
import { PaymentContent } from './PaymentContent';

interface PaymentModalProps {
  isOpen: boolean;
  onClose: () => void;
  type: 'IN' | 'OUT';
}

export const PaymentModal: React.FC<PaymentModalProps> = ({ isOpen, onClose, type }) => {
  if (!isOpen) return null;
  return (
    <div
      className="fixed inset-0 flex items-end lg:items-center justify-center"
      style={{ backgroundColor: 'rgba(0, 0, 0, 0.5)', zIndex: 9999 }}
      onClick={onClose}
    >
      <div onClick={(e) => e.stopPropagation()} className="payment-sheet w-full lg:w-auto lg:max-w-[95vw]">
        <PaymentContent type={type} onCancel={onClose} isModal={true} />
      </div>
    </div>
  );
};
