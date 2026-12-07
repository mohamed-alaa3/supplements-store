import { CommonModule } from '@angular/common';
import { AfterViewInit, Component, ElementRef, HostListener, NgZone, ViewChild, inject, signal } from '@angular/core';
import { NavigationEnd, Router, RouterOutlet } from '@angular/router';
import { filter } from 'rxjs';
import gsap from 'gsap';

import { NavbarComponent } from './shared/components/navbar/navbar.component';
import { FooterComponent } from './shared/components/footer/footer.component';
import { ToastHostComponent } from './shared/components/toast-host/toast-host.component';
import { CartDrawerComponent } from './shared/components/cart-drawer/cart-drawer.component';

import { ThemeService } from './core/services/theme.service';
import { LanguageService } from './core/services/language.service';
import { MotionService } from './core/services/motion.service';
import { AuthService } from './core/services/auth.service';
import { CartService } from './core/services/cart.service';
import { WishlistService } from './core/services/wishlist.service';
import { SmoothScrollService } from './core/motion/smooth-scroll.service';

const INTRO_KEY = 'supp_intro_seen';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [CommonModule, RouterOutlet, NavbarComponent, FooterComponent, ToastHostComponent, CartDrawerComponent],
  templateUrl: './app.component.html',
  styleUrl: './app.component.scss'
})
export class AppComponent implements AfterViewInit {
  @ViewChild('outletHost') outletHost?: ElementRef<HTMLElement>;
  @ViewChild('progressBar') progressBar?: ElementRef<HTMLElement>;
  @ViewChild('ringProgress') ringProgress?: ElementRef<SVGCircleElement>;
  @ViewChild('cursorDot') cursorDot?: ElementRef<HTMLElement>;
  @ViewChild('cursorRing') cursorRing?: ElementRef<HTMLElement>;
  @ViewChild('intro') intro?: ElementRef<HTMLElement>;
  @ViewChild('introCount') introCount?: ElementRef<HTMLElement>;
  @ViewChild('introBar') introBar?: ElementRef<HTMLElement>;

  readonly showBackToTop = signal(false);
  readonly cursorLabel = signal('');
  readonly showIntro = signal(false);
  /** Admin/seller screens use their own shell (sidebar) instead of the store chrome. */
  readonly isDashboard = signal(/^\/(admin|seller)(\/|$)/.test(location.pathname));

  // Injected here (not just inside child components) so theme/language
  // side effects (html[data-theme]/html[dir]) apply before first paint.
  private theme = inject(ThemeService);
  private lang = inject(LanguageService);
  private motion = inject(MotionService);
  private auth = inject(AuthService);
  private cart = inject(CartService);
  private wishlist = inject(WishlistService);
  private smooth = inject(SmoothScrollService);
  private zone = inject(NgZone);

  /** Custom cursor only for real mice; touch and reduced-motion keep the system cursor. */
  readonly fancyCursor =
    this.motion.canAnimate() && window.matchMedia('(hover: hover) and (pointer: fine)').matches;

  constructor(private router: Router) {
    // A signed-in user's cart/wishlist should be live from the first paint,
    // not just after they open the drawer/page.
    if (this.auth.isAuthenticated()) {
      this.cart.refresh().subscribe();
      this.wishlist.refresh().subscribe();
    }

    this.showIntro.set(this.motion.canAnimate() && !sessionStorage.getItem(INTRO_KEY) && !this.isDashboard());

    this.router.events.pipe(filter((e) => e instanceof NavigationEnd)).subscribe((e) => {
      this.isDashboard.set(/^\/(admin|seller)(\/|$|\?)/.test((e as NavigationEnd).urlAfterRedirects));
      this.smooth.toTop();
      this.playPageTransition();
      this.smooth.refresh();
      // Lazy data (product grids, images) changes page height after load.
      setTimeout(() => this.smooth.refresh(), 900);
    });
  }

  ngAfterViewInit(): void {
    this.smooth.init();
    if (this.fancyCursor) this.setupCursor();
    if (this.showIntro()) this.playIntro();
  }

