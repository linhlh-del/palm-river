import { Fragment, Suspense, lazy, useEffect } from "react";
import { Link, useLocation } from "react-router-dom";
import Headers from "../../components/Header/Header.jsx";
import FloatingButtons from "../../components/FloatingButtons/FloatingButtons.jsx";
import GetInfor from "../../components/Getinfor/GetInfor.jsx";
import Footer from "../../components/Footer/Footer.jsx";
import CountUp from "../../components/Motion/CountUp.jsx";
import ScrollReveal from "../../components/Motion/ScrollReveal.jsx";
import { TOPICS, TOPIC_LIST } from "../../data/topics.js";
import { MOBILE_CROP } from "../../components/MatBang/data.js";
import "./TopicPage.css";

const TongQuan = lazy(() => import("../../components/TongQuan/TongQuan.jsx"));
const Position = lazy(() => import("../../components/Position/Position.jsx"));
const TongThe = lazy(() => import("../../components/TongThe/TongThe.jsx"));
const MatbangTang = lazy(() => import("../../components/MatBang/MatBangTang.jsx"));
const TienIch = lazy(() => import("../../components/PositionMap/TienIch.jsx"));
const HinhAnh = lazy(() => import("../../components/HinhAnh/HinhAnh.jsx"));

function splitH1(h1) {
  const parts = h1.split(" — ");
  if (parts.length < 2) return [h1];
  return [parts[0], parts.slice(1).join(" — ")];
}

function TopicSectionBody({ path }) {
  switch (path) {
    case "/tong-quan":
      return <TongQuan headingTag="h2" />;
    case "/vi-tri":
      return <Position showTopicLink={false} />;
    case "/mat-bang-tong-the":
      return <TongThe />;
    case "/mat-bang-tang":
      return <MatbangTang mobileCrop={MOBILE_CROP} />;
    case "/tien-ich":
      return <TienIch />;
    case "/hinh-anh":
      return <HinhAnh />;
    default:
      return null;
  }
}

export default function TopicPage({ onOpenModal }) {
  const { pathname } = useLocation();
  const cleanPath = pathname.replace(/\/+$/, "") || "/";
  const topic = TOPICS[cleanPath];

  useEffect(() => {
    window.scrollTo(0, 0);
    if (!topic) return;
    document.title = topic.title;
    const desc = document.querySelector('meta[name="description"]');
    if (desc && topic.description) {
      desc.setAttribute("content", topic.description);
    }
  }, [topic]);

  if (!topic) return null;

  const otherTopics = TOPIC_LIST.filter((item) => item.path !== cleanPath);
  const lines = splitH1(topic.h1);

  return (
    <div className="pr-topic">
      <FloatingButtons onOpenModal={onOpenModal} />
      <Headers onOpenModal={onOpenModal} />

      <main className="pr-topic__main">
        {/* Hero của trang chi tiết */}
        <section className="pr-topic__hero">
          <div className="pr-topic__container">
            <nav className="pr-topic__crumb" aria-label="Đường dẫn trang">
              <ol>
                <li>
                  <Link to="/">Trang chủ</Link>
                </li>
                <li aria-hidden="true">/</li>
                <li aria-current="page">{topic.breadcrumb}</li>
              </ol>
            </nav>

            <h1 className="pr-topic__h1">
              {lines.map((line, i) => (
                <Fragment key={i}>
                  {i > 0 && (
                    <>
                      {" "}
                      <br />
                    </>
                  )}
                  {line}
                </Fragment>
              ))}
            </h1>

            <div className="pr-topic__intro">
              {topic.intro.map((text, idx) => (
                <p key={idx}>{text}</p>
              ))}
            </div>

            {/* Chỉ số nổi bật có hiệu ứng CountUp */}
            <div className="pr-topic__stats">
              {topic.stats.map((st, idx) => (
                <div className="pr-topic__stat" key={idx}>
                  <div className="pr-topic__stat-val">
                    <CountUp
                      end={st.value}
                      decimals={st.decimals}
                      suffix={st.suffix}
                    />
                  </div>
                  <div className="pr-topic__stat-label">{st.label}</div>
                </div>
              ))}
            </div>

            {/* CTA hành động ngay màn hình đầu */}
            <div className="pr-topic__actions" data-cta-location={`topic_hero_${topic.sectionId}`}>
              <button
                type="button"
                className="pr-topic__cta-primary pr-cta-shine"
                onClick={onOpenModal}
                data-cta-name="topic_hero_register"
              >
                {topic.ctaLabel}
              </button>
              <Link to="/" className="pr-topic__cta-secondary">
                ← Quay lại trang chủ
              </Link>
            </div>
          </div>
        </section>

        {/* Nội dung chính của section tương ứng */}
        <div className="pr-topic__body">
          <Suspense
            fallback={
              <div className="pr-topic__loading" aria-busy="true">
                Đang tải nội dung...
              </div>
            }
          >
            <TopicSectionBody path={cleanPath} />
          </Suspense>
        </div>

        {/* Khám phá các mục khác (điều hướng chéo giữa các trang chi tiết) */}
        <ScrollReveal as="section" className="pr-topic__explore">
          <div className="pr-topic__container">
            <p className="pr-topic__explore-eyebrow">Khám phá thêm về Palm River</p>
            <h2 className="pr-topic__explore-title">Các chuyên mục chi tiết khác</h2>
            <div className="pr-topic__explore-grid">
              {otherTopics.map((item) => (
                <Link
                  key={item.path}
                  to={item.path}
                  className="pr-topic__explore-card"
                >
                  <span className="pr-topic__explore-name">{item.breadcrumb}</span>
                  <span className="pr-topic__explore-desc">
                    {item.intro[0]}
                  </span>
                  <span className="pr-topic__explore-arrow">Xem chi tiết →</span>
                </Link>
              ))}
            </div>
          </div>
        </ScrollReveal>

        <GetInfor />
      </main>

      <Footer onOpenModal={onOpenModal} />
    </div>
  );
}
