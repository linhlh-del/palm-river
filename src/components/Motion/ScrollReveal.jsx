import { useEffect, useRef } from "react";
import "./ScrollReveal.css";

/**
 * Hiệu ứng ẩn/hiện mượt (GPU-composited opacity + transform) khi người dùng cuộn tới.
 * - An toàn cho SSR/prerender & SEO: mặc định hiển thị, chỉ gắn class ẩn bằng DOM khi phần tử
 *   đang nằm dưới viewport trên client.
 * - Tôn trọng prefers-reduced-motion: reduce.
 */
export default function ScrollReveal({
  children,
  className = "",
  delay = 0,
  as = "div",
  ...rest
}) {
  const ref = useRef(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;

    if (
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ||
      typeof IntersectionObserver === "undefined"
    ) {
      return undefined;
    }

    const rect = el.getBoundingClientRect();
    if (rect.top < window.innerHeight * 0.96) {
      return undefined;
    }

    el.classList.add("pr-reveal--hidden");

    const reveal = () => {
      el.classList.remove("pr-reveal--hidden");
      el.classList.add("pr-reveal--visible");
    };

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          reveal();
          observer.disconnect();
        }
      },
      { threshold: 0.05, rootMargin: "0px 0px -30px 0px" },
    );

    observer.observe(el);

    const onScrollCheck = () => {
      if (el.getBoundingClientRect().top < window.innerHeight * 1.05) {
        reveal();
        observer.disconnect();
        window.removeEventListener("scroll", onScrollCheck);
      }
    };
    window.addEventListener("scroll", onScrollCheck, { passive: true });

    return () => {
      observer.disconnect();
      window.removeEventListener("scroll", onScrollCheck);
    };
  }, []);

  const TagName = as;
  const cls = ["pr-reveal", className].filter(Boolean).join(" ");

  return (
    <TagName
      ref={ref}
      className={cls}
      style={delay ? { transitionDelay: `${delay}ms` } : undefined}
      {...rest}
    >
      {children}
    </TagName>
  );
}
