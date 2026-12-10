/** The Visual Shopping Intelligence System mark: a lens finding one item in a grid of products. */
export default function BrandMark({ className = "" }: { className?: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 32 32" className={className} fill="none">
      <rect x="3" y="3" width="10" height="10" rx="2.5" stroke="var(--color-accent)" strokeWidth={2.2} opacity={0.45} />
      <rect x="3" y="17" width="10" height="10" rx="2.5" stroke="var(--color-accent)" strokeWidth={2.2} opacity={0.45} />
      <rect x="17" y="3" width="10" height="10" rx="2.5" stroke="var(--color-accent)" strokeWidth={2.2} opacity={0.45} />
      <circle cx="21.5" cy="21.5" r="5.5" stroke="var(--color-accent)" strokeWidth={2.6} />
      <path d="m25.5 25.5 3.5 3.5" stroke="var(--color-accent)" strokeWidth={2.6} strokeLinecap="round" />
    </svg>
  );
}
