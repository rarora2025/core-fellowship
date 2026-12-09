import { Navbar } from "@/components/site/navbar";
import { Hero } from "@/components/hero/hero";
import { accents, type Accent } from "@/components/hero/accents";
import { HowBubble } from "@/components/site/how-bubble";
import { onBoard, signedIn } from "@/lib/server/board";
import { currentStudent } from "@/lib/server/portal";
import { currentUser } from "@/lib/server/session";

// While we pick a title accent, preview each one with ?style=marker|underline|circle|note.
export default async function Home({
  searchParams,
}: {
  searchParams: Promise<{ style?: string }>;
}) {
  const { style } = await searchParams;
  const accent = accents.includes(style as Accent) ? (style as Accent) : "marker";
  const [me, user] = await Promise.all([currentStudent(), currentUser()]);
  const first = me?.name.trim().split(/\s+/)[0] ?? "";
  return (
    <>
      <Navbar board={await onBoard()} signedIn={await signedIn()} />
      <main id="main">
        <Hero
          accent={accent}
          returning={me ? { first: first ? first[0].toUpperCase() + first.slice(1) : "" } : null}
          signedIn={!me && user ? { email: user.email } : null}
        />
      </main>
      <HowBubble />
    </>
  );
}
