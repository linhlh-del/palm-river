import { Suspense, lazy, useState, useEffect } from "react";
import { Routes, Route, useLocation } from "react-router-dom";
import Headers from "./components/Header/Header.jsx";
import "./App.css";
import Hero from "./components/Hero/Hero.jsx";
import TongQuan from "./components/TongQuan/TongQuan.jsx";
import Position from "./components/Position/Position.jsx";
import { MOBILE_CROP } from "./components/MatBang/data.js";
import GetInfor from "./components/Getinfor/GetInfor.jsx";
import Footer from "./components/Footer/Footer.jsx";
import FloatingButtons from "./components/FloatingButtons/FloatingButtons.jsx";
import ScrollDownButton from "./components/ScrollDown/Scrolldownbutton.jsx";
import DeferredSection from "./components/DeferredSection.jsx";
import SectionCta from "./components/SectionCta/SectionCta.jsx";
import ScrollReveal from "./components/Motion/ScrollReveal.jsx";
import { activateAllDeferredSections } from "./utils/deferredSections.js";
import { initViewportSections } from "./utils/fitSections.js";
import { TOPICS, TOPIC_PATHS } from "./data/topics.js";
// Tách JS: section dưới màn hình đầu, popup và các trang phụ tải thành chunk riêng
const PopUp = lazy(() => import("./components/PopUp/PopUp.jsx"));
const TongThe = lazy(() => import("./components/TongThe/TongThe.jsx"));
const MatbangTang = lazy(() => import("./components/MatBang/MatBangTang.jsx"));
const TienIch = lazy(() => import("./components/PositionMap/TienIch.jsx"));
const HinhAnh = lazy(() => import("./components/HinhAnh/HinhAnh.jsx"));
const News = lazy(() => import("./components/News/News.jsx"));
const NewsPage = lazy(() => import("./components/News/NewsPage/NewsPage.jsx"));
const NewsDetailPage = lazy(() => import("./components/News/NewsDetailPage/NewsDetailPage.jsx"));
const TopicPage = lazy(() => import("./pages/TopicPage/TopicPage.jsx"));
const ThankYou = lazy(() => import("./components/ThankYou/ThankYou.jsx"));
import useRouteTracking from "./utils/useRouteTracking.js";
import { trackPopupOpen } from "./utils/gtm.js";
const NotFound = lazy(() => import("./components/NotFound/NotFound.jsx"));
import { orderSections, cmsSeo } from "./cms/content.js";
import { buildCmsSchema } from "./cms/schema.js";
import { cmsPageView } from "./cms/tracker";

function CmsRouteTracking() {
  const { pathname } = useLocation();
  useEffect(() => {
    cmsPageView(pathname);
  }, [pathname]);
  return null;
}

const seoDefaults = buildCmsSchema("").seo;
function CmsRouteSeo() {
  const { pathname } = useLocation();
  useEffect(() => {
    const cleanPath = pathname.replace(/\/+$/, "") || "/";
    // Các trang chi tiết section tự cập nhật title/description theo TOPICS
    if (TOPICS[cleanPath]) return;
    const path = cleanPath === "/tin-tuc" ? cleanPath : "/";
    const fallback = seoDefaults.find((item) => item.path === path)?.default || {};
    const override = cmsSeo(path);
    const value = { ...fallback, ...(override.vi || override) };
    if (value.title) document.title = value.title;
    const description = document.querySelector('meta[name="description"]');
    if (description && value.description) {
      description.setAttribute("content", value.description);
    }
  }, [pathname]);
  return null;
}

