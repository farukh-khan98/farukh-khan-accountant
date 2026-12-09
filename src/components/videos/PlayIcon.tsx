/** Round blue play button drawn over a video picture (decorative: the button or link around it has the label). */
export default function PlayBadge({ className = "size-16 lg:size-20" }: { className?: string }) {
  return (
    <span aria-hidden className={`grid place-items-center rounded-full bg-brand text-white shadow-[0_10px_24px_rgb(18_86_255/0.45)] ring-4 ring-white/70 transition-transform duration-300 group-hover:scale-110 ${className}`}>
      <svg viewBox="0 0 24 24" className="ml-[6%] size-[42%]" fill="currentColor">
        <path d="M8 5.5v13a1 1 0 0 0 1.52.85l10.4-6.5a1 1 0 0 0 0-1.7L9.52 4.65A1 1 0 0 0 8 5.5Z" />
      </svg>
    </span>
  );
}

/** "Shorts" mark: a tall rounded frame with a play triangle (the site's own icon, in brand blue). */
export function ShortsIcon({ className = "size-6" }: { className?: string }) {
  return (
    <svg aria-hidden viewBox="0 0 24 24" className={className}>
      <rect x="5" y="1.5" width="14" height="21" rx="4.5" fill="#1256ff" />
      <path d="M9.4 8.9v6.2a.7.7 0 0 0 1.06.6l4.4-2.8a.7.7 0 0 0 0-1.2l-4.4-2.8a.7.7 0 0 0-1.06.6Z" fill="#fff" />
    </svg>
  );
}

/** Small line icons used on the watch page and in Shorts (decorative). */
export function ShareIcon({ className = "size-5" }: { className?: string }) {
  return (
    <svg aria-hidden viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M14 4h6v6" />
      <path d="M20 4 11 13" />
      <path d="M18 14v4a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4" />
    </svg>
  );
}

export function ExternalPlayIcon({ className = "size-5" }: { className?: string }) {
  return (
    <svg aria-hidden viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round">
      <rect x="2.5" y="5" width="19" height="14" rx="4" />
      <path d="M10 9v6l5-3-5-3Z" fill="currentColor" />
    </svg>
  );
}

export function InfoIcon({ className = "size-5" }: { className?: string }) {
  return (
    <svg aria-hidden viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
      <circle cx="12" cy="12" r="9" />
      <path d="M12 11v5" />
      <path d="M12 7.5h.01" />
    </svg>
  );
}
