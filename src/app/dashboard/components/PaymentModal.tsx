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
      className="fixed inset-0 flex items-center justify-center"
      style={{ backgroundColor: 'rgba(0, 0, 0, 0.5)', zIndex: 9999 }}
      onClick={onClose}
    >
      <div onClick={(e) => e.stopPropagation()} style={{ maxWidth: '95vw', maxHeight: '98vh', overflowY: 'auto', borderRadius: '48px' }}>
        <PaymentContent type={type} onCancel={onClose} isModal={true} />
      </div>
    </div>
  );
};
