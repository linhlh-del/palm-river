# Tài liệu Chi tiết Event Tracking — Palm River (`canho-palmriver.vn`)

> **Cập nhật:** 07/12/2026  
> **Phạm vi:** Landing page `canho-palmriver.vn` (repo `palm-river-mkt`).  
> **Tài liệu kỹ thuật cài đặt liên quan:** [TRACKING-SETUP.md](./TRACKING-SETUP.md)

---

## 1. Tổng quan kiến trúc đo lường

Website `canho-palmriver.vn` đang chạy **2 luồng đo lường song song** (độc lập, không làm trùng nhau):

1. **Luồng chính — Marketing & Analytics (GTM → GA4 / Google Ads / Clarity):**
   - Code website (`src/utils/gtm.js`, `src/utils/useRouteTracking.js`, `src/services/leadService.js`) **chỉ đẩy sự kiện vào `window.dataLayer`**.
   - **GTM Container:** `GTM-56ZJ56CW` (tài khoản `ldp-rever`, bản hiện tại: **Version 4**).
   - **GA4 Property chính thức:** tài khoản **REVER**, Property `557594184`, Measurement ID **`G-0ESR0ZGDPK`**.
   - **Google Ads:**
     - Conversion chính: `AW-18110702521` (Lead form + Enhanced Conversions).
     - Remarketing (tách riêng từ GTM v4): `AW-18452588009`, `AW-18452592122`, `AW-18452594312`, `AW-18452714254`.
   - **Microsoft Clarity:** ID `ytft1y7ooe` (xem heatmap, session recording).
   - **Bảo vệ dữ liệu:**
     - Mọi trigger GTM chỉ chạy khi `Page Hostname` khớp `^(www\.)?canho-palmriver\.vn$` (localhost / domain test không gửi dữ liệu).
     - **Lọc traffic nội bộ:** mở trang kèm `?no_track=1` sẽ lưu vào `localStorage` và đẩy `traffic_type = "internal"` lên `dataLayer` để GA4 lọc bỏ (tắt lại bằng `?no_track=0`).
     - Mọi event GA4 đều tự động gắn thêm chiều có sẵn `content_group` (từ biến GTM `RT - content_group`: *Trang chủ / Tin tức - danh sách / Tin tức - bài viết / Cảm ơn / Khác*).

2. **Luồng phụ — Dashboard Realtime của CMS (`src/cms/tracker.js`):**
   - Gửi trực tiếp về Supabase Edge Function `collect` (không qua GTM/GA4) để hiển thị lượng người đang online, nguồn truy cập và hành vi cơ bản ngay trong `landing-cms`.

---

## 2. Bảng tổng hợp 10 sự kiện chính (GTM → GA4)

| # | Event trong `dataLayer` | Event gửi lên GA4 | Key Event (GA4) | Nhóm mục đích | Nguồn kích hoạt |
|---|---|---|---|---|---|
| 1 | `virtual_page_view` | `page_view` | Không | Lưu lượng & điều hướng | `src/utils/useRouteTracking.js` |
| 2 | `section_view` | `section_view` | Không | Mức độ đọc nội dung | `src/utils/gtm.js` |
| 3 | *(GTM Scroll Depth)* | `scroll` | Không | Độ sâu cuộn trang | Trigger GTM (25/50/75/90%) |
| 4 | `click_call` | `click_call` | **Có** | Liên hệ nóng (Hotline) | `src/utils/gtm.js` |
| 5 | `click_zalo` | `click_zalo` | **Có** | Liên hệ nóng (Zalo) | `src/utils/gtm.js` |
| 6 | `click_cta` | `click_cta` | Không | Tương tác nút / link | `src/utils/gtm.js` |
| 7 | `popup_open` | `popup_open` | Không | Mở form popup / Bảng giá | `src/App.jsx` → `src/utils/gtm.js` |
| 8 | `form_start` | `form_start` | Không | Bắt đầu điền form | `src/utils/gtm.js` |
| 9 | `generate_lead` | `generate_lead` | **Có (+ Ads Conv)** | Chuyển đổi lead thật | `src/services/leadService.js` → `src/utils/gtm.js` |
| 10 | `web_vitals` | `web_vitals` | Không | Hiệu năng trải nghiệm (RUM) | `src/utils/gtm.js` (`web-vitals`) |

