import { useEffect, useId, useRef } from 'react';
import './LiquidCursorReveal.css';

const INTERACTIVE_POINTER = '(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)';
const TRAIL_SIZE = [1, 0.78, 0.54, 0.32];

// Decorative background: the containing hero receives pointer events, while its
// text and buttons remain above this layer and keep their normal interactions.
export default function LiquidCursorReveal({ src, positionY = 0.2 }) {
  const id = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const rootRef = useRef(null);
  const imageRef = useRef(null);
  const revealRef = useRef(null);
  const filterRef = useRef(null);
  const shineRef = useRef(null);
  const blobsRef = useRef([]);

  useEffect(() => {
    const root = rootRef.current;
    const host = root.parentElement;
    const media = window.matchMedia(INTERACTIVE_POINTER);
    const photo = new Image();
    const points = TRAIL_SIZE.map(() => ({ x: 0, y: 0 }));
    const target = { x: 0, y: 0, opacity: 0 };
    let frame = 0;
    let lastTime = 0;
    let opacity = 0;
    let width = 0;
    let height = 0;
    let radius = 110;
    let heading = 0;
    let initialized = false;

    const draw = (time) => {
      const step = Math.min((time - (lastTime || time - 16.67)) / 16.67, 3);
      lastTime = time;
      opacity += (target.opacity - opacity) * (1 - Math.pow(0.86, step));
      let distance = 0;

      points.forEach((point, i) => {
        const leader = i === 0 ? target : points[i - 1];
        const ease = 1 - Math.pow(i === 0 ? 0.8 : 0.77, step);
        point.x += (leader.x - point.x) * ease;
        point.y += (leader.y - point.y) * ease;
        distance += Math.abs(leader.x - point.x) + Math.abs(leader.y - point.y);
      });

      const dx = target.x - points[0].x;
      const dy = target.y - points[0].y;
      const speed = Math.min(Math.hypot(dx, dy) / 85, 1);
      if (speed > 0.03) heading = Math.atan2(dy, dx) * 180 / Math.PI;

      points.forEach((point, i) => {
        const blob = blobsRef.current[i];
        const size = radius * TRAIL_SIZE[i] * (0.58 + opacity * 0.42);
        blob.setAttribute('cx', point.x);
        blob.setAttribute('cy', point.y);
        blob.setAttribute('rx', size * (1 + speed * 0.24));
        blob.setAttribute('ry', size * (0.9 - speed * 0.06));
        blob.setAttribute('transform', `rotate(${heading} ${point.x} ${point.y})`);
      });

      // Keep the expensive SVG filter close to the moving droplets.
      const padding = radius * 1.8;
      const minX = Math.min(...points.map((p) => p.x)) - padding;
      const minY = Math.min(...points.map((p) => p.y)) - padding;
      filterRef.current.setAttribute('x', minX);
      filterRef.current.setAttribute('y', minY);
      filterRef.current.setAttribute('width', Math.max(...points.map((p) => p.x)) - minX + padding);
      filterRef.current.setAttribute('height', Math.max(...points.map((p) => p.y)) - minY + padding);
      shineRef.current.setAttribute('cx', points[0].x - radius * 0.2);
      shineRef.current.setAttribute('cy', points[0].y - radius * 0.3);
      shineRef.current.setAttribute('r', radius * 1.5);
      revealRef.current.style.opacity = opacity;

      if (Math.abs(target.opacity - opacity) > 0.002 || (target.opacity && distance > 0.15)) {
        frame = window.requestAnimationFrame(draw);
      } else {
        frame = 0;
        lastTime = 0;
        if (!target.opacity) revealRef.current.style.opacity = '0';
      }
    };

    const animate = () => {
      if (!frame) frame = window.requestAnimationFrame(draw);
    };

    const leave = () => {
      target.opacity = 0;
      root.dataset.active = 'false';
      if (opacity > 0) animate();
    };

    const reset = () => {
      window.cancelAnimationFrame(frame);
      frame = 0;
      lastTime = 0;
      opacity = 0;
      initialized = false;
      target.opacity = 0;
      root.dataset.active = 'false';
      revealRef.current.style.opacity = '0';
    };

    const move = (event) => {
      if (!media.matches || event.pointerType !== 'mouse' || !photo.naturalWidth) return;
      const bounds = host.getBoundingClientRect();
      const x = event.clientX - bounds.left;
      const y = event.clientY - bounds.top;
      // Limit the reveal to the photograph, away from the headline and CTA.
      if (x < width * 0.44 || x > width || y < 0 || y > height) {
        leave();
        return;
      }
      target.x = x;
      target.y = y;
      if (!initialized || opacity < 0.005) {
        points.forEach((point) => { point.x = x; point.y = y; });
        initialized = true;
      }
      target.opacity = 1;
      root.dataset.active = 'true';
      animate();
    };

    const resize = () => {
      width = root.clientWidth;
      height = root.clientHeight;
      radius = Math.min(Math.max(width * 0.09, 85), 132);
      if (photo.naturalWidth && width && height) {
        // Match the base image's CSS background-size: cover / center 20%.
        const scale = Math.max(width / photo.naturalWidth, height / photo.naturalHeight);
        const imageWidth = photo.naturalWidth * scale;
        const imageHeight = photo.naturalHeight * scale;
        imageRef.current.setAttribute('x', (width - imageWidth) / 2);
        imageRef.current.setAttribute('y', (height - imageHeight) * positionY);
        imageRef.current.setAttribute('width', imageWidth);
        imageRef.current.setAttribute('height', imageHeight);
      }
      reset();
    };

    const visibility = () => { if (document.hidden) reset(); };
    const observer = new ResizeObserver(resize);
    observer.observe(root);
    photo.onload = resize;
    photo.src = src;
    resize();
    host.addEventListener('pointermove', move, { passive: true });
    host.addEventListener('pointerleave', leave);
    window.addEventListener('blur', reset);
    document.addEventListener('visibilitychange', visibility);
    media.addEventListener('change', reset);

    return () => {
      window.cancelAnimationFrame(frame);
      observer.disconnect();
      photo.onload = null;
      host.removeEventListener('pointermove', move);
      host.removeEventListener('pointerleave', leave);
      window.removeEventListener('blur', reset);
      document.removeEventListener('visibilitychange', visibility);
      media.removeEventListener('change', reset);
    };
  }, [src, positionY]);

  return (
    <div ref={rootRef} className="liquid-cursor-reveal" aria-hidden="true">
      <div
        className="liquid-cursor-reveal__base"
        style={{ backgroundImage: `url("${src}")`, backgroundPosition: `center ${positionY * 100}%` }}
      />
      <svg className="liquid-cursor-reveal__effect" width="100%" height="100%" focusable="false">
        <defs>
          <filter ref={filterRef} id={`liquid-filter-${id}`} filterUnits="userSpaceOnUse" colorInterpolationFilters="sRGB">
            <feGaussianBlur in="SourceGraphic" stdDeviation="12" result="soft" />
            <feColorMatrix in="soft" type="matrix" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 20 -8" result="merged" />
            <feTurbulence type="fractalNoise" baseFrequency="0.012 0.017" numOctaves="2" seed="8" result="noise" />
            <feDisplacementMap in="merged" in2="noise" scale="26" xChannelSelector="R" yChannelSelector="G" />
            <feGaussianBlur stdDeviation="0.8" />
          </filter>
          <mask id={`liquid-mask-${id}`} maskUnits="userSpaceOnUse" x="0" y="0" width="100%" height="100%" style={{ maskType: 'alpha' }}>
            <g filter={`url(#liquid-filter-${id})`}>
              {TRAIL_SIZE.map((_, index) => (
                <ellipse key={index} ref={(node) => { blobsRef.current[index] = node; }} cx="0" cy="0" rx="0" ry="0" fill="white" />
              ))}
            </g>
          </mask>
          <radialGradient ref={shineRef} id={`liquid-shine-${id}`} gradientUnits="userSpaceOnUse" cx="0" cy="0" r="1">
            <stop offset="0" stopColor="white" stopOpacity="0.2" />
            <stop offset="0.5" stopColor="white" stopOpacity="0" />
            <stop offset="0.82" stopColor="#76bfff" stopOpacity="0" />
            <stop offset="1" stopColor="white" stopOpacity="0.16" />
          </radialGradient>
        </defs>
        <g ref={revealRef} mask={`url(#liquid-mask-${id})`} style={{ opacity: 0 }}>
          <image ref={imageRef} className="liquid-cursor-reveal__photo" href={src} preserveAspectRatio="none" />
          <rect width="100%" height="100%" fill={`url(#liquid-shine-${id})`} />
        </g>
      </svg>
    </div>
  );
}
