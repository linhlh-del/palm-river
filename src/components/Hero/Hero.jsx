import heroBg from "../../assets/images/palm-city-hero.webp";
import heroBg1440 from "../../assets/images/palm-city-hero-1440.webp";
import heroBg1088 from "../../assets/images/palm-city-hero-1088.webp";
import heroBgMobile from "../../assets/images/palm-city-hero-960.webp";
import heroBgSmall from "../../assets/images/palm-city-hero-640.webp";
import heroBgPortrait from "../../assets/images/palm-city-hero-MOBILE.webp";
import { cmsImage } from "../../cms/content";
import "./Hero.css";

export default function Hero() {
  const src = cmsImage("hero.image", heroBg);
  // Ảnh từ CMS chỉ có 1 kích thước; ảnh mặc định có bản 640/960/1088/1440/1920 cho mọi DPR
  const srcSet =
    src === heroBg
      ? `${heroBgSmall} 640w, ${heroBgMobile} 960w, ${heroBg1088} 1088w, ${heroBg1440} 1440w, ${heroBg} 1920w`
      : undefined;

  return (
    <section className="hero" id="top" aria-label="Phối cảnh Palm River">
      <picture className="hero__picture">
        {/* Mobile dọc & Tablet dọc (9:16): dùng ảnh dọc chuyên biệt palm-city-hero-MOBILE.webp */}
        <source
          media="(max-width: 1080px) and (orientation: portrait)"
          srcSet={heroBgPortrait}
        />
        {/* Tablet ngang (16:9) & Desktop: dùng ảnh ngang palm-city-hero.webp */}
        <img
          src={src}
          srcSet={srcSet}
          sizes={srcSet ? "100vw" : undefined}
          alt="Phối cảnh dự án Palm River ven sông Palm City, TP. Thủ Đức"
          className="hero__image"
          width="1920"
          height="1080"
          loading="eager"
          fetchPriority="high"
          decoding="async"
        />
      </picture>
    </section>
  );
}
