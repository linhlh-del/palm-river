import React from "react";
import "./TongQuanBody.css";
import imgbanner from "../../../assets/images/tongquanbody-1600.webp";
import imgbanner1200 from "../../../assets/images/tongquanbody-1200.webp";
import imgbanner800 from "../../../assets/images/tongquanbody-800.webp";
import imgbanner640 from "../../../assets/images/tongquanbody-640.webp";
import { cmsText, cmsImage } from "../../../cms/content";
import { COPY } from "../../../cms/copy";
/**
 * TongQuanBody
 * Section "TỔNG QUAN PALM RIVER" — mô tả dự án + bảng thông số nhanh.
 * Ảnh minh họa dự án đặt bên trái, bảng thông số (dạng "nổi khối" trên nền
 * bg-web.jpg, viền vàng) đặt đè lên phần dưới ảnh giống layout Monrei mẫu.
 */
const TongQuanBody = ({ headingTag = "h1" }) => {
  const HeadingTag = headingTag;
  const overviewSrc = cmsImage('overview.image', imgbanner);
  const overviewData = [
    { label: "Tên dự án", value: "Palm River" },
    { label: "Thuộc", value: "Palm City" },
    { label: "Chủ đầu tư", value: "Hướng Việt Properties" },
    {
      label: "Vị trí",
      value:
        "Khu Nam Rạch Chiếc, mặt tiền đường Song Hành Cao tốc TP.HCM – Long Thành – Dầu Giây, TP. Thủ Đức",
    },
    { label: "Quy mô khu đất", value: "~18.909,8 m² (≈ 1,9 ha)" },
    {
      label: "Quy mô xây dựng",
      value: "4 tòa tháp cao 36 tầng nổi + 2 tầng hầm",
    },
    {
      label: "Loại hình phát triển",
      value:
        "Căn hộ hạng sang – Shophouse – Tổ hợp khách sạn 5 sao & văn phòng hạng A",
    },
    { label: "Mật độ xây dựng", value: "Khối đế 40% – Khối tháp 25%" },
    {
      label: "Tổng diện tích sàn (GFA)",
      value: "~152.817,9 m² (bao gồm 2 tầng hầm)",
    },
    {
      label: "Số lượng sản phẩm",
      value: (
        <ul className="overview-list">
          <li>620 căn hộ hạng sang</li>
          <li>117 căn shophouse/TMDV</li>
        </ul>
      ),
    },
    { label: "Diện tích sản phẩm", value: "Từ 34,86 m² đến hơn 300 m²" },
    { label: "Dân số", value: "2.479 người" },
  ];

  return (
    <section id="tongquan" className="section section-tongquan">
      <div className="container content-container">
        <div className="text-content">
          {/* H1 chứa từ khoá chính ở trang chủ; chuyển thành H2 khi nhúng trong /tong-quan */}
          <HeadingTag className="tagline">Palm River – Căn hộ ven sông Palm City, TP. Thủ Đức</HeadingTag>
          <p className="section-title">
            {cmsText('overview.title', COPY['overview.title'])}
          </p>

          <p className="description">
            {cmsText('overview.description1', COPY['overview.description1'])}
          </p>

          <p className="description">
            {cmsText('overview.description2', COPY['overview.description2'])}
          </p>

          {/* <a href="#tien-ich" className="btn btn-primary mt-3 mb-4">
            KHÁM PHÁ TIỆN ÍCH
          </a> */}
        </div>

        <div className="image-content">
          <img
            src={overviewSrc}
            srcSet={
              overviewSrc === imgbanner
                ? `${imgbanner640} 640w, ${imgbanner800} 800w, ${imgbanner1200} 1200w, ${imgbanner} 1600w`
                : undefined
            }
            sizes="(max-width: 768px) calc(100vw - 32px), 50vw"
            alt="Phối cảnh tổng quan dự án Palm River, Palm City"
            className="content-img"
            loading="lazy"
            decoding="async"
            width="1600"
            height="990"
          />

          <div className="overview-stats-box">
            <table className="overview-table">
              <thead>
                <tr>
                  <th colSpan={2} className="overview-table-heading">
                    {cmsText('overview.tableTitle', COPY['overview.tableTitle'])}
                  </th>
                </tr>
              </thead>
              <tbody>
                {overviewData.map((row, index) => (
                  <tr key={index}>
                    <th>{row.label}</th>
                    <td>{row.value}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </section>
  );
};

export default TongQuanBody;
