import { useEffect, useRef, useState } from "react";
import { verifyLeadForm } from "../services/leadService";

export default function LeadVerification({ validUntil, onVerified }) {
  const [status, setStatus] = useState("");
  const [checking, setChecking] = useState(false);
  const active = useRef(null);

  useEffect(() => () => active.current?.abort(), []);
  useEffect(() => {
    if (!validUntil) return;
    const timeout = setTimeout(() => {
      onVerified(0);
      setStatus("Xác minh đã hết hạn. Vui lòng xác minh lại.");
    }, Math.max(0, validUntil - Date.now()));
    return () => clearTimeout(timeout);
  }, [validUntil, onVerified]);

  async function verify() {
    if (active.current) return;
    const controller = new AbortController();
    active.current = controller;
    const timeout = setTimeout(() => controller.abort(), 15000);
    setChecking(true);
    setStatus("Đang xác minh…");
    try {
      if (!(await verifyLeadForm(controller.signal))) throw new Error();
      onVerified(Date.now() + 120000);
      setStatus("Đã xác minh. Bạn có thể gửi thông tin.");
    } catch {
      setStatus("Chưa xác minh được. Vui lòng bấm Xác minh để thử lại.");
    } finally {
      clearTimeout(timeout);
      active.current = null;
      setChecking(false);
    }
  }

  return (
    <div className="lead-verification">
      <button type="button" disabled={checking || Boolean(validUntil)} onClick={verify}>
        {validUntil ? "Đã xác minh" : "Xác minh"}
      </button>
      <small role="status">{status || "Vui lòng xác minh reCAPTCHA trước khi gửi."}</small>
    </div>
  );
}
