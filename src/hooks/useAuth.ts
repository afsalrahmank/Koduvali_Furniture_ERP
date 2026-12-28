"use client";

import { useState, useEffect } from 'react';
import { 
  isAuthenticated, 
  getUser, 
  getStore, 
  logout as authLogout,
  User,
  Store,
  isTrialExpired,
  getRemainingTrialDays
} from '@/lib/auth';
import { useAuthContext } from '@/context/AuthContext';

interface UseAuthReturn {
  isAuthenticated: boolean;
  user: User | null;
  store: Store | null;
  isTrialExpired: boolean;
  remainingTrialDays: number;
  logout: () => void;
  refreshAuth: () => void;
}

/**
 * Custom hook to access authentication state and methods
 * Uses AuthContext for access token and localStorage for user/store data
 */
export function useAuth(): UseAuthReturn {
  const { accessToken, getAccessToken } = useAuthContext();
  const [isAuthed, setIsAuthed] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [store, setStore] = useState<Store | null>(null);
  const [trialExpired, setTrialExpired] = useState(false);
  const [trialDays, setTrialDays] = useState(0);

  const refreshAuth = () => {
    // Check authentication: need access token from context AND user/store from localStorage
    const hasToken = !!accessToken;
    const hasUserData = isAuthenticated(); // Checks for sessionId, user, store
    const authed = hasToken && hasUserData;
    
    const userData = getUser();
    const storeData = getStore();
    
    setIsAuthed(authed);
    setUser(userData);
    setStore(storeData);
    
    if (storeData) {
      setTrialExpired(isTrialExpired());
      setTrialDays(getRemainingTrialDays());
    }
  };

  useEffect(() => {
    refreshAuth();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [accessToken]);

  const logout = async () => {
    // Call logout API (user-initiated logout)
    await authLogout(getAccessToken);
    setIsAuthed(false);
    setUser(null);
    setStore(null);
  };

  return {
    isAuthenticated: isAuthed,
    user,
    store,
    isTrialExpired: trialExpired,
    remainingTrialDays: trialDays,
    logout,
    refreshAuth,
  };
}
