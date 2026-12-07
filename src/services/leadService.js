// src/services/leadService.js
// Gửi lead (form liên hệ) song song tới:
// 1. Cloudflare Worker (lead-webhook-worker) → Google Sheet & CMS
// 2. Rever Lead Intake API (/api/lead-distribution/public/lead/intake)

import { cmsLeadEndpoint, cmsSetting } from "../cms/content";
import { cmsTrack } from "../cms/tracker";
import { getTrackingData, getClickIds } from "../utils/leadTracking";
import { pushGenerateLead } from "../utils/gtm";
import { track, getTrackingIds } from "../utils/tracker";

const LEAD_WEBHOOK_URL =
  cmsLeadEndpoint || import.meta.env.VITE_LEAD_WEBHOOK_URL;

const DEFAULT_REVER_INTAKE_URL =
  "https://my-stag.rever.vn/api/lead-distribution/public/lead/intake";
const DEFAULT_REVER_INTAKE_KEY = "ld_pk_live_b20606e16f2d90269782d7be";
const REVER_INTAKE_TIMEOUT_MS = 8000;

function toStr(val) {
  return val == null ? "" : String(val).trim();
}

function normalizePhoneForRever(raw) {
  let d = toStr(raw).replace(/[^\d+]/g, "");
  if (d.startsWith("+84")) d = "0" + d.slice(3);
  else if (d.startsWith("84") && d.length === 11) d = "0" + d.slice(2);
  const digits = d.replace(/\D/g, "");
  return digits || toStr(raw);
}

function splitVietnameseName(rawName) {
  const cleaned = toStr(rawName).replace(/\s+/g, " ");
  if (!cleaned) return { firstName: "", lastName: "" };
  const parts = cleaned.split(" ");
  if (parts.length === 1) {
    return { firstName: parts[0], lastName: "" };
  }
  return {
    firstName: parts[parts.length - 1],
    lastName: parts.slice(0, -1).join(" "),
  };
}

// Các trường đã có ô hiển thị riêng trên form "Cập nhật thông tin liên hệ" của My Rever
const MY_REVER_FORM_MAPPED_KEYS = new Set([
  "phone",
  "phonenumber",
  "name",
  "first_name",
  "last_name",
  "email",
  "source",
  "apartment_types",
  "need",
  "nhu_cau",
  "utm_source",
  "utm_campaign",
  "utm_medium",
  "utm_content",
]);

/**
 * Chuyển toàn bộ payload gửi về Worker sang format chuẩn của Rever Lead Intake API,
 * khớp đầy đủ các trường trên form "Cập nhật thông tin liên hệ" của My Rever:
 * - phone, last_name (Họ và tên đệm), first_name (Tên)
 * - email, source (Nguồn), nhu_cau (Nhu cầu), tags
 * - custom_fields (utm_source, utm_campaign, utm_medium, utm_content + toàn bộ 14 cột Sheet)
 * - note (Ghi chú thêm về lead): lưu dạng JSON toàn bộ các trường không có ô riêng trên form My Rever.
 */
