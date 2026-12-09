/**
 * Metadata & nội dung chuyên sâu cho 6 trang chi tiết theo từng section của Palm River
 * (mô hình Topic pages chuẩn SEO giống Qtopia & Norton Park).
 */
export const TOPICS = {
  "/tong-quan": {
    path: "/tong-quan",
    sectionId: "tong-quan",
    breadcrumb: "Tổng quan",
    title: "Tổng quan dự án Palm River – Quy mô, Chủ đầu tư & Pháp lý | Palm City",
    description:
      "Tổng quan dự án căn hộ ven sông Palm River (Palm City, Nam Rạch Chiếc, TP. Thủ Đức): quy mô 30,2 ha, 4 tháp cao tầng, pháp lý minh bạch, chuẩn sống resort.",
    h1: "Tổng quan dự án Palm River — Căn hộ ven sông Palm City",
    intro: [
      "Palm River là phân khu căn hộ cao tầng mới nhất trong khu đô thị phức hợp Palm City 30,2 ha bên bờ sông Giồng Ông Tố và Mương Kinh tại Nam Rạch Chiếc, TP. Thủ Đức.",
      "Trang tổng quan tổng hợp đầy đủ quy mô, bảng thông số kỹ thuật, định hướng phát triển và các giá trị cốt lõi giúp khách hàng đánh giá toàn diện trước khi chọn căn.",
    ],
    stats: [
      { value: 30.2, decimals: 1, suffix: " ha", label: "Quy mô khu đô thị Palm City" },
      { value: 2.7, decimals: 1, suffix: " km", label: "Công viên bờ sông bao quanh" },
      { value: 4, decimals: 0, suffix: " tháp", label: "Căn hộ cao tầng view sông" },
      { value: 55, decimals: 0, suffix: "+", label: "Tiện ích chuẩn nghỉ dưỡng" },
    ],
    ctaLabel: "Nhận bảng thông số & báo giá chi tiết",
  },
  "/vi-tri": {
    path: "/vi-tri",
    sectionId: "vi-tri",
    breadcrumb: "Vị trí",
    title: "Vị trí Palm River – Nam Rạch Chiếc & Kết nối khu Đông TP.HCM",
    description:
      "Vị trí dự án Palm River trên đường Song Hành cao tốc TP.HCM – Long Thành – Dầu Giây, Nam Rạch Chiếc, TP. Thủ Đức: kết nối Thủ Thiêm, Quận 1, nút giao An Phú.",
    h1: "Vị trí Palm River — Tâm điểm kết nối ven sông khu Đông",
    intro: [
      "Tọa lạc trên mặt tiền đường Song Hành cao tốc TP.HCM – Long Thành – Dầu Giây, Palm River sở hữu hai mặt giáp sông tự nhiên cùng khả năng kết nối nhanh về Thủ Thiêm và trung tâm Quận 1.",
      "Khám phá bản đồ liên kết vùng, thời gian di chuyển thực tế và tiềm năng hạ tầng quanh nút giao An Phú, tuyến Metro và Khu liên hợp thể thao Rạch Chiếc.",
    ],
    stats: [
      { value: 5, decimals: 0, suffix: " phút", label: "Đến nút giao An Phú & Metro" },
      { value: 10, decimals: 0, suffix: " phút", label: "Đến KĐT Thủ Thiêm & Thảo Điền" },
      { value: 15, decimals: 0, suffix: " phút", label: "Đến trung tâm Quận 1" },
      { value: 30, decimals: 0, suffix: " phút", label: "Đến Sân bay Long Thành (tương lai)" },
    ],
    ctaLabel: "Đặt lịch tham quan thực tế dự án",
  },
  "/mat-bang-tong-the": {
    path: "/mat-bang-tong-the",
    sectionId: "mat-bang-tong-the",
    breadcrumb: "Mặt bằng tổng thể",
    title: "Mặt bằng tổng thể Palm River – Quy hoạch phân khu & Cảnh quan ven sông",
    description:
      "Mặt bằng tổng thể khu đô thị Palm City và phân khu Palm River: bố trí các tháp căn hộ, trục công viên ven sông 2,7 km, trường quốc tế và trung tâm thương mại.",
    h1: "Mặt bằng tổng thể Palm River — Quy hoạch tối ưu tầm nhìn sông",
    intro: [
      "Các khối tháp Palm River được bố trí lệch trục thông minh nhằm mở rộng tối đa góc nhìn hướng sông Giồng Ông Tố và đón gió tự nhiên quanh năm.",
      "Xem chi tiết quy hoạch tổng thể, định vị từng tòa tháp và khoảng cách kết nối tới hệ sinh thái tiện ích nội khu Palm City.",
    ],
    stats: [
      { value: 2.7, decimals: 1, suffix: " km", label: "Đường dạo bộ ven sông" },
      { value: 70, decimals: 0, suffix: "%", label: "Mảng xanh & tiện ích mặt nước" },
      { value: 360, decimals: 0, suffix: "°", label: "Tầm nhìn thoáng sông & thành phố" },
      { value: 100, decimals: 0, suffix: "%", label: "Căn hộ có ban công đón gió" },
    ],
    ctaLabel: "Tải sơ đồ quy hoạch độ phân giải cao",
  },
  "/mat-bang-tang": {
    path: "/mat-bang-tang",
    sectionId: "mat-bang-tang",
    breadcrumb: "Mặt bằng tầng",
    title: "Mặt bằng tầng & Thiết kế căn hộ Palm River (2PN, 3PN, Căn góc)",
    description:
      "Mặt bằng tầng điển hình Palm River: xem tương tác từng vị trí căn 2PN, 2PN góc, 3PN, diện tích 84,9m² – 126,1m², layout tối ưu công năng và ánh sáng tự nhiên.",
    h1: "Mặt bằng tầng & Layout căn hộ Palm River",
    intro: [
      "Mỗi mặt bằng tầng tại Palm River được thiết kế thông thoáng với hành lang đón gió, mật độ căn thấp và đa dạng loại hình từ 2PN đến 3PN diện tích lớn.",
      "Chạm trực tiếp vào từng vị trí căn trên sơ đồ bên dưới để xem layout chi tiết, hướng nhìn và diện tích từng loại căn hộ.",
    ],
    stats: [
      { value: 84.9, decimals: 1, suffix: " m²", label: "Diện tích 2PN góc tối ưu" },
      { value: 121.9, decimals: 1, suffix: " m²", label: "Căn 2PN đặc biệt rộng rãi" },
      { value: 126.1, decimals: 1, suffix: " m²", label: "Căn 3PN gia đình đa thế hệ" },
      { value: 2, decimals: 0, suffix: " mặt", label: "Thoáng sáng cho các căn góc" },
    ],
    ctaLabel: "Nhận bộ layout PDF & bảng giá từng căn",
  },
  "/tien-ich": {
    path: "/tien-ich",
    sectionId: "tien-ich",
    breadcrumb: "Tiện ích",
    title: "Tiện ích Palm River – Hồ bơi Resort, Onsen tầng 20 & Công viên ven sông",
    description:
      "Khám phá hơn 55 tiện ích chuẩn resort tại Palm River: công viên ven sông 2,7 km, Onsen Hub & Steam/Sauna tầng 20, hồ bơi tràn bờ, khu vui chơi đa thế hệ.",
    h1: "Hệ thống tiện ích Palm River — Chuẩn sống Wellness & Resort tại gia",
    intro: [
      "Palm River kiến tạo hệ tiện ích khép kín theo tinh thần Wellness Living: từ đường chạy bộ dọc công viên ven sông 2,7 km đến không gian thư giãn Onsen, Sauna tại tầng 20.",
      "Tương tác trực tiếp với bản đồ tiện ích bên dưới để khám phá chi tiết từng phân khu vận động, thư giãn và kết nối cộng đồng.",
    ],
    stats: [
      { value: 55, decimals: 0, suffix: "+", label: "Tiện ích nội khu chuẩn Resort" },
      { value: 20, decimals: 0, suffix: " tầng", label: "Onsen Hub & Sauna trên cao" },
      { value: 2.7, decimals: 1, suffix: " km", label: "Công viên sinh thái ven sông" },
      { value: 3, decimals: 0, suffix: " thế hệ", label: "Không gian sống cho cả gia đình" },
    ],
    ctaLabel: "Đăng ký trải nghiệm tiện ích & nhà mẫu",
  },
  "/hinh-anh": {
    path: "/hinh-anh",
    sectionId: "hinh-anh",
    breadcrumb: "Hình ảnh",
    title: "Thư viện hình ảnh & Phối cảnh dự án Palm River | Palm City",
    description:
      "Thư viện hình ảnh phối cảnh kiến trúc, cảnh quan sông lười, hồ bơi tràn bờ, sảnh đón và không gian sống thực tế tại dự án căn hộ cao cấp Palm River.",
    h1: "Thư viện hình ảnh & Phối cảnh dự án Palm River",
    intro: [
      "Chiêm ngưỡng trọn bộ phối cảnh kiến trúc, cảnh quan ven sông, hồ bơi nghỉ dưỡng và không gian nội thất tinh tế của phân khu Palm River.",
      "Bộ ảnh độ phân giải cao giúp khách hàng hình dung chân thực nhịp sống ven sông yên bình giữa lòng khu Đông TP.HCM.",
    ],
    stats: [
      { value: 100, decimals: 0, suffix: "%", label: "Phối cảnh & ảnh thực tế sắc nét" },
      { value: 4, decimals: 0, suffix: " phân khu", label: "Cảnh quan & không gian sống" },
      { value: 2.7, decimals: 1, suffix: " km", label: "Cảnh quan mặt nước ven sông" },
      { value: 24, decimals: 0, suffix: "/7", label: "An ninh đa lớp khép kín" },
    ],
    ctaLabel: "Nhận trọn bộ Brochure & ảnh 4K",
  },
};

export const TOPIC_LIST = Object.values(TOPICS);
export const TOPIC_PATHS = Object.keys(TOPICS);
