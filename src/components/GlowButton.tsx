import { useEffect, useRef, type ReactNode } from 'react';

interface CommonProps {
  children: ReactNode;
  className?: string;
  glowColors?: [string, string];
  ariaLabel?: string;
}

interface AnchorGlowButtonProps extends CommonProps {
  href: string;
  onClick?: () => void;
  target?: string;
  rel?: string;
  type?: never;
  disabled?: never;
}

interface NativeGlowButtonProps extends CommonProps {
  href?: undefined;
  type?: 'button' | 'submit' | 'reset';
  disabled?: boolean;
  onClick?: () => void;
}

export type GlowButtonProps = AnchorGlowButtonProps | NativeGlowButtonProps;

function buildGradient(angle: number, c1: string, c2: string): string {
  return (
    `conic-gradient(from ${angle.toFixed(1)}deg, ` +
    `rgba(255,255,255,0.95) 0deg, ${c1} 42deg, ${c2} 110deg, ` +
    `transparent 185deg, transparent 310deg, rgba(255,255,255,0.95) 360deg)`
  );
}

export function GlowButton(props: GlowButtonProps) {
  const { children, className = '', glowColors = ['#00e5ff', '#0a6cff'], ariaLabel } = props;
  const ref = useRef<HTMLAnchorElement & HTMLButtonElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const [c1, c2] = glowColors;
    el.style.setProperty('--glow-arcs', buildGradient(48, c1, c2));

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reducedMotion) return;

    let frameId = 0;
    let angle = 48;
    let last = performance.now();

    const tick = (now: number) => {
      const dt = (now - last) * 0.001;
      last = now;
      angle = (angle + dt * 68) % 360;
      el.style.setProperty('--glow-arcs', buildGradient(angle, c1, c2));
      frameId = requestAnimationFrame(tick);
    };

    frameId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frameId);
  }, [glowColors]);

  const inner = (
    <>
      <span className="glow-fx" data-layer="haze" aria-hidden="true">
        <span className="glow-ring" />
      </span>
      <span className="glow-fx" data-layer="bloom" aria-hidden="true">
        <span className="glow-ring" />
      </span>
      <span className="glow-fx" aria-hidden="true">
        <span className="glow-ring" />
      </span>
      <span className="glow-label">{children}</span>
    </>
  );

  if (typeof props.href === 'string') {
    return (
      <a
        ref={ref}
        href={props.href}
        target={props.target}
        rel={props.rel}
        aria-label={ariaLabel}
        onClick={props.onClick}
        className={`glow-btn font-label ${className}`}
      >
        {inner}
      </a>
    );
  }

  return (
    <button
      ref={ref}
      type={props.type ?? 'button'}
      disabled={props.disabled}
      aria-label={ariaLabel}
      onClick={props.onClick}
      className={`glow-btn font-label ${className}`}
    >
      {inner}
    </button>
  );
}

