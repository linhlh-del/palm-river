import { useEffect, useRef, useState } from "react";
import { loadRecaptcha } from "../utils/recaptcha";

const checkboxKey = import.meta.env.VITE_RECAPTCHA_V2_SITE_KEY;

export default function LeadVerification({ onVerified }) {
  const host = useRef(null);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);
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
        size: container.clientWidth < 304 ? "compact" : "normal",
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
    <div className="lead-verification">
      <div ref={host} />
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
