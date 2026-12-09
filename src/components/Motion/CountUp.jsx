import { useEffect, useRef, useState } from "react";

/**
 * Hiệu ứng đếm số mượt mà (Count-Up) khi phần tử lướt vào khung nhìn.
 * - Định dạng dấu phẩy thập phân chuẩn tiếng Việt (vd: 30,2 ha; 2,7 km).
 * - Tôn trọng prefers-reduced-motion và hiển thị giá trị cuối ở SSR.
 */
export default function CountUp({
  end,
  decimals = 0,
  prefix = "",
  suffix = "",
  duration = 1200,
  className = "",
}) {
  const ref = useRef(null);
  const [display, setDisplay] = useState(end);
  const startedRef = useRef(false);

  useEffect(() => {
    const el = ref.current;
    if (!el || startedRef.current) return undefined;

    if (
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ||
      typeof IntersectionObserver === "undefined"
    ) {
      return undefined;
    }

    let rafId = 0;

    const runAnimation = () => {
      if (startedRef.current) return;
      startedRef.current = true;
      const startTime = performance.now();

      const tick = (now) => {
        const progress = Math.min(1, (now - startTime) / duration);
        // easeOutCubic
        const eased = 1 - Math.pow(1 - progress, 3);
        const current = end * eased;
        setDisplay(current);
        if (progress < 1) {
          rafId = requestAnimationFrame(tick);
        } else {
          setDisplay(end);
        }
      };

      setDisplay(0);
      rafId = requestAnimationFrame(tick);
    };

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          observer.disconnect();
          runAnimation();
        }
      },
      { threshold: 0.2 },
    );

    observer.observe(el);

    return () => {
      observer.disconnect();
      cancelAnimationFrame(rafId);
    };
  }, [end, duration]);

  const formatted =
    decimals > 0
      ? Number(display).toFixed(decimals).replace(".", ",")
      : Math.round(Number(display)).toLocaleString("vi-VN");

  return (
    <span ref={ref} className={className}>
      {prefix}
      {formatted}
      {suffix}
    </span>
  );
}