export function buildReverIntakePayload(workerPayload) {
  const phone = normalizePhoneForRever(workerPayload.phone);
  const fullName = toStr(workerPayload.name).replace(/\s+/g, " ");
  const { firstName, lastName } = splitVietnameseName(fullName);
  const email = toStr(workerPayload.email);
  const need = toStr(workerPayload.apartment_types ?? workerPayload.need);
  const message = toStr(workerPayload.message);
  const formType = toStr(workerPayload.form_type);
  const submittedAt = toStr(workerPayload.submitted_at);
  const timestamp = toStr(workerPayload.timestamp) || submittedAt;
  const sourceUrl = toStr(workerPayload.source_url);
  const utmSource = toStr(workerPayload.utm_source);
  const utmCampaign = toStr(workerPayload.utm_campaign);
  const utmMedium = toStr(workerPayload.utm_medium);
  const utmContent = toStr(workerPayload.utm_content);
  const utmTerm = toStr(workerPayload.utm_term);

  const sourceText =
    toStr(workerPayload.source) ||
    (formType ? `Palm River - ${formType}` : "Palm River");
  const sourceData = sourceUrl || toStr(workerPayload.page_url);

  // Các trường không có ô riêng trên giao diện form My Rever → đóng gói thành JSON lưu vào note
  const noteData = {
    timestamp,
    submitted_at: submittedAt,
    form_type: formType,
    message,
    source_url: sourceUrl,
    utm_term: utmTerm,
  };

  for (const [key, rawVal] of Object.entries(workerPayload)) {
    if (
      !MY_REVER_FORM_MAPPED_KEYS.has(key) &&
      !(key in noteData) &&
      rawVal != null &&
      toStr(rawVal) !== ""
    ) {
      noteData[key] = toStr(rawVal);
    }
  }

  const note = JSON.stringify(noteData, null, 2);

  const customFields = {
    utm_source: utmSource,
    utm_campaign: utmCampaign,
    utm_medium: utmMedium,
    utm_content: utmContent,
    utm_term: utmTerm,
    timestamp,
    name: fullName,
    phonenumber: phone,
    email,
    need,
    apartment_types: need,
    message,
    form_type: formType,
    source_url: sourceUrl,
    page_url: toStr(workerPayload.page_url),
    referrer: toStr(workerPayload.referrer),
    submitted_at: submittedAt,
  };

  for (const [key, rawVal] of Object.entries(workerPayload)) {
    if (
      !(key in customFields) &&
      key !== "phone" &&
      rawVal != null &&
      toStr(rawVal) !== ""
    ) {
      customFields[key] = toStr(rawVal);
    }
  }

  const payload = {
    phone,
    first_name: firstName,
    source: sourceText,
    custom_fields: customFields,
  };

  if (lastName) payload.last_name = lastName;
  if (email) payload.email = email;
  if (sourceData) payload.source_data = sourceData;
  if (note) payload.note = note;
  if (formType) payload.tags = [formType];
  if (need) {
    payload.nhu_cau = need;
  } else if (message) {
    payload.nhu_cau = message;
  }

  return payload;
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
        console.error("Webhook lỗi:", data);
        if (data?.error) errorMessage = data.error;
      } catch {
        // response không phải JSON, giữ nguyên message mặc định
      }
      return { ok: false, errorMessage };
    }

    let leadId = null;
    try {
      const data = await response.clone().json();
      leadId = data?.id ?? data?.lead_id ?? data?.leadId ?? null;
    } catch {
      // webhook không trả JSON - dùng UUID
    }

    return { ok: true, leadId };
  } catch (err) {
    console.error("submitLead network error:", err);
    return {
      ok: false,
      errorMessage:
        "Không thể kết nối tới máy chủ. Vui lòng kiểm tra mạng và thử lại.",
    };
  }
}

function resolveReverIntakeConfig() {
  const intakeUrl =
    toStr(cmsSetting("lead.reverIntakeUrl", "")) ||
    toStr(import.meta.env.VITE_REVER_INTAKE_URL) ||
    DEFAULT_REVER_INTAKE_URL;
  const intakeKey =
    toStr(cmsSetting("lead.reverIntakeKey", "")) ||
    toStr(import.meta.env.VITE_REVER_INTAKE_KEY) ||
    DEFAULT_REVER_INTAKE_KEY;
  return { intakeUrl, intakeKey };
}

