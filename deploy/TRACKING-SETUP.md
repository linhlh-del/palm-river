# Palm River – Cấu hình GTM / GA4 / Google Ads sau bản sửa 02/12/2026

Áp dụng cho cả `canho-palmriver.vn` (repo `palm-river-mkt`) và `canho-palmriver.com.vn` (repo `palm-river-no-rever`). Hai site dùng chung container **GTM-PC4QZXDN**.

## Thứ tự triển khai (quan trọng)

Code mới **đã gỡ** gtag G-C0FRJWLPNQ, gtag AW-18452592122, Clarity gắn cứng và conversion ở `/thank-you`. Nếu deploy code trước khi container GTM có tag, GA4/Ads sẽ **mất dữ liệu** trong khoảng thời gian đó. Làm theo thứ tự:

1. Import container (bước 1 bên dưới), kiểm tra bằng GTM Preview trên bản build local hoặc staging.
2. Publish container.
3. Deploy code 2 site ngay sau đó.

## 1. Import container

GTM → Admin → Import Container → chọn `deploy/gtm-palm-river-import.json` → workspace mới → **Merge → Rename conflicting tags, triggers and variables**.

Sau khi import:

- **Xoá tag Clarity cũ** trong container (đã có tag mới “Clarity (theo domain)”: `.vn` → ytft1y7ooe, `.com.vn` → ytfub45jt0).
- Tag “Google Ads - Lead form (conversion chính)” → bật *Include user-provided data from your website* → *Manual configuration* → Phone = `{{DLV - user_data.phone_number}}` (đã ở dạng E.164 +84…, GTM tự hash).
- Tạo 2 conversion **phụ (Secondary)** trong Google Ads: “Click gọi”, “Click Zalo”. Dán label vào 2 tag đang Pause, rồi bỏ Pause.
- Meta Pixel / TikTok Pixel: chưa có ID nên chưa tạo tag. Khi có, tạo tag bắn sự kiện `Lead` theo trigger `CE - generate_lead`.

## 2. dataLayer code đang đẩy

| Sự kiện | Khi nào | Tham số |
| --- | --- | --- |
| `section_view` | section hiện ≥ 40% trong ≥ 1 giây, mỗi section 1 lần/trang | `section_id`: tong-quan, map, mat-bang-tong-the, tien-ich, tin-tuc, lien-he |
| `click_call` | bấm `tel:` | `cta_location`: floating, header, footer, form, hoặc id section |
| `click_zalo` | bấm link zalo.me | `cta_location` |
| `popup_open` | mở popup | `form_type`: bang-gia (nút Bảng Giá nổi) hoặc popup; `cta_location` |
| `form_start` | focus lần đầu vào 1 form | `form_type`: section, popup, bang-gia, footer_news |
| `generate_lead` | **chỉ khi webhook trả success** | `form_type`, `apartment_type`, `lead_source`, `transaction_id` (id webhook trả về, không có thì UUID), `user_data.phone_number` |
| `web_vitals` | LCP / INP / CLS người dùng thật | `metric_name`, `metric_value` (CLS × 1000), `metric_rating`, `metric_id` |

`scroll` dùng trigger Scroll Depth 25/50/75/90 trong GTM. `page_view` do Google tag tự bắn.
`?no_track=1` → đẩy `traffic_type=internal` (lưu trong localStorage; `?no_track=0` để tắt).

## 3. GA4 (G-0ESR0ZGDPK)

- Enhanced measurement: **bật** “Page changes based on browser history events”, **tắt** “Scrolls”.
- Key event: `generate_lead`, `click_call`, `click_zalo`.
- Custom dimension (event scope): `form_type`, `cta_location`, `section_id`, `apartment_type`.
- Data filter “Internal traffic”: IP văn phòng REVER + `traffic_type = internal` → Active.
- Data retention: 14 tháng.
- Liên kết Google Ads của REVER. Bỏ 2 domain preview Vercel cá nhân khỏi danh sách cross-domain.

## 4. Google Ads

- Conversion cũ “form” (label `gLvNCK6mlIIdEPrr8N5E`) giữ nguyên action, chỉ đổi nơi bắn: nay bắn từ GTM khi có `generate_lead`, có `transaction_id` để loại trùng.
- Chốt tài khoản Ads dùng cho tháng 12 (A6). Container chỉ gửi remarketing tới AW-18452592122; thêm lại tài khoản khác sau khi xác nhận chủ sở hữu.

## 5. Payload lead (Worker)

Payload gửi webhook nay có thêm `gclid`, `gbraid`, `wbraid`, `ttclid`, `fbclid` (lưu 90 ngày). Worker / Apps Script cần ghi các cột này vào Sheet và file import Rever Agent Success. Nếu Worker trả JSON có `id` (hoặc `lead_id`), id đó được dùng làm `transaction_id`.

## 6. nginx (VPS)

Xem `deploy/nginx-seo.conf` trong từng repo: 404 thật cho URL lạ (S3), 301 www (S4), `Cache-Control: no-cache` cho HTML thay vì `no-store` (bfcache, C6), asset hash cache 1 năm. robots.txt/sitemap.xml của trang chính đang được nginx phục vụ ngoài thư mục `dist/` (build xoá `dist/`), giữ nguyên chỗ đó.
