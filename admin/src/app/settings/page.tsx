"use client";

import React, { useEffect, useState } from "react";
import { CheckCircle2, Save } from "lucide-react";
import AdminShell from "../../components/AdminShell";
import { FadeSlide } from "../../components/MotionPrimitives";

export default function SettingsPage() {
  const [name, setName] = useState("Admin");
  const [email, setEmail] = useState("");
  const [storeName, setStoreName] = useState("Dhaaga Studio");
  const [currency, setCurrency] = useState("PKR");
  const [defaultThreshold, setDefaultThreshold] = useState("10");
  const [savedNotice, setSavedNotice] = useState("");

  useEffect(() => {
    try {
      const rawUser =
        localStorage.getItem("dhaaga_admin") || localStorage.getItem("dhaaga_user");
      if (rawUser) {
        const parsed = JSON.parse(rawUser);
        setName(parsed?.name || parsed?.fullName || "Admin");
        setEmail(parsed?.email || "");
      }
      const rawPrefs = localStorage.getItem("dhaaga_prefs");
      if (rawPrefs) {
        const prefs = JSON.parse(rawPrefs);
        if (prefs.storeName) setStoreName(prefs.storeName);
        if (prefs.currency) setCurrency(prefs.currency);
        if (prefs.defaultThreshold) setDefaultThreshold(String(prefs.defaultThreshold));
      }
    } catch {
      // ignore
    }
  }, []);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const rawUser =
        localStorage.getItem("dhaaga_admin") || localStorage.getItem("dhaaga_user");
      const existing = rawUser ? JSON.parse(rawUser) : {};
      const updated = JSON.stringify({ ...existing, name: name.trim(), email: email.trim() });
      localStorage.setItem("dhaaga_admin", updated);
      localStorage.setItem("dhaaga_user", updated);
      localStorage.setItem(
        "dhaaga_prefs",
        JSON.stringify({
          storeName: storeName.trim(),
          currency,
          defaultThreshold: Number(defaultThreshold) || 10,
        })
      );
      setSavedNotice("Workspace settings saved.");
      setTimeout(() => setSavedNotice(""), 2500);
    } catch {
      setSavedNotice("Could not save settings locally.");
    }
  };

  return (
    <AdminShell breadcrumb="Settings">
      <div className="max-w-2xl space-y-6">
        <FadeSlide>
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-royal">
              Preferences
            </p>
            <h1 className="mt-1 text-2xl sm:text-3xl font-extrabold tracking-tight text-navy">
              Settings
            </h1>
            <p className="mt-1 text-sm text-slate-500">
              Manage your admin profile and default inventory alert thresholds.
            </p>
          </div>
        </FadeSlide>

        {savedNotice && (
          <div className="flex items-center gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-semibold text-emerald-700">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>{savedNotice}</span>
          </div>
        )}

        <FadeSlide delay={0.08}>
          <form
            onSubmit={handleSave}
            className="overflow-hidden rounded-3xl border border-slate-200 bg-white"
          >
            <div className="h-1 w-full bg-brand-gradient" />
            <div className="space-y-5 p-6">
              <div className="space-y-4">
                <div>
                  <h2 className="text-sm font-bold text-navy">Admin Profile</h2>
                  <p className="text-xs text-slate-500">
                    Shown in the workspace header and welcome banner.
                  </p>
                </div>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                      Display name
                    </label>
                    <input
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2 text-sm text-navy focus:border-royal focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/15"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                      Email address
                    </label>
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2 text-sm text-navy focus:border-royal focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/15"
                    />
                  </div>
                </div>
              </div>

              <hr className="border-slate-100" />

              <div className="space-y-4">
                <div>
                  <h2 className="text-sm font-bold text-navy">Store &amp; Inventory Defaults</h2>
                  <p className="text-xs text-slate-500">
                    Default brand display and low-stock alert settings.
                  </p>
                </div>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                      Brand name
                    </label>
                    <input
                      type="text"
                      value={storeName}
                      onChange={(e) => setStoreName(e.target.value)}
                      className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2 text-sm text-navy focus:border-royal focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                      Currency
                    </label>
                    <select
                      value={currency}
                      onChange={(e) => setCurrency(e.target.value)}
                      className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2 text-sm text-navy focus:border-royal focus:outline-none cursor-pointer"
                    >
                      <option value="PKR">PKR (Rs.)</option>
                      <option value="USD">USD ($)</option>
                      <option value="AED">AED</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                      Low-stock threshold
                    </label>
                    <input
                      type="number"
                      min={1}
                      value={defaultThreshold}
                      onChange={(e) => setDefaultThreshold(e.target.value)}
                      className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2 text-sm tabular-nums text-navy focus:border-royal focus:outline-none"
                    />
                  </div>
                </div>
              </div>

              <div className="flex justify-end border-t border-slate-100 pt-4">
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-brand-gradient px-5 py-2.5 text-xs font-semibold text-white shadow-blue-glow-sm transition hover:brightness-105 cursor-pointer"
                >
                  <Save className="h-3.5 w-3.5" />
                  <span>Save changes</span>
                </button>
              </div>
            </div>
          </form>
        </FadeSlide>
      </div>
    </AdminShell>
  );
}
