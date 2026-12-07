import gsap from 'gsap';

/**
 * Clones an image and flies it along an arc into the navbar cart icon,
 * then bumps the icon. Purely visual; safe to call when either element is
 * missing (it just does nothing).
 */
export function flyToCart(source: HTMLElement | null | undefined): void {
  const target = document.querySelector<HTMLElement>('.navbar__cart');
  if (!source || !target) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  const from = source.getBoundingClientRect();
  const to = target.getBoundingClientRect();
  if (!from.width || !to.width) return;

  const size = Math.min(from.width, from.height, 220);
  const ghost = source.cloneNode(true) as HTMLElement;
  Object.assign(ghost.style, {
    position: 'fixed',
    left: `${from.left + from.width / 2 - size / 2}px`,
    top: `${from.top + from.height / 2 - size / 2}px`,
    width: `${size}px`,
    height: `${size}px`,
    objectFit: 'contain',
    margin: '0',
    zIndex: '2000',
    pointerEvents: 'none',
    borderRadius: '24px',
    background: '#fff',
    boxShadow: '0 20px 50px -15px rgba(0,0,0,.45)'
  });
  document.body.appendChild(ghost);

  const dx = to.left + to.width / 2 - (from.left + from.width / 2);
  const dy = to.top + to.height / 2 - (from.top + from.height / 2);

  const tl = gsap.timeline({ onComplete: () => ghost.remove() });
  tl.to(ghost, { scale: 1.08, duration: 0.18, ease: 'power2.out' })
    .to(ghost, { x: dx, duration: 0.85, ease: 'power1.inOut' }, '>')
    .to(ghost, { y: dy, duration: 0.85, ease: 'back.in(1.6)' }, '<')
    .to(ghost, { scale: 0.08, rotate: 25, opacity: 0.6, borderRadius: '50%', duration: 0.85, ease: 'power2.in' }, '<')
    .fromTo(target, { scale: 1 }, { scale: 1.35, duration: 0.18, yoyo: true, repeat: 1, ease: 'power2.out' }, '-=0.05');
}
