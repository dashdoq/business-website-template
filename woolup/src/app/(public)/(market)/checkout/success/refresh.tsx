"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

/** Checks again every few seconds until the payment provider has reported back. */
export function Refresh() {
  const router = useRouter();
  useEffect(() => {
    const timer = setInterval(() => router.refresh(), 3000);
    return () => clearInterval(timer);
  }, [router]);
  return null;
}
