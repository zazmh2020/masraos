'use client';

import { useEffect, useRef, type ReactNode } from 'react';

interface RevealProps {
  children: ReactNode;
  delay?: number;
  y?: number;
  className?: string;
}

/**
 * يُدخل محتواه بلطف عند ظهوره في النافذة (0.5s + إزاحة صغيرة).
 * المحتوى ظاهر أصلًا في HTML: يُخفى بعد تشغيل JavaScript فقط إن كان أسفل الشاشة،
 * ويظهر أيضًا إن تجاوزه المستخدم بتمرير سريع أو برابط داخلي — فلا يبقى قسم فارغ.
 */
export default function Reveal({ children, delay = 0, y = 20, className }: RevealProps) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    if (el.getBoundingClientRect().top < innerHeight) return;
    const clear = () => { el.style.opacity = ''; el.style.transform = ''; el.style.transition = ''; };
    el.style.opacity = '0';
    el.style.transform = `translateY(${y}px)`;
    const io = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      io.disconnect();
      el.style.transition = `opacity 0.5s var(--ease-out) ${delay}s, transform 0.5s var(--ease-out) ${delay}s`;
      el.style.opacity = '1';
      el.style.transform = 'none';
    }, { rootMargin: '1000000px 0px -50px 0px' });
    io.observe(el);
    return () => { io.disconnect(); clear(); };
  }, [delay, y]);
  return <div ref={ref} className={className}>{children}</div>;
}
