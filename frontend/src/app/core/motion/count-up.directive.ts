import { Directive, ElementRef, Input, OnDestroy, OnInit, inject } from '@angular/core';
import gsap from 'gsap';
import { MotionService } from '../services/motion.service';

/**
 * Counts a number up from 0 the first time it scrolls into view.
 *
 * Usage: <span [appCountUp]="12000" countSuffix="+"></span>
 */
@Directive({
  selector: '[appCountUp]',
  standalone: true
})
export class CountUpDirective implements OnInit, OnDestroy {
  @Input({ required: true }) appCountUp = 0;
  @Input() countSuffix = '';
  @Input() countPrefix = '';
  @Input() countDecimals = 0;

  private el = inject(ElementRef<HTMLElement>);
  private motion = inject(MotionService);
  private observer?: IntersectionObserver;

  ngOnInit(): void {
    const node: HTMLElement = this.el.nativeElement;

    if (!this.motion.canAnimate()) {
      node.textContent = this.format(this.appCountUp);
      return;
    }

    node.textContent = this.format(0);
    const state = { v: 0 };

    this.observer = new IntersectionObserver((entries) => {
      if (!entries.some((e) => e.isIntersecting)) return;
      gsap.to(state, {
        v: this.appCountUp,
        duration: 2,
        ease: 'power2.out',
        onUpdate: () => (node.textContent = this.format(state.v))
      });
      this.observer?.disconnect();
    }, { threshold: 0.4 });
    this.observer.observe(node);
  }

  private format(v: number): string {
    const n = v.toLocaleString('en-US', {
      minimumFractionDigits: this.countDecimals,
      maximumFractionDigits: this.countDecimals
    });
    return `${this.countPrefix}${n}${this.countSuffix}`;
  }

  ngOnDestroy(): void {
    this.observer?.disconnect();
  }
}
