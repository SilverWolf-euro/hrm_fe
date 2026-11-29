// Popup Thêm / Cập nhật ngày nghỉ lễ
import React, { useEffect, useMemo, useState } from "react";
import { createHoliday, getHolidayDetail, updateHoliday } from "../services/holidayTypeService";
import { Modal, SubmitButton, toast } from "./ui";

// Giá trị BE chấp nhận: ALL | FACTORY | OFFICE
export const APPLY_UNIT_OPTIONS = [
  { label: "Toàn công ty", value: "ALL" },
  { label: "Nhà máy", value: "FACTORY" },
  { label: "Văn phòng", value: "OFFICE" },
];
export const applyUnitLabel = (v) => APPLY_UNIT_OPTIONS.find((o) => o.value === v)?.label || v || "-";

const EMPTY = { name: "", from_date: "", to_date: "", apply_unit: "ALL", description: "" };

// YYYY-MM-DD <-> DD/MM/YYYY
const toDMY = (s) => {
  if (!s) return "";
  const [y, m, d] = s.split("-");
  return `${d}/${m}/${y}`;
};
const toInputDate = (s) => {
  if (!s) return "";
  if (s.includes("/")) {
    const [d, m, y] = s.split("/");
    return `${y}-${m.padStart(2, "0")}-${d.padStart(2, "0")}`;
  }
  return s.slice(0, 10);
};

export default function HolidayModal({ open, holidayId, onClose, onSaved }) {
  const isEdit = !!holidayId;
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
    getHolidayDetail(holidayId)
      .then((res) => {
        const d = res.data || {};
        const f = {
          name: d.name || "",
          from_date: toInputDate(d.from_date),
          to_date: toInputDate(d.to_date),
          apply_unit: APPLY_UNIT_OPTIONS.some((o) => o.value === d.apply_unit) ? d.apply_unit : "ALL",
          description: d.description || "",
        };
        setForm(f);
        setInitial(f);
      })
      .catch(() => setError("Không lấy được thông tin."))
      .finally(() => setLoading(false));
  }, [open, holidayId, isEdit]);

  const dirty = useMemo(() => JSON.stringify(form) !== JSON.stringify(initial), [form, initial]);
  const set = (k, v) => {
    setForm((f) => ({ ...f, [k]: v }));
    setError("");
  };

  const validate = () => {
    if (!form.name.trim()) return "Vui lòng nhập tên ngày nghỉ lễ.";
    if (form.name.length > 100) return "Tên ngày nghỉ tối đa 100 ký tự.";
    if (!form.from_date || !form.to_date) return "Vui lòng chọn đủ thời gian áp dụng.";
    if (form.to_date < form.from_date) return "Đến ngày phải lớn hơn hoặc bằng Từ ngày.";
    if (form.description.length > 500) return "Ghi chú tối đa 500 ký tự.";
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
      from_date: toDMY(form.from_date),
      to_date: toDMY(form.to_date),
      apply_unit: form.apply_unit,
      description: form.description.trim(),
    };
    try {
      if (isEdit) await updateHoliday(holidayId, body);
      else await createHoliday(body);
      toast.success("Lưu thành công");
      onSaved && onSaved();
      onClose();
    } catch (ex) {
      const msg = ex?.response?.data?.message || ex?.message;
      setError(msg || (isEdit ? "Có lỗi xảy ra khi cập nhật ngày nghỉ lễ." : "Có lỗi xảy ra khi tạo ngày nghỉ lễ."));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={open}
      title={isEdit ? "Cập nhật ngày nghỉ lễ" : "Thêm ngày nghỉ lễ"}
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
              Tên ngày nghỉ<span className="hrm-required">*</span>
            </label>
            <input className="hrm-input" maxLength={100} value={form.name} autoFocus onChange={(e) => set("name", e.target.value)} />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="hrm-label">
                Từ ngày<span className="hrm-required">*</span>
              </label>
              <input type="date" className="hrm-input" value={form.from_date} onChange={(e) => set("from_date", e.target.value)} />
            </div>
            <div>
              <label className="hrm-label">
                Đến ngày<span className="hrm-required">*</span>
              </label>
              <input type="date" className="hrm-input" value={form.to_date} min={form.from_date || undefined} onChange={(e) => set("to_date", e.target.value)} />
            </div>
          </div>
          <div>
            <label className="hrm-label">Đơn vị áp dụng</label>
            <select className="hrm-select" value={form.apply_unit} onChange={(e) => set("apply_unit", e.target.value)}>
              {APPLY_UNIT_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="hrm-label">Ghi chú</label>
            <textarea
              className="hrm-input"
              style={{ height: "auto", minHeight: 84, paddingTop: 8 }}
              maxLength={500}
              rows={3}
              placeholder="Nhập mô tả chi tiết..."
              value={form.description}
              onChange={(e) => set("description", e.target.value)}
            />
          </div>
          {error && <div className="hrm-alert-error">{error}</div>}
          <button type="submit" hidden />
        </form>
      )}
    </Modal>
  );
}
