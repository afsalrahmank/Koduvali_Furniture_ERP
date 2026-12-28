'use client';

import { useEffect } from 'react';

/**
 * HMR Error Handler
 * 
 * Suppresses known HMR ping errors that occur with Next.js 15.5.2 + Turbopack.
 * These errors are harmless and don't affect functionality - they're just
 * the HMR system trying to keep the connection alive.
 * 
 * Note: Terminal errors are server-side and need to be handled separately.
 * This component handles client-side errors only.
 */
export default function HMRErrorHandler() {
  useEffect(() => {
    // Only run in development
    if (typeof window === 'undefined' || process.env.NODE_ENV !== 'development') {
      return;
    }

    // Suppress unhandled promise rejections for HMR ping messages (client-side)
    const handleUnhandledRejection = (event: PromiseRejectionEvent) => {
      const error = event.reason;
      
      // Check if it's the known HMR ping error
      if (
        error instanceof Error &&
        error.message?.includes('unrecognized HMR message') &&
        error.message?.includes('"event":"ping"')
      ) {
        // Suppress this specific error
        event.preventDefault();
        console.debug('Suppressed HMR ping error (harmless)');
      }
    };

    window.addEventListener('unhandledrejection', handleUnhandledRejection);

    // Cleanup on unmount
    return () => {
      window.removeEventListener('unhandledrejection', handleUnhandledRejection);
    };
  }, []);

  return null;
}

