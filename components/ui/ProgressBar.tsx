"use client";

import { motion } from "framer-motion";

type ProgressBarProps = {
  value: number;
  label?: string;
};

export function ProgressBar({ value, label }: ProgressBarProps) {
  const normalized = Math.max(0, Math.min(value, 100));

  return (
    <div>
      {label ? <p className="muted" style={{ marginTop: 0 }}>{label}</p> : null}
      <div className="progress-track" role="progressbar" aria-label={label ?? `Progress ${normalized}%`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={normalized}>
        <motion.div className="progress-fill" initial={{ width: 0 }} animate={{ width: `${normalized}%` }} transition={{ duration: 0.55, ease: "easeOut" }} />
      </div>
    </div>
  );
}
