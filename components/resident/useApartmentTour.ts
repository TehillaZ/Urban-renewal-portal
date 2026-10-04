"use client";

import { usePathname, useSearchParams } from "next/navigation";
import { useCallback, useRef } from "react";

/**
 * The 3D tour lives in the URL (?tour=1): the phone's back button closes it and the link can be shared.
 * Components using this need a <Suspense> boundary (useSearchParams).
 */
export function useApartmentTour() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const pushedTourEntry = useRef(false);
  const isTourOpen = searchParams.get("tour") === "1";

  const openTour = useCallback(() => {
    pushedTourEntry.current = true;
    window.history.pushState(null, "", `${pathname}?tour=1`);
  }, [pathname]);

  const closeTour = useCallback(() => {
    if (pushedTourEntry.current) {
      pushedTourEntry.current = false;
      window.history.back();
    } else {
      // Opened from a direct link: there is no history entry of ours to go back to.
      window.history.replaceState(null, "", pathname);
    }
  }, [pathname]);

  return { isTourOpen, openTour, closeTour };
}
