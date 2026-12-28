"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuthContext } from "@/context/AuthContext";
import { refreshAccessToken, isTokenExpired, isAuthenticated } from "@/lib/auth";
import Loader from "@/components/Loader";

export default function Home() {
  const router = useRouter();
  const { setAccessToken } = useAuthContext();
  const [isChecking, setIsChecking] = useState(true);

  useEffect(() => {
    const checkAuthAndRedirect = async () => {
      const storedToken = typeof window !== 'undefined' ? localStorage.getItem('accessToken') : null;
      
      if (storedToken && !isTokenExpired(storedToken) && isAuthenticated()) {
        router.push("/dashboard");
        setIsChecking(false);
        return;
      }

      // Attempt to refresh the access token
      const refreshed = await refreshAccessToken(setAccessToken);

      if (refreshed || isAuthenticated()) {
        router.push("/dashboard");
      } else {
        router.push("/signin");
      }

      setIsChecking(false);
    };

    checkAuthAndRedirect();
  }, [router, setAccessToken]);

  // Show loader while checking authentication
  if (isChecking) {
    return <Loader />;
  }

  // This shouldn't be reached, but return null as fallback
  return null;
}
