import React, { useId, useState } from "react";
import { useNavigate } from "react-router-dom";
import styles from "./GetInfor.module.css";
import toast from "react-hot-toast";
import LeadVerification from "../LeadVerification";
import { submitLead } from "../../services/leadService";
import { cmsText } from "../../cms/content";
import { COPY } from "../../cms/copy";

const APARTMENT_TYPES = [
  "Studio",
  "Căn hộ 1 PN",
  "Căn hộ 2 PN",
  "Căn hộ 3 PN",
  "Duplex",
  "Penthouse",
  "Shophouse",
];

export default function GetInfor({
  showTitle = true,
  title,
  embedded = false,
  formType = "getinfor",
}) {
  const navigate = useNavigate();
  const uid = useId();
  const [form, setForm] = useState({
    name: "",
    apartmentType: "",
    phone: "",
  });
  const [errors, setErrors] = useState({
    name: "",
    phone: "",
  });
  const [checkboxToken, setCheckboxToken] = useState("");
  const [widgetVersion, setWidgetVersion] = useState(0);
  const [loading, setLoading] = useState(false);

  const cx = (base) => (embedded ? `${base} ${styles.embedded}` : base);

  const handleChange = (e) => {
    setForm({
      ...form,
      [e.target.name]: e.target.value,
    });
    setErrors({
      ...errors,
      [e.target.name]: "",
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (loading || !checkboxToken) return;
    const newErrors = { name: "", phone: "" };

    if (!form.name.trim()) {
      newErrors.name = "Vui lòng nhập họ và tên";
    }
    if (!form.phone.trim()) {
      newErrors.phone = "Vui lòng nhập số điện thoại";
    } else if (!/^[0-9]{9,11}$/.test(form.phone.replace(/\D/g, ""))) {
      newErrors.phone = "Số điện thoại không hợp lệ (9-11 chữ số)";
    }

    setErrors(newErrors);

    if (newErrors.name || newErrors.phone) {
      return;
    }

    setLoading(true);

    const { success, error } = await submitLead({
      name: form.name,
      phone: form.phone,
      apartmentTypes: form.apartmentType,
      formType,
    }, checkboxToken);
    setCheckboxToken("");
    setWidgetVersion(version => version + 1);

    if (success) {
      toast.success("Gửi thông tin thành công!");
      setForm({ name: "", apartmentType: "", phone: "" });
      setErrors({ name: "", phone: "" });
      setTimeout(() => {
        navigate("/thank-you");
      }, 1000);
    } else {
      toast.error(error || "Có lỗi xảy ra, vui lòng thử lại");
    }

    setLoading(false);
  };

  return (
    <div className={cx(styles.wrapperContainer)}>
      <div className={cx(styles.wrapper)}>
        <div className={cx(styles.container)}>
          {showTitle && (
            <div className={cx(styles.title)}>
              {title || cmsText('lead.title', COPY['lead.title'])}
            </div>
          )}

          <form className={styles.form} onSubmit={handleSubmit} data-form-type={formType}>
            <div className={styles.inputGroup} style={{ position: "relative" }}>
              <label htmlFor={`${uid}-name`}>Họ và tên*</label>
              <input
                type="text"
                id={`${uid}-name`}
                name="name"
                placeholder="Vui lòng nhập họ và tên"
                value={form.name}
                onChange={handleChange}
                required
              />
              {errors.name && (
                <span
                  style={{
                    color: "#004380",
                    fontSize: "12px",
                    position: "absolute",
                    bottom: "-18px",
                    left: 0,
                  }}
                >
                  {errors.name}
                </span>
              )}
            </div>

            <div className={styles.inputGroup} style={{ position: "relative" }}>
              <label htmlFor={`${uid}-phone`}>Số điện thoại*</label>
              <input
                type="tel"
                id={`${uid}-phone`}
                name="phone"
                placeholder="Vui lòng nhập số điện thoại"
                value={form.phone}
                onChange={handleChange}
                required
              />
              {errors.phone && (
                <span
                  style={{
                    color: "#004380",
                    fontSize: "12px",
                    position: "absolute",
                    bottom: "-1.25rem",
                    left: 0,
                  }}
                >
                  {errors.phone}
                </span>
              )}
            </div>
            <div className={styles.inputGroup} style={{ position: "relative" }}>
              <label htmlFor={`${uid}-apartmentType`}>Nhu cầu</label>
              <select
                id={`${uid}-apartmentType`}
                name="apartmentType"
                value={form.apartmentType}
                onChange={handleChange}
                className={styles.select}
              >
                <option value="" disabled hidden>
                  Chọn loại hình căn hộ (không bắt buộc)
                </option>
                {APARTMENT_TYPES.map((type) => (
                  <option key={type} value={type}>
                    {type}
                  </option>
                ))}
              </select>
            </div>

            <LeadVerification key={widgetVersion} onVerified={setCheckboxToken} />
            <button
              type="submit"
              className={`${styles.btn} pr-cta-shine`}
              disabled={loading || !checkboxToken}
            >
              {loading ? "ĐANG GỬI..." : "NHẬN THÔNG TIN"}
            </button>
          </form>

          <div className={styles.hotline}>
            {/* Hotline phòng kinh doanh: 0869 702 321 */}
          </div>
        </div>
      </div>
    </div>
  );
}
