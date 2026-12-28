"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { Eye, EyeOff, Loader2, User, Lock, Receipt, Boxes, LineChart, AlertCircle } from "lucide-react";
import { isAuthenticated, saveAuthData, isAccessTokenExpired } from "@/lib/auth";
import { useAuthContext } from "@/context/AuthContext";
import { DEMO_MODE, DEMO_PASSWORD, DEMO_USERNAME } from "@/lib/demo/config";

const FEATURES = [
  { icon: Receipt, title: "GST billing in seconds", text: "Invoices, quotations, orders and returns." },
  { icon: Boxes, title: "Showroom stock at a glance", text: "Know what's in stock and what to reorder." },
  { icon: LineChart, title: "Clear accounts & reports", text: "Day book, ledgers, P&L and balance sheet." },
];

export default function SignInPage() {
  const router = useRouter();
  const { setAccessToken } = useAuthContext();

  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    if (isAuthenticated() && !isAccessTokenExpired()) {
      router.push("/dashboard");
    }
  }, [router]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (!username.trim() || !password) {
      setError("Enter your username and password.");
      return;
    }

    setIsLoading(true);
    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json", accept: "application/json" },
        body: JSON.stringify({ username: username.trim(), password }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(data.message || "Sign-in failed. Please try again.");
      }

      saveAuthData(
        {
          accessToken: data.accessToken,
          refreshToken: data.refreshToken,
          sessionId: data.sessionId,
          user: data.user,
          store: data.store,
        },
        setAccessToken
      );
      setSuccess(true);
      router.push("/dashboard");
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Sign-in failed. Please try again.");
      setIsLoading(false);
    }
  };

  const inputBase =
    "w-full h-12 pl-11 pr-4 rounded-xl border bg-white text-[15px] text-[#0F172A] placeholder:text-[#94A3B8] outline-none transition-shadow focus:border-[#4F46E5] focus:ring-4 focus:ring-[#4F46E5]/10";

  return (
    <div className="min-h-screen flex bg-white">
      {/* Brand panel */}
      <aside className="relative hidden lg:flex w-[46%] max-w-[680px] flex-col justify-between overflow-hidden p-12 text-white bg-[#312E81]">
        <div
          aria-hidden
          className="absolute inset-0"
          style={{
            background:
              "radial-gradient(1200px 600px at -10% -10%, #6366F1 0%, transparent 55%), radial-gradient(900px 500px at 110% 110%, #4F46E5 0%, transparent 60%), linear-gradient(160deg, #3730A3 0%, #1E1B4B 100%)",
          }}
        />
        <div
          aria-hidden
          className="absolute inset-0 opacity-[0.07]"
          style={{
            backgroundImage:
              "linear-gradient(#fff 1px, transparent 1px), linear-gradient(90deg, #fff 1px, transparent 1px)",
            backgroundSize: "44px 44px",
            maskImage: "radial-gradient(ellipse at center, black 30%, transparent 75%)",
            WebkitMaskImage: "radial-gradient(ellipse at center, black 30%, transparent 75%)",
          }}
        />

        <div className="relative flex items-center gap-3">
          <Image src="/LogoWhite.svg" alt="" width={44} height={44} className="w-11 h-11" />
          <div className="leading-tight">
            <p className="text-[19px] font-semibold tracking-tight">Koduvali</p>
            <p className="text-[11px] font-medium tracking-[0.28em] text-white/70">FURNITURE</p>
          </div>
        </div>

        <div className="relative">
          <h1 className="text-[40px] xl:text-[46px] font-semibold leading-[1.1] tracking-tight">
            Every piece.
            <br />
            Every rupee.
          </h1>
          <p className="mt-4 text-[16px] text-white/75 max-w-[420px] leading-relaxed">
            Run Koduvali Furniture from one place — billing, stock, purchases and accounts.
          </p>

          <ul className="mt-10 space-y-3 max-w-[440px]">
            {FEATURES.map(({ icon: Icon, title, text }) => (
              <li key={title} className="flex items-start gap-4 rounded-2xl bg-white/[0.07] border border-white/10 p-4 backdrop-blur-sm">
                <span className="w-10 h-10 shrink-0 rounded-xl bg-white/10 flex items-center justify-center">
                  <Icon className="w-5 h-5" />
                </span>
                <span>
                  <span className="block text-[15px] font-semibold">{title}</span>
                  <span className="block text-[13px] text-white/65 mt-0.5">{text}</span>
                </span>
              </li>
            ))}
          </ul>
        </div>

        <p className="relative text-[12px] text-white/50">© {new Date().getFullYear()} Koduvali Furniture</p>
      </aside>

      {/* Form */}
      <main className="flex-1 flex items-center justify-center px-6 py-12 bg-[#F6F7FB] lg:bg-white">
        <div className="w-full max-w-[400px]">
          <div className="lg:hidden flex items-center gap-3 mb-10">
            <Image src="/Logo.svg" alt="" width={44} height={44} className="w-11 h-11" />
            <div className="leading-tight">
              <p className="text-[19px] font-semibold text-[#0F172A] tracking-tight">Koduvali</p>
              <p className="text-[11px] font-semibold tracking-[0.28em] text-[#4F46E5]">FURNITURE</p>
            </div>
          </div>

          <h2 className="text-[28px] font-semibold text-[#0F172A] tracking-tight">Welcome back</h2>
          <p className="mt-1.5 text-[15px] text-[#64748B]">Sign in to continue to your dashboard.</p>

          <form onSubmit={handleSubmit} className="mt-8 space-y-5" noValidate>
            <div>
              <label htmlFor="username" className="block text-[13px] font-medium text-[#334155] mb-1.5">
                Username
              </label>
              <div className="relative">
                <User className="absolute left-4 top-1/2 -translate-y-1/2 w-[18px] h-[18px] text-[#94A3B8]" />
                <input
                  id="username"
                  name="username"
                  autoComplete="username"
                  autoFocus
                  value={username}
                  onChange={(e) => {
                    setUsername(e.target.value);
                    setError("");
                  }}
                  className={`${inputBase} ${error ? "border-[#FCA5A5]" : "border-[#E2E8F0]"}`}
                  placeholder="Enter username"
                />
              </div>
            </div>

            <div>
              <label htmlFor="password" className="block text-[13px] font-medium text-[#334155] mb-1.5">
                Password
              </label>
              <div className="relative">
                <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-[18px] h-[18px] text-[#94A3B8]" />
                <input
                  id="password"
                  name="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    setError("");
                  }}
                  className={`${inputBase} pr-12 ${error ? "border-[#FCA5A5]" : "border-[#E2E8F0]"}`}
                  placeholder="Enter password"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute right-2 top-1/2 -translate-y-1/2 w-9 h-9 rounded-lg flex items-center justify-center text-[#94A3B8] hover:text-[#475569] hover:bg-[#F1F5F9]"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? <EyeOff className="w-[18px] h-[18px]" /> : <Eye className="w-[18px] h-[18px]" />}
                </button>
              </div>
            </div>

            {error && (
              <div role="alert" className="flex items-center gap-2 rounded-xl bg-[#FEF2F2] border border-[#FEE2E2] px-3.5 py-2.5 text-[13px] text-[#B91C1C]">
                <AlertCircle className="w-4 h-4 shrink-0" />
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={isLoading}
              className="w-full h-12 rounded-xl bg-[#4F46E5] text-white text-[15px] font-semibold shadow-sm shadow-indigo-500/25 hover:bg-[#4338CA] focus:outline-none focus:ring-4 focus:ring-[#4F46E5]/20 disabled:opacity-70 disabled:cursor-not-allowed transition-colors flex items-center justify-center gap-2"
            >
              {isLoading ? (
                <>
                  <Loader2 className="w-[18px] h-[18px] animate-spin" />
                  {success ? "Opening dashboard…" : "Signing in…"}
                </>
              ) : (
                "Sign in"
              )}
            </button>
          </form>

          {DEMO_MODE && (
            <p className="mt-5 rounded-xl bg-[#EEF2FF] px-4 py-3 text-center text-[13px] text-[#3730A3]">
              Demo login: <strong>{DEMO_USERNAME}</strong> / <strong>{DEMO_PASSWORD}</strong>
            </p>
          )}

          <p className="mt-10 text-center text-[12px] text-[#94A3B8]">Koduvali Furniture ERP</p>
        </div>
      </main>
    </div>
  );
}
