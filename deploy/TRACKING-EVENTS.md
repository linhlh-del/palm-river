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
- **Chống đếm trùng & Bảo mật PII:**
  - Trang `/thank-you` **KHÔNG** bắn conversion (tránh khách F5 trang cảm ơn bị đếm trùng lead).
  - Trước khi gửi webhook, `submitLead()` sinh một mã **`lead_id`** (UUID v4) dùng thống nhất cho cả **My Rever (`note` JSON & `custom_fields.lead_id`)**, **Worker / Google Sheet**, **`transaction_id` trên GA4** và **Order ID (`oid`) trên Google Ads** (nếu Worker trả về `id` riêng sẽ ưu tiên dùng `id` đó).
  - Đồng bộ bộ định danh ẩn danh **`user_id` / `visitor_id`** (`cms_vid`), **`session_id`** (`cms_sid`) và **`ga_client_id`** (đọc từ cookie `_ga`) vào cả `dataLayer`, Clarity Custom Tags lẫn JSON `note` của lead trên My Rever để tra ngược hành trình 1-1.
  - Gửi kèm `user_data: { phone_number: "+84..." }` (chuẩn E.164) phục vụ **Google Ads Enhanced Conversions** (GTM tự hash SHA-256), sau đó lập tức xoá `user_data: undefined` khỏi model `dataLayer` để không rò rỉ SĐT sang các tag sau.
  - Trên GA4, tag này đồng thời gắn User Property `has_lead = "yes"`.
- **Tham số đẩy vào `dataLayer` & gửi lên GA4:**
  - `form_type`: `"section"` | `"popup"` | `"bang-gia"` | `"footer_news"`.
  - `apartment_type`: loại căn hộ khách chọn (vd. `"Căn hộ 2 PN, Duplex"`, hoặc rỗng nếu không chọn).
  - `lead_source`: ưu tiên `utm_source` (first-touch); nếu không có thì suy ra từ click ID / referrer (`google_ads`, `facebook`, `tiktok`, `organic`, hostname referrer, hoặc `(direct)`).
  - `transaction_id` (và `lead_id`): mã UUID duy nhất của lượt gửi lead — khớp 100% với `lead_id` lưu trên My Rever & Google Ads `oid`.
  - `user_id` & `visitor_id`: mã định danh trình duyệt ẩn danh (`cms_vid` trong `localStorage`) — đã được đẩy sẵn vào `dataLayer` ngay từ đầu phiên (`initGtmEvents()`) cho mọi event trước đó.
  - `session_id`: mã phiên truy cập hiện tại (`cms_sid` trong `sessionStorage`, TTL 30 phút).
  - `ga_client_id`: mã Client ID gốc của GA4 đọc từ cookie `_ga` (vd. `"1718681953.1796639032"`).
  - *(User Property)* `has_lead = "yes"`.
- **Use cases:**
  - **Đo KPI chính xác 100% khớp Google Sheet / My Rever:** vì chỉ bắn khi webhook lưu thành công, loại bỏ hoàn toàn lead ảo do bấm submit lỗi hoặc F5 trang `/thank-you`.
  - **Tra ngược 100% hành trình của từng khách hàng để lại SĐT:** từ 1 lead trên My Rever, lấy `ga_client_id` hoặc `visitor_id` tra trên GA4 **User Explorer** / **CMS Analytics** / **Microsoft Clarity** để biết khách đó vào từ bài viết nào, xem những section nào, cuộn bao nhiêu % trước khi chốt form (xem chi tiết mục 7).
  - **Tối ưu thuật toán máy học Google Ads (Smart Bidding / Enhanced Conversions):** Google Ads nhận được chuyển đổi thật kèm SĐT hash và `transaction_id`, giúp tăng độ khớp chuyển đổi và giảm giá CPL.
  - **Phân tích sản phẩm khách quan tâm:** dùng chiều `apartment_type` để biết khách từ kênh nào đang hỏi nhiều 1PN / 2PN / 3PN / Duplex.
  - **Loại trừ remarketing cho khách đã để lại số:** dùng User Property `has_lead = yes` trong GA4 tạo Audience để loại trừ khách đã gửi form khỏi các chiến dịch quảng cáo bám đuổi (tiết kiệm ngân sách Ads).

---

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
   `page_view` (`content_group = Trang chủ`) → `section_view` (`lien-he`) → `form_start` (`form_type = section`) → `generate_lead` (`form_type = section`)  
   *Mục đích:* Xem khách có cuộn xuống tới form cuối trang không, và tỷ lệ hoàn tất form.

