"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { AlertCircle, ArrowRight } from "lucide-react";
import api from "../../lib/api";
import { FABRIC_EASE } from "../../components/MotionPrimitives";

interface AuthResponse {
  token: string;
  admin: {
    id: string;
    name: string;
    email: string;
    role: string;
  };
}

export default function LoginPage() {
  const router = useRouter();
  const [isRegister, setIsRegister] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const endpoint = isRegister ? "/auth/register" : "/auth/login";
      const payload = isRegister ? { name, email, password } : { email, password };
      const { data } = await api.post<AuthResponse>(endpoint, payload);

      localStorage.setItem("dhaaga_token", data.token);
      localStorage.setItem("dhaaga_admin", JSON.stringify(data.admin));
      localStorage.setItem("dhaaga_user", JSON.stringify(data.admin));
      router.push("/");
    } catch (err: unknown) {
      const message =
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message ||
        "Unable to authenticate. Check your connection and credentials.";
      setError(message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative min-h-screen overflow-hidden bg-canvas flex items-center justify-center px-4 py-10 text-navy">
      {/* Subtle blue ambient gradients */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-28 -left-24 h-96 w-96 rounded-full bg-blue-400/20 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-28 -right-24 h-[28rem] w-[28rem] rounded-full bg-cyan-400/20 blur-3xl"
      />

      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.2, ease: FABRIC_EASE }}
        className="relative z-10 w-full max-w-md overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-[0_24px_60px_-20px_rgba(15,23,42,0.14)]"
      >
        <div className="h-1 w-full bg-brand-gradient" />

        <div className="p-7 sm:p-9">
          <div className="flex items-center justify-between gap-3">
            <img
              src="/logo.png"
              alt="Dhaaga Studio"
              className="h-11 w-auto object-contain"
            />
            <span className="rounded-full border border-blue-200 bg-blue-50 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.12em] text-royal">
              Admin
            </span>
          </div>

          <div className="mt-7">
            <h1 className="text-2xl font-bold tracking-tight text-navy">
              {isRegister ? "Create an account" : "Welcome back"}
            </h1>
            <p className="mt-1.5 text-sm leading-relaxed text-slate-500">
              {isRegister
                ? "Set up your admin profile to manage apparel stock, size matrices, and analytics."
                : "Sign in to access Dhaaga Studio inventory controls and live insights."}
            </p>
          </div>

          {error && (
            <div
              role="alert"
              className="mt-5 flex items-start gap-2.5 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-700"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            {isRegister && (
              <div>
                <label
                  htmlFor="name"
                  className="block text-xs font-semibold text-slate-700 mb-1.5"
                >
                  Full name
                </label>
                <input
                  id="name"
                  name="name"
                  type="text"
                  required
                  placeholder="Muhammad Abdullah"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  autoComplete="name"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-4 py-2.5 text-sm text-navy placeholder:text-slate-400 transition focus:border-royal focus:bg-white focus:outline-none focus:ring-3 focus:ring-blue-500/15"
                />
              </div>
            )}

            <div>
              <label
                htmlFor="email"
                className="block text-xs font-semibold text-slate-700 mb-1.5"
              >
                Email address
              </label>
              <input
                id="email"
                name="email"
                type="email"
                required
                placeholder="admin@dhaagastudio.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                autoComplete="email"
                className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-4 py-2.5 text-sm text-navy placeholder:text-slate-400 transition focus:border-royal focus:bg-white focus:outline-none focus:ring-3 focus:ring-blue-500/15"
              />
            </div>

            <div>
              <label
                htmlFor="password"
                className="block text-xs font-semibold text-slate-700 mb-1.5"
              >
                Password
              </label>
              <input
                id="password"
                name="password"
                type="password"
                required
                minLength={6}
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete={isRegister ? "new-password" : "current-password"}
                className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-4 py-2.5 text-sm text-navy placeholder:text-slate-400 transition focus:border-royal focus:bg-white focus:outline-none focus:ring-3 focus:ring-blue-500/15"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="mt-2 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-brand-gradient px-4 py-3 text-sm font-semibold text-white shadow-blue-glow-sm transition hover:brightness-105 hover:-translate-y-0.5 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
            >
              <span>
                {loading
                  ? isRegister
                    ? "Creating account…"
                    : "Signing in…"
                  : isRegister
                    ? "Create admin account"
                    : "Sign in to dashboard"}
              </span>
              {!loading && <ArrowRight className="h-4 w-4" />}
            </button>
          </form>

          <div className="mt-6 border-t border-slate-100 pt-5 text-center">
            <button
              type="button"
              onClick={() => {
                setIsRegister((prev) => !prev);
                setError("");
              }}
              className="text-xs font-medium text-slate-500 transition hover:text-royal cursor-pointer"
            >
              {isRegister
                ? "Already have an account? Sign in"
                : "Need to create an admin account? Register"}
            </button>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
