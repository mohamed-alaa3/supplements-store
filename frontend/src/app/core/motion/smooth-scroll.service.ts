import { Injectable, NgZone, inject } from '@angular/core';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import { MotionService } from '../services/motion.service';

gsap.registerPlugin(ScrollTrigger);

/**
 * Owns the single Lenis instance (inertia smooth scrolling) and keeps GSAP
 * ScrollTrigger in sync with it. Native scrolling is kept on touch devices
 * and for users who prefer reduced motion.
 */
@Injectable({ providedIn: 'root' })
export class SmoothScrollService {
  private zone = inject(NgZone);
  private motion = inject(MotionService);
  private lenis?: Lenis;

  init(): void {
    if (this.lenis || !this.motion.canAnimate()) return;

    this.zone.runOutsideAngular(() => {
      this.lenis = new Lenis({
        duration: 1.15,
        easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
        allowNestedScroll: true,
        autoRaf: false
      });
      this.lenis.on('scroll', ScrollTrigger.update);
      gsap.ticker.add((time) => this.lenis?.raf(time * 1000));
      gsap.ticker.lagSmoothing(0);
    });
  }

  /** Jump (or glide) to the top — used on route changes and back-to-top. */
  toTop(smooth = false): void {
    if (this.lenis) {
      this.lenis.scrollTo(0, { immediate: !smooth, force: true });
    } else {
      window.scrollTo({ top: 0, behavior: smooth && this.motion.canAnimate() ? 'smooth' : 'auto' });
    }
  }

  scrollTo(target: HTMLElement | number, offset = 0): void {
    if (this.lenis) {
      this.lenis.scrollTo(target, { offset });
    } else if (typeof target === 'number') {
      window.scrollTo({ top: target + offset, behavior: 'smooth' });
    } else {
      target.scrollIntoView({ behavior: 'smooth' });
    }
  }

  /** Re-measure all ScrollTriggers after the DOM settles (new route, lazy data). */
  refresh(): void {
    requestAnimationFrame(() => ScrollTrigger.refresh());
  }
}
