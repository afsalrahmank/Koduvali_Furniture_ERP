/**
 * Authentication utility functions for managing user sessions
 * Implements secure JWT token management with automatic refresh
 */

import "./demo/install";

// Type for token update callback (used by AuthContext)
type TokenUpdateCallback = (token: string | null) => void;

// Global token update callback (set by AuthContext)
let tokenUpdateCallback: TokenUpdateCallback | null = null;

/**
 * Set the token update callback (called by AuthContext)
 */
export const setTokenUpdateCallback = (
  callback: TokenUpdateCallback | null
) => {
  tokenUpdateCallback = callback;
};

/**
 * Cookie utility functions
 */
const getCookie = (name: string): string | null => {
  if (typeof window === "undefined") return null;

  const nameEQ = name + "=";
  const ca = document.cookie.split(";");

  for (let i = 0; i < ca.length; i++) {
    let c = ca[i];
    while (c.charAt(0) === " ") c = c.substring(1, c.length);
    if (c.indexOf(nameEQ) === 0) return c.substring(nameEQ.length, c.length);
  }

  return null;
};

const deleteCookie = (name: string): void => {
  if (typeof window === "undefined") return;
  document.cookie = `${name}=;expires=Thu, 01 Jan 1970 00:00:00 UTC;path=/;`;
};

/**
 * Get access token expiry timestamp from cookie
 * Returns the expiry timestamp in milliseconds, or null if cookie doesn't exist
 */
export const getAccessTokenExpiryCookie = (): number | null => {
  const cookieValue = getCookie("accessTokenExpiry");
  if (!cookieValue) return null;

  const timestamp = parseInt(cookieValue, 10);
  if (isNaN(timestamp)) return null;

  return timestamp;
};

/**
 * Check if access token is expired based on accessTokenExpiry cookie or JWT expiration
 * Returns true if no token exists or if current time >= expiry time
 */
export const isAccessTokenExpired = (): boolean => {
  const expiry = getAccessTokenExpiryCookie();
  if (expiry) {
    return Date.now() >= expiry;
  }
  const storedToken =
    typeof window !== "undefined" ? localStorage.getItem("accessToken") : null;
  if (storedToken) {
    return isTokenExpired(storedToken);
  }
  return true;
};

export interface User {
  id: string;
  username: string;
  email: string;
  accountType: string;
}

export interface Store {
  id: string;
  storeName: string;
  storeCode: string;
  subscriptionPlan: string;
  subscriptionStatus: string;
  trialEndsAt: string;
  isTrialExpired: boolean;
}

export interface AuthData {
  accessToken: string;
  refreshToken?: string;
  sessionId: string;
  user: User;
  store: Store;
  tokenTimestamp?: number;
}

/**
 * JWT Decoding Utilities
 */

interface JWTPayload {
  exp?: number;
  iat?: number;
  [key: string]: unknown;
}

/**
 * Decode JWT token payload
 */
export const decodeJWT = (token: string): JWTPayload | null => {
  try {
    const parts = token.split(".");
    if (parts.length !== 3) {
      return null;
    }

    // Decode base64 payload (second part)
    const payload = parts[1];
    // Add padding if needed
    const paddedPayload = payload + "=".repeat((4 - (payload.length % 4)) % 4);
    const decoded = atob(paddedPayload.replace(/-/g, "+").replace(/_/g, "/"));

    return JSON.parse(decoded) as JWTPayload;
  } catch (error) {
    console.error("Error decoding JWT:", error);
    return null;
  }
};

/**
 * Get token expiry timestamp from JWT
 */
export const getTokenExpiry = (token: string): number | null => {
  const payload = decodeJWT(token);
  if (!payload || !payload.exp) {
    return null;
  }
  // exp is in seconds, convert to milliseconds
  return payload.exp * 1000;
};

/**
 * Check if token is expired
 */
export const isTokenExpired = (token: string): boolean => {
  const expiry = getTokenExpiry(token);
  if (!expiry) {
    return true; // If we can't determine expiry, consider it expired
  }
  return Date.now() >= expiry;
};

/**
 * Check if token expires within buffer time (default 2 minutes)
 */
export const isTokenExpiringSoon = (
  token: string,
  bufferMinutes: number = 2
): boolean => {
  const expiry = getTokenExpiry(token);
  if (!expiry) {
    return true;
  }
  const bufferMs = bufferMinutes * 60 * 1000;
  return Date.now() >= expiry - bufferMs;
};