  @HostListener('window:scroll')
  onScroll(): void {
    const max = document.documentElement.scrollHeight - window.innerHeight;
    const progress = max > 0 ? window.scrollY / max : 0;
    this.progressBar?.nativeElement.style.setProperty('--progress', progress.toFixed(4));
    this.ringProgress?.nativeElement.style.setProperty('stroke-dashoffset', (1 - progress).toFixed(4));
    const show = window.scrollY > 600;
    if (show !== this.showBackToTop()) this.showBackToTop.set(show);
  }

  scrollToTop(): void {
    this.smooth.toTop(true);
  }

  private playIntro(): void {
    const el = this.intro?.nativeElement;
    if (!el) return;
    sessionStorage.setItem(INTRO_KEY, '1');
    const counter = { v: 0 };
    this.zone.runOutsideAngular(() => {
      const tl = gsap.timeline({
        onComplete: () => this.zone.run(() => this.showIntro.set(false))
      });
      tl.from(el.querySelectorAll('.intro__mark, .intro__word'), { yPercent: 120, opacity: 0, duration: 0.7, stagger: 0.08, ease: 'expo.out' })
        .to(counter, {
          v: 100,
          duration: 1,
          ease: 'power2.inOut',
          onUpdate: () => {
            if (this.introCount) this.introCount.nativeElement.textContent = String(Math.round(counter.v));
            if (this.introBar) this.introBar.nativeElement.style.transform = `scaleX(${counter.v / 100})`;
          }
        }, 0.1)
        .to(el.querySelectorAll('.intro__brand, .intro__count, .intro__bar'), { opacity: 0, y: -30, duration: 0.4, ease: 'power2.in' })
        .to(el, { clipPath: 'inset(0 0 100% 0)', duration: 0.9, ease: 'expo.inOut' }, '-=0.1');
    });
  }

  private setupCursor(): void {
    const dot = this.cursorDot?.nativeElement;
    const ring = this.cursorRing?.nativeElement;
    if (!dot || !ring) return;

    this.zone.runOutsideAngular(() => {
      const dx = gsap.quickTo(dot, 'x', { duration: 0.12, ease: 'power3.out' });
      const dy = gsap.quickTo(dot, 'y', { duration: 0.12, ease: 'power3.out' });
      const rx = gsap.quickTo(ring, 'x', { duration: 0.5, ease: 'power3.out' });
      const ry = gsap.quickTo(ring, 'y', { duration: 0.5, ease: 'power3.out' });
      let label = '';

      window.addEventListener('pointermove', (e) => {
        dx(e.clientX); dy(e.clientY); rx(e.clientX); ry(e.clientY);
        document.documentElement.classList.add('has-cursor');
      }, { passive: true });

      document.addEventListener('pointerover', (e) => {
        const target = e.target as HTMLElement | null;
        const labelled = target?.closest<HTMLElement>('[data-cursor]');
        const interactive = target?.closest('a, button, [role="button"], input, select, textarea, label');
        const next = labelled?.dataset['cursor'] ?? '';
        ring.classList.toggle('is-hover', !!interactive && !labelled);
        ring.classList.toggle('is-label', !!labelled);
        dot.classList.toggle('is-hidden', !!labelled);
        if (next !== label) {
          label = next;
          this.zone.run(() => this.cursorLabel.set(next));
        }
      });
      document.addEventListener('pointerdown', () => ring.classList.add('is-down'));
      document.addEventListener('pointerup', () => ring.classList.remove('is-down'));
      document.documentElement.addEventListener('pointerleave', () => document.documentElement.classList.remove('has-cursor'));
    });
  }

  private playPageTransition(): void {
    // Browsers with the View Transitions API animate routes via CSS
    // (styles.scss ::view-transition-*). This GSAP fallback covers the rest.
    const host = this.outletHost?.nativeElement;
    if (!host || !this.motion.canAnimate() || 'startViewTransition' in document) return;
    gsap.fromTo(
      host,
      { opacity: 0, y: 40, clipPath: 'inset(8% 0 0 0)' },
      { opacity: 1, y: 0, clipPath: 'inset(0% 0 0 0)', duration: 0.8, ease: 'expo.out', clearProps: 'clipPath,transform' }
    );
  }
}
