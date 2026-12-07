import { CommonModule } from '@angular/common';
import { AfterViewInit, Component, ElementRef, NgZone, OnDestroy, ViewChild, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { TranslatePipe } from '../../../core/i18n/translate.pipe';
import { MotionService } from '../../../core/services/motion.service';

gsap.registerPlugin(ScrollTrigger);

@Component({
  selector: 'app-footer',
  standalone: true,
  imports: [CommonModule, RouterLink, TranslatePipe],
  templateUrl: './footer.component.html',
  styleUrl: './footer.component.scss'
})
export class FooterComponent implements AfterViewInit, OnDestroy {
  @ViewChild('footer') footer?: ElementRef<HTMLElement>;

  readonly year = new Date().getFullYear();
  readonly wordmark = 'SUPPLENA'.split('');
  readonly subscribed = signal(false);

  readonly socials = [
    { label: 'Instagram', href: 'https://instagram.com', icon: 'M12 7.3a4.7 4.7 0 1 0 0 9.4 4.7 4.7 0 0 0 0-9.4Zm0 7.7a3 3 0 1 1 0-6 3 3 0 0 1 0 6Zm6-7.9a1.1 1.1 0 1 1-2.2 0 1.1 1.1 0 0 1 2.2 0ZM21 8c-.1-1.6-.4-3-1.6-4.2C18.2 2.6 16.8 2.2 15.2 2.1 13.6 2 10.4 2 8.8 2.1 7.2 2.2 5.8 2.6 4.6 3.8 3.4 5 3 6.4 2.9 8 2.8 9.6 2.8 14.4 2.9 16c.1 1.6.4 3 1.7 4.2 1.2 1.2 2.6 1.6 4.2 1.7 1.6.1 6.4.1 8 0 1.6-.1 3-.4 4.2-1.7 1.2-1.2 1.6-2.6 1.7-4.2.1-1.6.1-6.4 0-8Z' },
    { label: 'Facebook', href: 'https://facebook.com', icon: 'M14 8V6.2c0-.8.2-1.2 1.4-1.2H17V2h-2.6C11.5 2 10.6 3.4 10.6 5.9V8H8.5v3h2.1v11H14V11h2.6L17 8h-3Z' },
    { label: 'TikTok', href: 'https://tiktok.com', icon: 'M16.6 5.8A4.3 4.3 0 0 1 15.5 3h-3.1v12.4a2.6 2.6 0 1 1-2.6-2.6c.3 0 .5 0 .8.1V9.7a5.7 5.7 0 1 0 4.9 5.7V9.1a7.3 7.3 0 0 0 4.3 1.4V7.4a4.3 4.3 0 0 1-3.2-1.6Z' },
    { label: 'YouTube', href: 'https://youtube.com', icon: 'M21.6 7.2a2.5 2.5 0 0 0-1.8-1.8C18.2 5 12 5 12 5s-6.2 0-7.8.4A2.5 2.5 0 0 0 2.4 7.2 26 26 0 0 0 2 12a26 26 0 0 0 .4 4.8 2.5 2.5 0 0 0 1.8 1.8C5.8 19 12 19 12 19s6.2 0 7.8-.4a2.5 2.5 0 0 0 1.8-1.8A26 26 0 0 0 22 12a26 26 0 0 0-.4-4.8ZM10 15V9l5.2 3L10 15Z' }
  ];

  private zone = inject(NgZone);
  private motion = inject(MotionService);
  private tween?: gsap.core.Tween;

  ngAfterViewInit(): void {
    const root = this.footer?.nativeElement;
    if (!root || !this.motion.canAnimate()) return;
    this.zone.runOutsideAngular(() => {
      this.tween = gsap.fromTo(
        root.querySelectorAll('.footer__letter'),
        { yPercent: 105, rotate: 8 },
        {
          yPercent: 0,
          rotate: 0,
          ease: 'none',
          stagger: 0.06,
          scrollTrigger: {
            trigger: root.querySelector('.footer__wordmark'),
            start: 'top bottom',
            end: 'bottom bottom',
            scrub: 0.8
          }
        }
      );
    });
  }

  ngOnDestroy(): void {
    this.tween?.scrollTrigger?.kill();
    this.tween?.kill();
  }
}
