import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { captureTrackingData, captureClickIds } from "./utils/leadTracking";
import { initGtmEvents } from "./utils/gtm";
import { initTracker } from "./utils/tracker";
import { initCmsTracker, cmsPageView } from './cms/tracker';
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
// dataLayer cho GTM: click_call / click_zalo / form_start / section_view / web_vitals
initGtmEvents();

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </StrictMode>,
);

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
