import { Component, Input } from '@angular/core';
import { SplitTextDirective } from '../../../core/motion/split-text.directive';

/**
 * Animated header used at the top of inner pages: glowing eyebrow, masked
 * word-by-word title and an optional subtitle. Projected content renders on
 * the opposite side (actions, counters).
 */
@Component({
  selector: 'app-page-hero',
  standalone: true,
  imports: [SplitTextDirective],
  template: `
    <header class="page-head">
      <div class="page-head__glow" aria-hidden="true"></div>
      <div class="page-head__copy">
        @if (eyebrow) { <span class="eyebrow page-head__eyebrow">{{ eyebrow }}</span> }
        <h1 class="text-display page-head__title" [appSplitText]="title" splitTrigger="load"></h1>
        @if (subtitle) { <p class="page-head__subtitle">{{ subtitle }}</p> }
      </div>
      <div class="page-head__aside"><ng-content></ng-content></div>
    </header>
  `,
  styles: [`
    :host { display: block; }
    .page-head {
      position: relative;
      isolation: isolate;
      display: flex;
      align-items: flex-end;
      justify-content: space-between;
      gap: var(--space-md);
      flex-wrap: wrap;
      padding-block: var(--space-md) var(--space-md);
      margin-block-end: var(--space-md);
      border-block-end: 1px solid var(--color-border);
    }
    .page-head__glow {
      position: absolute;
      inset-block-start: -60%;
      inset-inline-start: -10%;
      width: 60%;
      height: 220%;
      background: radial-gradient(45% 45% at 30% 50%, color-mix(in srgb, var(--color-volt) 20%, transparent), transparent 70%);
      filter: blur(30px);
      z-index: -1;
      pointer-events: none;
    }
    .page-head__copy { display: flex; flex-direction: column; gap: 0.9rem; min-width: 0; }
    .page-head__eyebrow { animation: fade-up 0.6s var(--ease-expo) both; }
    .page-head__title { font-size: clamp(2.2rem, 1.2rem + 4vw, 5rem); overflow-wrap: anywhere; }
    .page-head__subtitle {
      max-width: 56ch;
      color: var(--color-on-surface-muted);
      font-size: var(--fs-body-lg);
      animation: fade-up 0.7s var(--ease-expo) 0.25s both;
    }
    .page-head__aside:empty { display: none; }
  `]
})
export class PageHeroComponent {
  @Input() title = '';
  @Input() eyebrow?: string;
  @Input() subtitle?: string;
}
