import React, { useEffect, useState } from "react";
import { Modal, SubmitButton, toast, parseApiError } from "../ui";
import DecisionPreview from "./DecisionPreview";
import resignationService, { REASON_TYPES } from "../../services/resignationService";
import { todayISO } from "../../utils/text";

/**
 * Tạo quyết định nghỉ việc (Spec §6.1.5) hoặc Thôi việc nhân sự (§6.2.2).
 * - requestId: có → tạo từ đơn đã duyệt (employee lấy từ đơn); không → nhập Mã NV.
 * - employee: { code, fullName, gender, positionName, departmentName } (khi có đơn)
 */
export default function DecisionModal({ open, requestId, employee, defaultLastWorkingDate, directorName, onClose, onCreated }) {
  const direct = !requestId;
  const empty = () => ({
    employeeCode: "",
    reasonType: direct ? "" : "Tự nguyện",
    decisionNo: "",
    issueDate: todayISO(),
    lastWorkingDate: defaultLastWorkingDate ? String(defaultLastWorkingDate).slice(0, 10) : "",
    effectiveDate: todayISO(),
  });
  const [form, setForm] = useState(empty);
  const [emp, setEmp] = useState(employee || null);
  const [errors, setErrors] = useState({});
  const [step, setStep] = useState("form"); // form | preview
  const [saving, setSaving] = useState(false);
  const [lookupMsg, setLookupMsg] = useState("");

  useEffect(() => {
    if (open) {
      setForm(empty());
      setEmp(employee || null);
      setErrors({});
      setStep("form");
      setLookupMsg("");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const set = (k, v) => {
    setForm((f) => ({ ...f, [k]: v }));
    setErrors((e) => ({ ...e, [k]: undefined }));
  };

  const lookup = async () => {
    const code = form.employeeCode.trim();
    setEmp(null);
    setLookupMsg("");
    if (!code) return;
    try {
      const e = await resignationService.lookupEmployee(code);
      if (e && String(e.status).toLowerCase() !== "active") {
        setLookupMsg("Nhân sự không ở trạng thái đang làm việc.");
      }
      setEmp(e);
    } catch (err) {
      setLookupMsg(parseApiError(err, "Không tìm thấy nhân viên").message);
    }
  };

  const validate = () => {
    const e = {};
    if (direct) {
      if (!form.employeeCode.trim()) e.employeeCode = "Vui lòng nhập Mã nhân viên.";
      else if (!emp) e.employeeCode = lookupMsg || "Không tìm thấy nhân viên.";
    }
    if (!form.reasonType) e.reasonType = "Vui lòng nhập Lý do nghỉ.";
    if (!form.decisionNo.trim()) e.decisionNo = "Vui lòng nhập Số quyết định.";
    if (!form.issueDate) e.issueDate = "Vui lòng nhập Ngày ban hành.";
    if (!form.lastWorkingDate) e.lastWorkingDate = "Vui lòng nhập Ngày dừng làm việc.";
    if (!form.effectiveDate) e.effectiveDate = "Vui lòng nhập Ngày quyết định.";
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const submit = async () => {
    setSaving(true);
    try {
      const body = { ...form, decisionNo: form.decisionNo.trim(), employeeCode: form.employeeCode.trim() };
      const res = direct
        ? await resignationService.createDecision(body)
        : await resignationService.createDecisionFromRequest(requestId, body);
      toast.success(res?.message || "Tạo quyết định nghỉ việc thành công");
      onCreated && onCreated(res?.data?.id);
    } catch (err) {
      const pe = parseApiError(err, "Không tạo được quyết định");
      if (pe.errors.length) {
        const e = {};
        pe.errors.forEach((x) => (e[x.field] = x.message));
        setErrors(e);
        setStep("form");
      }
      toast.error(pe.message);
    } finally {
      setSaving(false);
    }
  };

  const field = (key, label, input, required = true) => (
    <div>
      <label className="hrm-label">
        {label}
        {required && <span className="hrm-required">*</span>}
      </label>
      {input}
      {errors[key] && <div className="hrm-field-error">{errors[key]}</div>}
    </div>
  );

  if (step === "preview") {
    return (
      <Modal
        open={open}
        width={860}
        title="Xem trước quyết định nghỉ việc"
        onClose={onClose}
        bodyClassName="bg-gray-100"
        footer={
          <>
            <button className="hrm-btn hrm-btn-secondary" onClick={() => setStep("form")}>
              Quay lại
            </button>
            <button className="hrm-btn hrm-btn-secondary" onClick={onClose}>
              Đóng
            </button>
            <SubmitButton loading={saving} onClick={submit}>
              Tạo quyết định
            </SubmitButton>
          </>
        }
      >
        <DecisionPreview
          decisionNo={form.decisionNo.trim()}
          issueDate={form.issueDate}
          lastWorkingDate={form.lastWorkingDate}
          effectiveDate={form.effectiveDate}
          fullName={emp?.fullName}
          gender={emp?.gender}
          positionName={emp?.positionName}
          directorName={directorName}
        />
      </Modal>
    );
  }

  return (
    <Modal
      open={open}
      width={640}
      dirty={!!form.decisionNo || !!form.employeeCode}
      title={direct ? "Thôi việc nhân sự" : "Tạo quyết định nghỉ việc"}
      onClose={onClose}
      footer={
        <>
          <button className="hrm-btn hrm-btn-secondary" onClick={onClose}>
            Hủy
          </button>
          <button className="hrm-btn hrm-btn-primary" onClick={() => validate() && setStep("preview")}>
            Xem trước
          </button>
        </>
      }
    >
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {direct && (
          <>
            {field(
              "employeeCode",
              "Mã nhân viên",
              <input
                className={`hrm-input ${errors.employeeCode ? "is-invalid" : ""}`}
                maxLength={20}
                value={form.employeeCode}
                onChange={(e) => {
                  set("employeeCode", e.target.value);
                  setEmp(null);
                }}
                onBlur={lookup}
                onKeyDown={(e) => e.key === "Enter" && lookup()}
                placeholder="Nhập mã NV"
              />
            )}
            <div>
              <label className="hrm-label">Họ và tên</label>
              <input className="hrm-input" readOnly value={emp?.fullName || ""} />
              {lookupMsg && <div className="hrm-field-error">{lookupMsg}</div>}
            </div>
            <div>
              <label className="hrm-label">Chức vụ</label>
              <input className="hrm-input" readOnly value={emp?.positionName || ""} />
            </div>
            <div>
              <label className="hrm-label">Bộ phận</label>
              <input className="hrm-input" readOnly value={emp?.departmentName || ""} />
            </div>
          </>
        )}
        {!direct && emp && (
          <div className="sm:col-span-2 text-sm text-gray-600">
            Nhân viên: <b>{emp.fullName}</b> ({emp.code}) – {emp.positionName} – {emp.departmentName}
          </div>
        )}
        {field(
          "reasonType",
          "Lý do nghỉ",
          <select className={`hrm-select ${errors.reasonType ? "is-invalid" : ""}`} value={form.reasonType} onChange={(e) => set("reasonType", e.target.value)}>
            <option value="">-- Chọn lý do --</option>
            {REASON_TYPES.map((r) => (
              <option key={r} value={r}>
                {r}
              </option>
            ))}
          </select>
        )}
        {field(
          "decisionNo",
          "Số quyết định",
          <div className="flex items-center gap-2">
            <input
              className={`hrm-input ${errors.decisionNo ? "is-invalid" : ""}`}
              maxLength={50}
              value={form.decisionNo}
              onChange={(e) => set("decisionNo", e.target.value)}
              placeholder="VD: 15"
            />
            <span className="text-gray-500 whitespace-nowrap">/QĐ-EUPW</span>
          </div>
        )}
        {field("issueDate", "Ngày ban hành", <input type="date" className="hrm-input" value={form.issueDate} onChange={(e) => set("issueDate", e.target.value)} />)}
        {field(
          "lastWorkingDate",
          "Ngày dừng làm việc",
          <input type="date" className="hrm-input" value={form.lastWorkingDate} onChange={(e) => set("lastWorkingDate", e.target.value)} />
        )}
        {field(
          "effectiveDate",
          "Ngày quyết định",
          <input type="date" className="hrm-input" value={form.effectiveDate} onChange={(e) => set("effectiveDate", e.target.value)} />
        )}
      </div>
    </Modal>
  );
}
