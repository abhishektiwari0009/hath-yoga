import { useEffect, useRef, useState } from 'react';

export default function Reveal({
  as: Tag = 'div',
  className = '',
  delay = 0,
  children,
  ...rest
}) {
  const ref = useRef(null);
  const [visible, setVisible] = useState(() => {
    if (typeof window === 'undefined') return true;
    return (
      window.matchMedia('(prefers-reduced-motion: reduce)').matches ||
      !('IntersectionObserver' in window)
    );
  });

  useEffect(() => {
    if (visible || !ref.current) return undefined;
    const node = ref.current;
    const obs = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisible(true);
          obs.unobserve(node);
        }
      },
      { threshold: 0.08, rootMargin: '0px 0px -20px 0px' }
    );
    obs.observe(node);
    return () => obs.disconnect();
  }, [visible]);

  return (
    <Tag
      ref={ref}
      data-reveal=""
      className={`${className}${visible ? ' is-in' : ''}`.trim()}
      style={delay ? { transitionDelay: `${delay}ms`, ...rest.style } : rest.style}
      {...rest}
    >
      {children}
    </Tag>
  );
}
