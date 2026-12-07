import { Directive, ElementRef, Input, NgZone, OnChanges, OnDestroy, inject } from '@angular/core';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { MotionService } from '../services/motion.service';

gsap.registerPlugin(ScrollTrigger);

/**
 * Renders a string as masked words that slide up into place when the element
 * scrolls into view. The text comes in through the input (not from the DOM)
 * so translations can swap it at any time without breaking Angular bindings.
 * Splits by word only, which keeps Arabic letter shaping intact.
 *
 * Usage: <h2 class="text-display" [appSplitText]="'home.title' | t" [splitDelay]="0.2"></h2>
 */
@Directive({
  selector: '[appSplitText]',
  standalone: true
})
export class SplitTextDirective implements OnChanges, OnDestroy {
  @Input('appSplitText') text = '';
  @Input() splitDelay = 0;
  @Input() splitStagger = 0.06;
  /** 'scroll' waits for the viewport; 'load' plays immediately (hero headlines). */
  @Input() splitTrigger: 'scroll' | 'load' = 'scroll';

  private el = inject(ElementRef<HTMLElement>);
  private zone = inject(NgZone);
  private motion = inject(MotionService);
  private tween?: gsap.core.Tween;

  ngOnChanges(): void {
    const node: HTMLElement = this.el.nativeElement;
    this.tween?.scrollTrigger?.kill();
    this.tween?.kill();

    node.setAttribute('aria-label', this.text ?? '');
    node.replaceChildren(
      ...(this.text ?? '')
        .split(/(\s+)/)
        .filter((part) => part.length)
        .map((part) => {
          if (/^\s+$/.test(part)) return document.createTextNode(' ');
          const outer = document.createElement('span');
          outer.className = 'split-word';
          outer.setAttribute('aria-hidden', 'true');
          const inner = document.createElement('span');
          inner.className = 'split-word__inner';
          inner.textContent = part;
          outer.appendChild(inner);
          return outer;
        })
    );

    if (!this.motion.canAnimate()) return;

    const words = node.querySelectorAll('.split-word__inner');
    this.zone.runOutsideAngular(() => {
      this.tween = gsap.fromTo(
        words,
        { yPercent: 115, rotate: 4 },
        {
          yPercent: 0,
          rotate: 0,
          duration: 1.1,
          ease: 'expo.out',
          stagger: this.splitStagger,
          delay: this.splitDelay,
          scrollTrigger: this.splitTrigger === 'scroll' ? { trigger: node, start: 'top 88%', once: true } : undefined
        }
      );
    });
  }

  ngOnDestroy(): void {
    this.tween?.scrollTrigger?.kill();
    this.tween?.kill();
  }
}
