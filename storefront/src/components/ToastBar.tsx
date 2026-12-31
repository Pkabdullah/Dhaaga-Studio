"use client";

import React from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { CheckCircle2, X } from "lucide-react";
import { useStore } from "@/context/StoreContext";

export default function ToastBar() {
  const { toastMessage, dismissToast } = useStore();

  return (
    <AnimatePresence>
      {toastMessage && (
        <motion.div
          initial={{ opacity: 0, y: 16, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 12, scale: 0.96 }}
          transition={{ duration: 0.16 }}
          className="fixed right-5 bottom-5 z-50 flex items-center gap-3 rounded-2xl border border-blue-200 bg-white px-4 py-3 text-xs shadow-xl"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0 text-royal" />
          <span className="font-semibold text-navy">{toastMessage}</span>
          <Link
            href="/cart"
            onClick={dismissToast}
            className="font-bold text-royal hover:underline whitespace-nowrap"
          >
            View Cart →
          </Link>
          <button
            type="button"
            onClick={dismissToast}
            className="text-slate-400 hover:text-navy cursor-pointer"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
