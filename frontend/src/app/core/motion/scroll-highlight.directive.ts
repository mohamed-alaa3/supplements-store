import { Directive, ElementRef, Input, NgZone, OnChanges, OnDestroy, inject } from '@angular/core';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { MotionService } from '../services/motion.service';

gsap.registerPlugin(ScrollTrigger);

/**
 * "Reading" effect: a paragraph starts dim and each word lights up as the
 * user scrolls through it (scrubbed, reversible).
 *
 * Usage: <p class="manifesto" [appScrollHighlight]="'home.manifesto' | t"></p>
 */
@Directive({
  selector: '[appScrollHighlight]',
  standalone: true
})
export class ScrollHighlightDirective implements OnChanges, OnDestroy {
  @Input('appScrollHighlight') text = '';

  private el = inject(ElementRef<HTMLElement>);
  private zone = inject(NgZone);
  private motion = inject(MotionService);
  private tween?: gsap.core.Tween;

  ngOnChanges(): void {
    const node: HTMLElement = this.el.nativeElement;
    this.tween?.scrollTrigger?.kill();
    this.tween?.kill();

    node.setAttribute('aria-label', this.text ?? '');
    const words = (this.text ?? '').split(/\s+/).filter(Boolean);
    node.replaceChildren(
      ...words.flatMap((word, i) => {
        const span = document.createElement('span');
        span.className = 'hl-word';
        span.setAttribute('aria-hidden', 'true');
        span.textContent = word;
        return i < words.length - 1 ? [span, document.createTextNode(' ')] : [span];
      })
    );

    if (!this.motion.canAnimate()) return;
    this.zone.runOutsideAngular(() => {
      this.tween = gsap.fromTo(
        node.querySelectorAll('.hl-word'),
        { opacity: 0.14 },
        {
          opacity: 1,
          ease: 'none',
          stagger: 0.1,
          scrollTrigger: { trigger: node, start: 'top 80%', end: 'bottom 45%', scrub: 0.5 }
        }
      );
    });
  }

  ngOnDestroy(): void {
    this.tween?.scrollTrigger?.kill();
    this.tween?.kill();
  }
}
