import { useEffect } from 'react';
import { DiscLetter } from '../types/disc';

export const DISC_PALETTE_LIGHT: Record<DiscLetter, string> = {
  D: '#dc2626',
  I: '#d97706',
  S: '#059669',
  C: '#2563eb',
};

export const DISC_PALETTE_DARK: Record<DiscLetter, string> = {
  D: '#f87171',
  I: '#fbbf24',
  S: '#34d399',
  C: '#60a5fa',
};

export function getDiscColor(letter: DiscLetter, theme: 'light' | 'dark' = 'light'): string {
  return theme === 'dark' ? DISC_PALETTE_DARK[letter] : DISC_PALETTE_LIGHT[letter];
}

/**
 * Triggers a celebratory particle burst on the #fx canvas.
 */
export function burst(color: string = '#3b49df', origin?: { x?: number; y?: number }) {
  if (typeof window === 'undefined') return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  window.dispatchEvent(
    new CustomEvent('disc-fx-burst', {
      detail: { color, x: origin?.x, y: origin?.y },
    })
  );
}

/**
 * Activates fluid, choreographed entrance animations (.rv -> .rv.on) with
 * automatic staggering for above-the-fold hero elements and scroll-revealed
 * card groups, plus smooth 3D pointer tilt (.tilt) once settled.
 */
export function useVisualEffects(deps: unknown[]) {
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const rvNodes = Array.from(document.querySelectorAll<HTMLElement>('.rv'));
    const timers: number[] = [];
    let raf1: number | null = null;
    let raf2: number | null = null;

    const revealNode = (el: HTMLElement, fallbackDelayMs: number) => {
      if (el.classList.contains('on')) return;
      const explicitDelay = el.dataset.rvDelay;
      const delayMs =
        explicitDelay !== undefined && explicitDelay !== ''
          ? Math.max(0, Number(explicitDelay) || 0)
          : fallbackDelayMs;

      el.style.setProperty('--rv-delay', `${delayMs}ms`);
      el.classList.add('on');

      const settleTimer = window.setTimeout(() => {
        el.classList.add('rv-settled');
      }, delayMs + 780);
      timers.push(settleTimer);
    };

    let observer: IntersectionObserver | null = null;

    if (reducedMotion || typeof IntersectionObserver === 'undefined') {
      rvNodes.forEach((el) => {
        el.style.setProperty('--rv-delay', '0ms');
        el.classList.add('on', 'rv-settled');
      });
    } else {
      const aboveFold: HTMLElement[] = [];
      const belowFold: HTMLElement[] = [];

      rvNodes.forEach((el) => {
        if (el.classList.contains('on')) return;
        const rect = el.getBoundingClientRect();
        if (rect.top < window.innerHeight * 0.94) {
          aboveFold.push(el);
        } else {
          belowFold.push(el);
        }
      });

      // Choreograph initial hero / above-the-fold cards smoothly on next paint frame
      if (aboveFold.length > 0) {
        raf1 = window.requestAnimationFrame(() => {
          raf2 = window.requestAnimationFrame(() => {
            aboveFold.forEach((el, idx) => {
              revealNode(el, Math.min(idx * 90, 320));
            });
          });
        });
      }

      // Observe below-the-fold sections & stagger elements entering in the same frame
      if (belowFold.length > 0) {
        observer = new IntersectionObserver(
          (entries) => {
            const visibleEntries = entries
              .filter((entry) => entry.isIntersecting)
              .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);

            visibleEntries.forEach((entry, batchIdx) => {
              const target = entry.target as HTMLElement;
              revealNode(target, Math.min(batchIdx * 80, 320));
              observer?.unobserve(target);
            });
          },
          { threshold: 0.08, rootMargin: '0px 0px -32px 0px' }
        );

        belowFold.forEach((el) => observer?.observe(el));
      }

      // Safety net so any element near the viewport is guaranteed visible
      const safetyTimer = window.setTimeout(() => {
        rvNodes.forEach((el) => {
          if (el.classList.contains('on')) return;
          const rect = el.getBoundingClientRect();
          if (rect.top < window.innerHeight * 1.05) {
            revealNode(el, 0);
          }
        });
      }, 950);
      timers.push(safetyTimer);
    }

    // Subtle 3D tilt on desktop pointers (activates cleanly after entrance settles)
    const isCoarsePointer = window.matchMedia('(pointer: coarse)').matches;
    const tiltCleanups: Array<() => void> = [];

    if (!reducedMotion && !isCoarsePointer) {
      const tiltNodes = Array.from(document.querySelectorAll<HTMLElement>('.tilt'));
      tiltNodes.forEach((el) => {
        const handleMove = (e: MouseEvent) => {
          if (el.classList.contains('rv') && !el.classList.contains('rv-settled')) return;
          const rect = el.getBoundingClientRect();
          if (!rect.width || !rect.height) return;
          const x = (e.clientX - rect.left) / rect.width - 0.5;
          const y = (e.clientY - rect.top) / rect.height - 0.5;
          const rotY = x * 6;
          const rotX = -y * 6;
          el.style.transform = `perspective(900px) rotateX(${rotX.toFixed(2)}deg) rotateY(${rotY.toFixed(2)}deg) translateY(-2px)`;
        };
        const handleLeave = () => {
          el.style.transform = '';
        };
        el.addEventListener('mousemove', handleMove);
        el.addEventListener('mouseleave', handleLeave);
        tiltCleanups.push(() => {
          el.removeEventListener('mousemove', handleMove);
          el.removeEventListener('mouseleave', handleLeave);
          el.style.transform = '';
        });
      });
    }

    return () => {
      if (raf1 !== null) window.cancelAnimationFrame(raf1);
      if (raf2 !== null) window.cancelAnimationFrame(raf2);
      timers.forEach((t) => window.clearTimeout(t));
      observer?.disconnect();
      tiltCleanups.forEach((fn) => fn());
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
}
