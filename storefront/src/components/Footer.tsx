"use client";

import React from "react";

export default function Footer() {
  return (
    <footer className="mt-16 border-t border-slate-200 bg-white">
      <div className="mx-auto flex max-w-7xl items-center justify-center px-4 py-5 text-center text-xs text-slate-500 sm:px-8">
        <span>© {new Date().getFullYear()} Dhaaga Studio. All rights reserved.</span>
      </div>
    </footer>
  );
}
