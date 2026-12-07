import { Directive, ElementRef, Input, OnDestroy, OnInit, inject } from '@angular/core';
import gsap from 'gsap';
import { MotionService } from '../services/motion.service';

export type RevealVariant = 'up' | 'down' | 'left' | 'right' | 'zoom' | 'blur' | 'flip';

/**
 * Scroll-reveal directive: animates an element in the first time it enters
 * the viewport. Uses IntersectionObserver (cheap, no scroll-jacking) and
 * unobserves after the first reveal. Respects prefers-reduced-motion via
 * MotionService — falls back to an instant, fully-visible state.
 *
 * Usage:
 *   <div appReveal [revealDelay]="0.1">...</div>
 *   <div appReveal revealFrom="zoom">...</div>
 *   <div appReveal [revealStagger]="0.08">  (animates direct children one by one)
 */
@Directive({
  selector: '[appReveal]',
  standalone: true
})
export class RevealDirective implements OnInit, OnDestroy {
  @Input() revealDelay = 0;
  @Input() revealY = 32;
  @Input() revealFrom: RevealVariant = 'up';
  @Input() revealDuration = 0.9;
  /** When > 0, the element's direct children animate in sequence instead of the element itself. */
  @Input() revealStagger = 0;

  private el = inject(ElementRef<HTMLElement>);
  private motion = inject(MotionService);
  private observer?: IntersectionObserver;

  ngOnInit(): void {
    const node: HTMLElement = this.el.nativeElement;

    if (!this.motion.canAnimate()) {
      gsap.set(node, { opacity: 1, clearProps: 'transform' });
      return;
    }

    if (this.revealStagger > 0) {
      // Children are rendered later (inside @for), so wait for intersection.
      gsap.set(node, { opacity: 1 });
    } else {
      gsap.set(node, this.fromVars());
    }

    this.observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          this.play(node);
          this.observer?.unobserve(node);
        }
      },
      { threshold: 0.12, rootMargin: '0px 0px -40px 0px' }
    );
    this.observer.observe(node);
  }

  private play(node: HTMLElement): void {
    const to = {
      opacity: 1,
      x: 0,
      y: 0,
      scale: 1,
      rotateX: 0,
      filter: 'blur(0px)',
      duration: this.revealDuration,
      delay: this.revealDelay,
      ease: 'expo.out',
      clearProps: 'filter,transform'
    };

    if (this.revealStagger > 0) {
      const children = Array.from(node.children) as HTMLElement[];
      gsap.fromTo(children, this.fromVars(), { ...to, stagger: this.revealStagger });
      return;
    }

    gsap.to(node, to);
  }

  private fromVars(): gsap.TweenVars {
    const d = this.revealY;
    switch (this.revealFrom) {
      case 'down':
        return { opacity: 0, y: -d };
      case 'left':
        return { opacity: 0, x: -d * 1.5 };
      case 'right':
        return { opacity: 0, x: d * 1.5 };
      case 'zoom':
        return { opacity: 0, scale: 0.88, y: d / 2 };
      case 'blur':
        return { opacity: 0, y: d / 2, filter: 'blur(12px)' };
      case 'flip':
        return { opacity: 0, rotateX: -35, y: d, transformPerspective: 900, transformOrigin: '50% 0%' };
      default:
        return { opacity: 0, y: d };
    }
  }

  ngOnDestroy(): void {
    this.observer?.disconnect();
  }
}
