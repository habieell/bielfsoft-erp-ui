'use client';

import { useEffect, useRef } from 'react';
import gsap from 'gsap';

type Opts = {
  y?: number;
  duration?: number;
  delay?: number;
  once?: boolean;
  threshold?: number;
};

/**
 * Reveal on scroll dengan IntersectionObserver + GSAP.
 * Ringan, tanpa ScrollTrigger plugin.
 */
export function useGsapReveal<T extends HTMLElement>({
  y = 12,
  duration = 0.35,
  delay = 0,
  once = true,
  threshold = 0.15,
}: Opts = {}) {
  const ref = useRef<T | null>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    // respect reduced motion
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (reduce) return;

    gsap.set(el, { opacity: 0, y });

    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (e.isIntersecting) {
            gsap.to(el, {
              opacity: 1,
              y: 0,
              duration,
              delay,
              ease: 'power2.out',
            });
            if (once) io.unobserve(el);
          }
        });
      },
      { threshold }
    );

    io.observe(el);
    return () => io.disconnect();
  }, [y, duration, delay, once, threshold]);

  return ref;
}
