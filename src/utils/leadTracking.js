// Chụp UTM + full source URL theo mô hình first-touch attribution:
// - Lần đầu user vào site (có hoặc không có UTM) -> lưu lại
// - Nếu có UTM mới trên URL (VD user click từ 1 campaign khác) -> ghi đè
// - Nếu user đi qua các trang nội bộ không có UTM -> giữ nguyên dữ liệu gốc
const UTM_KEYS = [
  "utm_source",
  "utm_campaign",
  "utm_medium",
  "utm_content",
  "utm_term",
];
const STORAGE_KEY = "lead_tracking_data";

function readStoredTracking() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function writeStoredTracking(data) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // localStorage có thể bị chặn (Safari private mode, cookie blocker...) - bỏ qua, không chặn luồng chính
  }
}

/**
 * Gọi 1 LẦN duy nhất khi app khởi động (main.jsx hoặc App.jsx),
 * càng sớm càng tốt, trước khi user tương tác với bất kỳ form nào.
 */
export function captureTrackingData() {
  const params = new URLSearchParams(window.location.search);
  const hasNewUtm = UTM_KEYS.some((key) => params.get(key));
  const existing = readStoredTracking();

  if (hasNewUtm || !existing) {
    const utmData = {};
    UTM_KEYS.forEach((key) => {
      utmData[key] = params.get(key) || "";
    });

    writeStoredTracking({
      sourceUrl: window.location.href,
      capturedAt: new Date().toISOString(),
      ...utmData,
    });
  }
}

/**
 * Lấy dữ liệu tracking đã lưu để đính kèm vào lead khi submit form.
 * Có fallback phòng trường hợp captureTrackingData() chưa được gọi.
 */
export function getTrackingData() {
  const stored = readStoredTracking();
  if (stored) return stored;

  const params = new URLSearchParams(window.location.search);
  const utmData = {};
  UTM_KEYS.forEach((key) => {
    utmData[key] = params.get(key) || "";
  });

  return {
    sourceUrl: window.location.href,
    capturedAt: new Date().toISOString(),
    ...utmData,
  };
}

/* ───────────── Click ID quảng cáo (review A8) ─────────────
   gclid / gbraid / wbraid (Google Ads), ttclid (TikTok), fbclid (Meta).
   Lưu vào localStorage 90 ngày, mỗi click ID mới trên URL ghi đè giá trị cũ cùng loại.
   Gửi kèm payload lead để import offline conversion lên Google Ads / báo ngược Khách nét, Giao dịch. */
const CLICK_ID_KEYS = ["gclid", "gbraid", "wbraid", "ttclid", "fbclid"];
const CLICK_ID_STORAGE = "lead_click_ids";
const CLICK_ID_TTL = 90 * 24 * 60 * 60 * 1000;

function readClickIds() {
  try {
    const raw = JSON.parse(localStorage.getItem(CLICK_ID_STORAGE) || "{}");
    const now = Date.now();
    const out = {};
    for (const key of CLICK_ID_KEYS) {
      const item = raw[key];
      if (item?.v && now - item.t < CLICK_ID_TTL) out[key] = item;
    }
    return out;
  } catch {
    return {};
  }
}

const GOOGLE_KEYS = ["gclid", "gbraid", "wbraid"];
const CLICK_COOKIE = "pr_google_click";
let currentClick;

function savedGoogleClick(stored) {
  const candidates = [currentClick];
  try {
    const match = document.cookie.match(/(?:^|;\s*)pr_google_click=([^;]+)/);
    if (match) candidates.push(JSON.parse(decodeURIComponent(match[1])));
  } catch { /* cookie unavailable */ }

  // Older versions stored each ID separately.
  const latest = Math.max(...GOOGLE_KEYS.map(key => stored[key]?.t || 0));
  if (latest) {
    const legacy = { t: latest };
    for (const key of GOOGLE_KEYS) {
      if (stored[key]?.t === latest) legacy[key] = stored[key].v;
    }
    candidates.push(legacy);
  }
  return candidates.filter(click => click?.t > Date.now() - CLICK_ID_TTL)
    .sort((a, b) => b.t - a.t)[0];
}

export function captureClickIds() {
  const params = new URLSearchParams(window.location.search);
  const stored = readClickIds();
  const previous = savedGoogleClick(stored);
  if (GOOGLE_KEYS.some(key => params.get(key))) {
    const click = {};
    for (const key of GOOGLE_KEYS) {
      click[key] = params.get(key)?.slice(0, 500) || null;
    }
    const same = GOOGLE_KEYS.every(key => click[key] === (previous?.[key] || null));
    click.t = same ? previous.t : Date.now();
    currentClick = click;
    for (const key of GOOGLE_KEYS) {
      if (click[key]) stored[key] = { v: click[key], t: click.t };
      else delete stored[key];
    }
    try {
      const age = Math.ceil((click.t + CLICK_ID_TTL - Date.now()) / 1000);
      const secure = window.location.protocol === "https:" ? "; Secure" : "";
      document.cookie = CLICK_COOKIE + "=" + encodeURIComponent(JSON.stringify(click))
        + "; Path=/; SameSite=Lax; Max-Age=" + age + secure;
    } catch { /* keep storage and memory fallbacks */ }
  }
  for (const key of ["ttclid", "fbclid"]) {
    if (params.get(key)) stored[key] = { v: params.get(key).slice(0, 500), t: Date.now() };
  }
  try {
    localStorage.setItem(CLICK_ID_STORAGE, JSON.stringify(stored));
  } catch { /* storage unavailable */ }
}

export function getClickIds() {
  const stored = readClickIds();
  const click = savedGoogleClick(stored);
  return {
    gclid: click?.gclid || null,
    gbraid: click?.gbraid || null,
    wbraid: click?.wbraid || null,
    clicked_at: click ? new Date(click.t).toISOString() : null,
    ttclid: stored.ttclid?.v || null,
    fbclid: stored.fbclid?.v || null,
  };
}
