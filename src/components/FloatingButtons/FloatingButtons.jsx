import { useEffect, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import styles from "./FloatingButtons.module.css";
import { cmsSetting } from "../../cms/content";
import { activateAllDeferredSections } from "../../utils/deferredSections";
import zaloLogo from "../../assets/images/logo-zalo.webp";

const formatPhoneDisplay = (value) => {
  const display = String(value ?? "").trim();
  const digits = display.replace(/\D/g, "");

  if (digits.length !== 10 || !digits.startsWith("0")) return display;
  return `${digits.slice(0, 4)} ${digits.slice(4, 7)} ${digits.slice(7)}`;
};

const PHONE_1_HREF = cmsSetting("site.contact.hotlineHref", "tel:0934483138");
const PHONE_1_DISPLAY = formatPhoneDisplay(
  cmsSetting("site.contact.hotline", "0934 483 138"),
);
const PHONE_2_HREF = cmsSetting("site.contact.hotline2Href", "tel:0906757276");
const PHONE_2_DISPLAY = formatPhoneDisplay(
  cmsSetting("site.contact.hotline2", "0906 757 276"),
);
const ZALO_URL = cmsSetting(
  "site.contact.zaloUrl",
  "https://zalo.me/1717736678695240623",
);

const QUICK_SHORTCUTS = [
  { id: "vi-tri", label: "Vị trí", icon: "pin" },
  { id: "tien-ich", label: "Tiện ích", icon: "star" },
  { id: "mat-bang-tong-the", label: "Mặt bằng", icon: "layout" },
  { id: "lien-he", label: "Đăng ký", icon: "doc" },
];

/* ── Icon components ── */
function ArrowUpIcon(props) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" {...props}>
      <path d="M12 19V5" />
      <path d="M5 12l7-7 7 7" />
    </svg>
  );
}

function PhoneIcon(props) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" {...props}>
      <path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2" />
    </svg>
  );
}

function DocIcon(props) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" {...props}>
      <path d="M7 3h7l5 5v13H7zM14 3v5h5M10 13h6M10 17h6" />
    </svg>
  );
}

function GridIcon(props) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" {...props}>
      <path d="M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z" />
    </svg>
  );
}

function ShortcutIcon({ name, className }) {
  if (name === "pin") {
    return (
      <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={className}>
        <path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11zM12 12.3a2.3 2.3 0 1 0 0-4.6 2.3 2.3 0 0 0 0 4.6z" />
      </svg>
    );
  }
  if (name === "star") {
    return (
      <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={className}>
        <path d="M12 3l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.4 6.8 19.1l1-5.8L3.5 9.2l5.9-.9z" />
      </svg>
    );
  }
  if (name === "layout") {
    return (
      <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={className}>
        <path d="M4 4h16v16H4zM4 12h9M13 4v16M13 9h7" />
      </svg>
    );
  }
  return <DocIcon width="20" height="20" aria-hidden="true" className={className} />;
}

