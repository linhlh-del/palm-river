// src/utils/gtm.js
// Lớp dataLayer cho GTM (review 02/12/2026, mục A3).
// Code site CHỈ dataLayer.push; GTM chuyển tiếp sang GA4, Google Ads, Clarity, Meta, TikTok.
//
// Sự kiện đẩy từ code:
//   section_view  section hiển thị ≥ 40% trong ≥ 1 giây (mỗi section 1 lần / trang)
//   click_call    bấm a[href^="tel:"]           { cta_location }
//   click_zalo    bấm link zalo.me              { cta_location }
//   click_cta     bấm nút / link khác (trừ submit) { cta_location, cta_text, link_url, outbound }
//   popup_open    mở popup Bảng giá / Nhận báo giá { form_type, cta_location }
//   form_start    lần đầu focus vào ô của form  { form_type }
//   generate_lead chỉ khi webhook trả success   (xem pushGenerateLead)
//   web_vitals    LCP / INP / CLS người dùng thật (C7)
//   virtual_page_view  mỗi lần vào trang / đổi route (useRouteTracking) → GTM gửi GA4 page_view
// scroll do trigger Scroll Depth trong GTM.

const SECTION_IDS = ["tong-quan", "map", "mat-bang-tong-the", "tien-ich", "tin-tuc", "lien-he"];
const SECTION_DWELL_MS = 1000;
const NO_TRACK_KEY = "no_track";

function dl() {
  window.dataLayer = window.dataLayer || [];
  return window.dataLayer;
}

/** Đẩy 1 sự kiện vào dataLayer. Không bao giờ ném lỗi. */
export function pushEvent(event, params = {}) {
  try {
    dl().push({ event, ...params });
  } catch {
    /* noop */
  }
}

/* ───────────── Internal traffic (?no_track=1) ───────────── */
// Tracker riêng đã hỗ trợ ?no_track=1. Ở đây đánh dấu thêm traffic_type=internal
// để GA4 lọc (GTM đọc biến DL traffic_type, gắn vào Google tag).
function markInternalTraffic() {
  try {
    const q = new URLSearchParams(window.location.search).get(NO_TRACK_KEY);
    if (q === "1") localStorage.setItem(NO_TRACK_KEY, "1");
    if (q === "0") localStorage.removeItem(NO_TRACK_KEY);
    if (localStorage.getItem(NO_TRACK_KEY) === "1") dl().push({ traffic_type: "internal" });
  } catch {
    /* noop */
  }
}

/* ───────────── Vị trí CTA ───────────── */
function ctaLocationOf(el) {
  const tagged = el.closest?.("[data-cta-location]");
  if (tagged) return tagged.getAttribute("data-cta-location");
  if (el.closest?.("form")) return "form";
  if (el.closest?.("header")) return "header";
  if (el.closest?.("footer")) return "footer";
  const section = el.closest?.("section[id]");
  return section ? section.id : "other";
}

let lastCtaLocation = "other";
let popupFormType = "popup";

/** Gọi khi popup đăng ký được mở. Popup mở từ nút "Bảng Giá" nổi → form_type = bang-gia. */
export function trackPopupOpen() {
  popupFormType = lastCtaLocation === "floating" ? "bang-gia" : "popup";
  pushEvent("popup_open", { form_type: popupFormType, cta_location: lastCtaLocation });
}

/* form_type chuẩn hoá cho GA4: section | popup | bang-gia | ... */
export function normalizeFormType(formType) {
  if (formType === "popup") return popupFormType;
  if (formType === "getinfor" || !formType) return "section";
  return formType; // vd footer_news
}

function formTypeOf(form) {
  const declared = form.getAttribute("data-form-type");
  return normalizeFormType(declared || "getinfor");
}

function onClick(ev) {
  try {
    const target = ev.target;
    if (!target?.closest) return;
    const el = target.closest("a, button, [role='button']");
    if (!el) return;
    lastCtaLocation = ctaLocationOf(el);
    const href = el.getAttribute("href") || "";
    if (/^tel:/i.test(href)) {
      pushEvent("click_call", {
        cta_location: lastCtaLocation,
        cta_text: el.dataset.phone || href.replace(/^tel:/i, ""),
        link_url: href,
      });
    }
    else if (/zalo\.me/i.test(href)) pushEvent("click_zalo", { cta_location: lastCtaLocation });
    else if (!(el.type === "submit" && el.form)) {
      // Các nút / link còn lại: menu, Bảng giá, Đăng ký, xem tin tức, link ngoài…
      // (nút submit form không tính — đã có form_start / generate_lead)
      const text = (el.getAttribute("aria-label") || el.textContent || el.getAttribute("title") || "")
        .replace(/\s+/g, " ")
        .trim()
        .slice(0, 100);
      let linkUrl = "";
      let outbound = false;
      if (href && !href.startsWith("#") && !/^javascript:/i.test(href)) {
        try {
          const url = new URL(href, window.location.href);
          linkUrl = url.href.split("?")[0];
          outbound = url.hostname !== window.location.hostname;
        } catch {
          /* noop */
        }
      }
      pushEvent("click_cta", {
        cta_location: lastCtaLocation,
        cta_text: text || "(không có chữ)",
        link_url: linkUrl,
        outbound: outbound ? "yes" : "no",
      });
    }
  } catch {
    /* noop */
  }
}