function HomePage({ onOpenModal }) {
  const location = useLocation();

  useEffect(() => initViewportSections(), []);

  const sections = [
    {
      id: "hero",
      locked: true,
      isHero: true,
      node: <Hero />,
    },
    {
      id: "tong-quan",
      node: <TongQuan />,
    },
    {
      id: "vi-tri",
      node: <Position />,
    },
    {
      id: "mat-bang-tong-the",
      deferred: true,
      minHeight: 560,
      topicTo: "/mat-bang-tong-the",
      topicLabel: "Xem chi tiết",
      node: <TongThe />,
    },
    {
      id: "mat-bang-tang",
      deferred: true,
      minHeight: 480,
      topicTo: "/mat-bang-tang",
      topicLabel: "Xem chi tiết",
      node: <MatbangTang mobileCrop={MOBILE_CROP} />,
    },
    {
      id: "tien-ich",
      deferred: true,
      minHeight: 560,
      topicTo: "/tien-ich",
      topicLabel: "Xem chi tiết",
      node: <TienIch />,
    },
    {
      id: "hinh-anh",
      deferred: true,
      minHeight: 520,
      topicTo: "/hinh-anh",
      topicLabel: "Xem chi tiết",
      node: <HinhAnh />,
    },
    {
      id: "tin-tuc",
      deferred: true,
      minHeight: 480,
      topicTo: "/tin-tuc",
      topicLabel: "Xem tất cả",
      node: <News />,
    },
    { id: "lien-he", locked: true, node: <GetInfor /> },
  ];

  // Cuộn tới section được yêu cầu từ trang khác (vd: Header ở NewsDetailPage
  // gửi qua navigate("/", { state: { scrollTo: "tin-tuc" } })).
  useEffect(() => {
    const section = location.state?.scrollTo;
    if (!section) return undefined;

    activateAllDeferredSections();
    let cancelled = false;
    let attempts = 0;

    const tryScroll = () => {
      if (cancelled) return;
      const target = document.getElementById(section);
      if (target) {
        target.scrollIntoView({ behavior: "smooth", block: "start" });
        window.history.replaceState({}, "");
        return;
      }
      if (attempts < 25) {
        attempts += 1;
        setTimeout(tryScroll, 60);
      }
    };

    requestAnimationFrame(tryScroll);
    return () => {
      cancelled = true;
    };
  }, [location.state]);

  return (
    <>
      <FloatingButtons onOpenModal={onOpenModal} />
      <Headers onOpenModal={onOpenModal} />
      <main>
        {orderSections(sections).map((section) => {
          if (section.isHero) {
            return (
              <div
                key={section.id}
                className="pr-section-screen pr-section-screen--hero"
              >
                {section.node}
              </div>
            );
          }

          const content = (
            <ScrollReveal className="pr-section-screen">
              {section.node}
              {section.topicTo && (
                <SectionCta
                  to={section.topicTo}
                  topicLabel={section.topicLabel}
                  ctaLocation={section.id}
                />
              )}
            </ScrollReveal>
          );

          return (
            <div
              key={section.id}
              id={section.id}
              className="pr-section-anchor"
            >
              {section.deferred ? (
                <DeferredSection
                  id={section.id}
                  minHeight={section.minHeight}
                >
                  {content}
                </DeferredSection>
              ) : (
                <Suspense fallback={null}>{content}</Suspense>
              )}
            </div>
          );
        })}
      </main>
      <Footer onOpenModal={onOpenModal} />
      <ScrollDownButton />
    </>
  );
}

function App() {
  const [showModal, setShowModal] = useState(false);

  // Tracker: bắn pageview mỗi khi đổi route (không render gì)
  useRouteTracking();

  const openModal = () => {
    setShowModal(true);
    trackPopupOpen();
  };
  const closeModal = () => setShowModal(false);

  return (
    <>
      <CmsRouteTracking />
      <CmsRouteSeo />
      <Suspense fallback={null}>
        <Routes>
          <Route path="/" element={<HomePage onOpenModal={openModal} />} />
          <Route path="/tin-tuc" element={<NewsPage />} />
          <Route
            path="/tin-tuc/:articleId"
            element={<NewsDetailPage onOpenModal={openModal} />}
          />
          {TOPIC_PATHS.map((topicPath) => (
            <Route
              key={topicPath}
              path={topicPath}
              element={<TopicPage onOpenModal={openModal} />}
            />
          ))}
          <Route path="/thank-you" element={<ThankYou />} />
          {/* Soft 404 (S3): URL lạ không render trang chủ nữa, trang 404 có noindex */}
          <Route path="*" element={<NotFound />} />
        </Routes>
      </Suspense>
      {showModal && (
        <Suspense fallback={null}>
          <PopUp isOpen={showModal} onClose={closeModal} />
        </Suspense>
      )}
    </>
  );
}

export default App;
