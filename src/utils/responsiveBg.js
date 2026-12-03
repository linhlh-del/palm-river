// Chọn bản ảnh nền CSS theo bề rộng màn hình (background-image không có srcset).
// variants: [[bề rộng màn hình tối đa (px CSS), url], ..., [Infinity, url gốc]] — xếp tăng dần.
// PageSpeed 03/12/2026: mobile đang tải masterplan 2400px (419 KB) cho khung 375px.
export function pickBg(variants) {
  const width = typeof window === "undefined" ? Infinity : window.innerWidth;
  const found = variants.find(([max]) => width <= max);
  return (found || variants[variants.length - 1])[1];
}