---

## 3. Chi tiết từng sự kiện & Use cases đi kèm

### 3.1. `page_view` (dataLayer: `virtual_page_view`)
- **Khi nào bắn:** Khi khách tải trang lần đầu và mỗi lần chuyển route trong SPA (`/`, `/tin-tuc`, `/tin-tuc/:slug`, `/thank-you`).
- **Chống đếm trùng:**
  - `useRouteTracking.js` chặn bắn 2 lần liên tiếp cùng 1 `pathname` (tránh lỗi StrictMode).
  - Tag `Google tag - GA4` trong GTM đặt `send_page_view = false` và tắt *Page changes based on browser history events* trong Enhanced Measurement để không bị đếm đôi.
- **Tham số gửi lên GA4:**
  - `page_path`: đường dẫn gọn (vd. `/`, `/tin-tuc/chinh-sach-ban-hang`).
  - `page_location`: URL đầy đủ (gồm query UTM).
  - `page_title`: tiêu đề trang sau khi component con đã cập nhật `document.title`.
  - `content_group`: nhóm nội dung (*Trang chủ / Tin tức - danh sách / Tin tức - bài viết / Cảm ơn / Khác*).
- **Use cases:**
  - Đo chính xác lượt xem từng trang và bài viết SEO trong SPA mà không bị sót khi khách chuyển trang nội bộ.
  - Phân tích tỷ lệ khách từ bài viết `/tin-tuc/:slug` quay về trang chủ `/` hoặc đi tới `/thank-you`.
  - Gom nhóm báo cáo theo `content_group` để so sánh hiệu quả giữa **Trang chủ** và **Khu vực Tin tức**.

---

### 3.2. `section_view`
- **Khi nào bắn:** Khi một section chính hiển thị **≥ 40%** diện tích (hoặc ≥ 40% chiều cao màn hình với section quá dài) trong **≥ 1 giây** (`SECTION_DWELL_MS = 1000ms`). Mỗi section chỉ bắn **tối đa 1 lần / trang**.
- **Tham số:**
  - `section_id`: 1 trong 6 section cố định trên trang chủ:
    - `tong-quan` (Tổng quan dự án)
    - `map` (Vị trí / Bản đồ)
    - `mat-bang-tong-the` (Mặt bằng tổng thể)
    - `tien-ich` (Tiện ích)
    - `tin-tuc` (Tin tức)
    - `lien-he` (Form liên hệ cuối trang)
- **Use cases:**
  - **Tìm điểm rơi nội dung (Drop-off Analysis):** biết khách đọc tới mục nào thì rời trang (vd: 80% xem `tong-quan`, 60% xem `map`, nhưng chỉ 25% xuống tới `mat-bang-tong-the` → cần rút gọn hoặc tối ưu phần trên).
  - **Đánh giá mức độ quan tâm thực sự:** yêu cầu dừng lại ≥ 1 giây nên loại bỏ trường hợp khách kéo vèo qua trang mà không đọc.
  - **Tối ưu thứ tự section trên CMS:** xem section nào thường dẫn đến hành động `click_call` / `popup_open` / `generate_lead` nhiều nhất để đẩy lên vị trí nổi bật hơn.

---

### 3.3. `scroll` (GTM Scroll Depth)
- **Khi nào bắn:** Do trigger **Scroll Depth** của GTM tự kích hoạt khi người dùng cuộn đạt các mốc **25%**, **50%**, **75%**, **90%** chiều dài trang.
- **Chống đếm trùng:** Tắt mục *Scrolls* trong GA4 Enhanced Measurement (vì mặc định GA4 chỉ đo mốc 90%, bật chung sẽ đếm đôi ở mốc 90%).
- **Tham số:**
  - `percent_scrolled`: `25` | `50` | `75` | `90`.
- **Use cases:**
  - Đo độ sâu đọc bài trên các trang `/tin-tuc/:slug` (nơi không có 6 `section_id` của trang chủ).
  - Kết hợp với nguồn quảng cáo (`Session source / medium`) để phát hiện traffic rác / click ảo (ví dụ: chiến dịch Ads có tỷ lệ cuộn ≥ 25% cực thấp → cần kiểm tra lại target hoặc từ khoá).

