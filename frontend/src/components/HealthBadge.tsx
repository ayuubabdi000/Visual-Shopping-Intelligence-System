"use client";

import { useHealth } from "@/components/HealthProvider";

/** A quiet notice in the top bar, shown only when search is unavailable. */
export default function HealthBadge() {
  const { health } = useHealth();

  // Shoppers only need to hear about it when search is unavailable
  const down = health !== null && !health.ok;

  return (
    <p role="status" className="flex items-center gap-2 text-[0.8125rem] text-muted">
      {down && (
        <>
          <span aria-hidden="true" className="h-2 w-2 shrink-0 rounded-full bg-alert" />
          <span className="whitespace-nowrap">Search unavailable</span>
        </>
      )}
    </p>
  );
}
