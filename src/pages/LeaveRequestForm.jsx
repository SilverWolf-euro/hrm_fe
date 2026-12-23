import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { createLeaveRequest } from "../services/leaveRequestService";
import { searchLeaveTypes } from "../services/leaveTypeService";
import { PageHeader } from "../components/ui";
import DateInput from "../components/DateInput";
import { fmtDate } from "../utils/text";

// Lấy thông tin người gửi từ userInfo / access_token (giải mã Unicode chuẩn)
function b64DecodeUnicode(str) {
  return decodeURIComponent(
    atob(str)
      .split("")
      .map((c) => "%" + ("00" + c.charCodeAt(0).toString(16)).slice(-2))
      .join("")
  );
}
function getSender() {
  try {
    const userJson = localStorage.getItem("userInfo");
    if (userJson) {
      const user = JSON.parse(userJson);
      return { name: user.FullName || "", dept: user.Department || "" };
    }
    const accessToken = localStorage.getItem("accessToken");
    if (accessToken) {
      const payload = JSON.parse(b64DecodeUnicode(accessToken.split(".")[1]));
      return { name: payload.name || payload.FullName || "", dept: payload.Department || "" };
    }
  } catch (e) {
    console.log("Error parsing user info", e);
  }
  return { name: "", dept: "" };
}