---

### 3.4. `click_call` *(Key Event)*
- **Khi nào bắn:** Khi người dùng bấm bất kỳ thẻ `a[href^="tel:"]` nào trên trang (hotline hiện tại: `0934 483 138`).
- **Tham số:**
  - `cta_location`: vị trí của nút gọi — `floating` (nút nổi góc màn hình), `header`, `footer`, `form`, `<section_id>`, hoặc `other`.
- **Use cases:**
  - **Đo chuyển đổi cuộc gọi (Micro/Macro Conversion):** theo dõi tổng nhu cầu gọi tư vấn trực tiếp, đặc biệt quan trọng trên thiết bị Mobile.
  - **So sánh hiệu quả vị trí đặt hotline:** biết nút gọi nổi (`floating`) hay số điện thoại ở `footer` / `header` mang lại nhiều lượt bấm hơn.
  - **Tối ưu Google Ads (Secondary Conversion):** gắn làm conversion phụ trong Google Ads để theo dõi chiến dịch nào sinh nhiều lượt bấm gọi.

---

### 3.5. `click_zalo` *(Key Event)*
- **Khi nào bắn:** Khi người dùng bấm bất kỳ link nào chứa `zalo.me` (ví dụ nút Chat Zalo nổi).
- **Tham số:**
  - `cta_location`: vị trí nút bấm (`floating`, `footer`, `<section_id>`, ...).
- **Use cases:**
  - **Đo chuyển đổi kênh chat Zalo:** tại Việt Nam, rất nhiều khách BĐS thích nhắn Zalo thay vì điền form hoặc gọi điện; event này giúp không bị "mù" dữ liệu ở nhóm khách này.
  - **So sánh hành vi khách theo kênh Ads:** đánh giá nhóm khách từ Facebook / Google Search chuộng nhắn Zalo hay điền form hơn để điều chỉnh CTA phù hợp.

---

### 3.6. `click_cta`
- **Khi nào bắn:** Khi người dùng bấm vào bất kỳ `a`, `button`, `[role="button"]` nào **không phải** link `tel:`, **không phải** `zalo.me`, và **không phải** nút `submit` của form (vì submit form đã đo bằng `form_start` và `generate_lead`).
- **Tham số:**
  - `cta_location`: vị trí phần tử (`floating`, `header`, `footer`, `form`, `<section_id>`, `other`).
  - `cta_text`: chữ hiển thị / `aria-label` / `title` của nút (tối đa 100 ký tự; nếu trống ghi `(không có chữ)`).
  - `link_url`: URL đích đã bỏ phần query string (rỗng nếu là button không có `href` hoặc link `#anchor`).
  - `outbound`: `"yes"` nếu mở sang domain ngoài, `"no"` nếu nội bộ.
- **Use cases:**
  - **Đo hiệu quả từng nút kêu gọi hành động:** biết nút "Nhận Bảng Giá", "Đăng ký tham quan", các mục trên menu header, hoặc thẻ bài viết nào được bấm nhiều nhất.
  - **Kiểm tra link ngoài (Outbound):** theo dõi khách có bấm ra Facebook, YouTube, Instagram ở footer hay không.
  - **Phát hiện nút "chết" / ít người chú ý:** nếu một nút CTA quan trọng có rất ít lượt `click_cta` dù `section_view` của section đó cao → cần đổi màu, vị trí hoặc câu chữ CTA.

---

### 3.7. `popup_open`
- **Khi nào bắn:** Khi modal/popup đăng ký tư vấn được mở (`App.jsx` gọi `trackPopupOpen()`).
- **Phân loại tự động:** Nếu ngay trước đó khách bấm từ khu vực `floating` (nút "Bảng Giá" nổi), code tự gắn `form_type = "bang-gia"`; các trường hợp còn lại gắn `form_type = "popup"`.
- **Tham số:**
  - `form_type`: `"bang-gia"` | `"popup"`.
  - `cta_location`: vị trí nút vừa bấm để mở popup (`floating`, `header`, `tong-quan`, ...).
