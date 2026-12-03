const imageModules = import.meta.glob(
  "../../assets/images/hinhanh/**/*.{png,jpg,jpeg,webp}",
  {
    eager: true,
  },
);

const getImageSrc = (relativePath) => {
  const normalizedPath = relativePath.replace(/\\/g, "/");
  const fullPath = `../../assets/images/hinhanh/${normalizedPath}`;
  return imageModules[fullPath]?.default ?? "";
};

export const FILTERS = [
  { key: "canhquan", label: "Cảnh Quan" },
  { key: "congvien", label: "Công Viên" },
  { key: "phoicanh", label: "Phối Cảnh" },
  { key: "onsen-hoboi", label: "Onsen - Hồ bơi" },
  { key: "thugian", label: "Thư giãn" },
  { key: "thethao", label: "Thể thao" },
  { key: "lobby", label: "Lobby" },
  { key: "others", label: "Khác" },
];

const RAW_GALLERY_ITEMS = [
  // ==========================
  // CẢNH QUAN
  // ==========================
  {
    category: "canhquan",
    src: getImageSrc("canhquan/1.webp"),
    alt: "Phối cảnh cảnh quan nội khu Palm River – ảnh 1",
    label: "Phối cảnh Sông Lười từ trên cao",
  },
  {
    category: "canhquan",
    src: getImageSrc("canhquan/2.webp"),
    alt: "Phối cảnh cảnh quan nội khu Palm River – ảnh 2",
    label: "Thác nước Mây Mưa độc đáo",
  },
  {
    category: "canhquan",
    src: getImageSrc("canhquan/3.webp"),
    alt: "Phối cảnh cảnh quan nội khu Palm River – ảnh 3",
    label: "Resort nội khu xanh mát hơn 2ha",
  },
  {
    category: "canhquan",
    src: getImageSrc("canhquan/4.webp"),
    alt: "Phối cảnh cảnh quan nội khu Palm River – ảnh 4",
    label: "Hồ bơi Bio phong cách resort 500m",
  },
  {
    category: "canhquan",
    src: getImageSrc("canhquan/5.webp"),
    alt: "Phối cảnh cảnh quan nội khu Palm River – ảnh 5",
    label: "Hệ thống phun sương tự động",
  },
  {
    category: "canhquan",
    src: getImageSrc("canhquan/6.webp"),
    alt: "Phối cảnh cảnh quan nội khu Palm River – ảnh 6",
    label: "Hệ thống phun sương tự động",
  },
  {
    category: "canhquan",
    src: getImageSrc("canhquan/7.webp"),
    alt: "Phối cảnh cảnh quan nội khu Palm River – ảnh 7",
    label: "Hệ thống phun sương tự động",
  },
  {
    category: "canhquan",
    src: getImageSrc("canhquan/8.webp"),
    alt: "Phối cảnh cảnh quan nội khu Palm River – ảnh 8",
    label: "Hệ thống phun sương tự động",
  },
  // ==========================
  // CÔNG VIÊN
  // ==========================
  {
    category: "congvien",
    src: getImageSrc("congvien/1.webp"),
    alt: "Công viên nội khu Palm River – ảnh 1",
    label: "Sân chơi nước Kodomo",
  },
  {
    category: "congvien",
    src: getImageSrc("congvien/2.webp"),
    alt: "Công viên nội khu Palm River – ảnh 2",
    label: "Sân chơi nước Kodomo từ trên cao",
  },
  {
    category: "congvien",
    src: getImageSrc("congvien/3.webp"),
    alt: "Công viên nội khu Palm River – ảnh 3",
    label: "Chèo Kayak trên Dòng Sông Lười 88m",
  },
  {
    category: "congvien",
    src: getImageSrc("congvien/4.webp"),
    alt: "Công viên nội khu Palm River – ảnh 4",
    label: "Tổ hợp 6.500m2 mặt nước hồ bơi",
  },
  {
    category: "congvien",
    src: getImageSrc("congvien/5.webp"),
    alt: "Công viên nội khu Palm River – ảnh 5",
    label: "Tổ hợp 6.500m2 mặt nước hồ bơi",
  },
  {
    category: "congvien",
    src: getImageSrc("congvien/6.webp"),
    alt: "Công viên nội khu Palm River – ảnh 6",
    label: "Tổ hợp 6.500m2 mặt nước hồ bơi",
  },

  // ==========================
  // PHỐI CẢNH
  // ==========================
  {
    category: "phoicanh",
    src: getImageSrc("phoicanh/1.webp"),
    alt: "Phối cảnh tổng thể Palm River – ảnh 1",
    label: "Đường chạy bộ non-stop dưới tán cây",
  },
  {
    category: "phoicanh",
    src: getImageSrc("phoicanh/2.webp"),
    alt: "Phối cảnh tổng thể Palm River – ảnh 2",
    label: "Phòng tập Pilates chuyên sâu",
  },
  {
    category: "phoicanh",
    src: getImageSrc("phoicanh/3.webp"),
    alt: "Phối cảnh tổng thể Palm River – ảnh 3",
    label: "Khu thể thao ngoài trời Pocket Park",
  },
  {
    category: "phoicanh",
    src: getImageSrc("phoicanh/4.webp"),
    alt: "Phối cảnh tổng thể Palm River – ảnh 4",
    label: "Bể bơi trong nhà gương kính sang trọng",
  },
  {
    category: "phoicanh",
    src: getImageSrc("phoicanh/5.webp"),
    alt: "Phối cảnh tổng thể Palm River – ảnh 5",
    label: "Phòng Gym hiện đại chuẩn quốc tế",
  },
  {
    category: "phoicanh",
    src: getImageSrc("phoicanh/6.webp"),
    alt: "Phối cảnh tổng thể Palm River – ảnh 6",
    label: "Phòng Gym hiện đại chuẩn quốc tế",
  },
  {
    category: "phoicanh",
    src: getImageSrc("phoicanh/7.webp"),
    alt: "Phối cảnh tổng thể Palm River – ảnh 7",
    label: "Phòng Gym hiện đại chuẩn quốc tế",
  },

  // Onsen-hồ bơi
  {
    category: "onsen-hoboi",
    src: getImageSrc("onsen-hoboi/1.webp"),
    alt: "Phối cảnh hồ bơi Onsen Palm River – ảnh 1",
    label: "Hồ bơi thư giãn",
  },
  {
    category: "onsen-hoboi",
    src: getImageSrc("onsen-hoboi/2.webp"),
    alt: "Phối cảnh hồ bơi Onsen Palm River – ảnh 2",
    label: "Hồ bơi thư giãn",
  },
  {
    category: "onsen-hoboi",
    src: getImageSrc("onsen-hoboi/4.webp"),
    alt: "Phối cảnh hồ bơi Onsen Palm River – ảnh 3",
    label: "Hồ bơi thư giãn",
  },
  {
    category: "onsen-hoboi",
    src: getImageSrc("onsen-hoboi/3.webp"),
    alt: "Phối cảnh hồ bơi Onsen Palm River – ảnh 4",
    label: "Hồ bơi thư giãn",
  },
  {
    category: "onsen-hoboi",
    src: getImageSrc("onsen-hoboi/5.webp"),
    alt: "Phối cảnh hồ bơi Onsen Palm River – ảnh 5",
    label: "Hồ bơi thư giãn",
  },
  {
    category: "onsen-hoboi",
    src: getImageSrc("onsen-hoboi/6.webp"),
    alt: "Phối cảnh hồ bơi Onsen Palm River – ảnh 6",
    label: "Hồ bơi thư giãn",
  },

  // ==========================
  // THƯ GIÃN
  // ==========================
  {
    category: "thugian",
    src: getImageSrc("thugian/1.webp"),
    alt: "Không gian thư giãn Palm River – ảnh 1",
    label: "Không gian thư giãn",
  },
  {
    category: "thugian",
    src: getImageSrc("thugian/2.webp"),
    alt: "Không gian thư giãn Palm River – ảnh 2",
    label: "Không gian thư giãn",
  },
  {
    category: "thugian",
    src: getImageSrc("thugian/3.webp"),
    alt: "Không gian thư giãn Palm River – ảnh 3",
    label: "Không gian thư giãn",
  },

  // ==========================
  // THỂ THAO
  // ==========================
  {
    category: "thethao",
    src: getImageSrc("thethao/0.webp"),
    alt: "Không gian thể thao Palm River – ảnh 1",
    label: "Không gian thể thao",
  },
  {
    category: "thethao",
    src: getImageSrc("thethao/1.webp"),
    alt: "Không gian thể thao Palm River – ảnh 2",
    label: "Không gian thể thao",
  },
  {
    category: "thethao",
    src: getImageSrc("thethao/2.webp"),
    alt: "Không gian thể thao Palm River – ảnh 3",
    label: "Không gian thể thao",
  },
  {
    category: "thethao",
    src: getImageSrc("thethao/3.webp"),
    alt: "Không gian thể thao Palm River – ảnh 4",
    label: "Không gian thể thao",
  },

  // ==========================
  // LOBBY
  // ==========================
  {
    category: "lobby",
    src: getImageSrc("lobby/1.webp"),
    alt: "Sảnh lobby Palm River – ảnh 1",
    label: "Không gian lobby",
  },
  {
    category: "lobby",
    src: getImageSrc("lobby/2.webp"),
    alt: "Sảnh lobby Palm River – ảnh 2",
    label: "Không gian lobby",
  },
  {
    category: "lobby",
    src: getImageSrc("lobby/3.webp"),
    alt: "Sảnh lobby Palm River – ảnh 3",
    label: "Không gian lobby",
  },
  {
    category: "lobby",
    src: getImageSrc("lobby/4.webp"),
    alt: "Sảnh lobby Palm River – ảnh 4",
    label: "Không gian lobby",
  },
  {
    category: "lobby",
    src: getImageSrc("lobby/5.webp"),
    alt: "Sảnh lobby Palm River – ảnh 5",
    label: "Không gian lobby",
  },

  // ==========================
  // KHÁC
  // ==========================
  {
    category: "others",
    src: getImageSrc("others/1.webp"),
    alt: "Tiện ích nội khu Palm River – ảnh 1",
    label: "Tiện ích khác",
  },
  {
    category: "others",
    src: getImageSrc("others/2.webp"),
    alt: "Tiện ích nội khu Palm River – ảnh 2",
    label: "Tiện ích khác",
  },
  {
    category: "others",
    src: getImageSrc("others/3.webp"),
    alt: "Tiện ích nội khu Palm River – ảnh 3",
    label: "Tiện ích khác",
  },
  {
    category: "others",
    src: getImageSrc("others/4.webp"),
    alt: "Tiện ích nội khu Palm River – ảnh 4",
    label: "Tiện ích khác",
  },
  {
    category: "others",
    src: getImageSrc("others/5.webp"),
    alt: "Tiện ích nội khu Palm River – ảnh 5",
    label: "Tiện ích khác",
  },
  {
    category: "others",
    src: getImageSrc("others/6.webp"),
    alt: "Tiện ích nội khu Palm River – ảnh 6",
    label: "Tiện ích khác",
  },
  {
    category: "others",
    src: getImageSrc("others/7.webp"),
    alt: "Tiện ích nội khu Palm River – ảnh 7",
    label: "Tiện ích khác",
  },
  {
    category: "others",
    src: getImageSrc("others/8.webp"),
    alt: "Tiện ích nội khu Palm River – ảnh 8",
    label: "Tiện ích khác",
  },

  //
];

// Bản 640px / 1024px (scripts/make-responsive-images.py) cho mobile — PageSpeed 03/12/2026.
// Ảnh gốc rộng 1360–1600px; trình duyệt chọn bản vừa khung hiển thị.
const srcSetOf = (src) => {
  const key = Object.keys(imageModules).find((k) => imageModules[k]?.default === src);
  const variant = (w) => key && imageModules[key.replace(/\.webp$/, `-${w}.webp`)]?.default;
  const small = variant(640);
  if (!small) return undefined;
  const medium = variant(1024);
  return [`${small} 640w`, medium && `${medium} 1024w`, `${src} 1600w`].filter(Boolean).join(", ");
};

export const GALLERY_ITEMS = RAW_GALLERY_ITEMS.map((item) => ({ ...item, srcSet: srcSetOf(item.src) }));
