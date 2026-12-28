"use client";

import { DEMO_MODE } from "@/lib/demo/config";

/** Tells testers they are on sample data and lets them start over. */
export default function DemoBar() {
  if (!DEMO_MODE) return null;

  const reset = async () => {
    if (!window.confirm("Reset the demo? Everything you added here will be removed.")) return;
    const { resetDemoData } = await import("@/lib/demo/server");
    resetDemoData();
    window.location.assign("/dashboard");
  };

  return (
    <div className="flex items-center justify-center gap-3 bg-[#EEF2FF] px-4 py-1.5 text-[12px] text-[#3730A3] print:hidden">
      <span>Demo with sample data. Changes stay in this browser.</span>
      <button type="button" onClick={reset} className="font-semibold underline underline-offset-2 hover:text-[#1E1B4B]">
        Reset demo
      </button>
    </div>
  );
}