2. **Phễu Popup / Bảng Giá:**  
   `page_view` → `click_cta` (nút Bảng Giá / Đăng ký) → `popup_open` (`form_type = bang-gia` hoặc `popup`) → `form_start` → `generate_lead`  
   *Mục đích:* Đánh giá hiệu quả của nút Bảng Giá nổi và tỷ lệ rơi ở bước mở popup.

3. **Phễu Liên hệ nóng (Call / Zalo):**  
   `page_view` → `section_view` (bất kỳ) → `click_call` hoặc `click_zalo`  
   *Mục đích:* Đo nhóm khách không thích điền form mà liên hệ trực tiếp với sale.

4. **Phễu Content SEO (Tin tức → Lead):**  
   `page_view` (`content_group = Tin tức - bài viết`) → `scroll` (`percent_scrolled = 50` hoặc `75`) → `form_start` (`form_type = footer_news`) → `generate_lead` (`form_type = footer_news`)  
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
- **Bộ 4 mã định danh xuyên suốt:** `lead_id`, `visitor_id`, `session_id`, `ga_client_id`.
- **First-touch UTM:** `utm_source`, `utm_campaign`, `utm_medium`, `utm_content`, `utm_term`, `source_url` (URL lần đầu khách vào site).
- **Ngữ cảnh hiện tại:** `page_url`, `referrer`, `form_type`, `submitted_at`.
- **Click ID quảng cáo (lưu 90 ngày):** `gclid`, `gbraid`, `wbraid`, `ttclid`, `fbclid` — dùng để đối soát nguồn lead và **import Offline Conversion** (lead chất lượng / đã cọc) ngược lại lên Google Ads, Meta, TikTok.
- **Trên My Rever ("Ghi chú thêm về lead" — trường `note`):** toàn bộ các trường không có ô hiển thị riêng trên popup My Rever (`lead_id`, `visitor_id`, `session_id`, `ga_client_id`, `timestamp`, `submitted_at`, `form_type`, `message`, `source_url`, `utm_term`, `page_url`, `referrer`, Click IDs...) được đóng gói dạng **JSON chuẩn (`JSON.stringify(..., null, 2)`)** lưu trực tiếp vào `note`.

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

Ngay khi khách truy cập trang (`initGtmEvents()`), hệ thống cấp/đọc bộ định danh ẩn danh và giữ xuyên suốt cho tới lúc khách gửi form (`submitLead()`). Khi mở một lead trên **My Rever** (ô *Ghi chú thêm về lead* dạng JSON), bạn sẽ thấy 4 mã ở ngay đầu JSON:

```json
{
  "lead_id": "d3b1c398-ba60-46b9-8636-bc85d4752dca",
  "visitor_id": "8f14e45f-ceea-467a-a837-52019372a1b4",
  "session_id": "2c91a01b-7d3e-4f12-9a10-6182c9e01f22",
  "ga_client_id": "1718681953.1796639032",
  ...
}
```

### 7.1. Bảng đối chiếu 4 mã định danh trên các hệ thống

| Mã trong `note` (My Rever / Worker) | Nguồn sinh / Lưu trữ ở trình duyệt | Hệ thống Analytics tương ứng | Dùng để tra cứu thông tin gì? |
|---|---|---|---|
| **`ga_client_id`** | Cookie `_ga` của GA4 (`GA1.1.<cid>` → `<cid>`) | **Google Analytics 4** (*Effective user ID / App-instance ID*) | Tra **ngay lập tức** trên **GA4 → Explore → User Explorer** (không phụ thuộc cấu hình GTM) để xem toàn bộ lịch sử các phiên, bài viết đã đọc, `section_view`, `% scroll`, `click_cta` trước khi điền form. |
| **`visitor_id`** | `localStorage['cms_vid']` (UUID v4) | **GA4 (`user_id` & `visitor_id`)** · **CMS Supabase (`cms_events.visitor_id`)** · **Microsoft Clarity** | Định danh xuyên phiên: khớp 1-1 với `user_id` trong `dataLayer` của GTM, bảng `cms_events` của CMS, và Custom Tag `visitor_id` trên Clarity. |
| **`session_id`** | `sessionStorage['cms_sid']` (TTL 30 phút) | **CMS Supabase (`cms_events.session_id`)** · `dataLayer` | Lọc chính xác các hành động diễn ra trong đúng **phiên chuyển đổi** mà khách gửi lead. |
| **`lead_id`** | UUID v4 sinh cho mỗi lần submit form | **GA4 (`transaction_id`)** · **Google Ads (`oid`)** · **Clarity (`lead_id`)** | Đối soát đúng 1-1 lượt chuyển đổi `generate_lead` trên GA4, Order ID trên Google Ads Conversion, và bản ghi hình thao tác trên Microsoft Clarity. |

