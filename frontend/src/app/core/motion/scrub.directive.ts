import { AfterViewInit, Directive, ElementRef, Input, NgZone, OnDestroy, inject } from '@angular/core';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { MotionService } from '../services/motion.service';

gsap.registerPlugin(ScrollTrigger);

/**
 * Ties a tween to scroll position (ScrollTrigger scrub). The element moves
 * from `scrubFrom` to `scrubTo` while it travels through the viewport.
 *
 * Usage: <img appScrub [scrubFrom]="{ yPercent: 20, scale: 1.2 }" [scrubTo]="{ yPercent: -10, scale: 1 }" />
 */
@Directive({
  selector: '[appScrub]',
  standalone: true
})
export class ScrubDirective implements AfterViewInit, OnDestroy {
  @Input() scrubFrom: gsap.TweenVars = {};
  @Input() scrubTo: gsap.TweenVars = {};
  @Input() scrubStart = 'top bottom';
  @Input() scrubEnd = 'bottom top';
  /** Optional ancestor used as the trigger instead of the element itself. */
  @Input() scrubTrigger?: HTMLElement;
  @Input() scrubSmooth: number | boolean = 0.6;

  private el = inject(ElementRef<HTMLElement>);
  private zone = inject(NgZone);
  private motion = inject(MotionService);
  private tween?: gsap.core.Tween;

  ngAfterViewInit(): void {
    if (!this.motion.canAnimate()) return;
    const node: HTMLElement = this.el.nativeElement;
    this.zone.runOutsideAngular(() => {
      this.tween = gsap.fromTo(node, { ...this.scrubFrom }, {
        ...this.scrubTo,
        ease: 'none',
        scrollTrigger: {
          trigger: this.scrubTrigger ?? node,
          start: this.scrubStart,
          end: this.scrubEnd,
          scrub: this.scrubSmooth
        }
      });
    });
  }

  ngOnDestroy(): void {
    this.tween?.scrollTrigger?.kill();
    this.tween?.kill();
  }
}