const startedForms = new WeakSet();
function onFocusIn(ev) {
  try {
    const field = ev.target;
    if (!field?.closest || !/^(INPUT|SELECT|TEXTAREA)$/.test(field.tagName)) return;
    const form = field.closest("form");
    if (!form || startedForms.has(form)) return;
    startedForms.add(form);
    pushEvent("form_start", { form_type: formTypeOf(form) });
  } catch {
    /* noop */
  }
}

/* ───────────── section_view: ≥ 40% trong ≥ 1 giây ───────────── */
let io = null;
const timers = new Map();
const seen = new Set();
const observedEls = new WeakSet();

function sectionKey(id) {
  return `${window.location.pathname}#${id}`;
}

function observeSections() {
  if (!io) return;
  SECTION_IDS.forEach((id) => {
    const el = document.getElementById(id);
    if (el && !observedEls.has(el)) {
      observedEls.add(el);
      io.observe(el);
    }
  });
}

function initSectionView() {
  if (!("IntersectionObserver" in window)) return;
  io = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        const id = entry.target.id;
        const key = sectionKey(id);
        if (seen.has(key)) return;
        // Section cao hơn màn hình không bao giờ đạt 40% diện tích → tính theo 40% chiều cao viewport.
        const visible =
          entry.isIntersecting &&
          (entry.intersectionRatio >= 0.4 || entry.intersectionRect.height >= window.innerHeight * 0.4);
        if (visible && !timers.has(key)) {
          timers.set(
            key,
            setTimeout(() => {
              timers.delete(key);
              seen.add(key);
              pushEvent("section_view", { section_id: id });
            }, SECTION_DWELL_MS),
          );
        } else if (!visible && timers.has(key)) {
          clearTimeout(timers.get(key));
          timers.delete(key);
        }
      });
    },
    { threshold: [0, 0.2, 0.4, 0.6, 0.8, 1] },
  );
  observeSections();
  // Section render muộn (lazy / đổi route) → quét lại
  new MutationObserver(() => observeSections()).observe(document.getElementById("root") || document.body, {
    childList: true,
    subtree: true,
  });
}

/* ───────────── Web Vitals người dùng thật (C7) ───────────── */
async function initWebVitals() {
  try {
    const { onLCP, onINP, onCLS } = await import("web-vitals");
    const send = ({ name, value, rating, id }) =>
      pushEvent("web_vitals", {
        metric_name: name,
        metric_value: Math.round(name === "CLS" ? value * 1000 : value),
        metric_rating: rating,
        metric_id: id,
      });
    onLCP(send);
    onINP(send);
    onCLS(send);
  } catch {
    /* noop */
  }
}

let started = false;
let memVisitorId = "";
let memSessionId = "";

