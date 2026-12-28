"use client";

import React, { useEffect } from "react";
import { CheckCircle2, XCircle, X } from "lucide-react";

interface StatusModalProps {
  isOpen: boolean;
  type: "success" | "error";
  message: string;
  onClose: () => void;
  autoClose?: boolean;
  autoCloseDelay?: number;
  showBackdrop?: boolean;
}

export default function StatusModal({
  isOpen,
  type,
  message,
  onClose,
  autoClose = false,
  autoCloseDelay = 3000,
  showBackdrop = true,
}: StatusModalProps) {
  // Auto-dismiss success modals
  useEffect(() => {
    if (isOpen && autoClose && type === "success") {
      const timer = setTimeout(() => {
        onClose();
      }, autoCloseDelay);
      return () => clearTimeout(timer);
    }
  }, [isOpen, autoClose, autoCloseDelay, type, onClose]);

  // Handle escape key
  useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === "Escape" && isOpen) {
        onClose();
      }
    };
    document.addEventListener("keydown", handleEscape);
    return () => document.removeEventListener("keydown", handleEscape);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const isSuccess = type === "success";
  const iconColor = isSuccess ? "#10B981" : "#EF4444";
  const bgColor = isSuccess ? "#F0FDF4" : "#FEF2F2";

  const textColor = isSuccess ? "#065F46" : "#991B1B";

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 pointer-events-none"
      onClick={(e) => {
        if (e.target === e.currentTarget && showBackdrop) {
          onClose();
        }
      }}
    >
      {/* Backdrop */}
      {showBackdrop && (
        <div className="absolute inset-0 bg-black/50 backdrop-blur-sm pointer-events-auto" />
      )}

      {/* Modal */}
      <div
        className="relative bg-white rounded-2xl shadow-xl max-w-md w-full p-6 animate-in fade-in zoom-in duration-200 pointer-events-auto"
        style={{ fontFamily: "DM Sans" }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Close button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 text-gray-400 hover:text-gray-600 transition-colors"
          aria-label="Close modal"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Content */}
        <div className="flex flex-col items-center text-center">
          {/* Icon */}
          <div
            className="w-16 h-16 rounded-full flex items-center justify-center mb-4"
            style={{ backgroundColor: bgColor }}
          >
            {isSuccess ? (
              <CheckCircle2 className="w-10 h-10" style={{ color: iconColor }} />
            ) : (
              <XCircle className="w-10 h-10" style={{ color: iconColor }} />
            )}
          </div>

          {/* Message */}
          <h3
            className="text-xl font-bold mb-2"
            style={{
              color: textColor,
              fontFamily: "DM Sans",
              fontWeight: 700,
            }}
          >
            {isSuccess ? "Success!" : "Error"}
          </h3>
          <p
            className="text-base text-gray-700 leading-relaxed"
            style={{ fontFamily: "DM Sans" }}
          >
            {message}
          </p>

          {/* Action button */}
          <button
            onClick={onClose}
            className="mt-6 px-6 py-2 rounded-full font-semibold text-white transition-colors hover:brightness-95"
            style={{
              backgroundColor: isSuccess ? "#10B981" : "#4F46E5",
              fontFamily: "DM Sans",
            }}
          >
            {isSuccess ? "OK" : "Close"}
          </button>
        </div>
      </div>
    </div>
  );
}

