"use client";

import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  useRef,
  ReactNode,
} from "react";
import {
  refreshAccessToken,
  setTokenUpdateCallback,
  setGetAccessTokenFn,
  isTokenExpired,
  isTokenExpiringSoon,
  startProactiveRefresh,
  initializeActivityDetection,
} from "@/lib/auth";

interface AuthContextType {
  accessToken: string | null;
  setAccessToken: (token: string | null) => void;
  clearAccessToken: () => void;
  getAccessToken: () => string | null;
  isInitialized: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const useAuthContext = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuthContext must be used within an AuthProvider");
  }
  return context;
};

interface AuthProviderProps {
  children: ReactNode;
}

export const AuthProvider: React.FC<AuthProviderProps> = ({ children }) => {
  const [accessToken, setAccessTokenState] = useState<string | null>(() => {
    if (typeof window !== "undefined") {
      const stored = localStorage.getItem("accessToken");
      if (stored && !isTokenExpired(stored)) {
        return stored;
      }
    }
    return null;
  });
  const [isInitialized, setIsInitialized] = useState(false);

  // Use ref to store accessToken value to avoid triggering useEffect cleanup
  const accessTokenRef = useRef<string | null>(accessToken);

  const setAccessToken = useCallback((token: string | null) => {
    setAccessTokenState(token);
    accessTokenRef.current = token;
    if (typeof window !== "undefined") {
      if (token) {
        localStorage.setItem("accessToken", token);
      } else {
        localStorage.removeItem("accessToken");
      }
    }
  }, []);

  const clearAccessToken = useCallback(() => {
    setAccessToken(null);
  }, [setAccessToken]);

  const getAccessToken = useCallback(() => {
    return accessTokenRef.current || accessToken;
  }, [accessToken]);

  // Update ref whenever accessToken changes
  useEffect(() => {
    accessTokenRef.current = accessToken;
  }, [accessToken]);

  // Set up callbacks for auth.ts
  useEffect(() => {
    setTokenUpdateCallback(setAccessToken);

    const getTokenFn = () =>
      accessTokenRef.current ||
      (typeof window !== "undefined"
        ? localStorage.getItem("accessToken")
        : null);
    setGetAccessTokenFn(getTokenFn);

    return () => {
      setTokenUpdateCallback(null);
    };
  }, [setAccessToken]);

  // Initialize: Check stored token or attempt refresh on page load
  useEffect(() => {
    const initializeAuth = async () => {
      if (typeof window === "undefined") {
        setIsInitialized(true);
        return;
      }

      // Initialize activity detection listener
      initializeActivityDetection();

      if (
        window.location.pathname === "/signin" ||
        window.location.pathname === "/register" ||
        window.location.pathname === "/register/success"
      ) {
        setIsInitialized(true);
        return;
      }

      const storedToken = localStorage.getItem("accessToken");

      // If we already have a valid unexpired token in localStorage, use it immediately
      if (storedToken && !isTokenExpired(storedToken)) {
        setAccessToken(storedToken);
        setIsInitialized(true);
        startProactiveRefresh();

        // Optionally background refresh if expiring soon
        if (isTokenExpiringSoon(storedToken, 5)) {
          refreshAccessToken(setAccessToken).catch(() => {});
        }
        return;
      }

      // Try to refresh the access token if stored token is missing or expired
      const refreshed = await refreshAccessToken(setAccessToken);

      if (refreshed) {
        startProactiveRefresh();
      }

      setIsInitialized(true);
    };

    initializeAuth();
  }, [setAccessToken]);

  return (
    <AuthContext.Provider
      value={{
        accessToken,
        setAccessToken,
        clearAccessToken,
        getAccessToken,
        isInitialized,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};
