import { useCallback, useMemo, useState } from "react";
import "./HinhAnh.css";
import { cmsText } from "../../cms/content";
import { COPY } from "../../cms/copy";
import { FILTERS, GALLERY_ITEMS } from "./data";
import arrowLeft from "../../assets/images/arrow-left.png";
import arrowRight from "../../assets/images/arrow-right.png";

export default function HinhAnh() {
  const [activeCategory, setActiveCategory] = useState("canhquan");
  const [activeImageIndex, setActiveImageIndex] = useState(0);
  // Lưu lại những ảnh đã load xong (theo src) để không bị chớp lại
  // khi quay về category đã xem trước đó.
  const [loadedImages, setLoadedImages] = useState(() => new Set());

  const gallery = useMemo(
    () => GALLERY_ITEMS.filter((item) => item.category === activeCategory),
    [activeCategory],
  );

  const currentItem = gallery[activeImageIndex] ?? null;

  const handleImageLoad = useCallback((src) => {
    setLoadedImages((prev) => {
      if (prev.has(src)) return prev;
      const next = new Set(prev);
      next.add(src);
      return next;
    });
  }, []);

  const handleCategoryChange = (category) => {
    if (category === activeCategory) return;
    setActiveCategory(category);
    setActiveImageIndex(0);
  };

  const goToPrev = () => {
    if (gallery.length === 0) return;
    setActiveImageIndex((prev) => (prev === 0 ? gallery.length - 1 : prev - 1));
  };

  const goToNext = () => {
    if (gallery.length === 0) return;
    setActiveImageIndex((prev) => (prev === gallery.length - 1 ? 0 : prev + 1));
  };

  return (
    <section id="hinhanh" className="tinb-section tinb-bg-light">
      <div className="tinb-container">
        <h2 className="tinb-section-title">{cmsText('gallery.title', COPY['gallery.title'])}</h2>
        <p className="tinb-description">
          {cmsText('gallery.description', COPY['gallery.description'])}
        </p>
        <div className="tinb-filters">
          {FILTERS.map((filter) => (
            <button
              key={filter.key}
              type="button"
              className={`tinb-filter-btn ${
                activeCategory === filter.key ? "active" : ""
              }`}
              onClick={() => handleCategoryChange(filter.key)}
            >
              {filter.label}
            </button>
          ))}
        </div>

        {/* MOBILE: carousel */}
        <div className="tinb-gallery-carousel tinb-carousel-view">
          <div className="tinb-carousel-main">
            {/* key theo category+index để trigger lại animation fade khi đổi ảnh */}
            <div
              className="tinb-gallery-item show"
              key={`${activeCategory}-${activeImageIndex}`}
            >
              {currentItem ? (
                <>
                  {!loadedImages.has(currentItem.src) && (
                    <div className="tinb-img-skeleton" aria-hidden="true" />
                  )}
                  <img
                    src={currentItem.src}
                    srcSet={currentItem.srcSet}
                    sizes="(max-width: 991px) 100vw, 70vw"
                    alt={currentItem.alt}
                    width="1600"
                    height="1067"
                    loading="lazy"
                    decoding="async"
                    className={`tinb-img ${
                      loadedImages.has(currentItem.src) ? "is-loaded" : ""
                    }`}
                    onLoad={() => handleImageLoad(currentItem.src)}
                  />

                  <div className="tinb-gallery-overlay">
                    <span>{currentItem.label}</span>
                  </div>
                </>
              ) : null}
            </div>
          </div>

          <div className="tinb-carousel-controls">
            <button
              type="button"
              className="tinb-carousel-btn tinb-btn-prev"
              onClick={goToPrev}
              aria-label="Ảnh trước"
            >
              <img src={arrowLeft} alt="" width="20" height="20" />
            </button>

            <button
              type="button"
              className="tinb-carousel-btn tinb-btn-next"
              onClick={goToNext}
              aria-label="Ảnh tiếp theo"
            >
              <img src={arrowRight} alt="" width="20" height="20" />
            </button>
          </div>
        </div>

        {/* TABLET / DESKTOP: grid */}
        <div
          className="tinb-gallery-grid tinb-grid-view tinb-grid-fade"
          key={activeCategory}
        >
          {gallery.map((item, index) => (
            <div className="tinb-grid-item" key={`${item.category}-${index}`}>
              {!loadedImages.has(item.src) && (
                <div className="tinb-img-skeleton" aria-hidden="true" />
              )}
              <img
                src={item.src}
                srcSet={item.srcSet}
                sizes="(max-width: 991px) 50vw, 25vw"
                alt={item.alt}
                width="1600"
                height="1067"
                loading="lazy"
                decoding="async"
                className={`tinb-img ${
                  loadedImages.has(item.src) ? "is-loaded" : ""
                }`}
                onLoad={() => handleImageLoad(item.src)}
              />
              <div className="tinb-grid-overlay">
                {/* <span>{item.label}</span> */}
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
