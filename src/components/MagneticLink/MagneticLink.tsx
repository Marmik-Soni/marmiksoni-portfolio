'use client';

import { useMagnetic } from '@/hooks/useMagnetic';
import { MAGNET } from '@/lib/motion';

interface MagneticLinkProps {
  href: string;
  label: string;
  className?: string;
  /** How far it leans toward the pointer (`MAGNET`). The contact details' gentle one by default. */
  strength?: number;
}

/**
 * A link to another site, in a new tab, that leans toward the pointer. The link
 * must be `display: inline-block` (transforms do nothing on an inline box); the
 * contact page's `.underline` is.
 */
export function MagneticLink({
  href,
  label,
  className,
  strength = MAGNET.gentle,
}: MagneticLinkProps) {
  const ref = useMagnetic(strength);

  return (
    <a ref={ref} href={href} target="_blank" rel="noopener noreferrer" className={className}>
      {label}
    </a>
  );
}
