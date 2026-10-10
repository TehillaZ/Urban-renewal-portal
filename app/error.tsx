"use client";

import { useRouter } from "next/navigation";
import { startTransition, useEffect } from "react";
import { ErrorState } from "@/components/ui/ErrorState";

type ErrorPageProps = {
  error: Error & { digest?: string };
  reset: () => void;
};

export default function ErrorPage({ error, reset }: ErrorPageProps) {
  const router = useRouter();
  useEffect(() => {
    console.error(error);
  }, [error]);

  // Most errors here come from loading server data, so "try again" reloads it from the server, then re-renders.
  function retry() {
    startTransition(() => {
      router.refresh();
      reset();
    });
  }

  return <ErrorState onRetry={retry} />;
}
