"use client";

import { useEffect } from "react";
import { WifiOff } from "lucide-react";
import { useIsOnline } from "@/lib/pwa";

/** Registers the service worker and warns when the connection drops. */
export default function PwaRuntime() {
  const online = useIsOnline();

  useEffect(() => {
    // Not in development: a service worker gets in the way of hot reload
    if (process.env.NODE_ENV !== "production" || !("serviceWorker" in navigator)) return;
    navigator.serviceWorker
      .register("/sw.js", { updateViaCache: "none" })
      .catch((err) => console.error("Service worker registration failed:", err));
  }, []);

  if (online) return null;
  return (
    <div
      role="status"
      className="fixed left-1/2 top-[calc(env(safe-area-inset-top)+8px)] z-[10001] flex -translate-x-1/2 items-center gap-2 whitespace-nowrap rounded-full bg-[#0F172A] px-4 py-2 text-[13px] font-medium text-white shadow-lg print:hidden"
    >
      <WifiOff className="h-4 w-4" />
      You&apos;re offline. Don&apos;t close this page.
    </div>
  );
}
