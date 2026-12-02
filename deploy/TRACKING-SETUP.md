# Palm River – Gắn lại GA4 / GTM cho canho-palmriver.vn

Cập nhật 03/12/2026. Chỉ đo **canho-palmriver.vn**. Site phụ `canho-palmriver.com.vn` tạm tắt (301 về `.vn`, xem `palm-river-no-rever/deploy/nginx-tam-tat.conf`).

File import: `deploy/gtm-canho-palmriver-vn.json` (17 tag, 12 trigger, 21 biến), đã điền sẵn G-0ESR0ZGDPK.

## Trạng thái (03/12/2026)

- GA4: tài khoản **REVER** → property **PALM RIVER** → stream "Palm River (.vn)", Measurement ID **G-0ESR0ZGDPK**.
- GTM: tài khoản **ldp-rever** → container **canho-palmriver.vn** = **GTM-56ZJ56CW**. Đã import file này vào Default Workspace, **chưa Publish**.
- `index.html` đã đổi sang GTM-56ZJ56CW (bỏ GTM-PC4QZXDN cũ).
- GA4 đã có: 12 custom dimension, custom metric `metric_value`, data retention 14 tháng.

## Việc còn lại

1. Build + deploy code (site sẽ tải GTM-56ZJ56CW).
2. GTM **Preview** trên `https://canho-palmriver.vn` + GA4 **DebugView**: bấm Gọi, Zalo, Bảng giá, menu, gửi 1 form "TEST REVER" rồi xoá lead test.
3. **Publish** container.
4. GA4 → Data streams → Palm River (.vn) → Enhanced measurement: TẮT "Page changes based on browser history events" và TẮT "Scrolls" (làm cùng lúc deploy, tắt sớm sẽ mất số liệu của bản code cũ).
5. GA4 → Events: khi `generate_lead`, `click_call`, `click_zalo` đã xuất hiện trong tab Recent events → bấm dấu sao để đánh dấu Key event.
6. Data filters: "Internal Traffic" đang ở Testing. Kiểm tra trong DebugView/Realtime rồi chuyển Active (dữ liệu bị lọc khi Active là mất hẳn).
7. Trang Monrei Sài Gòn đang gửi nhầm vào G-0ESR0ZGDPK: gỡ mã này khỏi site Monrei.
8. Nếu CMS (Supabase) có cấu hình head `gtmId`/`ga4Id`/`googleAdsId`, build sẽ ghi đè/gắn thêm tag: để trống các ô đó.
9. Tắt `.com.vn` bằng `palm-river-no-rever/deploy/nginx-tam-tat.conf`, khai báo Change of address trong Search Console.

Mọi trigger trong container đều có điều kiện `Page Hostname` khớp `^(www\.)?canho-palmriver\.vn$`, nên localhost hay domain khác không gửi dữ liệu.

## Sự kiện, trigger, tag

| Sự kiện GA4 | Trigger GTM | Khi nào | Tham số gửi lên GA4 |
| --- | --- | --- | --- |
| `page_view` | CE - virtual_page_view | Vào trang và mỗi lần đổi route (/, /tin-tuc, /tin-tuc/:slug, /thank-you) | page_location, page_title, content_group |
| `section_view` | CE - section_view | Section hiện ≥ 40% trong ≥ 1 giây | section_id: tong-quan, map, mat-bang-tong-the, tien-ich, tin-tuc, lien-he |
| `scroll` | Scroll Depth 25/50/75/90 | Cuộn 25/50/75/90% | percent_scrolled |
| `click_call` | CE - click_call | Bấm số điện thoại | cta_location: floating, header, footer, form, id section |
| `click_zalo` | CE - click_zalo | Bấm link Zalo | cta_location |
| `click_cta` | CE - click_cta | Bấm nút / link khác: menu, Bảng giá, Đăng ký, tin tức, link ngoài (không tính nút submit) | cta_location, cta_text, link_url, outbound (yes/no) |
| `popup_open` | CE - popup_open | Mở popup | form_type: bang-gia / popup, cta_location |
| `form_start` | CE - form_start | Lần đầu nhập vào 1 form | form_type: section, popup, bang-gia, footer_news |
| `generate_lead` | CE - generate_lead | **Chỉ khi webhook nhận lead thành công** | form_type, apartment_type, lead_source, transaction_id; user property `has_lead = yes` |
| `web_vitals` | CE - web_vitals | LCP / INP / CLS của người dùng thật | metric_name, metric_value (CLS × 1000), metric_rating, metric_id |

