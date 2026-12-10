"use client";

import { useHealth } from "@/components/HealthProvider";

/** The catalog's status in the top bar: is search available right now? */
export default function HealthBadge() {
  const { health } = useHealth();

  let dot = "bg-faint motion-safe:animate-pulse";
  let text = "Connecting…";
  let lead = "";

  if (health?.ok) {
    dot = "bg-ok";
    text = `${health.catalogSize?.toLocaleString("en-US") ?? "—"} products`;
    lead = "Catalog ready · ";
  } else if (health) {
    dot = "bg-alert";
    lead = "Search ";
    text = "offline · rechecking";
  }

  return (
    <p role="status" className="flex items-center gap-2 text-[0.8125rem] text-muted">
      <span aria-hidden="true" className={`h-2 w-2 shrink-0 rounded-full ${dot}`} />
      <span className="tabular whitespace-nowrap">
        {lead && <span className="max-sm:sr-only">{lead}</span>}
        {text}
      </span>
    </p>
  );
}
