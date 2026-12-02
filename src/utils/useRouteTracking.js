// src/utils/useRouteTracking.js
// Hook theo dõi đổi route (react-router) -> bắn pageview. Không render gì.
import { useEffect } from "react";
import { useLocation } from "react-router-dom";
import { trackPageview } from "./tracker";
import { pushEvent } from "./gtm";

let lastPushedPath = null; // StrictMode (dev) chạy effect 2 lần → bỏ bản trùng liên tiếp

export default function useRouteTracking() {
  const { pathname } = useLocation();

  useEffect(() => {
    trackPageview(pathname); // chỉ pathname, bỏ query/hash
    // GTM: tag GA4 page_view bắn theo sự kiện này (cả lần tải đầu lẫn đổi route SPA).
    // Effect của App chạy sau effect của trang con → document.title đã là title mới.
    if (lastPushedPath === pathname) return;
    lastPushedPath = pathname;
    pushEvent("virtual_page_view", {
      page_path: pathname,
      page_location: window.location.href,
      page_title: document.title,
    });
  }, [pathname]);
}
