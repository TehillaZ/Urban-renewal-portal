"use client";

import { AnimatePresence, motion } from "framer-motion";
import { useCallback, useEffect, useState } from "react";

export function useToast(durationMs = 2800) {
  const [message, setMessage] = useState("");

  useEffect(() => {
    if (!message) {
      return;
    }

    const timeout = window.setTimeout(() => setMessage(""), durationMs);
    return () => window.clearTimeout(timeout);
  }, [message, durationMs]);

  const showToast = useCallback((next: string) => setMessage(next), []);

  return { toast: message, showToast };
}

export function Toast({ message }: { message: string }) {
  return (
    <AnimatePresence>
      {message ? (
        <motion.div
          className="toast"
          role="status"
          initial={{ opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          transition={{ duration: 0.18 }}
        >
          {message}
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}