// Cached expiry check (5-second cache)
let expiryCache: {
  token: string;
  isExpiring: boolean;
  timestamp: number;
} | null = null;
const EXPIRY_CACHE_DURATION = 5000; // 5 seconds

/**
 * Cached check if token is expired or expiring soon
 */
export const isTokenExpiredOrExpiringSoonCached = (
  token: string | null,
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  _getTokenFn: () => string | null
): boolean => {
  if (!token) return true;

  const now = Date.now();

  // Check cache
  if (
    expiryCache &&
    expiryCache.token === token &&
    now - expiryCache.timestamp < EXPIRY_CACHE_DURATION
  ) {
    return expiryCache.isExpiring;
  }

  // Calculate expiry
  const isExpiring = isTokenExpired(token) || isTokenExpiringSoon(token, 2);

  // Update cache
  expiryCache = {
    token,
    isExpiring,
    timestamp: now,
  };

  return isExpiring;
};

/**
 * Token Refresh System with Deduplication and Queuing
 */

let refreshPromise: Promise<boolean> | null = null;
const requestQueue: Array<{
  resolve: (response: Response) => void;
  reject: (error: Error) => void;
  request: () => Promise<Response>;
}> = [];
/**
 * Refresh access token using refresh token from httpOnly cookie or fallback body
 */
export const refreshAccessToken = async (
  updateCallback?: TokenUpdateCallback
): Promise<boolean> => {
  if (typeof window === "undefined") return false;

  // If refresh is already in progress, return the existing promise
  if (refreshPromise) {
    return refreshPromise;
  }

  // Create refresh promise
  refreshPromise = (async (): Promise<boolean> => {
    try {
      const API_BASE_URL =
        process.env.NEXT_PUBLIC_API_BASE_URL?.replace(/\/+$/, "") || "";

      const storedRefreshToken = localStorage.getItem("refreshToken");

      // Send refresh request with httpOnly cookie, plus body fallback if refreshToken is saved
      const response = await fetch(`${API_BASE_URL}/auth/refresh`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        credentials: "include", // Include cookies
        body: JSON.stringify({
          refreshToken: storedRefreshToken || undefined,
        }),
      });

      if (!response.ok) {
        // Clear session ONLY if server explicitly rejects refresh with 401 Unauthorized
        if (response.status === 401) {
          console.error(
            "[refreshAccessToken] Refresh token invalid or rejected (401). Clearing session..."
          );
          clearExpiredSession();
        } else {
          console.warn(
            `[refreshAccessToken] Refresh request failed with status ${response.status}. Preserving session.`
          );
        }

        expiryCache = null;
        return false;
      }

      const data = await response.json();

      if (data.accessToken) {
        // Save access token to localStorage as persistent fallback
        localStorage.setItem("accessToken", data.accessToken);
        if (data.refreshToken) {
          localStorage.setItem("refreshToken", data.refreshToken);
        }

        // Update access token via callback (AuthContext)
        const callback = updateCallback || tokenUpdateCallback;
        if (callback) {
          callback(data.accessToken);
        }

        expiryCache = null;

        const getToken = getAccessTokenFn || (() => data.accessToken);
        processRequestQueue(getToken);

        return true;
      }

      return false;
    } catch (error) {
      console.error("[refreshAccessToken] Error refreshing token:", error);
      expiryCache = null;

      requestQueue.forEach(({ reject }) => {
        reject(new Error("Token refresh failed"));
      });
      requestQueue.length = 0;

      return false;
    } finally {
      refreshPromise = null;
    }
  })();

  return refreshPromise;
};

/**
 * Process queued requests after token refresh
 */
// eslint-disable-next-line @typescript-eslint/no-unused-vars
const processRequestQueue = (_getTokenFn: () => string | null) => {
  const queue = [...requestQueue];
  requestQueue.length = 0;

  setTimeout(() => {
    queue.forEach(({ resolve, request }) => {
      request()
        .then(resolve)
        .catch((error) => {
          const queueItem = queue.find((item) => item.resolve === resolve);
          if (queueItem) {
            queueItem.reject(error);
          }
        });
    });
  }, 50);
};

/**
 * Activity Detection for Refresh Optimization
 */

let lastActivityTime = Date.now();
const INACTIVITY_THRESHOLD = 60 * 60 * 1000; // 60 minutes

/**
 * Update last activity timestamp
 */
const updateActivity = () => {
  lastActivityTime = Date.now();
};

/**
 * Check if user is active
 */
