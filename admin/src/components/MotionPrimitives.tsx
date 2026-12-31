"use client";

import React, { useEffect, useState } from "react";
import { animate, motion, useMotionValue } from "framer-motion";

export const FABRIC_EASE: [number, number, number, number] = [0.25, 1, 0.5, 1];
export const SNAPPY_SPRING = { type: "spring" as const, stiffness: 520, damping: 38, mass: 0.65 };

export function AnimatedCounter({
  value,
  prefix = "",
  suffix = "",
  decimals = 0,
  className = "",
}: {
  value: number;
  prefix?: string;
  suffix?: string;
  decimals?: number;
  className?: string;
}) {
  const motionValue = useMotionValue(value);
  const [display, setDisplay] = useState(() =>
    decimals > 0 ? Number(value || 0).toFixed(decimals) : Math.round(Number(value || 0)).toLocaleString()
  );

  useEffect(() => {
    const controls = animate(motionValue, Number.isFinite(value) ? value : 0, {
      duration: 0.32,
      ease: FABRIC_EASE,
      onUpdate: (latest) => {
        if (decimals > 0) {
          setDisplay(latest.toFixed(decimals));
        } else {
          setDisplay(Math.round(latest).toLocaleString());
        }
      },
    });
    return () => controls.stop();
  }, [value, decimals, motionValue]);

  return (
    <span className={className}>
      {prefix}
      {display}
      {suffix}
    </span>
  );
}

export function FadeSlide({
  children,
  delay = 0,
  className = "",
}: {
  children: React.ReactNode;
  delay?: number;
  className?: string;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2, delay: Math.min(delay, 0.08), ease: FABRIC_EASE }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export function StockProgressBar({
  percent,
  barClass = "bg-brand-gradient",
  delay = 0,
}: {
  percent: number;
  barClass?: string;
  delay?: number;
}) {
  const clamped = Math.max(0, Math.min(100, percent));
  return (
    <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
      <motion.div
        initial={{ width: 0 }}
        animate={{ width: `${clamped}%` }}
        transition={{ duration: 0.28, delay: Math.min(delay, 0.08), ease: FABRIC_EASE }}
        className={`h-full rounded-full ${barClass}`}
      />
    </div>
  );
}
