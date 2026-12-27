import { useEffect } from 'react';
import { useLocation, useNavigationType } from 'react-router-dom';

const TAKEOVER_EVENTS = ['wheel', 'touchstart', 'pointerdown', 'keydown'];
const GIVE_UP_MS = 15_000;

// Opens links such as /dashboard#map at that section, and other links at the top.
const ScrollManager = () => {
  const { pathname, hash } = useLocation();
  const navigationType = useNavigationType();

  useEffect(() => {
    if (!hash) {
      // Leave Back and Forward to the browser, which remembers the reader's place.
      if (navigationType !== 'POP') window.scrollTo(0, 0);
      return undefined;
    }

    // Sections above grow as their data arrives, so stay lined up until the reader takes over.
    const align = () => document.getElementById(hash.slice(1))?.scrollIntoView();
    align();
    const observer = new ResizeObserver(align);
    observer.observe(document.body);
    const stop = () => observer.disconnect();
    const timer = setTimeout(stop, GIVE_UP_MS);
    TAKEOVER_EVENTS.forEach((name) => window.addEventListener(name, stop, { passive: true }));

    return () => {
      stop();
      clearTimeout(timer);
      TAKEOVER_EVENTS.forEach((name) => window.removeEventListener(name, stop));
    };
  }, [pathname, hash, navigationType]);

  return null;
};

export default ScrollManager;