- **Use cases:**
  - **Đo tỷ lệ mở popup → điền form (`popup_open` → `form_start` → `generate_lead`):**
    - Nếu `popup_open` cao nhưng `form_start` thấp → thiết kế popup, tiêu đề ưu đãi hoặc số trường thông tin đang làm khách ngại điền.
  - **Đo sức hút của nút "Bảng Giá" nổi (`bang-gia`):** biết riêng nút Bảng Giá mang lại bao nhiêu lượt mở form so với các nút mở popup khác trên trang.

---

### 3.8. `form_start`
- **Khi nào bắn:** Lần đầu tiên người dùng focus vào bất kỳ ô nhập liệu (`input`, `select`, `textarea`) nào bên trong một `<form>`. Mỗi form chỉ bắn **1 lần duy nhất** (dùng `WeakSet` chống lặp khi khách chuyển qua lại giữa các ô).
- **Tham số:**
  - `form_type` (đã chuẩn hoá qua `normalizeFormType`):
    - `"section"`: form nhúng trên trang chủ (`GetInfor` mặc định `getinfor` → chuẩn hoá thành `section`).
    - `"popup"`: form trong popup mở từ các nút trên trang.
    - `"bang-gia"`: form trong popup mở từ nút "Bảng Giá" nổi (`floating`).
    - `"footer_news"`: form nhúng ở cuối trang chi tiết bài viết tin tức (`NewsDetailPage`).
- **Use cases:**
  - **Tính tỷ lệ bỏ form (Form Abandonment Rate):** so sánh `form_start` với `generate_lead` theo từng `form_type`.
    - Nếu `form_start` cao nhưng `generate_lead` thấp → kiểm tra ngay lỗi validate form, lỗi webhook/mạng, hoặc form yêu cầu quá nhiều thông tin khiến khách bỏ dở.
  - **So sánh hiệu quả vị trí form:** biết form cuối bài tin tức (`footer_news`), form trên trang chủ (`section`), hay form popup (`bang-gia` / `popup`) có tỷ lệ hoàn tất cao nhất.

---

### 3.9. `generate_lead` *(Key Event chính + Google Ads Conversion)*
- **Khi nào bắn:** **CHỈ bắn sau khi** `submitLead()` gửi dữ liệu tới Cloudflare Worker webhook (song song với Rever Lead Intake proxy `/__rever_intake`) và nhận về HTTP `2xx` thành công (`src/services/leadService.js`).
- GTM map các tham số sự kiện `lead_id`, `ga_client_id`, `ga_session_id` và `visitor_id` khi khác `ga_client_id`. Các sự kiện khác tiếp tục gửi thông tin tương tác riêng.
- Google Ads dùng `transaction_id = lead_id` cho Order ID và `user_data` cho Enhanced Conversions. Tag GA4 duy trì user property `has_lead`.
- Trang cảm ơn và phản hồi Worker đánh dấu trùng số điện thoại không phát thêm chuyển đổi.

### 3.10. `web_vitals`
- **Khi nào bắn:** Tự động đo 3 chỉ số **Core Web Vitals** từ trình duyệt người dùng thật (RUM) thông qua thư viện `web-vitals`:
  - **LCP** (Largest Contentful Paint — tốc độ hiển thị nội dung chính)
  - **INP** (Interaction to Next Paint — độ mượt khi bấm tương tác)
  - **CLS** (Cumulative Layout Shift — độ giật/nhảy bố cục)
- **Tham số:**
  - `metric_name`: `"LCP"` | `"INP"` | `"CLS"`.
  - `metric_value`: số nguyên làm tròn (LCP & INP tính bằng `ms`; riêng **CLS nhân 1000** để lưu số nguyên, vd. CLS `0.05` → `50`).
  - `metric_rating`: `"good"` | `"needs-improvement"` | `"poor"`.
  - `metric_id`: ID duy nhất của lần đo.
- **Use cases:**
  - **Giám sát tốc độ thật trên mạng 4G / điện thoại yếu:** PageSpeed Insights chỉ là đo giả lập; `web_vitals` cho thấy trải nghiệm thật của khách đang bấm quảng cáo.
  - **Phát hiện sụt giảm hiệu năng sau khi đổi ảnh trên CMS:** nếu sau khi thay ảnh hero/banner mà `LCP` chuyển sang `poor` (> 4000ms), đội kỹ thuật phát hiện và nén lại ảnh kịp thời để không làm tăng tỷ lệ thoát trang (Bounce Rate).

