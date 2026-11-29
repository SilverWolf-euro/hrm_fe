// Popup Thêm mới / Cập nhật loại nghỉ (thay cho màn /leave-types/create)
import React, { useEffect, useMemo, useState } from "react";
import { createLeaveType, getLeaveTypeDetail, updateLeaveType } from "../services/leaveTypeService";
import { Modal, SubmitButton, toast } from "./ui";

export const LEAVE_CATEGORY_OPTIONS = [
  { label: "Nghỉ hưởng lương", value: "PAID" },
  { label: "Nghỉ không lương", value: "UNPAID" },
  { label: "Nghỉ chế độ", value: "BENEFIT" },
];

const APPLY_OBJECT_OPTIONS = [
  { label: "Tất cả nhân viên", value: "ALL" },
  { label: "NV chính thức", value: "OFFICIAL" },
];

const EMPTY = { name: "", code: "", leave_category: "PAID", paid_days: "", max_days_per_request: "", apply_object: "ALL" };

export default function LeaveTypeModal({ open, leaveTypeId, onClose, onSaved }) {
  const isEdit = !!leaveTypeId;
  const [form, setForm] = useState(EMPTY);
  const [initial, setInitial] = useState(EMPTY);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setError("");
    if (!isEdit) {
      setForm(EMPTY);
      setInitial(EMPTY);
      return;
    }
    setLoading(true);
    getLeaveTypeDetail(leaveTypeId)
      .then((res) => {
        const d = res.data || {};
        const f = {
          name: d.name || "",
          code: d.code || "",
          leave_category: d.leave_category || "PAID",
          paid_days: d.paid_days ?? 0,
          max_days_per_request: d.max_days_per_request ?? "",
          apply_object: d.apply_object || "ALL",
        };
        setForm(f);
        setInitial(f);
      })
      .catch(() => setError("Không lấy được thông tin."))
      .finally(() => setLoading(false));
  }, [open, leaveTypeId, isEdit]);

  const dirty = useMemo(() => JSON.stringify(form) !== JSON.stringify(initial), [form, initial]);

  const set = (field, value) => {
    setForm((f) => {
      const next = { ...f, [field]: value };
      if (field === "leave_category" && value === "BENEFIT") next.code = "CĐ";
      if (field === "leave_category" && value === "UNPAID" && !isEdit) next.paid_days = 0;
      return next;
    });
    setError("");
  };

  const validate = () => {
    if (!String(form.name).trim()) return "Vui lòng nhập tên loại nghỉ.";
    if (form.name.length > 100) return "Tên loại nghỉ tối đa 100 ký tự.";
    if (!String(form.code).trim()) return "Vui lòng nhập ký hiệu.";
    if (form.code.length > 5) return "Ký hiệu tối đa 5 ký tự.";
    if (!form.leave_category) return "Vui lòng chọn loại nghỉ.";
    if (form.paid_days === "" || isNaN(form.paid_days) || Number(form.paid_days) < 0) return "Vui lòng nhập số công hưởng hợp lệ.";
    if (form.max_days_per_request !== "" && (isNaN(form.max_days_per_request) || Number(form.max_days_per_request) < 0))
      return "Số ngày nghỉ tối đa phải là số không âm.";
    return "";
  };

  const submit = async (e) => {
    e?.preventDefault();
    if (saving) return;
    const err = validate();
    if (err) {
      setError(err);
      return;
    }
    setSaving(true);
    const body = {
      name: form.name.trim(),
      code: form.code.trim(),
      leave_category: form.leave_category,
      paid_days: Number(form.paid_days),
      max_days_per_request: form.max_days_per_request === "" ? 0 : Number(form.max_days_per_request),
      apply_object: form.apply_object,
    };
    try {
      if (isEdit) await updateLeaveType(leaveTypeId, body);
      else await createLeaveType(body);
      toast.success(isEdit ? "Cập nhật loại nghỉ thành công" : "Tạo loại nghỉ thành công");
      onSaved && onSaved();
      onClose();
    } catch (ex) {
      const msg = ex?.response?.data?.message || "";
      setError(msg.includes("already exists") ? "Ký hiệu này đã tồn tại." : isEdit ? "Có lỗi xảy ra khi cập nhật." : "Có lỗi xảy ra khi tạo loại nghỉ.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={open}
      title={isEdit ? "Cập nhật loại nghỉ" : "Thêm mới loại nghỉ"}
      width={560}
      dirty={dirty}
      onClose={onClose}
      footer={
        <>
          <button className="hrm-btn hrm-btn-secondary" onClick={() => (!dirty || window.confirm("Bạn có muốn bỏ thay đổi?")) && onClose()}>
            Hủy
          </button>
          <SubmitButton loading={saving} disabled={loading} onClick={submit}>
            Lưu
          </SubmitButton>
        </>
      }
    >
      {loading ? (
        <div className="py-10 text-center text-gray-400">Đang tải...</div>
      ) : (
        <form className="flex flex-col gap-4" onSubmit={submit}>
          <div>
            <label className="hrm-label">
              Tên loại nghỉ<span className="hrm-required">*</span>
            </label>
            <input className="hrm-input" maxLength={100} value={form.name} autoFocus onChange={(e) => set("name", e.target.value)} />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="hrm-label">
                Ký hiệu<span className="hrm-required">*</span>
              </label>
              <input
                className="hrm-input"
                maxLength={5}
                value={form.code}
                onChange={(e) => set("code", e.target.value)}
                readOnly={form.leave_category === "BENEFIT"}
              />
            </div>
            <div>
              <label className="hrm-label">
                Loại<span className="hrm-required">*</span>
              </label>
              <select className="hrm-select" value={form.leave_category} onChange={(e) => set("leave_category", e.target.value)}>
                {LEAVE_CATEGORY_OPTIONS.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="hrm-label">
                Số công hưởng<span className="hrm-required">*</span>
              </label>
              <input
                className="hrm-input"
                type="number"
                min={0}
                value={form.paid_days}
                onChange={(e) => set("paid_days", e.target.value)}
                readOnly={!isEdit && form.leave_category === "UNPAID"}
              />
            </div>
            <div>
              <label className="hrm-label">Số ngày nghỉ tối đa</label>
              <input
                className="hrm-input"
                type="number"
                min={0}
                value={form.max_days_per_request}
                placeholder="0 = không giới hạn"
                onChange={(e) => set("max_days_per_request", e.target.value)}
              />
            </div>
          </div>
          <div>
            <label className="hrm-label">Đối tượng áp dụng</label>
            <select className="hrm-select" value={form.apply_object} onChange={(e) => set("apply_object", e.target.value)}>
              {APPLY_OBJECT_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
          </div>
          {error && <div className="hrm-alert-error">{error}</div>}
          <button type="submit" hidden />
        </form>
      )}
    </Modal>
  );
}
