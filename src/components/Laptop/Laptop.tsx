import type { ReactNode } from 'react';
import styles from './Laptop.module.css';

/** A drawn laptop as wide as what it sits in. Put a 16:10 `fill` image inside it. */
export function Laptop({ children }: { children: ReactNode }) {
  return (
    <div className={styles.laptop}>
      <div className={styles.lid}>
        <div className={styles.display}>{children}</div>
      </div>
      <div className={styles.base} />
    </div>
  );
}