---

## 4. Các Use Case Phễu Chuyển Đổi (Funnel) kết hợp nhiều Event

Trong GA4 (**Explore → Funnel exploration**), bạn có thể dựng 4 phễu tiêu chuẩn sau từ bộ event trên:

1. **Phễu Form trên trang chủ:**  
   `page_view` (`content_group = Trang chủ`) → `section_view` (`lien-he`) → `form_start` (`form_type = section`) → `generate_lead`  
   *Mục đích:* Xem khách có cuộn xuống tới form cuối trang không, và tỷ lệ hoàn tất form.

2. **Phễu Popup / Bảng Giá:**  
   `page_view` → `click_cta` (nút Bảng Giá / Đăng ký) → `popup_open` (`form_type = bang-gia` hoặc `popup`) → `form_start` → `generate_lead`  
   *Mục đích:* Đánh giá hiệu quả của nút Bảng Giá nổi và tỷ lệ rơi ở bước mở popup.

3. **Phễu Liên hệ nóng (Call / Zalo):**  
   `page_view` → `section_view` (bất kỳ) → `click_call` hoặc `click_zalo`  
   *Mục đích:* Đo nhóm khách không thích điền form mà liên hệ trực tiếp với sale.

4. **Phễu Content SEO (Tin tức → Lead):**  
   `page_view` (`content_group = Tin tức - bài viết`) → `scroll` (`percent_scrolled = 50` hoặc `75`) → `form_start` (`form_type = footer_news`) → `generate_lead`  
   *Mục đích:* Chứng minh bài viết SEO nào thực sự đọc sâu và mang về lead.

---

## 5. Các Tag bổ trợ trong GTM & Dữ liệu kèm Payload Lead

### 5.1. Tag bổ trợ trong `GTM-56ZJ56CW` (Version 4)
- **Google tag - GA4 (`G-0ESR0ZGDPK`):** khởi tạo GA4, `send_page_view = false`, truyền `traffic_type`.
- **Google tag - Google Ads (`AW-18110702521`):** tag Ads chính.
- **Conversion Linker:** lưu thông tin click quảng cáo vào first-party cookie.
- **Google Ads - Lead form:** bắn theo `CE - generate_lead` (label `gLvNCK6mlIIdEPrr8N5E`), có `orderId = transaction_id` và Enhanced Conversions (`user_data.phone_number`).
- **Google Ads - Click gọi / Click Zalo:** đang để trạng thái **Pause** (chờ dán label conversion phụ nếu cần đo trong Google Ads).
- **4 Tag Google Ads Remarketing** *(thêm ở Version 4, trigger `All Pages - canho-palmriver.vn`)*:
  - `AW-18452588009`, `AW-18452592122`, `AW-18452594312`, `AW-18452714254`.
- **Microsoft Clarity (`ytft1y7ooe`):** quay phiên thao tác & bản đồ nhiệt.

### 5.2. Dữ liệu tracking gửi song song về Lead Worker & Rever Lead Intake API (`src/services/leadService.js`)
Mỗi lần khách gửi form, website gửi **song song** tới 2 đích:
1. **Cloudflare Worker (`VITE_LEAD_WEBHOOK_URL`)** → ghi Google Sheet (`RAW_LEAD`) & CMS.
2. **Same-origin Proxy (`POST /__rever_intake`)** → Nginx (Production VPS, đọc khoá từ `/etc/nginx/snippets/rever-intake-key.conf` `chmod 600`) hoặc Vite dev proxy (`REVER_INTAKE_KEY` server-only) tự đính kèm header `X-Intake-Key` ở tầng server và chuyển tiếp tới **Rever Lead Intake API** (`/api/lead-distribution/public/lead/intake`) — **không lộ API key hay URL nội bộ ra trình duyệt**.

