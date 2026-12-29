"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { X } from "lucide-react";
import { promptInstall, useInstallMode } from "@/lib/pwa";

const DISMISSED_KEY = "pwaInstallDismissed";

/** Phone/tablet card on the home screen inviting staff to install the app. */
export default function InstallBanner() {
  const mode = useInstallMode();
  const [dismissed, setDismissed] = useState(true);

  useEffect(() => setDismissed(localStorage.getItem(DISMISSED_KEY) === "1"), []);

  if (!mode || dismissed) return null;

  const dismiss = () => {
    localStorage.setItem(DISMISSED_KEY, "1");
    setDismissed(true);
  };

  return (
    <div className="lg:hidden mb-4 flex items-center gap-3 rounded-2xl border border-[#E0E7FF] bg-[#EEF2FF] p-3">
      <Image src="/pwa/icon-192.png" alt="" width={44} height={44} className="h-11 w-11 shrink-0 rounded-xl" />
      <div className="min-w-0 flex-1">
        <p className="text-[14px] font-semibold text-[#0F172A]">Install the app</p>
        <p className="text-[12px] leading-snug text-[#64748B]">
          {mode === "ios" ? "Tap Share, then “Add to Home Screen”." : "Open it from your home screen, full screen."}
        </p>
      </div>
      {mode === "prompt" && (
        <button type="button" onClick={promptInstall} className="h-9 shrink-0 rounded-xl bg-[#4F46E5] px-4 text-[13px] font-semibold text-white active:bg-[#4338CA]">
          Install
        </button>
      )}
      <button type="button" onClick={dismiss} aria-label="Dismiss" className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-[#64748B]">
        <X className="h-4 w-4" />
      </button>
    </div>
  );
}
