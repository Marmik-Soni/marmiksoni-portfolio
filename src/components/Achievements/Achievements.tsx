import type { CSSProperties } from 'react';
import { Picture } from '@/components/Picture/Picture';
import { Reveal } from '@/components/Reveal/Reveal';
import {
  achievementTiles,
  type AchievementIcon,
  type ArtVariant,
  type Tile,
} from '@/content/achievements';
import styles from './Achievements.module.css';

/** Small line icons for the cards, drawn on a 24-unit square. */
function Icon({ name }: { name: AchievementIcon }) {
  const paths: Record<AchievementIcon, string> = {
    // A pen nib.
    design: 'M12 3 18 9l-2 7-4 5-4-5-2-7 6-6Zm0 6v6',
    // Three bars of a chart.
    data: 'M5 20V12M12 20V5M19 20v-5',
    // A plus.
    plus: 'M12 5v14M5 12h14',
  };
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false" className={styles.icon}>
      <path
        d={paths[name]}
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/** Abstract pictures for the dark tiles: soft shapes, cropped to fill the tile. */
function Art({ variant }: { variant: ArtVariant }) {
  return (
    <svg
      viewBox="0 0 400 300"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
      focusable="false"
      className={styles.art}
    >
      {variant === 'rings' && (
        <g fill="none" stroke="#f4f4f3" strokeOpacity="0.55" strokeWidth="1.5">
          <circle cx="200" cy="150" r="30" fill="#d8e3da" fillOpacity="0.9" stroke="none" />
          <circle cx="200" cy="150" r="62" />
          <circle cx="200" cy="150" r="98" strokeOpacity="0.4" />
          <circle cx="200" cy="150" r="138" strokeOpacity="0.28" />
          <circle cx="200" cy="150" r="182" strokeOpacity="0.18" />
        </g>
      )}
      {variant === 'orbs' && (
        <g style={{ mixBlendMode: 'screen' }}>
          <circle cx="160" cy="150" r="86" fill="#e6dccd" fillOpacity="0.85" />
          <circle cx="250" cy="130" r="74" fill="#d6dcea" fillOpacity="0.8" />
          <circle cx="215" cy="205" r="60" fill="#d8e3da" fillOpacity="0.75" />
        </g>
      )}
      {variant === 'bars' && (
        <g fill="#f4f4f3">
          <rect x="70" y="170" width="44" height="90" rx="22" fillOpacity="0.9" />
          <rect x="130" y="120" width="44" height="140" rx="22" fillOpacity="0.7" />
          <rect x="190" y="70" width="44" height="190" rx="22" fillOpacity="0.5" />
          <rect x="250" y="120" width="44" height="140" rx="22" fillOpacity="0.32" />
          <rect x="310" y="170" width="44" height="90" rx="22" fillOpacity="0.18" />
        </g>
      )}
    </svg>
  );
}

function TileView({ tile }: { tile: Tile }) {
  const placement = { '--start': tile.start, '--span': tile.span } as CSSProperties;

  if (tile.type === 'card') {
    const { achievement } = tile;
    return (
      <Picture
        className={`${styles.tile} ${styles.card}`}
        style={{ ...placement, '--tone': achievement.tone } as CSSProperties}
        role="group"
        aria-label={achievement.title}
      >
        <div className={styles.cardTop}>
          <p className={styles.kind}>{achievement.kind}</p>
          <span className={styles.iconChip}>
            <Icon name={achievement.icon} />
          </span>
        </div>
        <div className={styles.cardBody}>
          <h3 className={styles.cardTitle}>{achievement.title}</h3>
          <p className={styles.cardText}>{achievement.description}</p>
        </div>
      </Picture>
    );
  }

  if (tile.type === 'art') {
    return (
      <Picture className={`${styles.tile} ${styles.artTile}`} style={placement} aria-hidden="true">
        <Art variant={tile.variant} />
      </Picture>
    );
  }

  return (
    <Picture className={`${styles.tile} ${styles.blank}`} style={placement} aria-hidden="true" />
  );
}

/** `className` is for placement from the page (the space above the section). */
export function Achievements({ className }: { className?: string }) {
  return (
    <section
      className={`${styles.achievements} ${className ?? ''}`}
      aria-labelledby="achievements-heading"
    >
      <Reveal>
        <h2 id="achievements-heading" className={`${styles.title} trim`} data-reveal="">
          Achievements
        </h2>
      </Reveal>

      {/* The container lets the rows be sized from the grid's own width. */}
      <div className={styles.container}>
        <div className={styles.grid}>
          {achievementTiles.map((tile, index) => (
            <TileView key={index} tile={tile} />
          ))}
        </div>
      </div>
    </section>
  );
}
