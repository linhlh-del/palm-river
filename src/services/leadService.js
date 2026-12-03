// src/services/leadService.js
// Gửi lead (form liên hệ) tới Cloudflare Worker (lead-webhook-worker),
// Worker sẽ forward dữ liệu sang Google Sheet (Apps Script webhook) đứng phía sau.

import { cmsLeadEndpoint } from '../cms/content';
import { cmsTrack } from '../cms/tracker';
const LEAD_WEBHOOK_URL = cmsLeadEndpoint || import.meta.env.VITE_LEAD_WEBHOOK_URL;
import { getTrackingData, getClickIds } from "../utils/leadTracking";
import { pushGenerateLead } from "../utils/gtm";
import { track, getTrackingIds } from "../utils/tracker";

/**
 * Gửi thông tin lead từ form (PopUp, GetInfor, CSBH...) lên Cloudflare Worker.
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
    console.error("VITE_LEAD_WEBHOOK_URL chưa được cấu hình trong .env");
    return {
      success: false,
      error: "Cấu hình hệ thống chưa đầy đủ. Vui lòng thử lại sau.",
    };
  }

  const tracking = getTrackingData();
  const clickIds = getClickIds();

  try {
    const response = await fetch(LEAD_WEBHOOK_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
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
        submitted_at: new Date().toISOString(),

        // Full URL user đang đứng khi vào site lần đầu (first-touch) - dùng để tracking nguồn
        source_url: tracking.sourceUrl,
        page_url: typeof window !== "undefined" ? window.location.href : null,
        referrer: typeof document !== "undefined" ? document.referrer || null : null,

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
      }),
    });

    if (!response.ok) {
      // Worker trả lỗi có cấu trúc (vd: thiếu name/phone) -> đọc message nếu có
      let errorMessage = "Gửi thông tin thất bại. Vui lòng thử lại.";
      try {
        const data = await response.json();
        console.error("Webhook lỗi:", data);
        if (data?.error) errorMessage = data.error;
      } catch {
        // response không phải JSON, giữ nguyên message mặc định
      }
      return { success: false, error: errorMessage };
    }

    // id lead do webhook trả về (nếu có) → transaction_id để Google Ads loại trùng
    let leadId = null;
    try {
      const data = await response.clone().json();
      leadId = data?.id ?? data?.lead_id ?? data?.leadId ?? null;
    } catch {
      // webhook không trả JSON - dùng UUID
    }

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

    cmsTrack('lead', leadData.formType ?? 'unknown');
    return { success: true };
  } catch (err) {
    // Lỗi mạng (Worker down, mất kết nối...)
    console.error("submitLead network error:", err);
    return {
      success: false,
      error:
        "Không thể kết nối tới máy chủ. Vui lòng kiểm tra mạng và thử lại.",
    };
  }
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
