import gsap from 'gsap';
import { CustomEase } from 'gsap/CustomEase';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';
import { useGSAP } from '@gsap/react';

// Register plugins once, here, and import GSAP from this module so no component
// depends on another file having registered them first. (Flip, used on /work only,
// has its own module, lib/flip.ts, so the other pages do not download it.)
gsap.registerPlugin(useGSAP, ScrollTrigger, SplitText, CustomEase);

/** The site's ease for anything that arrives (`REVEAL`), and Headline.module.css's too. */
CustomEase.create('butter', '0.25,0.25,0.1,1');

export { gsap, ScrollTrigger, SplitText, useGSAP };
