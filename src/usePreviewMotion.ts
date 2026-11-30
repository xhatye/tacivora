import {useEffect, useState, type RefObject} from 'react';

export function usePreviewMotion(target: RefObject<HTMLElement | null>, enabled: boolean) {
  const [inView, setInView] = useState(false);

  useEffect(() => {
    const element = target.current;
    if (!element || !('IntersectionObserver' in window)) return;

    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    let visible = false;
    const update = () => setInView(visible && !motion.matches && !document.hidden);
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      update();
    }, {threshold: .16});

    observer.observe(element);
    motion.addEventListener('change', update);
    document.addEventListener('visibilitychange', update);
    return () => {
      observer.disconnect();
      motion.removeEventListener('change', update);
      document.removeEventListener('visibilitychange', update);
    };
  }, [target]);

  return enabled && inView;
}
