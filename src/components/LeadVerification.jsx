import { useEffect, useRef, useState } from "react";
import { loadRecaptcha } from "../utils/recaptcha";

const checkboxKey = import.meta.env.VITE_RECAPTCHA_V2_SITE_KEY;

// Widget v2 "normal" có kích thước cố định 304x78 (không chỉnh bằng CSS được vì
// nằm trong iframe của Google). Thu nhỏ bằng transform: tối đa 80% và co thêm
// khi khung form hẹp hơn, để không đẩy form dài ra hay tràn ngang trên mobile.
const WIDGET_WIDTH = 304;
const WIDGET_HEIGHT = 78;
const MAX_SCALE = 0.8;

export default function LeadVerification({ onVerified }) {
  const box = useRef(null);
  const host = useRef(null);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);
  const [scale, setScale] = useState(MAX_SCALE);

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const update = () => {
      const width = el.clientWidth;
      if (width > 0) setScale(Math.min(MAX_SCALE, width / WIDGET_WIDTH));
    };
    update();
    const observer = new ResizeObserver(update);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!checkboxKey) return;
    let active = true;
    const container = host.current;
    const mount = document.createElement("div");
    container.appendChild(mount);
    let widget;
    let api;
    const failed = () => {
      if (!active) return;
      onVerified("");
      setError("Không tải được reCAPTCHA. Vui lòng thử lại.");
    };
    loadRecaptcha().then(loaded => {
      if (!active) return;
      api = loaded;
      widget = api.render(mount, {
        sitekey: checkboxKey,
        callback: token => { if (active) onVerified(token); },
        "expired-callback": () => { if (active) onVerified(""); },
        "error-callback": failed,
      });
    }).catch(failed);
    return () => {
      active = false;
      if (widget !== undefined) api.reset(widget);
      mount.remove();
    };
  }, [attempt, onVerified]);

  return (
    <div className="lead-verification" ref={box}>
      <div
        className="lead-verification__frame"
        style={{ width: WIDGET_WIDTH * scale, height: WIDGET_HEIGHT * scale }}
      >
        <div
          ref={host}
          className="lead-verification__widget"
          style={{ transform: `scale(${scale})` }}
        />
      </div>
      {(!checkboxKey || error) && (
        <small role="status">{error || "reCAPTCHA chưa sẵn sàng."}</small>
      )}
      {error && <button type="button" onClick={() => {
        setError("");
        setAttempt(value => value + 1);
      }}>Thử lại</button>}
    </div>
  );
}