Mọi sự kiện đều kèm `content_group` (Trang chủ / Tin tức - danh sách / Tin tức - bài viết / Cảm ơn / Khác), lấy từ biến **RT - content_group**: sửa tên nhóm ở đó, không cần sửa code.

Tag khác trong container:

- **Google tag - GA4**: `send_page_view = false` (page_view do tag riêng gửi) và `traffic_type` cho lọc nội bộ.
- **Google tag - Google Ads** (AW-18452592122), **Conversion Linker**.
- **Google Ads - Lead form (conversion chính)**: bắn theo `generate_lead`, `orderId = transaction_id` để loại trùng.
- **Google Ads - Click gọi / Click Zalo (phụ)**: đang Pause, cần dán label conversion thật rồi bỏ Pause.
- **Microsoft Clarity**: ytft1y7ooe (biến CONST - Clarity ID).

## GA4 – cấu hình trong Admin

**Data streams → Enhanced measurement**

- TẮT “Page changes based on browser history events” (đã có page_view từ GTM, bật sẽ đếm đôi).
- TẮT “Scrolls” (đã có scroll 25/50/75/90).
- Giữ: Outbound clicks, Site search, File downloads, Form interactions có thể tắt (trùng form_start / generate_lead).

**Custom definitions → Create custom dimension** (tên hiển thị tuỳ ý, *Event parameter* phải gõ đúng):

| Tên hiển thị | Scope | Event parameter / User property |
| --- | --- | --- |
| Form type | Event | `form_type` |
| CTA location | Event | `cta_location` |
| CTA text | Event | `cta_text` |
| Link URL | Event | `link_url` |
| Outbound | Event | `outbound` |
| Section ID | Event | `section_id` |
| Apartment type | Event | `apartment_type` |
| Lead source | Event | `lead_source` |
| Percent scrolled | Event | `percent_scrolled` |
| Web vital name | Event | `metric_name` |
| Web vital rating | Event | `metric_rating` |
| Has lead | User | `has_lead` |

`content_group` là chiều có sẵn (“Content group”), không cần tạo. GA4 chỉ ghi dữ liệu cho custom dimension **kể từ lúc tạo**, nên tạo ngay sau khi có property.

**Custom metric**: `metric_value` (Event, Standard) – xem kèm chiều Web vital name.

**Key events**: `generate_lead`, `click_call`, `click_zalo` (sự kiện xuất hiện trong Events sau khi có dữ liệu đầu tiên; có thể tạo trước bằng *New key event* gõ tên).

**Khác**

- Data retention: 14 tháng.
- Data filters → Internal traffic: IP văn phòng REVER, và `traffic_type = internal` (mở site với `?no_track=1` để tự đánh dấu máy mình) → Active.
- Product links → Google Ads: liên kết AW-18452592122 để import conversion và audience.

## Google Ads

- Conversion “form” (label `gLvNCK6mlIIdEPrr8N5E`) giữ nguyên, nay bắn từ container mới.
- Tag “Google Ads - Lead form” → bật *Include user-provided data from your website* → *Manual* → Phone = `{{DLV - user_data.phone_number}}` (đã ở dạng +84…, GTM tự hash).
- Tạo 2 conversion **Secondary** “Click gọi”, “Click Zalo” → dán label vào 2 tag đang Pause → bỏ Pause.

## Meta / TikTok (khi có Pixel ID)

Tạo tag Custom HTML hoặc template Pixel, sự kiện `Lead` theo trigger `CE - generate_lead`, `PageView` theo `CE - virtual_page_view`.

## Payload lead (Worker)

Payload webhook có thêm `gclid`, `gbraid`, `wbraid`, `ttclid`, `fbclid` (lưu 90 ngày). Worker / Apps Script cần ghi các cột này. Nếu Worker trả JSON có `id` (hoặc `lead_id`), id đó được dùng làm `transaction_id`.

## nginx

Xem `deploy/nginx-seo.conf`: 404 thật cho URL lạ, 301 www, `Cache-Control: no-cache` cho HTML, asset hash cache 1 năm.
