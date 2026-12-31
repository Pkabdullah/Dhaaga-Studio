"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

export default function AuthGuard({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [authorized, setAuthorized] = useState(false);

  useEffect(() => {
    const token = localStorage.getItem("dhaaga_token");
    if (!token) {
      router.replace("/login");
      return;
    }
    setAuthorized(true);
  }, [router]);

  if (!authorized) {
    return (
      <div className="min-h-screen bg-canvas flex items-center justify-center px-4">
        <div className="flex flex-col items-center gap-4 rounded-3xl border border-slate-200 bg-white px-8 py-7 shadow-[0_20px_50px_-20px_rgba(15,23,42,0.14)]">
          <img
            src="/logo.png"
            alt="Dhaaga Studio"
            className="h-11 w-auto object-contain"
          />
          <div className="flex items-center gap-2.5 text-xs font-medium text-slate-500">
            <span className="h-2 w-2 rounded-full bg-royal animate-pulse" />
            <span>Opening Dhaaga Studio…</span>
          </div>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
