import { Directive, ElementRef, Input, NgZone, OnDestroy, OnInit, inject } from '@angular/core';
import { MotionService } from '../services/motion.service';

/**
 * Lightweight scroll parallax: shifts the element vertically relative to its
 * position in the viewport. Uses rAF-throttled scroll listener and only
 * writes a CSS variable (--parallax-y), so it composes with other transforms
 * applied through `translate:`.
 *
 * Usage: <img appParallax [parallaxSpeed]="0.15" />
 */
@Directive({
  selector: '[appParallax]',
  standalone: true
})
export class ParallaxDirective implements OnInit, OnDestroy {
  @Input() parallaxSpeed = 0.15;

  private el = inject(ElementRef<HTMLElement>);
  private zone = inject(NgZone);
  private motion = inject(MotionService);
  private ticking = false;
  private onScroll = () => {
    if (this.ticking) return;
    this.ticking = true;
    requestAnimationFrame(() => {
      this.update();
      this.ticking = false;
    });
  };

  ngOnInit(): void {
    if (!this.motion.canAnimate()) return;
    this.el.nativeElement.style.translate = '0 var(--parallax-y, 0px)';
    this.zone.runOutsideAngular(() => window.addEventListener('scroll', this.onScroll, { passive: true }));
    this.update();
  }

  private update(): void {
    const node: HTMLElement = this.el.nativeElement;
    const r = node.getBoundingClientRect();
    const center = r.top + r.height / 2 - window.innerHeight / 2;
    node.style.setProperty('--parallax-y', `${(-center * this.parallaxSpeed).toFixed(1)}px`);
  }

  ngOnDestroy(): void {
    window.removeEventListener('scroll', this.onScroll);
  }
}
