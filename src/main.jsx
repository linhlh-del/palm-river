import { StrictMode } from "react";
import { createRoot, hydrateRoot } from "react-dom/client";
import { captureTrackingData, captureClickIds } from "./utils/leadTracking";
import { initGtmEvents } from "./utils/gtm";
import { initTracker } from "./utils/tracker";
import { initCmsTracker, cmsPageView } from "./cms/tracker";
import { BrowserRouter } from "react-router-dom";
import "./styles/variables.css";
import "./index.css";
import App from "./App.jsx";

// Lưu UTM (first-touch) + click ID quảng cáo TRƯỚC khi SPA đổi URL.
try {
  captureTrackingData();
  captureClickIds();
} catch {
  /* storage bị chặn */
}

const rootEl = document.getElementById("root");
const app = (
  <StrictMode>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </StrictMode>
);

const normPath = window.location.pathname.replace(/\/+$/, "") || "/";
if (rootEl.hasChildNodes() && rootEl.dataset.prerenderedPath === normPath) {
  hydrateRoot(rootEl, app);
} else {
  rootEl.innerHTML = "";
  createRoot(rootEl).render(app);
}

// dataLayer cho GTM: khởi tạo ngay sau hydrate để không làm lệch thuộc tính DOM trước hydrate
initGtmEvents();

// Tracker analytics: khởi tạo 1 lần SAU khi trang đã render, lúc trình duyệt rảnh
// (không nằm trong đường dẫn tới First Contentful Paint). Lỗi tracker không bao giờ làm hỏng trang.
const startTracker = () => {
  try {
    initTracker();
    initCmsTracker({ clicks: true });
    cmsPageView(window.location.pathname);
  } catch {
    /* tracker lỗi thì bỏ qua */
  }
};
if ("requestIdleCallback" in window) {
  window.requestIdleCallback(startTracker, { timeout: 3000 });
} else {
  setTimeout(startTracker, 1500);
}
