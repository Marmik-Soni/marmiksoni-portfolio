import { Flip } from 'gsap/Flip';
import { gsap } from '@/lib/gsap';

// GSAP's Flip, registered on its own: only the Work index's list/grid switch uses it, so
// it is kept out of lib/gsap.ts, which every page loads, and ships with /work alone.
gsap.registerPlugin(Flip);

export { Flip };