export default function FloatingButtons({ onOpenModal }) {
  const [showTop, setShowTop] = useState(false);
  const [exploreOpen, setExploreOpen] = useState(false);
  const mobileBarRef = useRef(null);
  const location = useLocation();
  const navigate = useNavigate();

  // Hiện nút Lên đầu trang khi cuộn quá 60% màn hình (giống Qtopia)
  useEffect(() => {
    let frame = 0;
    const check = () => {
      frame = 0;
      setShowTop(window.scrollY > window.innerHeight * 0.6);
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(check);
    };
    check();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      cancelAnimationFrame(frame);
    };
  }, []);

  // Đóng explore-sheet khi bấm ra ngoài hoặc nhấn Escape
  useEffect(() => {
    if (!exploreOpen) return undefined;
    const onPointerDown = (e) => {
      if (mobileBarRef.current && !mobileBarRef.current.contains(e.target)) {
        setExploreOpen(false);
      }
    };
    const onKeyDown = (e) => {
      if (e.key === "Escape") setExploreOpen(false);
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [exploreOpen]);

  const handleBackToTop = () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleShortcutClick = (e, sectionId) => {
    e.preventDefault();
    setExploreOpen(false);
    if (location.pathname !== "/") {
      navigate("/", { state: { scrollTo: sectionId } });
      return;
    }
    activateAllDeferredSections();
    const resolveTarget = () => {
      if (sectionId === "vi-tri") {
        return document.querySelector(".section-position") || document.getElementById("vi-tri");
      }
      if (sectionId === "mat-bang-tong-the") {
        return (
          document.querySelector(".mb.masterplan_site") ||
          document.getElementById("mat-bang-tong-the")
        );
      }
      return document.getElementById(sectionId);
    };
    const scrollNow = () => {
      const el = resolveTarget();
      if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
    };
    requestAnimationFrame(scrollNow);
    setTimeout(scrollNow, 260);
  };

  return (
    <>
      {/* ══════════════════════════════════════════════
          DESKTOP (>= 1024px): Cụm nút nổi bên phải
          (2 nút gọi riêng khác màu để đo GA4/GTM riêng)
      ══════════════════════════════════════════════ */}
      <div className={styles.fb__wrapper} data-cta-location="floating">
        {/* Click to Top — nền vàng giống Call 1 */}
        <button
          type="button"
          onClick={handleBackToTop}
          className={`${styles.fb__btn} ${styles["fb__btn--top"]} ${
            showTop ? styles["fb__btn--topVisible"] : ""
          }`}
          title="Lên đầu trang"
          aria-label="Lên đầu trang"
          aria-hidden={!showTop}
          tabIndex={showTop ? 0 : -1}
          data-cta-name="back_to_top"
        >
          <span className={styles.fb__icon}>
            <ArrowUpIcon className={styles.fb__svg} aria-hidden="true" />
          </span>
          <span className={styles.fb__label}>Lên đầu trang</span>
        </button>

        {/* Call 1 (vàng champagne) — đo riêng floating_call_1 */}
        <a
          href={PHONE_1_HREF}
          className={`${styles.fb__btn} ${styles["fb__btn--phone"]}`}
          title={`Gọi ${PHONE_1_DISPLAY}`}
          aria-label={`Gọi ${PHONE_1_DISPLAY}`}
          data-cta-location="floating_call_1"
          data-cta-name="floating_call_1"
          data-phone={PHONE_1_DISPLAY}
        >
          <span className={`${styles.fb__ring} ${styles["fb__ring--1"]}`} aria-hidden="true" />
          <span className={`${styles.fb__ring} ${styles["fb__ring--2"]}`} aria-hidden="true" />
          <span className={styles.fb__icon}>
            <PhoneIcon className={styles.fb__svg} aria-hidden="true" />
          </span>
          <span className={styles.fb__label}>{PHONE_1_DISPLAY}</span>
        </a>

        {/* Call 2 (xanh ngọc bích khác màu) — đo riêng floating_call_2 */}
        <a
          href={PHONE_2_HREF}
          className={`${styles.fb__btn} ${styles["fb__btn--phone2"]}`}
          title={`Gọi ${PHONE_2_DISPLAY}`}
          aria-label={`Gọi ${PHONE_2_DISPLAY}`}
          data-cta-location="floating_call_2"
          data-cta-name="floating_call_2"
          data-phone={PHONE_2_DISPLAY}
        >
          <span className={`${styles.fb__ring} ${styles["fb__ring--1"]}`} aria-hidden="true" />
          <span className={`${styles.fb__ring} ${styles["fb__ring--2"]}`} aria-hidden="true" />
          <span className={styles.fb__icon}>
            <PhoneIcon className={styles.fb__svg} aria-hidden="true" />
          </span>
          <span className={styles.fb__label}>{PHONE_2_DISPLAY}</span>
        </a>

        {/* Zalo */}
        <a
          href={ZALO_URL}
          target="_blank"
          rel="noreferrer"
          className={`${styles.fb__btn} ${styles["fb__btn--zalo"]}`}
          title="Chat Zalo"
          aria-label="Chat qua Zalo"
          data-cta-name="floating_zalo"
        >
          <span className={`${styles.fb__ring} ${styles["fb__ring--1"]}`} aria-hidden="true" />
          <span className={`${styles.fb__ring} ${styles["fb__ring--2"]}`} aria-hidden="true" />
          <span className={`${styles.fb__ring} ${styles["fb__ring--3"]}`} aria-hidden="true" />
          <span className={styles.fb__icon}>
            <img src={zaloLogo} alt="" width="48" height="48" className={styles.fb__logoImg} />
          </span>
          <span className={styles.fb__label}>Chat Zalo</span>
        </a>

        {/* Bảng Giá / Đăng ký */}
        <button
          type="button"
          onClick={onOpenModal}
          className={`${styles.fb__btn} ${styles["fb__btn--price"]} pr-cta-shine`}
          title="Nhận bảng giá"
          aria-label="Nhận bảng giá dự án"
          data-cta-name="floating_price"
        >
          <span className={`${styles.fb__ring} ${styles["fb__ring--1"]}`} aria-hidden="true" />
          <span className={`${styles.fb__ring} ${styles["fb__ring--2"]}`} aria-hidden="true" />
          <span className={styles.fb__icon}>
            <DocIcon className={styles.fb__svg} aria-hidden="true" />
          </span>
          <span className={styles.fb__label}>Bảng Giá</span>
        </button>
      </div>

      {/* ══════════════════════════════════════════════
          MOBILE & TABLET (< 1024px):
          1. Nút Lên đầu trang (nền vàng)
          2. Thanh lối tắt nhanh 5 cột: Danh mục | Call 1 | Call 2 (khác màu) | Zalo | Đăng ký
      ══════════════════════════════════════════════ */}
      <button
        type="button"
        onClick={handleBackToTop}
        className={`${styles.fb__btn} ${styles["fb__btn--top"]} ${styles.fb__mobileTop} ${
          showTop ? styles["fb__btn--topVisible"] : ""
        }`}
        title="Lên đầu trang"
        aria-label="Lên đầu trang"
        aria-hidden={!showTop}
        tabIndex={showTop ? 0 : -1}
        data-cta-name="back_to_top"
        data-cta-location="floating"
      >
        <span className={styles.fb__icon}>
          <ArrowUpIcon className={styles.fb__svg} aria-hidden="true" />
        </span>
      </button>

      <nav
        ref={mobileBarRef}
        aria-label="Lối tắt nhanh"
        className={styles.fb__bottomNav}
        data-cta-location="floating"
      >
        {/* Sheet danh mục: Vị trí, Tiện ích, Mặt bằng, Đăng ký */}
        <div
          id="explore-sheet"
          hidden={!exploreOpen}
          className={styles.fb__sheet}
        >
          <ul className={styles.fb__sheetGrid}>
            {QUICK_SHORTCUTS.map((item) => (
              <li key={item.id}>
                <a
                  href={`/#${item.id}`}
                  data-cta-name={`value_nav_${item.id}`}
                  data-cta-location="floating"
                  className={styles.fb__sheetLink}
                  onClick={(e) => handleShortcutClick(e, item.id)}
                >
                  <ShortcutIcon name={item.icon} />
                  <span>{item.label}</span>
                </a>
              </li>
            ))}
          </ul>
        </div>

        {/* Thanh 5 cột cố định dưới đáy: Danh mục | Call 1 (vàng) | Call 2 (xanh ngọc) | Zalo | Đăng ký */}
        <ul className={styles.fb__barGrid}>
          <li>
            <button
              type="button"
              aria-expanded={exploreOpen}
              aria-controls="explore-sheet"
              aria-label="Mở danh mục: vị trí, tiện ích, mặt bằng, đăng ký"
              className={`${styles.fb__barItem} ${
                exploreOpen ? styles["fb__barItem--active"] : ""
              }`}
              onClick={() => setExploreOpen((prev) => !prev)}
            >
              <GridIcon width="22" height="22" aria-hidden="true" />
            </button>
          </li>
          <li>
            <a
              href={PHONE_1_HREF}
              data-cta-location="floating_call_1"
              data-cta-name="floating_call_1"
              data-phone={PHONE_1_DISPLAY}
              aria-label={`Gọi ${PHONE_1_DISPLAY}`}
              title={`Gọi ${PHONE_1_DISPLAY}`}
              className={`${styles.fb__barItem} ${styles.fb__barCall1}`}
            >
              <PhoneIcon width="21" height="21" aria-hidden="true" />
            </a>
          </li>
          <li>
            <a
              href={PHONE_2_HREF}
              data-cta-location="floating_call_2"
              data-cta-name="floating_call_2"
              data-phone={PHONE_2_DISPLAY}
              aria-label={`Gọi ${PHONE_2_DISPLAY}`}
              title={`Gọi ${PHONE_2_DISPLAY}`}
              className={`${styles.fb__barItem} ${styles.fb__barCall2}`}
            >
              <PhoneIcon width="21" height="21" aria-hidden="true" />
            </a>
          </li>
          <li>
            <a
              href={ZALO_URL}
              target="_blank"
              rel="noopener noreferrer"
              data-cta-name="floating_zalo"
              data-cta-location="floating"
              aria-label="Chat Zalo với tư vấn viên"
              className={`${styles.fb__barItem} ${styles.fb__barZalo}`}
            >
              <span aria-hidden="true">Zalo</span>
            </a>
          </li>
          <li>
            <button
              type="button"
              onClick={() => {
                setExploreOpen(false);
                onOpenModal?.();
              }}
              data-cta-name="sticky_price"
              data-cta-location="floating"
              aria-label="Nhận thông tin dự án"
              className={`${styles.fb__barItem} ${styles.fb__barCta} pr-cta-shine`}
            >
              <DocIcon width="22" height="22" aria-hidden="true" />
            </button>
          </li>
        </ul>
      </nav>
    </>
  );
}
