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
