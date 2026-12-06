import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';
import { useGSAP } from '@gsap/react';

// Register plugins once, here, and import GSAP from this module so no component
// depends on another file having registered them first. (Flip, used on /work only,
// has its own module, lib/flip.ts, so the other pages do not download it.)
gsap.registerPlugin(useGSAP, ScrollTrigger, SplitText);

export { gsap, ScrollTrigger, SplitText, useGSAP };