function uuid() {
  try {
    if (crypto.randomUUID) return crypto.randomUUID();
  } catch {
    /* noop */
  }
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

/** Sinh UUID mới cho mỗi lượt gửi lead (dùng chung cho lead_id, transaction_id GA4 & Google Ads). */
export function createLeadId() {
  return uuid();
}

/**
 * Lấy hoặc khởi tạo visitor_id ẩn danh thống nhất giữa GTM/GA4 (user_id), CMS Tracker (cms_vid) và Lead CRM.
 */
export function getOrCreateVisitorId() {
  if (typeof window === "undefined") return "";
  try {
    let vid =
      window.localStorage.getItem("cms_vid") ||
      window.localStorage.getItem("pr_vid");
    if (!vid) {
      vid = memVisitorId || uuid();
    }
    window.localStorage.setItem("cms_vid", vid);
    memVisitorId = vid;
    return vid;
  } catch {
    if (!memVisitorId) memVisitorId = uuid();
    return memVisitorId;
  }
}

/**
 * Lấy hoặc khởi tạo session_id thống nhất với CMS Tracker (cms_sid, TTL 30 phút).
 */
export function getOrCreateSessionId() {
  if (typeof window === "undefined") return "";
  const SESSION_TTL_MS = 30 * 60 * 1000;
  try {
    const now = Date.now();
    const last = Number(window.sessionStorage.getItem("cms_last") || 0);
    let sid = window.sessionStorage.getItem("cms_sid");
    if (!sid || (last > 0 && now - last > SESSION_TTL_MS)) {
      sid = memSessionId || uuid();
      window.sessionStorage.setItem("cms_sid", sid);
    }
    window.sessionStorage.setItem("cms_last", String(now));
    memSessionId = sid;
    return sid;
  } catch {
    if (!memSessionId) memSessionId = uuid();
    return memSessionId;
  }
}

/**
 * Đọc GA4 Client ID từ cookie `_ga` (vd: "GA1.1.1718681953.1796639032" → "1718681953.1796639032")
 * để có thể tra trực tiếp hành trình trên GA4 Explore → User Explorer.
 */
export function getGaClientId() {
  if (typeof document === "undefined") return "";
  try {
    const match = document.cookie.match(/(?:^|;\s*)_ga=([^;]+)/);
    if (!match) return "";
    const raw = decodeURIComponent(match[1]).trim();
    const parsed = raw.match(/^GA\d+\.\d+\.(.+)$/i);
    return parsed ? parsed[1] : raw;
  } catch {
    return "";
  }
}

/** Bộ 3 mã định danh ẩn danh của khách hiện tại để đính kèm vào lead & dataLayer. */
export function getAnalyticsIdentity() {
  return {
    visitor_id: getOrCreateVisitorId(),
    session_id: getOrCreateSessionId(),
    ga_client_id: getGaClientId(),
  };
}

function syncIdentityToDataLayer() {
  try {
    const visitorId = getOrCreateVisitorId();
    const sessionId = getOrCreateSessionId();
    if (visitorId) {
      // Lưu vào dataLayer model để mọi tag GA4 trong phiên đều đọc được user_id / visitor_id
      dl().push({
        user_id: visitorId,
        visitor_id: visitorId,
        session_id: sessionId || undefined,
      });
      if (typeof window.clarity === "function") {
        window.clarity("set", "visitor_id", visitorId);
      }
    }
  } catch {
    /* noop */
  }
}

/** Gọi 1 lần ở main.jsx */
export function initGtmEvents() {
  if (started || typeof window === "undefined") return;
  started = true;
  markInternalTraffic();
  syncIdentityToDataLayer();
  document.addEventListener("click", onClick, { capture: true, passive: true });
  document.addEventListener("focusin", onFocusIn, { capture: true, passive: true });
  initSectionView();
  initWebVitals();
}

/* ───────────── generate_lead ───────────── */

/** Số VN → E.164 (+84…). Trả "" nếu không hợp lệ. */
export function toE164(phone) {
  let d = String(phone || "").replace(/\D/g, "");
  if (!d) return "";
  if (d.startsWith("84")) d = d.slice(2);
  else if (d.startsWith("0")) d = d.slice(1);
  if (d.length < 8 || d.length > 10) return "";
  return `+84${d}`;
}

/**
 * Gọi SAU KHI webhook trả success. Trang /thank-you KHÔNG bắn conversion nữa.
 * Đồng bộ cùng 1 bộ ID (transaction_id/lead_id, user_id/visitor_id, ga_client_id) giữa GA4, Google Ads, Clarity và CRM.
 */
export function pushGenerateLead({
  formType,
  apartmentTypes,
  leadSource,
  leadId,
  visitorId,
  sessionId,
  gaClientId,
  phone,
}) {
  const phoneE164 = toE164(phone);
  const txId = leadId || uuid();
  const uid = visitorId || getOrCreateVisitorId();
  const sid = sessionId || getOrCreateSessionId();
  const cid = gaClientId || getGaClientId();

  pushEvent("generate_lead", {
    form_type: normalizeFormType(formType),
    apartment_type: apartmentTypes || "",
    lead_source: leadSource || "(direct)",
    transaction_id: txId,
    lead_id: txId,
    user_id: uid || undefined,
    visitor_id: uid || undefined,
    session_id: sid || undefined,
    ga_client_id: cid || undefined,
    user_data: phoneE164 ? { phone_number: phoneE164 } : undefined,
  });

  try {
    if (typeof window.clarity === "function") {
      if (uid) window.clarity("set", "visitor_id", uid);
      window.clarity("set", "lead_id", txId);
    }
  } catch {
    /* noop */
  }

  // Không để SĐT nằm lại trong model dataLayer cho các tag sau
  try {
    dl().push({ user_data: undefined });
  } catch {
    /* noop */
  }
}
