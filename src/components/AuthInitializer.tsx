"use client";

/**
 * Component to initialize authentication system on app load
 * 
 * Note: Token refresh and initialization is now handled by AuthContext.
 * This component is kept for backward compatibility but doesn't need to do anything
 * as AuthContext handles:
 * - Checking for refresh token on page load
 * - Automatically refreshing access token
 * - Starting proactive refresh timer
 * - Activity detection
 */
const AuthInitializer = () => {
  // All initialization is handled by AuthContext
  return null; // This component doesn't render anything
};

export default AuthInitializer;