const isUserActive = (): boolean => {
  return Date.now() - lastActivityTime < INACTIVITY_THRESHOLD;
};

/**
 * Initialize activity detection
 */
export const initializeActivityDetection = (): void => {
  if (typeof window === "undefined") return;

  const events = ["mousemove", "keydown", "click", "scroll", "touchstart", "focus"];

  events.forEach((event) => {
    window.addEventListener(event, updateActivity, { passive: true });
  });

  // Re-check activity and token expiration when document visibility changes (tab focus)
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") {
      updateActivity();
      const token =
        (getAccessTokenFn ? getAccessTokenFn() : null) ||
        localStorage.getItem("accessToken");
      if (token && isTokenExpiringSoon(token, 2)) {
        refreshAccessToken();
      }
    }
  });
};

/**
 * Proactive Token Refresh
 */

let proactiveRefreshTimer: NodeJS.Timeout | null = null;
let getAccessTokenFn: (() => string | null) | null = null;

/**
 * Set the function to get access token (called by AuthContext)
 */
export const setGetAccessTokenFn = (fn: (() => string | null) | null) => {
  getAccessTokenFn = fn;
};

/**
 * Start proactive token refresh
 */
export const startProactiveRefresh = (): void => {
  if (typeof window === "undefined") return;

  stopProactiveRefresh();

  const CHECK_INTERVAL = 60 * 1000; // 60 seconds

  proactiveRefreshTimer = setInterval(async () => {
    const token =
      (getAccessTokenFn ? getAccessTokenFn() : null) ||
      localStorage.getItem("accessToken");
    if (!token) return;

    if (!isUserActive()) {
      return;
    }

    // Only attempt refresh if token is expiring within 2 minutes
    if (isTokenExpiringSoon(token, 2)) {
      await refreshAccessToken();
    }
  }, CHECK_INTERVAL);
};

/**
 * Stop proactive token refresh
 */
export const stopProactiveRefresh = (): void => {
  if (proactiveRefreshTimer) {
    clearInterval(proactiveRefreshTimer);
    proactiveRefreshTimer = null;
  }
};

/**
 * Make an authenticated API request with automatic token refresh on 401
 */
export const authenticatedFetch = async (
  url: string,
  options: RequestInit = {},
  getTokenFn?: () => string | null
): Promise<Response> => {
  const getToken = getTokenFn || getAccessTokenFn;
  let token = getToken ? getToken() : null;

  if (!token && typeof window !== "undefined") {
    token = localStorage.getItem("accessToken");
  }

  // If token is missing or expired, attempt proactive refresh first
  if ((!token || isTokenExpired(token)) && typeof window !== "undefined") {
    const refreshed = await refreshAccessToken();
    if (refreshed) {
      token = (getToken ? getToken() : null) || localStorage.getItem("accessToken");
    }
  }

  if (!token) {
    throw new Error("No authentication credentials found");
  }

  const headers = new Headers(options.headers);
  headers.set("Authorization", `Bearer ${token}`);

  let response: Response;
  try {
    response = await fetch(url, {
      ...options,
      headers,
    });
  } catch (netErr) {
    // Network error (e.g. connection dropped) - do not clear session
    throw netErr;
  }

  // Handle 401 - try refresh and retry
  if (response.status === 401) {
    console.warn(`[authenticatedFetch] 401 for ${url}. Attempting token refresh...`);
    const refreshed = await refreshAccessToken();

    if (!refreshed) {
      // If refresh failed without clearExpiredSession, return the original response
      return response;
    }

    // Retry with new token
    const newToken =
      (getToken ? getToken() : null) ||
      (typeof window !== "undefined" ? localStorage.getItem("accessToken") : null);
    if (!newToken) {
      throw new Error("No authentication credentials found");
    }

    headers.set("Authorization", `Bearer ${newToken}`);
    const retryResponse = await fetch(url, {
      ...options,
      headers,
    });

    return retryResponse;
  }

  return response;
};

/**
 * Check if user is authenticated (checks for sessionId and user/store in localStorage)
 */
export const isAuthenticated = (): boolean => {
  if (typeof window === "undefined") return false;

  const sessionId = localStorage.getItem("sessionId");
  const user = getUser();
  const store = getStore();

  if (!sessionId || !user || !store) return false;

  return true;
};

/**
 * Get session ID from localStorage
 */
export const getSessionId = (): string | null => {
  if (typeof window === "undefined") return null;
  return localStorage.getItem("sessionId");
};

