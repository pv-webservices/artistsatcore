/**
 * Home hero. Rotates full-width film stills. When a text-free showreel is set (SITE.showreel.background), slide 1 is
 * that reel, autoplaying muted (YouTube IFrame API); when it ends the stills take over, then the reel plays again.
 * The reel's own HD frame sits underneath as a poster until the video is really playing,
 * so the hero is never blank and reduced-motion / data-saver visitors still get a sharp image.
 */
import { qs, qsa, reduceMotion } from './core.js';

const SLIDE_MS = 6500;
const VIDEO_START_TIMEOUT = 9000; // if the reel hasn't started by then, treat slide 1 like a still
const VIDEO_FALLBACK_MS = 60000;

let apiPromise = null;
function loadYouTubeApi() {
  if (window.YT?.Player) return Promise.resolve(window.YT);
  if (apiPromise) return apiPromise;
  apiPromise = new Promise((resolve, reject) => {
    const prev = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => { prev?.(); resolve(window.YT); };
    const s = document.createElement('script');
    s.src = 'https://www.youtube.com/iframe_api';
    s.async = true;
    s.onerror = reject;
    document.head.append(s);
  });
  return apiPromise;
}

const saveData = () => !!navigator.connection?.saveData;

export function initHero() {
  const hero = qs('[data-hero]');
  if (!hero) return;
  const slides = qsa('.hero__slide', hero);
  const dots = qsa('[data-hero-dot]', hero);
  const now = qs('[data-hero-now]', hero);
  const titleEl = qs('[data-hero-title]', hero);
  const metaEl = qs('[data-hero-meta]', hero);
  const videoSlide = qs('[data-hero-video]', hero);
  const mount = qs('[data-hero-yt]', hero);

  let index = 0;
  let timer = null;
  let inView = true;
  let player = null;
  let videoOk = false; // the reel is actually playing frames

  hero.style.setProperty('--slide', `${SLIDE_MS / 1000}s`);

  const setDotDuration = (i, seconds) => dots[i]?.style.setProperty('--dur', `${seconds}s`);
  const restartDot = (d) => { d.classList.remove('is-active'); void d.offsetWidth; d.classList.add('is-active'); };

  const updateCaption = (d) => {
    now.classList.add('is-swapping');
    setTimeout(() => {
      titleEl.textContent = d.dataset.title;
      metaEl.textContent = d.dataset.meta;
      now.dataset.video = d.dataset.id;
      now.dataset.caption = d.dataset.caption;
      if (d.dataset.start) now.dataset.start = d.dataset.start;
      else delete now.dataset.start;
      now.setAttribute('aria-label', `Play ${d.dataset.title}`);
      now.classList.remove('is-swapping');
    }, 300);
  };

  const stop = () => { clearTimeout(timer); timer = null; };

  const schedule = () => {
    stop();
    if (reduceMotion() || !inView || document.hidden || slides.length < 2) return;
    // The reel advances itself when it ends; this is only a safety net.
    const ms = index === 0 && videoSlide ? (videoOk ? VIDEO_FALLBACK_MS * 3 : VIDEO_START_TIMEOUT + SLIDE_MS) : SLIDE_MS;
    timer = setTimeout(() => show((index + 1) % slides.length), ms);
  };

  function show(next) {
    if (next !== index) {
      slides[index].classList.remove('is-active');
      slides[next].classList.add('is-active');
      dots.forEach((d, i) => {
        d.classList.toggle('is-active', i === next);
        d.classList.toggle('is-done', i < next);
        d.setAttribute('aria-selected', String(i === next));
      });
      updateCaption(dots[next]);
      index = next;
    }
    restartDot(dots[index]);
    if (player && videoOk) {
      try {
        if (index === 0) { player.seekTo(0, true); player.playVideo(); } else player.pauseVideo();
      } catch { /* player not ready */ }
    }
    schedule();
  }

  dots.forEach((d, i) => d.addEventListener('click', () => show(i)));

  function startVideo() {
    if (!videoSlide || !mount || reduceMotion() || saveData()) return;
    loadYouTubeApi().then((YT) => {
      player = new YT.Player(mount, {
        host: 'https://www.youtube-nocookie.com',
        videoId: videoSlide.dataset.heroVideo,
        playerVars: {
          autoplay: 1, mute: 1, controls: 0, playsinline: 1, rel: 0, modestbranding: 1,
          disablekb: 1, fs: 0, iv_load_policy: 3, cc_load_policy: 0, enablejsapi: 1, origin: location.origin,
        },
        events: {
          onReady: (e) => {
            e.target.mute();
            if (index === 0 && inView) e.target.playVideo();
            const iframe = e.target.getIframe();
            iframe.setAttribute('tabindex', '-1');
            iframe.setAttribute('aria-hidden', 'true');
            iframe.title = 'Showreel (muted background video)';
          },
          onStateChange: (e) => {
            if (e.data === YT.PlayerState.PLAYING) {
              if (!videoOk) {
                videoOk = true;
                const dur = e.target.getDuration();
                if (dur > 0) setDotDuration(0, Math.max(1, dur - e.target.getCurrentTime()));
                if (index === 0) restartDot(dots[0]);
                schedule();
              }
              videoSlide.classList.add('is-playing');
            }
            if (e.data === YT.PlayerState.ENDED && index === 0) show(1 % slides.length);
          },
          onError: () => { videoOk = false; videoSlide.classList.remove('is-playing'); },
        },
      });
    }).catch(() => { /* API blocked: the poster stays up and the slides rotate as stills */ });
  }

  new IntersectionObserver(([en]) => {
    inView = en.isIntersecting;
    hero.classList.toggle('is-paused', !inView);
    if (player && videoOk && index === 0) {
      try { inView ? player.playVideo() : player.pauseVideo(); } catch { /* ignore */ }
    }
    if (inView) schedule(); else stop();
  }).observe(hero);
  document.addEventListener('visibilitychange', () => (document.hidden ? stop() : schedule()));

  if (videoSlide) setDotDuration(0, (VIDEO_START_TIMEOUT + SLIDE_MS) / 1000);
  schedule();
  // Start the reel straight away: the poster covers the wait.
  startVideo();
}
