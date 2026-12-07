import { Directive, ElementRef, Input, NgZone, OnDestroy, OnInit, inject } from '@angular/core';
import gsap from 'gsap';
import { MotionService } from '../services/motion.service';

/**
 * 3D hover tilt with a moving glare highlight. Only active on devices with a
 * fine pointer (mouse/trackpad) so touch scrolling is never affected.
 * Exposes --glare-x / --glare-y CSS variables for a `.tilt-glare` overlay.
 *
 * Usage: <div appTilt [tiltMax]="10">...</div>
 */
@Directive({
  selector: '[appTilt]',
  standalone: true
})
export class TiltDirective implements OnInit, OnDestroy {
  @Input() tiltMax = 8;
  @Input() tiltScale = 1.02;

  private el = inject(ElementRef<HTMLElement>);
  private zone = inject(NgZone);
  private motion = inject(MotionService);
  private cleanup: Array<() => void> = [];

  ngOnInit(): void {
    if (!this.motion.canAnimate() || !window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;

    const node: HTMLElement = this.el.nativeElement;
    node.style.transformStyle = 'preserve-3d';

    const rotX = gsap.quickTo(node, 'rotationX', { duration: 0.5, ease: 'power3.out' });
    const rotY = gsap.quickTo(node, 'rotationY', { duration: 0.5, ease: 'power3.out' });

    const onMove = (e: PointerEvent) => {
      const r = node.getBoundingClientRect();
      const px = (e.clientX - r.left) / r.width;
      const py = (e.clientY - r.top) / r.height;
      rotY((px - 0.5) * this.tiltMax * 2);
      rotX(-(py - 0.5) * this.tiltMax * 2);
      node.style.setProperty('--glare-x', `${px * 100}%`);
      node.style.setProperty('--glare-y', `${py * 100}%`);
    };
    const onEnter = () => {
      gsap.to(node, { scale: this.tiltScale, transformPerspective: 900, duration: 0.4, ease: 'power3.out' });
      node.classList.add('is-tilting');
    };
    const onLeave = () => {
      rotX(0);
      rotY(0);
      gsap.to(node, { scale: 1, duration: 0.6, ease: 'elastic.out(1, 0.6)' });
      node.classList.remove('is-tilting');
    };

    this.zone.runOutsideAngular(() => {
      node.addEventListener('pointermove', onMove);
      node.addEventListener('pointerenter', onEnter);
      node.addEventListener('pointerleave', onLeave);
    });
    this.cleanup.push(() => {
      node.removeEventListener('pointermove', onMove);
      node.removeEventListener('pointerenter', onEnter);
      node.removeEventListener('pointerleave', onLeave);
    });
  }

  ngOnDestroy(): void {
    this.cleanup.forEach((fn) => fn());
  }
}
