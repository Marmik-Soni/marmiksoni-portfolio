import { site } from '@/content/site';

/**
 * The name in the header, in the pieces the opening moves (styles/opening.css). It is the
 * header's own name that opens and glides, not a copy, so there is nothing to swap when it
 * lands. At rest the pieces are plain inline text, set exactly as the name in one piece is (Trap
 * has no kerning between them).
 */
export function OpeningName() {
  const [first, last] = site.name.split(' ');
  return (
    <span className="opening-glide">
      <span className="opening-spread">
        <Initial>{first[0]}</Initial>
        <Rest>{`${first.slice(1)} `}</Rest>
        <span className="opening-last">
          <Initial>{last[0]}</Initial>
          <Rest>{last.slice(1)}</Rest>
        </span>
      </span>
    </span>
  );
}

/**
 * The opening away from the top of the page, where the header is not on screen: a screen of its
 * own over the page, and a name that fades with it (lib/opening.ts).
 */
export function OpeningAway() {
  return (
    <div className="opening-away" aria-hidden="true">
      <OpeningName />
    </div>
  );
}

/** Each initial comes in by itself, in its own place. */
function Initial({ children }: { children: string }) {
  return (
    <span className="opening-initial">
      <span className="opening-initial-letter">{children}</span>
    </span>
  );
}

/** What an initial opens into. */
function Rest({ children }: { children: string }) {
  return (
    <span className="opening-window">
      <span className="opening-letters">{children}</span>
    </span>
  );
}
