import gsap from 'gsap';
import { Flip } from 'gsap/Flip';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';
import { useGSAP } from '@gsap/react';

// Register plugins once, here, and import GSAP from this module so no component
// depends on another file having registered them first.
gsap.registerPlugin(useGSAP, ScrollTrigger, SplitText, Flip);

export { gsap, Flip, ScrollTrigger, SplitText, useGSAP };
