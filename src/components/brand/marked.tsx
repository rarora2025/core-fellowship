import * as React from "react";

/**
 * A caption with the logo's highlighter behind any words written between
 * stars: "This one is *really* important."
 */
export function Marked({ text }: { text: string }) {
  return (
    <>
      {text.split(/\*([^*]+)\*/g).map((part, i) =>
        i % 2 ? (
          <span key={i} className="relative isolate font-medium text-foreground">
            <span
              aria-hidden="true"
              className="absolute -inset-x-[0.14em] bottom-[0.04em] top-[0.34em] -z-10 -rotate-[1deg] rounded-[0.2em] bg-[var(--marker)] opacity-80"
            />
            {part}
          </span>
        ) : (
          <React.Fragment key={i}>{part}</React.Fragment>
        )
      )}
    </>
  );
}
