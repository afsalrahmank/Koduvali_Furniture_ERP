"use client";

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuthContext } from '@/context/AuthContext';
import { isAuthenticated, isTokenExpired, refreshAccessToken } from '@/lib/auth';

interface AuthGuardProps {
  children: React.ReactNode;
  fallback?: React.ReactNode;
}

/**
 * AuthGuard component to protect routes that require authentication
 * Wrap any page or component that needs authentication with this component
 */
export default function AuthGuard({ children, fallback }: AuthGuardProps) {
  const router = useRouter();
  const { accessToken, isInitialized } = useAuthContext();
  const [isChecking, setIsChecking] = useState(true);
  const [isAuthed, setIsAuthed] = useState(false);

  useEffect(() => {
    // Wait for AuthContext to initialize
    if (!isInitialized) {
      return;
    }

    let isMounted = true;

    const checkAuth = async () => {
      const hasUserData = isAuthenticated(); // Checks for sessionId, user, store
      
      if (!hasUserData) {
        if (isMounted) {
          router.push('/signin');
          setIsChecking(false);
        }
        return;
      }

      const storedToken = typeof window !== 'undefined' ? localStorage.getItem('accessToken') : null;
      const currentToken = accessToken || storedToken;
      const hasValidToken = !!(currentToken && !isTokenExpired(currentToken));

      if (hasValidToken) {
        if (isMounted) {
          setIsAuthed(true);
          setIsChecking(false);
        }
        return;
      }

      // Token missing or expired - attempt to refresh
      const refreshed = await refreshAccessToken();
      
      if (!isMounted) return;

      if (refreshed || isAuthenticated()) {
        setIsAuthed(true);
      } else {
        router.push('/signin');
      }
      
      setIsChecking(false);
    };

    checkAuth();

    return () => {
      isMounted = false;
    };
  }, [router, accessToken, isInitialized]);

  // Show loading state while checking authentication or waiting for initialization
  if (!isInitialized || isChecking) {
    return (
      fallback || (
        <div className="min-h-screen flex items-center justify-center bg-gray-50">
          <div className="text-center">
            <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-gray-900"></div>
            <p className="mt-4 text-gray-600">Loading...</p>
          </div>
        </div>
      )
    );
  }

  // Only render children if authenticated
  return isAuthed ? <>{children}</> : null;
}
