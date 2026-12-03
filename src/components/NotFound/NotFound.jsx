import { useEffect } from "react";
import { Link } from "react-router-dom";
import styles from "../ThankYou/ThankYou.module.css";
import logo from "../../assets/images/logo-612.webp"; // WebP 37 KB (PNG gốc 114 KB)

// Trang 404 cho URL không tồn tại (review S3 – soft 404).
// Đặt noindex khi render để Google không index URL lạ như bản sao trang chủ.
// Mã HTTP 404 thật cần cấu hình thêm ở nginx (xem deploy/nginx-seo.conf).
export default function NotFound() {
  useEffect(() => {
    const prevTitle = document.title;
    let robots = document.querySelector('meta[name="robots"]');
    const prevRobots = robots?.getAttribute("content");
    if (!robots) {
      robots = document.createElement("meta");
      robots.setAttribute("name", "robots");
      document.head.appendChild(robots);
    }
    robots.setAttribute("content", "noindex, follow");
    document.title = "Không tìm thấy trang | Palm River";
    return () => {
      document.title = prevTitle;
      if (prevRobots) robots.setAttribute("content", prevRobots);
      else robots.remove();
    };
  }, []);

  return (
    <div className={styles.pageWrapper}>
      <div className={styles.container}>
        <img src={logo} alt="Palm River" className={styles.logo} />
        <h1>404 – Không tìm thấy trang</h1>
        <p>Trang bạn tìm không tồn tại hoặc đã được chuyển đi.</p>
        <Link to="/" className={styles.ctaBtn}>
          VỀ TRANG CHỦ PALM RIVER
        </Link>
      </div>
    </div>
  );
}
