"use client";

import { motion } from "framer-motion";
import type { ReactNode } from "react";

type CardProps = {
  children: ReactNode;
  className?: string;
  interactive?: boolean;
};

export function Card({ children, className = "", interactive = false }: CardProps) {
  return (
    <motion.section
      className={`card ${interactive ? "interactive" : ""} ${className}`}
      whileHover={interactive ? { scale: 1.02 } : undefined}
      transition={{ duration: 0.16, ease: "easeOut" }}
    >
      {children}
    </motion.section>
  );
}
