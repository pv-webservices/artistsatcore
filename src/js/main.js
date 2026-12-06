import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import {
  initSmooth, initHeader, initDrawer, initAnchors, scrollToHashOnLoad,
} from './core.js';
import { initVideoModal, initInlinePlayer, initLightbox } from './media.js';
import { initHero } from './hero.js';
import { initReveals, initParallax } from './scroll.js';
import { initFaq, initFilters, initSelect, initForm } from './ui.js';

gsap.registerPlugin(ScrollTrigger);
ScrollTrigger.config({ ignoreMobileResize: true });

const mm = gsap.matchMedia();

initSmooth(gsap, ScrollTrigger);
initHeader();
initDrawer();
initAnchors();
initVideoModal();
initInlinePlayer();
initLightbox();
initHero();
initParallax(gsap, mm);
initFaq(ScrollTrigger);
initFilters(ScrollTrigger);
initSelect();
initForm();
initReveals();

document.documentElement.classList.add('is-ready');

window.addEventListener('load', () => {
  ScrollTrigger.refresh();
  scrollToHashOnLoad();
});
if (document.fonts?.ready) document.fonts.ready.then(() => ScrollTrigger.refresh());
