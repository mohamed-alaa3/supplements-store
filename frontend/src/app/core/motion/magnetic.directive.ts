import { Directive, ElementRef, Input, NgZone, OnDestroy, OnInit, inject } from '@angular/core';
import gsap from 'gsap';
import { MotionService } from '../services/motion.service';

/**
 * Magnetic hover: the element drifts toward the cursor while hovered and
 * springs back on leave. Mouse/trackpad only.
 *
 * Usage: <a class="btn" appMagnetic [magneticStrength]="0.35">...</a>
 */
@Directive({
  selector: '[appMagnetic]',
  standalone: true
})
export class MagneticDirective implements OnInit, OnDestroy {
  @Input() magneticStrength = 0.3;

  private el = inject(ElementRef<HTMLElement>);
  private zone = inject(NgZone);
  private motion = inject(MotionService);
  private cleanup?: () => void;

  ngOnInit(): void {
    if (!this.motion.canAnimate() || !window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;

    const node: HTMLElement = this.el.nativeElement;
    const toX = gsap.quickTo(node, 'x', { duration: 0.4, ease: 'power3.out' });
    const toY = gsap.quickTo(node, 'y', { duration: 0.4, ease: 'power3.out' });

    const onMove = (e: PointerEvent) => {
      const r = node.getBoundingClientRect();
      toX((e.clientX - (r.left + r.width / 2)) * this.magneticStrength);
      toY((e.clientY - (r.top + r.height / 2)) * this.magneticStrength);
    };
    const onLeave = () => {
      gsap.to(node, { x: 0, y: 0, duration: 0.7, ease: 'elastic.out(1, 0.4)' });
    };

    this.zone.runOutsideAngular(() => {
      node.addEventListener('pointermove', onMove);
      node.addEventListener('pointerleave', onLeave);
    });
    this.cleanup = () => {
      node.removeEventListener('pointermove', onMove);
      node.removeEventListener('pointerleave', onLeave);
    };
  }

  ngOnDestroy(): void {
    this.cleanup?.();
  }
}
