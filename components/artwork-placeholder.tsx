/** Shown in place of album artwork the song doesn't have or that fails to load. */
export default function ArtworkPlaceholder() {
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      className="size-1/3 fill-none stroke-ink stroke-[1.5] opacity-35 [stroke-linecap:round] [stroke-linejoin:round]"
    >
      <path d="M9 18V5l12-2v13" />
      <circle cx="6" cy="18" r="3" />
      <circle cx="18" cy="16" r="3" />
    </svg>
  );
}
