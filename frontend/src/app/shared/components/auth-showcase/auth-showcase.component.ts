import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { LanguageService } from '../../../core/services/language.service';
import { SplitTextDirective } from '../../../core/motion/split-text.directive';

/**
 * Brand panel shown beside the auth forms on wide screens: big headline,
 * a slowly orbiting stack of real product shots and a member testimonial.
 * Layout (side-by-side grid) is applied from styles.scss so the existing
 * auth page components keep their own form styling.
 */
@Component({
  selector: 'app-auth-showcase',
  standalone: true,
  imports: [RouterLink, SplitTextDirective],
  template: `
    <div class="showcase">
      <a routerLink="/" class="showcase__logo"><span>S</span>SUPPLENA</a>

      <div class="showcase__stage" aria-hidden="true">
        <span class="showcase__sun"></span>
        @for (img of images; track img; let i = $index) {
          <img class="showcase__item showcase__item--{{ i + 1 }}" [src]="'/assets/products/' + img + '.jpg'" alt="" />
        }
      </div>

      <div class="showcase__copy">
        <h2 class="showcase__title" [appSplitText]="lang.pick('انضم لأكتر من 25 ألف رياضي', 'Join 25,000+ athletes')" splitTrigger="load" [splitDelay]="0.2"></h2>
        <figure class="showcase__quote">
          <blockquote>{{ lang.pick('“أسرع توصيل جربته، والمنتجات أصلية ومختومة. بقيت بطلب كل حاجة من هنا.”', '“Fastest delivery I have tried and everything arrives sealed. I order all my stack from here now.”') }}</blockquote>
          <figcaption>
            <span class="showcase__avatar">AK</span>
            <span><strong>Ahmed K.</strong><small>{{ lang.pick('لاعب كمال أجسام', 'Bodybuilder') }} · ★★★★★</small></span>
          </figcaption>
        </figure>
      </div>
    </div>
  `,
  styles: [`
    :host { display: none; }
    @media (min-width: 1000px) { :host { display: block; align-self: stretch; } }
    .showcase {
      position: relative;
      isolation: isolate;
      height: 100%;
      min-height: 620px;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      padding: 2.2rem;
      border-radius: var(--radius-xl);
      background:
        radial-gradient(80% 60% at 70% 30%, color-mix(in srgb, var(--color-volt) 55%, transparent), transparent 70%),
        radial-gradient(60% 50% at 10% 90%, color-mix(in srgb, #7c4dff 45%, transparent), transparent 70%),
        #0b0b0d;
      color: #f5f5f4;
      overflow: hidden;
    }
    .showcase__logo {
      display: inline-flex;
      align-items: center;
      gap: 0.6rem;
      font-family: var(--font-display);
      font-weight: 800;
      letter-spacing: -0.03em;
    }
    .showcase__logo span {
      display: grid;
      place-items: center;
      width: 36px;
      height: 36px;
      border-radius: 11px;
      background: var(--gradient-blaze);
      color: #120400;
    }
    .showcase__stage { position: relative; flex: 1; min-height: 280px; }
    .showcase__sun {
      position: absolute;
      inset: 18% 22%;
      border-radius: 50%;
      background: var(--gradient-blaze);
      filter: blur(2px);
      opacity: 0.9;
      animation: glow-pulse 6s ease-in-out infinite;
    }
    .showcase__item {
      position: absolute;
      width: 34%;
      aspect-ratio: 1;
      padding: 4%;
      border-radius: 24px;
      background: #fff;
      object-fit: contain;
      box-shadow: 0 30px 60px -25px rgba(0, 0, 0, 0.8);
      animation: float-y 7s ease-in-out infinite;
    }
    .showcase__item--1 { inset-block-start: 12%; inset-inline-start: 33%; width: 38%; z-index: 3; }
    .showcase__item--2 { inset-block-start: 4%; inset-inline-start: 4%; rotate: -12deg; animation-delay: -2s; }
    .showcase__item--3 { inset-block-start: 30%; inset-inline-end: 2%; rotate: 10deg; animation-delay: -4s; z-index: 4; }
    .showcase__item--4 { inset-block-end: 0; inset-inline-start: 16%; rotate: 6deg; width: 28%; animation-delay: -1s; }
    .showcase__copy { display: flex; flex-direction: column; gap: 1.4rem; }
    .showcase__title {
      font-size: clamp(2rem, 1rem + 2.4vw, 3.4rem);
      line-height: 1;
      letter-spacing: -0.045em;
      max-width: 12ch;
    }
    :host-context(html[dir='rtl']) .showcase__title { line-height: 1.35; letter-spacing: 0; }
    .showcase__quote {
      margin: 0;
      padding: 1.2rem 1.3rem;
      border-radius: 22px;
      background: rgba(255, 255, 255, 0.08);
      border: 1px solid rgba(255, 255, 255, 0.12);
      backdrop-filter: blur(16px);
    }
    .showcase__quote blockquote { margin: 0 0 1rem; line-height: 1.6; color: rgba(255, 255, 255, 0.85); }
    .showcase__quote figcaption { display: flex; align-items: center; gap: 0.7rem; }
    .showcase__quote strong { display: block; font-size: 0.9rem; }
    .showcase__quote small { color: rgba(255, 255, 255, 0.6); }
    .showcase__avatar {
      display: grid;
      place-items: center;
      width: 40px;
      height: 40px;
      border-radius: 50%;
      background: linear-gradient(135deg, #5ee1ff, #7c4dff);
      font-weight: 800;
      font-size: 0.8rem;
    }
  `]
})
export class AuthShowcaseComponent {
  readonly lang = inject(LanguageService);
  readonly images = ['on-gold-standard-whey', 'myprotein-impact-whey', 'applied-creatine', 'xtend-bcaa'];
}