### 7.2. Cấu hình GTM để GA4 hiển thị `user_id` chính thức
*(Đã cập nhật sẵn trong file mẫu [`deploy/gtm-canho-palmriver-vn.json`](./gtm-canho-palmriver-vn.json))*:
1. Trong GTM (`GTM-56ZJ56CW`) → **Variables → User-Defined Variables**: tạo 2 biến Data Layer Variable (Version 2):
   - `DLV - user_id` → Data Layer Variable Name: `user_id`
   - `DLV - visitor_id` → Data Layer Variable Name: `visitor_id`
2. Mở tag **`Google tag - GA4`** → mục **Configuration Settings** → thêm dòng:
   - Parameter: `user_id` | Value: `{{DLV - user_id}}`
3. Mở tag **`GA4 event - generate_lead`** → mục **Event Parameters** → thêm:
   - `user_id` = `{{DLV - user_id}}`
   - `visitor_id` = `{{DLV - visitor_id}}` *(đăng ký thêm Event Custom Dimension `visitor_id` trong GA4 Admin → Custom definitions nếu muốn xuất cột `visitor_id` trong bảng báo cáo chuẩn)*.
4. Trong **GA4 Admin → Data collection and modification → Data collection**: bật công tắc **User-ID** và chọn **Reporting identity = Blended** (hoặc *Observed*).

### 7.3. Cách tra ngược hành trình 1 Lead thực tế (3 cách)
- **Cách 1 — Trên GA4 (User Explorer):**
  1. Copy `ga_client_id` (hoặc `visitor_id` sau khi bật `user_id` trên GTM) từ ô `note` của lead trên My Rever.
  2. Vào **GA4 → Explore → tạo báo cáo User Explorer**.
  3. Tìm theo `Effective user ID` khớp giá trị trên → bấm vào dòng user để mở timeline chi tiết từng giây (`page_view` → `section_view` → `scroll` → `popup_open` → `form_start` → `generate_lead`).
- **Cách 2 — Xem lại Video thao tác thật trên Microsoft Clarity (`ytft1y7ooe`):**
  1. Mở project Clarity của `canho-palmriver.vn` → **Recordings → Filters → Custom tags**.
  2. Chọn tag `lead_id` (hoặc `visitor_id`) và dán mã từ My Rever vào → xem lại toàn bộ video khách di chuột, đọc mục nào, ngập ngừng ở đâu.
- **Cách 3 — Truy vấn trên Supabase CMS (`cms_events`):**
  - Lọc bảng `public.cms_events` theo `project_id = 'palm-river-mkt'` và `visitor_id = '<visitor_id>'` (hoặc `session_id = '<session_id>'`), sắp xếp theo `created_at ASC` để xem đầy đủ chuỗi sự kiện.

---

## 8. Checklist kiểm tra nhanh (QA)

1. **Tắt tính vào dữ liệu thật khi test:** mở `https://canho-palmriver.vn/?no_track=1` (xác nhận `localStorage.getItem('no_track') === '1'`).
2. **Kiểm tra Network (DevTools → lọc `collect` & `__rever_intake`):**
   - Thấy request tới GA4 có `tid=G-0ESR0ZGDPK` *(lưu ý: nếu `gtag/js?id=G-0ESR0ZGDPK` trả 404 do chờ Bước 2 tách Google tag REVER thì cần hoàn tất Bước 2 trong `TIEN-DO-GA4-GUI-NHAM-PALM-RIVER.md` để luồng GA4 thông suốt trở lại)*.
   - Thấy 4 request remarketing `rmkt/collect/18452588009`, `…592122`, `…594312`, `…714254`.
   - Khi gửi form: request `POST /__rever_intake` trả `200 {"status":"queued"}` và **tuyệt đối không có header `X-Intake-Key`** ở phía trình duyệt.
3. **Kiểm tra `dataLayer` & định danh trong Console:**
   - Gõ `dataLayer` ngay khi mở trang: thấy object chứa `{ user_id: "<uuid>", visitor_id: "<uuid>", session_id: "<uuid>" }` trùng khớp với `localStorage.getItem('cms_vid')`.
   - Sau khi gửi form thành công: thấy event `generate_lead` có đầy đủ `transaction_id`, `lead_id`, `user_id`, `visitor_id`, `session_id`, `ga_client_id`, khớp 100% với JSON trong trường `note` của lead trên My Rever.
4. **Kiểm tra trên GA4 DebugView (khi bật GTM Preview):**
   - Đảm bảo các Custom Dimensions (`form_type`, `cta_location`, `cta_text`, `link_url`, `outbound`, `section_id`, `apartment_type`, `lead_source`, `percent_scrolled`, `metric_name`, `metric_rating`, `visitor_id`, User `has_lead`), `user_id` và Custom Metric (`metric_value`) nhận đúng giá trị.
