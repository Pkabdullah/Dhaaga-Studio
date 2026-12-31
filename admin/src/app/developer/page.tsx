"use client";

import React, { useState } from "react";
import { Check, Copy, Terminal } from "lucide-react";
import AdminShell from "../../components/AdminShell";
import { FadeSlide } from "../../components/MotionPrimitives";

const API_BASE = process.env.NEXT_PUBLIC_API_URL || "https://dhaaga-studio-production.up.railway.app/api/v1";

const endpoints = [
  {
    method: "GET",
    path: "/products",
    auth: "Public",
    description:
      "Fetch active storefront products with optional search, status, collectionId, and stockStatus filters.",
    sample: `${API_BASE}/products?status=active&limit=20`,
  },
  {
    method: "GET",
    path: "/products/:id",
    auth: "Public",
    description: "Fetch a single garment with populated collection details and stock status.",
    sample: `${API_BASE}/products/674c1a9f8e2b1a0012345678`,
  },
  {
    method: "GET",
    path: "/collections",
    auth: "Public",
    description: "List storefront collections including live product counts.",
    sample: `${API_BASE}/collections`,
  },
  {
    method: "POST",
    path: "/products",
    auth: "Bearer JWT",
    description: "Create a new garment entry in the catalog.",
    sample: `curl -X POST ${API_BASE}/products \\
  -H "Authorization: Bearer <TOKEN>" \\
  -H "Content-Type: application/json" \\
  -d '{"name":"Lawn Kurta","sku":"DHG-102","price":4200,"totalStock":15}'`,
  },
];

export default function DeveloperPage() {
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const copyText = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 1800);
    } catch {
      // ignore
    }
  };

  return (
    <AdminShell breadcrumb="Developer API">
      <div className="space-y-6">
        <FadeSlide>
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-royal">
              Integrations
            </p>
            <h1 className="mt-1 text-2xl sm:text-3xl font-extrabold tracking-tight text-navy">
              Developer API
            </h1>
            <p className="mt-1 text-sm text-slate-500">
              Connect your Dhaaga Studio storefront or external apps to the Express REST API.
            </p>
          </div>
        </FadeSlide>

        <FadeSlide delay={0.05}>
          <section className="overflow-hidden rounded-3xl border border-slate-200 bg-white">
            <div className="h-1 w-full bg-brand-gradient" />
            <div className="flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-start gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-blue-50 text-royal">
                  <Terminal className="h-4 w-4" />
                </span>
                <div>
                  <p className="text-xs font-medium text-slate-500">Base API Endpoint</p>
                  <p className="mt-0.5 font-mono text-sm font-bold text-navy">{API_BASE}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => copyText("base", API_BASE)}
                className="self-start sm:self-auto inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:border-blue-200 hover:text-royal cursor-pointer"
              >
                {copiedKey === "base" ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-emerald-600" />
                    <span className="text-emerald-600">Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" />
                    <span>Copy Base URL</span>
                  </>
                )}
              </button>
            </div>
          </section>
        </FadeSlide>

        <section className="space-y-3">
          {endpoints.map((ep, idx) => {
            const key = `${ep.method}-${ep.path}`;
            return (
              <FadeSlide key={key} delay={0.08 + idx * 0.04}>
                <div className="rounded-3xl border border-slate-200 bg-white p-5 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <span
                        className={`rounded-lg border px-2.5 py-0.5 font-mono text-[11px] font-bold ${
                          ep.method === "GET"
                            ? "border-blue-200 bg-blue-50 text-royal"
                            : "border-cyan-200 bg-cyan-50 text-cyan-700"
                        }`}
                      >
                        {ep.method}
                      </span>
                      <span className="font-mono text-sm font-bold text-navy">{ep.path}</span>
                    </div>
                    <span className="rounded-full border border-slate-200 bg-slate-50 px-2.5 py-0.5 text-[11px] font-semibold text-slate-600">
                      {ep.auth}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500">{ep.description}</p>
                  <div className="relative rounded-2xl bg-navy p-4 pr-20">
                    <pre className="overflow-x-auto font-mono text-xs text-slate-100">
                      {ep.sample}
                    </pre>
                    <button
                      type="button"
                      onClick={() => copyText(key, ep.sample)}
                      className="absolute top-3 right-3 inline-flex items-center gap-1 rounded-lg border border-white/15 bg-white/10 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-white/20 cursor-pointer"
                    >
                      {copiedKey === key ? (
                        <>
                          <Check className="h-3 w-3 text-cyan-300" />
                          <span>Copied</span>
                        </>
                      ) : (
                        <>
                          <Copy className="h-3 w-3" />
                          <span>Copy</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </FadeSlide>
            );
          })}
        </section>
      </div>
    </AdminShell>
  );
}
