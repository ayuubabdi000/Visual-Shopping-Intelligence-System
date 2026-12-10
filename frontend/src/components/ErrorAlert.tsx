type Props = {
  title: string;
  message: string;
  /** Technical detail for the demo operator, behind a disclosure */
  technical?: string;
  /** A short line under the message, e.g. when the server was last checked */
  status?: string;
  onRetry?: () => void;
  retryLabel?: string;
  /** Shows the retry as working, e.g. while a check is in flight */
  busy?: boolean;
  busyLabel?: string;
  /** "error" is announced to screen readers; "notice" is calm and only read in order */
  tone?: "error" | "notice";
};

export default function ErrorAlert({
  title,
  message,
  technical,
  status,
  onRetry,
  retryLabel = "Try again",
  busy = false,
  busyLabel = "Checking…",
  tone = "error",
}: Props) {
  const isError = tone === "error";
  return (
    <div
      role={isError ? "alert" : undefined}
      className={[
        "flex flex-wrap items-start gap-x-4 gap-y-3 rounded-[2px] border px-4 py-3.5 sm:px-5",
        isError ? "border-alert/35 bg-alert-tint text-alert-ink" : "border-caution/35 bg-caution-tint text-caution-ink",
      ].join(" ")}
    >
      <svg aria-hidden="true" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth={1.6} className="mt-0.5 h-[18px] w-[18px] shrink-0">
        {isError ? (
          <>
            <circle cx="10" cy="10" r="7.25" />
            <path strokeLinecap="round" d="M10 6.5v4.25M10 13.5v.01" />
          </>
        ) : (
          <path strokeLinecap="round" strokeLinejoin="round" d="M10 7.5v3.25m0 2.75v.01M8.6 3.4 2.4 14.2A1.6 1.6 0 0 0 3.8 16.6h12.4a1.6 1.6 0 0 0 1.4-2.4L11.4 3.4a1.6 1.6 0 0 0-2.8 0Z" />
        )}
      </svg>
      <div className="min-w-0 flex-1 text-sm">
        <p className="font-semibold">{title}</p>
        <p className="mt-0.5 max-w-[70ch] break-words">{message}</p>
        {status && <p className="mt-1 opacity-80">{status}</p>}
        {technical && (
          <details className="mt-2">
            <summary className="disclosure">Technical details</summary>
            <p className="mt-1 break-words font-mono text-xs">{technical}</p>
          </details>
        )}
      </div>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          disabled={busy}
          aria-busy={busy}
          className="btn-secondary btn-inline basis-full border-current/30 text-current hover:border-current sm:basis-auto disabled:cursor-wait"
        >
          {busy && <span aria-hidden="true" className="h-3.5 w-3.5 rounded-full border-2 border-current border-t-transparent motion-safe:animate-spin" />}
          {busy ? busyLabel : retryLabel}
        </button>
      )}
    </div>
  );
}
