'use client';

import React from 'react';

interface ActionButtonsProps {
  onPrintAllBarcode?: () => void;
}

export const ActionButtons: React.FC<ActionButtonsProps> = ({ onPrintAllBarcode }) => {
  return (
    <div className="flex gap-2">
      <button className="flex justify-center items-center gap-[10px] px-3 py-2 bg-[#1E293B] border-[0.5px] border-[#1E293B] rounded-xl">
        <svg width="16" height="16" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path d="M5.99984 11.3334V7.33337L4.6665 8.66671" stroke="#F6F7FB" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round"/>
          <path d="M6 7.33337L7.33333 8.66671" stroke="#F6F7FB" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round"/>
          <path d="M14.6668 6.66671V10C14.6668 13.3334 13.3335 14.6667 10.0002 14.6667H6.00016C2.66683 14.6667 1.3335 13.3334 1.3335 10V6.00004C1.3335 2.66671 2.66683 1.33337 6.00016 1.33337H9.3335" stroke="#F6F7FB" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round"/>
          <path d="M14.6668 6.66671H12.0002C10.0002 6.66671 9.3335 6.00004 9.3335 4.00004V1.33337L14.6668 6.66671Z" stroke="#F6F7FB" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round"/>
        </svg>
        <span className="text-white font-medium text-sm leading-[18px]">
          Upload from file
        </span>
      </button>
      <button 
        onClick={onPrintAllBarcode}
        className="flex justify-center items-center gap-[10px] px-3 py-2 bg-[rgba(30,41,59,0.1)] border-[0.5px] border-[#1E293B] rounded-xl hover:bg-[rgba(30,41,59,0.2)] transition-colors"
      >
        <svg width="16" height="16" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path d="M4.8335 4.66671H11.1668V3.33337C11.1668 2.00004 10.6668 1.33337 9.16683 1.33337H6.8335C5.3335 1.33337 4.8335 2.00004 4.8335 3.33337V4.66671Z" stroke="#1E293B" strokeWidth="1.2" strokeMiterlimit="10" strokeLinecap="round" strokeLinejoin="round"/>
          <path d="M10.6668 10V12.6667C10.6668 14 10.0002 14.6667 8.66683 14.6667H7.3335C6.00016 14.6667 5.3335 14 5.3335 12.6667V10H10.6668Z" stroke="#1E293B" strokeWidth="1.2" strokeMiterlimit="10" strokeLinecap="round" strokeLinejoin="round"/>
          <path d="M14 6.66663V9.99996C14 11.3333 13.3333 12 12 12H10.6667V9.99996H5.33333V12H4C2.66667 12 2 11.3333 2 9.99996V6.66663C2 5.33329 2.66667 4.66663 4 4.66663H12C13.3333 4.66663 14 5.33329 14 6.66663Z" stroke="#1E293B" strokeWidth="1.2" strokeMiterlimit="10" strokeLinecap="round" strokeLinejoin="round"/>
          <path d="M11.3332 10H10.5265H4.6665" stroke="#1E293B" strokeWidth="1.2" strokeMiterlimit="10" strokeLinecap="round" strokeLinejoin="round"/>
          <path d="M4.6665 7.33337H6.6665" stroke="#1E293B" strokeWidth="1.2" strokeMiterlimit="10" strokeLinecap="round" strokeLinejoin="round"/>
        </svg>
        <span className="text-[#1E293B] font-medium text-sm leading-[18px]">
          Print all barcode
        </span>
      </button>
    </div>
  );
};