Ngoài thông tin liên hệ (`name` tự động tách `last_name` + `first_name`, `phone` chuẩn hoá `0xxxxxxxxx`, `email`, `nhu_cau`, `source`), payload luôn đính kèm:
- Dùng `lead_id` chung giữa API, Sheet và GA4. Rever nhận mã đối soát trong `custom_fields`.
- Cookie first-party giữ bộ `gclid`, `gbraid`, `wbraid` của lượt click Google Ads mới nhất trong tối đa 90 ngày. `clicked_at` là thời điểm landing page lần đầu thấy mã. `submitted_at` ghi lúc bấm gửi.
- Cấu hình public site key v3 qua `VITE_RECAPTCHA_SITE_KEY` khi build và secret `RECAPTCHA_SECRET_KEY` tại Worker. Worker kiểm tra token, action và hostname, ghi điểm đã xác minh vào Sheet. Nếu thiếu cấu hình hoặc xác minh lỗi, ô điểm để trống và khách vẫn gửi được form.

---

## 6. Luồng phụ: CMS Analytics (`src/cms/tracker.js` → Supabase `collect`)

Luồng này phục vụ riêng cho **Dashboard trong `landing-cms`** (không gửi sang GA4/Google Ads), không lưu PII (dùng chung chính mã `visitor_id` = `cms_vid` và `session_id` = `cms_sid` với `gtm.js`, hết hạn phiên sau 30 phút không tương tác):

| Event CMS | Khi nào bắn | Mục đích trên Dashboard CMS |
|---|---|---|
| `pageview` | Khi mở trang / đổi route | Đếm lượt xem, nguồn truy cập (`paid`, `organic`, `social`, `zalo`, `referral`, `direct`), thiết bị |
| `heartbeat` | Mỗi 30 giây khi tab đang hiển thị (`visible`) | Tính số **người đang online realtime** trên website |
| `section_view` | Khi `section[id]` hoặc `#tien-ich` hiện ≥ 40% | Thống kê mức độ quan tâm từng section ngay trên CMS |
| `cta_click` | Bấm nút `tel:`, `zalo.me`, link ngoài, button khác | Thống kê nhanh lượt bấm gọi / Zalo / CTA |
| `lead` | Khi `submitLead()` gửi thành công | Đếm tổng số lead chuyển đổi theo `formType` |
| `leave` | Khi đóng tab / rời trang (`pagehide`) | Xả hàng đợi sự kiện và kết thúc phiên |

---

## 7. Định danh Xuyên suốt & Hướng dẫn Tra ngược Hành trình của Từng Lead

Từ dòng trong `RAW_LEAD`, dùng `lead_id` để đối chiếu sự kiện `generate_lead`. Cặp `ga_client_id` và `ga_session_id` xác định trình duyệt và phiên GA4 khi Google tag có dữ liệu. `visitor_id` liên kết với CMS. Mã phiên CMS `session_id` được lưu riêng.

Trên container đang dùng, cập nhật các biến Data Layer Variable và tag GA4 tương ứng theo `gtm-canho-palmriver-vn.json`. Kiểm tra Workspace Changes trước khi publish để bảo toàn các thay đổi live về remarketing.

## 8. Checklist kiểm tra nhanh (QA)

1. **Tắt tính vào dữ liệu thật khi test:** mở `https://canho-palmriver.vn/?no_track=1` (xác nhận `localStorage.getItem('no_track') === '1'`).
2. **Kiểm tra Network (DevTools → lọc `collect` & `__rever_intake`):**
   - Thấy request tới GA4 có `tid=G-0ESR0ZGDPK` *(lưu ý: nếu `gtag/js?id=G-0ESR0ZGDPK` trả 404 do chờ Bước 2 tách Google tag REVER thì cần hoàn tất Bước 2 trong `TIEN-DO-GA4-GUI-NHAM-PALM-RIVER.md` để luồng GA4 thông suốt trở lại)*.
   - Thấy 4 request remarketing `rmkt/collect/18452588009`, `…592122`, `…594312`, `…714254`.
   - Khi gửi form: request `POST /__rever_intake` trả `200 {"status":"queued"}` và **tuyệt đối không có header `X-Intake-Key`** ở phía trình duyệt.
3. **Kiểm tra `dataLayer` & định danh trong Console:**
   - Trong GTM Preview, kiểm tra danh sách tham số GA4 của `generate_lead`, mã phiên GA4, điều kiện bỏ `visitor_id` trùng, và Order ID của Google Ads.
4. Đối chiếu `lead_id` với dòng Sheet, kiểm tra click ID và thời điểm đã lưu sau khi người dùng đổi trang.
