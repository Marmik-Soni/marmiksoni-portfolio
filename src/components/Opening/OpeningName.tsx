import { site } from '@/content/site';

/**
 * The name in the header, as the opening moves it (styles/opening.css): it comes in, then glides.
 * It is the header's own name, not a copy, so there is nothing to swap when it lands.
 */
export function OpeningName() {
  return (
    <span className="opening-glide">
      <span className="opening-arrive">{site.name}</span>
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