/**
 * Get user data from localStorage
 */
export const getUser = (): User | null => {
  if (typeof window === "undefined") return null;

  const userStr = localStorage.getItem("user");
  if (!userStr) return null;

  try {
    return JSON.parse(userStr);
  } catch (error) {
    console.error("Error parsing user data:", error);
    return null;
  }
};

/**
 * Get store data from localStorage
 */
export const getStore = (): Store | null => {
  if (typeof window === "undefined") return null;

  const storeStr = localStorage.getItem("store");
  if (!storeStr) return null;

  try {
    return JSON.parse(storeStr);
  } catch (error) {
    console.error("Error parsing store data:", error);
    return null;
  }
};

/**
 * Get all auth data
 */
export const getAuthData = (): AuthData | null => {
  const sessionId = getSessionId();
  const user = getUser();
  const store = getStore();
  const accessToken = typeof window !== "undefined" ? localStorage.getItem("accessToken") : "";

  if (!sessionId || !user || !store) {
    return null;
  }

  return {
    accessToken: accessToken || "",
    sessionId,
    user,
    store,
  };
};

/**
 * Save auth data (user/store/accessToken in localStorage, access token via callback)
 */
export const saveAuthData = (
  data: AuthData,
  tokenCallback?: TokenUpdateCallback
): void => {
  if (typeof window === "undefined") return;

  localStorage.setItem("sessionId", data.sessionId);
  localStorage.setItem("user", JSON.stringify(data.user));
  localStorage.setItem("store", JSON.stringify(data.store));
  if (data.accessToken) {
    localStorage.setItem("accessToken", data.accessToken);
  }
  if (data.refreshToken) {
    localStorage.setItem("refreshToken", data.refreshToken);
  }

  const callback = tokenCallback || tokenUpdateCallback;
  if (callback && data.accessToken) {
    callback(data.accessToken);
  }
};

/**
 * Clear expired session and redirect to login
 */
export const clearExpiredSession = (): void => {
  if (typeof window === "undefined") return;

  if (tokenUpdateCallback) {
    tokenUpdateCallback(null);
  }

  localStorage.removeItem("sessionId");
  localStorage.removeItem("user");
  localStorage.removeItem("store");
  localStorage.removeItem("accessToken");
  localStorage.removeItem("refreshToken");
  localStorage.removeItem("tokenTimestamp");

  deleteCookie("accessTokenExpiry");

  expiryCache = null;

  if (
    window.location.pathname !== "/signin" &&
    window.location.pathname !== "/register" &&
    window.location.pathname !== "/register/success"
  ) {
    window.location.href = "/signin";
  }
};

/**
 * Clear all auth data and logout
 */
export const logout = async (
  getTokenFn?: () => string | null
): Promise<void> => {
  if (typeof window === "undefined") return;

  const getToken = getTokenFn || getAccessTokenFn;

  try {
    const accessToken =
      (getToken ? getToken() : null) || localStorage.getItem("accessToken");

    if (accessToken) {
      const API_BASE_URL =
        process.env.NEXT_PUBLIC_API_BASE_URL?.replace(/\/+$/, "") || "";

      await fetch(`${API_BASE_URL}/auth/logout`, {
        method: "POST",
        headers: {
          accept: "*/*",
          Authorization: `Bearer ${accessToken}`,
        },
        credentials: "include",
      });
    }
  } catch (error) {
    console.error("Logout API error:", error);
  } finally {
    if (tokenUpdateCallback) {
      tokenUpdateCallback(null);
    }

    localStorage.removeItem("sessionId");
    localStorage.removeItem("user");
    localStorage.removeItem("store");
    localStorage.removeItem("accessToken");
    localStorage.removeItem("refreshToken");
    localStorage.removeItem("tokenTimestamp");

    deleteCookie("accessTokenExpiry");

    expiryCache = null;

    window.location.href = "/signin";
  }
};

/**
 * Validate if the trial is expired
 */
export const isTrialExpired = (): boolean => {
  const store = getStore();
  if (!store) return false;

  return store.isTrialExpired || new Date(store.trialEndsAt) < new Date();
};

/**
 * Get remaining trial days
 */
export const getRemainingTrialDays = (): number => {
  const store = getStore();
  if (!store) return 0;

  const trialEnd = new Date(store.trialEndsAt);
  const today = new Date();
  const diffTime = trialEnd.getTime() - today.getTime();
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

  return Math.max(0, diffDays);
};