async function sendToReverIntake(workerPayload) {
  const { intakeUrl, intakeKey } = resolveReverIntakeConfig();

  if (!intakeKey || !intakeUrl) {
    return { skipped: true, ok: false };
  }

  const body = JSON.stringify(buildReverIntakePayload(workerPayload));
  const headers = {
    "Content-Type": "application/json",
    "X-Intake-Key": intakeKey,
  };

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REVER_INTAKE_TIMEOUT_MS);

  // Khi dùng endpoint mặc định (my-stag.rever.vn chưa mở CORS header X-Intake-Key),
  // ưu tiên đi qua same-origin proxy /__rever_intake (đã cấu hình trên Nginx VPS & Vite dev)
  // để không phát sinh lỗi đỏ CORS preflight trong DevTools Console.
  const useProxyFirst =
    !intakeUrl.startsWith("/") && intakeUrl === DEFAULT_REVER_INTAKE_URL;

  try {
    let response;
    if (useProxyFirst) {
      response = await fetch("/__rever_intake", {
        method: "POST",
        headers,
        body,
        signal: controller.signal,
      });
      if (response.status === 404 || response.status === 405) {
        response = await fetch(intakeUrl, {
          method: "POST",
          headers,
          body,
          signal: controller.signal,
        });
      }
    } else {
      try {
        response = await fetch(intakeUrl, {
          method: "POST",
          headers,
          body,
          signal: controller.signal,
        });
      } catch (directErr) {
        if (directErr?.name === "AbortError" || intakeUrl.startsWith("/")) {
          throw directErr;
        }
        response = await fetch("/__rever_intake", {
          method: "POST",
          headers,
          body,
          signal: controller.signal,
        });
      }
    }

    let data = null;
    try {
      data = await response.json();
    } catch {
      // response không phải JSON
    }

    if (!response.ok) {
      console.error("[Rever Intake] API trả lỗi:", response.status, data);
      return {
        ok: false,
        errorMessage:
          data?.error_msg || "Gửi thông tin thất bại. Vui lòng thử lại.",
      };
    }

    return { ok: true, data };
  } catch (err) {
    console.error("[Rever Intake] Lỗi kết nối:", err);
    return {
      ok: false,
      errorMessage:
        "Không thể kết nối tới máy chủ. Vui lòng kiểm tra mạng và thử lại.",
    };
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Gửi thông tin lead từ form (PopUp, GetInfor, CSBH...) song song lên Cloudflare Worker và Rever Lead Intake API.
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
  const { intakeKey } = resolveReverIntakeConfig();
  const hasReverKey = Boolean(intakeKey);

  if (!LEAD_WEBHOOK_URL && !hasReverKey) {
    console.error(
      "VITE_LEAD_WEBHOOK_URL và VITE_REVER_INTAKE_KEY chưa được cấu hình trong .env",
    );
    return {
      success: false,
      error: "Cấu hình hệ thống chưa đầy đủ. Vui lòng thử lại sau.",
    };
  }

  const tracking = getTrackingData();
  const clickIds = getClickIds();
  const submittedAt = new Date().toISOString();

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
    gclid: clickIds.gclid,
    gbraid: clickIds.gbraid,
    wbraid: clickIds.wbraid,
    ttclid: clickIds.ttclid,
    fbclid: clickIds.fbclid,

    // (Tuỳ chọn) visitor_id/session_id để nối lead <-> hành trình.
    // Mặc định là {} (không thêm field nào) trừ khi bật VITE_TRACK_ATTACH_IDS=1.
    ...getTrackingIds(),
  };

  const [workerResult, reverResult] = await Promise.all([
    sendToWorker(workerPayload),
    sendToReverIntake(workerPayload),
  ]);

  const primaryOk = LEAD_WEBHOOK_URL ? workerResult.ok : reverResult.ok;
  if (!primaryOk) {
    return {
      success: false,
      error:
        workerResult.errorMessage ||
        reverResult.errorMessage ||
        "Gửi thông tin thất bại. Vui lòng thử lại.",
    };
  }

  const leadId = workerResult.leadId ?? null;

  // dataLayer → GTM → GA4 generate_lead + Google Ads conversion chính (+ Enhanced Conversions)
  pushGenerateLead({
    formType: leadData.formType,
    apartmentTypes: leadData.apartmentTypes,
    leadSource: tracking.utm_source || channelOf(tracking, clickIds),
    leadId: leadId != null ? String(leadId) : null,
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
