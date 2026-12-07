import { Directive, ElementRef, NgZone, OnDestroy, OnInit, inject } from '@angular/core';

/**
 * Feeds the pointer position into --spot-x / --spot-y so the `.spotlight`
 * class (styles.scss) can paint a soft glow that follows the cursor.
 *
 * Usage: <article class="panel spotlight" appSpotlight>...</article>
 */
@Directive({
  selector: '[appSpotlight]',
  standalone: true
})
export class SpotlightDirective implements OnInit, OnDestroy {
  private el = inject(ElementRef<HTMLElement>);
  private zone = inject(NgZone);
  private onMove = (e: PointerEvent) => {
    const node: HTMLElement = this.el.nativeElement;
    const r = node.getBoundingClientRect();
    node.style.setProperty('--spot-x', `${e.clientX - r.left}px`);
    node.style.setProperty('--spot-y', `${e.clientY - r.top}px`);
  };

  ngOnInit(): void {
    this.zone.runOutsideAngular(() => this.el.nativeElement.addEventListener('pointermove', this.onMove));
  }

  ngOnDestroy(): void {
    this.el.nativeElement.removeEventListener('pointermove', this.onMove);
  }
}
