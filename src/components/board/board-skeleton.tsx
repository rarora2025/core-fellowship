import { cn } from "@/lib/utils";

const block = "animate-pulse rounded-[20px] bg-muted";

/** What shows under the board's header while a tab loads, so a click always lands somewhere. */
export function BoardSkeleton({ kind }: { kind: "applicants" | "interviews" | "interview" | "schedule" }) {
  return (
    <div className="mx-auto w-full max-w-[1200px] px-4 pb-24 pt-8 sm:px-8" aria-busy="true" aria-label="Loading">
      {kind === "applicants" ? (
        <>
          <div className="grid grid-cols-2 gap-2.5 md:grid-cols-4">
            {Array.from({ length: 4 }, (_, i) => (
              <div key={i} className={cn(block, "h-[92px]")} />
            ))}
          </div>
          <div className={cn(block, "mt-10 h-5 w-24 rounded-full")} />
          <div className="mt-3 flex gap-2.5">
            {Array.from({ length: 3 }, (_, i) => (
              <div key={i} className={cn(block, "h-[66px] w-[260px] shrink-0")} />
            ))}
          </div>
          <div className={cn(block, "mt-10 h-11 rounded-xl")} />
          <div className={cn(block, "mt-6 h-[320px] rounded-[22px]")} />
        </>
      ) : kind === "interviews" ? (
        <>
          <div className={cn(block, "h-5 w-28 rounded-full")} />
          <div className={cn(block, "mt-3 h-[84px] rounded-[22px]")} />
          <div className={cn(block, "mt-8 h-5 w-20 rounded-full")} />
          <div className={cn(block, "mt-3 h-[168px] rounded-[22px]")} />
        </>
      ) : kind === "interview" ? (
        <>
          <div className={cn(block, "h-9 w-64 rounded-full")} />
          <div className={cn(block, "mt-3 h-4 w-80 max-w-full rounded-full")} />
          <div className="mt-8 grid gap-10 lg:grid-cols-[5fr_6fr]">
            <div className={cn(block, "h-[420px] rounded-[22px] lg:order-2")} />
            <div className={cn(block, "h-[420px] rounded-[22px] lg:order-1")} />
          </div>
        </>
      ) : (
        <>
          <div className="flex items-center gap-2">
            <div className={cn(block, "size-10 rounded-full")} />
            <div className={cn(block, "h-6 w-40 rounded-full")} />
            <div className={cn(block, "size-10 rounded-full")} />
          </div>
          <div className={cn(block, "mt-5 h-4 w-56 rounded-full")} />
          <div className={cn(block, "mt-5 h-[560px] rounded-[22px]")} />
        </>
      )}
    </div>
  );
}
