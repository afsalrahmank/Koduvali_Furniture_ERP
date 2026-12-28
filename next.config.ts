import type { NextConfig } from "next";

/**
 * Suppress HMR ping errors (DEV ONLY)
 * This must NOT run in production
 */
if (process.env.NODE_ENV === "development") {
  const originalEmit = process.emit;

  process.emit = ((event: string | symbol, ...args: unknown[]) => {
    if (event === "unhandledRejection") {
      const error = args[0];
      if (
        error instanceof Error &&
        error.message?.includes("unrecognized HMR message") &&
        error.message?.includes('"event":"ping"')
      ) {
        return false;
      }
    }
    return originalEmit.apply(process, [event, ...args] as Parameters<
      typeof process.emit
    >);
  }) as typeof process.emit;
}

/**
 * Demo mode is the default: the app runs on sample data in the browser and no
 * backend is contacted. Set NEXT_PUBLIC_DEMO_MODE=false (plus the values in
 * .env.example) to use the real backend.
 */
const demoMode = process.env.NEXT_PUBLIC_DEMO_MODE !== "false";

const nextConfig: NextConfig = {
  env: demoMode
    ? // ".invalid" never resolves, so nothing can leak out even by mistake
      { NEXT_PUBLIC_DEMO_MODE: "true", NEXT_PUBLIC_API_BASE_URL: "https://demo.invalid" }
    : { NEXT_PUBLIC_DEMO_MODE: "false" },


  /** ✅ REQUIRED for EC2 low memory */
  output: "standalone",

  /** Images config – SAFE */
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "flagcdn.com",
        pathname: "/**",
      },
    ],
  },
};

export default nextConfig;