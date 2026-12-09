import { getRecaptchaToken } from "../utils/recaptcha";
import { cmsLeadEndpoint } from "../cms/content";
import { cmsTrack } from "../cms/tracker";
import { getTrackingData, getClickIds } from "../utils/leadTracking";
import {
  pushGenerateLead,
  getAnalyticsIdentity,
  createLeadId,
} from "../utils/gtm";
import { track, getTrackingIds } from "../utils/tracker";

const LEAD_WEBHOOK_URL =
  cmsLeadEndpoint || import.meta.env.VITE_LEAD_WEBHOOK_URL;

let pendingLead;

export async function verifyLeadForm(signal) {
  if (!LEAD_WEBHOOK_URL) return false;
  const token = await getRecaptchaToken();
  if (!token) return false;
  const endpoint = new URL("/recaptcha/verify", new URL(LEAD_WEBHOOK_URL, window.location.href));
  const response = await fetch(endpoint, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ recaptcha_token: token }),
    signal,
  });
  return response.ok && (await response.json()).recaptcha_verified === true;
}

async function sendToWorker(workerPayload) {
  if (!LEAD_WEBHOOK_URL) {
    return { skipped: true, ok: false };
  }

  try {
    const response = await fetch(LEAD_WEBHOOK_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(workerPayload),
    });

    if (!response.ok) {
      let errorMessage = "Gửi thông tin thất bại. Vui lòng thử lại.";
      try {
        const data = await response.json();
        if (import.meta.env.DEV) console.error("Webhook lỗi:", data);
        if (data?.error) errorMessage = data.error;
      } catch {
        // response không phải JSON, giữ nguyên message mặc định
      }
      return { ok: false, errorMessage };
    }

    const data = await response.json();
    if (data?.success !== true || data?.recaptcha_verified !== true) {
      return { ok: false, errorMessage: "Máy chủ chưa xác nhận reCAPTCHA và lưu lead." };
    }
    return { ok: true, leadId: data.lead_id };
  } catch (err) {
    if (import.meta.env.DEV) console.error("submitLead network error:", err);
    return {
      ok: false,
      errorMessage:
        "Không thể kết nối tới máy chủ. Vui lòng kiểm tra mạng và thử lại.",
    };
  }
}

/**
 * Gửi thông tin lead từ form (PopUp, GetInfor, CSBH...) qua Worker xác minh reCAPTCHA.
 * @param {Object} leadData
 * @param {string} leadData.name
 * @param {string} leadData.phone
 * @param {string} [leadData.email]
 * @param {string} [leadData.message]
 * @param {string} [leadData.apartmentTypes]
 * @param {string} [leadData.source] - nguồn form (vd: "popup", "csbh"...) - giữ để tương thích ngược
 * @param {string} [leadData.formType] - "popup" | "getinfor" | "csbh"... để phân biệt form nào đổ lead về
 * @returns {Promise<{ success: boolean, error?: string }>}
 */
export async function submitLead(leadData) {
  if (!LEAD_WEBHOOK_URL) {
    if (import.meta.env.DEV) {
      console.error("VITE_LEAD_WEBHOOK_URL chưa được cấu hình trong .env");
    }
    return {
      success: false,
      error: "Cấu hình hệ thống chưa đầy đủ. Vui lòng thử lại sau.",
    };
  }

  const tracking = getTrackingData();
  const clickIds = getClickIds();
  const submittedAt = new Date().toISOString();
  const [identity, token] = await Promise.all([getAnalyticsIdentity(), getRecaptchaToken()]);
  if (!token) {
    return { success: false, error: "Chưa xác minh được reCAPTCHA. Vui lòng thử lại." };
  }
  const signature = JSON.stringify(leadData);
  if (pendingLead?.signature !== signature) pendingLead = { signature, id: createLeadId() };
  const clientLeadId = pendingLead.id;

  const workerPayload = {
    // 3 trường trên form
    name: leadData.name,
    phone: leadData.phone,
    email: leadData.email ?? null,

    message: leadData.message ?? null,
    apartment_types: leadData.apartmentTypes ?? null,

    // Giữ field cũ để không phá vỡ những nơi đang truyền "source" trực tiếp
    source: leadData.source ?? null,

    // Phân biệt lead đến từ form nào (Popup / GetInfor / CSBH...)
    form_type: leadData.formType ?? null,

    // Thời điểm submit (client-side)
    submitted_at: submittedAt,

    // Full URL user đang đứng khi vào site lần đầu (first-touch) - dùng để tracking nguồn
    source_url: tracking.sourceUrl,
    page_url: typeof window !== "undefined" ? window.location.href : null,
    referrer:
      typeof document !== "undefined" ? document.referrer || null : null,

    // 5 UTM
    utm_source: tracking.utm_source || null,
    utm_campaign: tracking.utm_campaign || null,
    utm_medium: tracking.utm_medium || null,
    utm_content: tracking.utm_content || null,
    utm_term: tracking.utm_term || null,

    // Click ID quảng cáo (lưu 90 ngày) — để import offline conversion / báo ngược nguồn lead
    clicked_at: clickIds.clicked_at,
    gclid: clickIds.gclid,
    gbraid: clickIds.gbraid,
    wbraid: clickIds.wbraid,
    ttclid: clickIds.ttclid,
    fbclid: clickIds.fbclid,

    // Bộ mã định danh xuyên suốt để đối chiếu Lead (My Rever / Sheet) <-> GA4 / Google Ads / CMS Analytics / Clarity
    ...getTrackingIds(),
    lead_id: clientLeadId,
    visitor_id: identity.visitor_id || null,
    session_id: identity.session_id || null,
    ga_session_id: identity.ga_session_id || null,
    ga_client_id: identity.ga_client_id || null,
  };

  const workerResult = await sendToWorker({ ...workerPayload, recaptcha_token: token });
  if (!workerResult.ok) {
    return { success: false, error: workerResult.errorMessage };
  }

  pendingLead = undefined;

  const finalLeadId =
    workerResult.leadId != null ? String(workerResult.leadId) : clientLeadId;

  // dataLayer → GTM → GA4 generate_lead + Google Ads conversion chính (+ Enhanced Conversions)
  pushGenerateLead({
    formType: leadData.formType,
    apartmentTypes: leadData.apartmentTypes,
    leadSource: tracking.utm_source || channelOf(tracking, clickIds),
    leadId: finalLeadId,
    visitorId: identity.visitor_id,
    gaSessionId: identity.ga_session_id,
    gaClientId: identity.ga_client_id,
    phone: leadData.phone,
  });

  // Tracker: đúng 1 sự kiện "lead" cho mỗi lần gửi THÀNH CÔNG (chỉ gửi form_type, không PII)
  track("lead", { label: leadData.formType ?? "unknown" });

  cmsTrack("lead", leadData.formType ?? "unknown");
  return { success: true };
}

// Kênh khi không có utm_source: paid (có click ID) / organic / referral / direct
function channelOf(tracking, clickIds) {
  if (clickIds.gclid || clickIds.gbraid || clickIds.wbraid) return "google_ads";
  if (clickIds.fbclid) return "facebook";
  if (clickIds.ttclid) return "tiktok";
  try {
    const ref = document.referrer ? new URL(document.referrer).hostname : "";
    if (!ref || ref === window.location.hostname) return "(direct)";
    if (/(^|\.)(google|bing|coccoc|yahoo)\./.test(ref)) return "organic";
    return ref;
  } catch {
    return "(direct)";
  }
}