// Form tạo đơn nghỉ: dùng trong popup (Đơn nghỉ của tôi) và trang /leave-request-form cũ
export function LeaveRequestFormBody({ onCancel, onSuccess }) {
  const [leaveTypes, setLeaveTypes] = useState([]);
  const [leaveCategory, setLeaveCategory] = useState("");
  const [form, setForm] = useState({
    leaveType: "", // leave_id
    fromDate: "",
    toDate: "",
    // 1 ngày
    singleDayType: "full",
    singleHalfType: "morning",
    // nhiều ngày
    firstDayType: "full",
    firstHalfType: "morning",
    lastDayType: "full",
    lastHalfType: "morning",
    reason: "",
    file: null,
  });
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [sender] = useState(getSender);

  useEffect(() => {
    async function fetchLeaveTypesByCategory() {
      if (!leaveCategory) {
        setLeaveTypes([]);
        return;
      }
      try {
        const res = await searchLeaveTypes({ leave_type: leaveCategory });
        const list = Array.isArray(res?.data) ? res.data : Array.isArray(res) ? res : [];
        setLeaveTypes(list.filter((t) => t.leave_code !== "TN"));
      } catch {
        setLeaveTypes([]);
      }
    }
    fetchLeaveTypesByCategory();
  }, [leaveCategory]);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    if (name === "firstDayType" && value === "half") {
      setForm((prev) => ({ ...prev, firstDayType: "half", firstHalfType: "afternoon" }));
      return;
    }
    if (name === "lastDayType" && value === "half") {
      setForm((prev) => ({ ...prev, lastDayType: "half", lastHalfType: "morning" }));
      return;
    }
    setForm((prev) => ({ ...prev, [name]: type === "checkbox" ? checked : value }));
  };

  const calcDays = () => {
    if (!form.fromDate || !form.toDate) return 0;
    const from = new Date(form.fromDate);
    const to = new Date(form.toDate);
    if (from > to) return 0;
    if (form.fromDate === form.toDate) return form.singleDayType === "full" ? 1 : 0.5;
    const diff = Math.round((to - from) / (1000 * 60 * 60 * 24));
    let total = 0;
    total += form.firstDayType === "full" ? 1 : 0.5;
    total += form.lastDayType === "full" ? 1 : 0.5;
    if (diff > 1) total += diff - 1;
    return total;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (saving) return;
    if (!form.leaveType || !form.fromDate || !form.toDate || !form.reason.trim()) {
      setError("Vui lòng nhập đầy đủ thông tin bắt buộc, bao gồm lý do nghỉ.");
      return;
    }
    if (form.fromDate > form.toDate) {
      setError("Đến ngày phải lớn hơn hoặc bằng Từ ngày.");
      return;
    }
    setError("");
    const formData = new FormData();
    formData.append("leave_id", form.leaveType);
    formData.append("from_date", form.fromDate);
    formData.append("to_date", form.toDate);
    if (form.fromDate === form.toDate) {
      if (form.singleDayType === "full") {
        formData.append("start_session", "AM");
        formData.append("end_session", "PM");
      } else {
        const s = form.singleHalfType === "morning" ? "AM" : "PM";
        formData.append("start_session", s);
        formData.append("end_session", s);
      }
    } else {
      formData.append("start_session", form.firstDayType === "full" ? "AM" : "PM");
      formData.append("end_session", form.lastDayType === "full" ? "PM" : "AM");
    }
    formData.append("reason", form.reason);
    if (form.file) formData.append("attachments", form.file);

    setSaving(true);
    try {
      await createLeaveRequest(formData);
      onSuccess && onSuccess();
    } catch (err) {
      const data = err?.response?.data;
      if (data?.code === "APPROVAL_FLOW_CONFIG_ERROR") {
        // §6.1: không tìm được luồng / người duyệt → chặn gửi
        setError(`${data.message || "Lỗi cấu hình luồng duyệt"}. Vui lòng liên hệ quản trị viên để cập nhật cấu hình.`);
      } else {
        setError(data?.message || "Gửi đơn thất bại. Vui lòng thử lại!");
      }
    } finally {
      setSaving(false);
    }
  };

  const isSingleDay = form.fromDate && form.toDate && form.fromDate === form.toDate;
  const radio = (name, value, label) => (
    <label className="flex items-center gap-1.5 cursor-pointer">
      <input type="radio" name={name} value={value} checked={form[name] === value} onChange={handleChange} /> {label}
    </label>
  );
  const box = "rounded-lg border border-[var(--color-border)] p-3 text-sm";

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      <div className="text-sm text-gray-600">
        Người gửi: <b>{sender.name}</b> &nbsp;|&nbsp; Phòng ban: <b>{sender.dept}</b>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="hrm-label">
            Nhóm loại nghỉ<span className="hrm-required">*</span>
          </label>
          <select
            name="leaveCategory"
            value={leaveCategory}
            onChange={(e) => {
              setLeaveCategory(e.target.value);
              setForm((prev) => ({ ...prev, leaveType: "" }));
            }}
            className="hrm-select"
          >
            <option value="">--Chọn nhóm loại nghỉ--</option>
            <option value="PAID">Hưởng lương</option>
            <option value="UNPAID">Không hưởng lương</option>
            <option value="BENEFIT">Nghỉ chế độ</option>
          </select>
        </div>
        <div>
          <label className="hrm-label">
            Loại nghỉ<span className="hrm-required">*</span>
          </label>
          <select name="leaveType" value={form.leaveType} onChange={handleChange} className="hrm-select" disabled={!leaveCategory}>
            <option value="">--Chọn loại nghỉ--</option>
            {leaveTypes.map((type) => (
              <option key={type.leave_id} value={type.leave_id}>
                {type.leave_name}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="hrm-label">
            Từ ngày<span className="hrm-required">*</span>
          </label>
          <DateInput value={form.fromDate} onChange={(v) => setForm((prev) => ({ ...prev, fromDate: v }))} />
        </div>
        <div>
          <label className="hrm-label">
            Đến ngày<span className="hrm-required">*</span>
          </label>
          <DateInput value={form.toDate} min={form.fromDate || undefined} onChange={(v) => setForm((prev) => ({ ...prev, toDate: v }))} />
        </div>
      </div>

      {form.fromDate &&
        form.toDate &&
        (isSingleDay ? (
          <div className={box}>
            <div className="font-semibold mb-2">Hình thức nghỉ</div>
            <div className="flex items-center gap-5">
              {radio("singleDayType", "full", "Cả ngày")}
              {radio("singleDayType", "half", "Nửa ngày")}
            </div>
            {form.singleDayType === "half" && (
              <div className="flex items-center gap-5 mt-2">
                {radio("singleHalfType", "morning", "Buổi sáng")}
                {radio("singleHalfType", "afternoon", "Buổi chiều")}
              </div>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className={box}>
              <div className="font-semibold mb-2">Ngày đầu ({fmtDate(form.fromDate)})</div>
              <div className="flex flex-col gap-1.5">
                {radio("firstDayType", "full", "Cả ngày")}
                {radio("firstDayType", "half", "Nửa ngày (Buổi chiều)")}
              </div>
            </div>
            <div className={box}>
              <div className="font-semibold mb-2">Ngày cuối ({fmtDate(form.toDate)})</div>
              <div className="flex flex-col gap-1.5">
                {radio("lastDayType", "full", "Cả ngày")}
                {radio("lastDayType", "half", "Nửa ngày (Buổi sáng)")}
              </div>
            </div>
            <div className="sm:col-span-2 text-xs text-gray-500">Các ngày giữa mặc định là cả ngày.</div>
          </div>
        ))}

      <div className="text-sm font-semibold" style={{ color: "var(--color-primary)" }}>
        Tổng số ngày nghỉ: {calcDays()}
      </div>
      <div>
        <label className="hrm-label">
          Lý do nghỉ<span className="hrm-required">*</span>
        </label>
        <textarea
          name="reason"
          value={form.reason}
          onChange={handleChange}
          rows={3}
          className="hrm-input"
          style={{ height: "auto", minHeight: 84, paddingTop: 8 }}
        />
      </div>
      {error && <div className="hrm-alert-error">{error}</div>}
      <div className="hrm-form-footer">
        <button type="button" className="hrm-btn hrm-btn-secondary" onClick={onCancel} disabled={saving}>
          Hủy
        </button>
        <button type="submit" className="hrm-btn hrm-btn-primary" disabled={saving}>
          {saving && <span className="hrm-spinner" />}
          Gửi đơn
        </button>
      </div>
    </form>
  );
}

// Trang cũ /leave-request-form (giữ cho link cũ)
export default function LeaveRequestForm() {
  const navigate = useNavigate();
  return (
    <div className="max-w-2xl">
      <PageHeader title="Tạo đơn nghỉ" />
      <div className="hrm-card hrm-modal-body">
        <LeaveRequestFormBody
          onCancel={() => navigate("/leave-requests-sent")}
          onSuccess={() => {
            alert("Gửi đơn nghỉ thành công!");
            navigate("/leave-requests-sent");
          }}
        />
      </div>
    </div>
  );
}
