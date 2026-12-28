'use client';

import React from 'react';

interface FooterActionsProps {
  onCancel: () => void;
  onSaveDraft?: () => void;
  onSaveAndPrint?: () => void;
  onEdit?: () => void;
  onPrint?: () => void;
  isSaving?: boolean;
  disabled?: boolean;
  mode?: 'readonly' | 'edit';
}

export const FooterActions: React.FC<FooterActionsProps> = ({
  onCancel,
  onSaveDraft,
  onSaveAndPrint,
  onEdit,
  onPrint,
  isSaving = false,
  disabled = false,
  mode = 'edit',
}) => {
  // Read-only mode: Show Cancel (Go Back), Edit, Print
  if (mode === 'readonly') {
    return (
      <div className="flex justify-center items-center gap-6 w-full">
        <button
          onClick={onCancel}
          className="bg-[rgba(148,163,184,0.2)] border border-[#94A3B8] rounded-xl px-6 py-[14px]"
        >
          <span className="text-[#64748B] font-semibold text-base">Go Back</span>
        </button>
        {!disabled && (
          <button
            onClick={onEdit}
            className="bg-[rgba(79,70,229,0.05)] border border-[#4F46E5] rounded-xl px-6 py-[14px]"
          >
            <span className="text-[#4F46E5] font-semibold text-base">
              Edit
            </span>
          </button>
        )}
        <button
          onClick={onPrint}
          className="bg-[#4F46E5] border border-[#4F46E5] rounded-xl px-6 py-[14px] min-w-[160px] flex items-center justify-center gap-2"
        >
          <span className="text-[#F6F7FB] font-semibold text-base">
            Print
          </span>
        </button>
      </div>
    );
  }

  // Edit mode: Show Cancel, Save as Draft, Save and Print
  return (
    <div className="flex justify-center items-center gap-6 w-full">
      <button
        onClick={onCancel}
        disabled={isSaving}
        className="bg-[rgba(148,163,184,0.2)] border border-[#94A3B8] rounded-xl px-6 py-[14px] disabled:opacity-50 disabled:cursor-not-allowed"
      >
        <span className="text-[#64748B] font-semibold text-base">{!onSaveDraft && !onSaveAndPrint ? 'Go Back' : 'Cancel'}</span>
      </button>
      {onSaveDraft && !disabled && (
        <button
          onClick={onSaveDraft}
          disabled={isSaving}
          className="bg-[rgba(79,70,229,0.05)] border border-[#4F46E5] rounded-xl px-6 py-[14px] disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <span className="text-[#4F46E5] font-semibold text-base">
            Save as Draft
          </span>
        </button>
      )}
      {onSaveAndPrint && !disabled && (
        <button
          onClick={onSaveAndPrint}
          disabled={isSaving}
          className="bg-[#4F46E5] border border-[#4F46E5] rounded-xl px-6 py-[14px] min-w-[160px] flex items-center justify-center gap-2 disabled:opacity-70 disabled:cursor-not-allowed"
        >
          {isSaving ? (
            <>
              <svg
                className="animate-spin h-5 w-5 text-white"
                xmlns="http://www.w3.org/2000/svg"
                fill="none"
                viewBox="0 0 24 24"
              >
                <circle
                  className="opacity-25"
                  cx="12"
                  cy="12"
                  r="10"
                  stroke="currentColor"
                  strokeWidth="4"
                />
                <path
                  className="opacity-75"
                  fill="currentColor"
                  d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                />
              </svg>
              <span className="text-[#F6F7FB] font-semibold text-base">
                Saving...
              </span>
            </>
          ) : (
            <span className="text-[#F6F7FB] font-semibold text-base">
              Save and Print
            </span>
          )}
        </button>
      )}
    </div>
  );
};
