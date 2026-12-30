import { site } from '@/content/site';

/**
 * The name in the header, in the pieces the opening moves (styles/opening.css). It is the
 * header's own name, not a copy, so there is nothing to swap when it lands. At rest the pieces
 * are plain inline text, set exactly as the name in one piece is (Trap has no kerning between
 * them).
 */
export function OpeningName() {
  const [first, last] = site.name.split(' ');
  return (
    <span className="opening-glide">
      <span className="opening-spread">
        <Word>{`${first} `}</Word>
        <span className="opening-last">
          <Word>{last}</Word>
        </span>
      </span>
    </span>
  );
}

/** An initial, and the letters that come out from behind it. */
function Word({ children }: { children: string }) {
  return (
    <>
      <span className="opening-initial">{children[0]}</span>
      <span className="opening-window">
        <span className="opening-letters">{children.slice(1)}</span>
      </span>
    </>
  );
}

/**
 * The opening away from the top of the page, where the header is not on screen: a screen of its
 * own over the page, and a name that fades out where it stands (lib/opening.ts).
 */
export function OpeningAway() {
  return (
    <div className="opening-away" aria-hidden="true">
      <OpeningName />
    </div>
  );
}
