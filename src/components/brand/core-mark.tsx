/**
 * The site's mark for top bars: "CORE" in logo blue with the two
 * lightbulb lines under the O, like the landing page, and "Fellowship"
 * with the landing page's highlighter behind it. Static (no animation),
 * so it's calm on every page.
 */
export function CoreMark() {
  return (
    <span className="inline-flex items-baseline gap-[0.3em] whitespace-nowrap font-display text-[16px] font-bold tracking-[-0.02em] sm:text-[17px]">
      <span className="text-brand-logo">
        C
        <span className="relative inline-block">
          O
          <span aria-hidden="true" className="absolute left-1/2 top-[1.02em] block w-[0.42em] -translate-x-1/2">
            <span className="block h-[0.07em] rounded-full bg-current" />
            <span className="mx-auto mt-[0.07em] block h-[0.07em] w-[0.66em] rounded-full bg-current" />
          </span>
        </span>
        RE
      </span>
      <span className="relative isolate">
        <span
          aria-hidden="true"
          className="absolute -inset-x-[0.12em] bottom-[0.02em] top-[0.42em] -z-10 -rotate-[1deg] rounded-[0.2em] bg-[var(--marker)] opacity-80"
        />
        Fellowship
      </span>
    </span>
  );
}
