import { Link } from "react-router-dom";
import "./SectionCta.css";

/**
 * Nút CTA nhỏ gọn "Xem chi tiết →" đặt nằm gọn bên trong / góc dưới của section
 * (không tạo băng ngang tách riêng bên ngoài section).
 */
export default function SectionCta({
  to,
  topicLabel = "Xem chi tiết",
  showTopicLink = true,
  ctaLocation = "section",
}) {
  if (!showTopicLink || !to) return null;

  return (
    <Link
      to={to}
      className="pr-scta-pill pr-cta-shine"
      data-cta-location={ctaLocation}
      data-cta-name={`topic_${ctaLocation}`}
    >
      <span>{topicLabel}</span>
      <svg
        width="14"
        height="14"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M5 12h14" />
        <path d="M13 6l6 6-6 6" />
      </svg>
    </Link>
  );
}
