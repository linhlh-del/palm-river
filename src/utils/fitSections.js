/**
 * Chỉ đồng bộ biến CSS `--header-h` và `--bar-h` (thanh đáy Mobile/Tablet < 1024px)
 * để Hero, Mặt bằng tổng thể và scroll-margin-top luôn khớp chiều cao thực tế;
 * không ép chiều cao hay zoom các section khác.
 */
export function initViewportSections() {
  if (typeof window === "undefined") return () => {};

  const syncBars = () => {
    const header = document.querySelector("header");
    const headerH = header ? Math.round(header.getBoundingClientRect().height) : 80;
    document.documentElement.style.setProperty("--header-h", `${headerH || 80}px`);

    const bottomNav = document.querySelector('nav[aria-label="Lối tắt nhanh"]');
    const barH =
      bottomNav && getComputedStyle(bottomNav).display !== "none"
        ? Math.round(bottomNav.getBoundingClientRect().height)
        : 0;
    document.documentElement.style.setProperty("--bar-h", `${barH}px`);
  };

  syncBars();

  let raf = 0;
  const onResize = () => {
    if (!raf) {
      raf = requestAnimationFrame(() => {
        raf = 0;
        syncBars();
      });
    }
  };

  window.addEventListener("resize", onResize, { passive: true });
  window.addEventListener("orientationchange", onResize, { passive: true });

  return () => {
    cancelAnimationFrame(raf);
    window.removeEventListener("resize", onResize);
    window.removeEventListener("orientationchange", onResize);
  };
}
