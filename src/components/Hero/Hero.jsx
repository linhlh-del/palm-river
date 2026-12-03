import heroBg from "../../assets/images/palm-city-hero.webp";
import heroBgMobile from "../../assets/images/palm-city-hero-960.webp";
import heroBgSmall from "../../assets/images/palm-city-hero-640.webp";
import { cmsImage } from "../../cms/content";
import "./Hero.css";

export default function Hero() {
  const src = cmsImage("hero.image", heroBg);
  // Ảnh từ CMS chỉ có 1 kích thước; ảnh mặc định có bản 960px cho mobile
  const srcSet = src === heroBg ? `${heroBgSmall} 640w, ${heroBgMobile} 960w, ${heroBg} 1920w` : undefined;
  return (
    <div className="hero">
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
    </div>
  );
}
