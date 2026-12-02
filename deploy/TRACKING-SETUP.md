# Palm River – Gắn lại GA4 / GTM cho canho-palmriver.vn

Cập nhật 03/12/2026. Chỉ đo **canho-palmriver.vn**. Site phụ `canho-palmriver.com.vn` tạm tắt (301 về `.vn`, xem `palm-river-no-rever/deploy/nginx-tam-tat.conf`).

File import: `deploy/gtm-canho-palmriver-vn.json` (17 tag, 12 trigger, 21 biến).

## Thứ tự làm

1. **Tạo GA4 property mới** → Admin → Create property → Web stream `https://canho-palmriver.vn` → ghi lại **Measurement ID** (`G-…`).
2. **Tạo GTM container mới** (Web) → ghi lại **GTM ID** (`GTM-…`).
3. **Import**: GTM → Admin → Import Container → chọn `gtm-canho-palmriver-vn.json` → Default Workspace → **Overwrite** (container mới, trống).
4. Trong GTM mở biến **CONST - GA4 Measurement ID** → thay `G-XXXXXXXXXX` bằng ID ở bước 1.
5. Đổi GTM ID trong site: `index.html` (2 chỗ `GTM-PC4QZXDN`) hoặc nhập `gtmId` trong CMS → build + deploy.
6. GTM **Preview** trên `https://canho-palmriver.vn` + GA4 **DebugView**: kiểm tra từng sự kiện ở bảng dưới, gửi 1 form tên "TEST REVER" rồi xoá lead test.
7. **Submit / Publish** container.
8. Tắt `.com.vn` bằng `nginx-tam-tat.conf`. Trong Search Console của `.com.vn`: Settings → Change of address → chọn `canho-palmriver.vn`.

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
