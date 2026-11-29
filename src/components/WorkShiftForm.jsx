import React, { useState, useEffect } from "react";
import workShiftService from "../services/workShiftService";

const initialState = {
  id: "",
  shift_name: "",
  start_time: "",
  end_time: "",
  break_start: "",
  break_end: "",
  is_overnight: false,
};

// Form Thêm / Sửa ca làm việc — hiển thị trong Modal (footer={null}) của màn Ca làm việc
const WorkShiftForm = ({ onClose, onSuccess, initialData }) => {
  const [form, setForm] = useState(initialData ? { ...initialState, ...initialData, is_overnight: !!initialData.is_overnight } : initialState);
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (initialData) {
      setForm({ ...initialState, ...initialData, is_overnight: !!initialData.is_overnight });
    }
  }, [initialData]);

  const validate = () => {
    const errs = {};
    if (!form.shift_name || form.shift_name.length > 50) errs.shift_name = "Bắt buộc, tối đa 50 ký tự";
    if (!form.id || form.id.trim() === "") errs.id = "Bắt buộc";
    if (!form.start_time) errs.start_time = "Bắt buộc";
    if (!form.end_time) errs.end_time = "Bắt buộc";
    return errs;
  };

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setForm((f) => ({ ...f, [name]: type === "checkbox" ? checked : value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const errs = validate();
    setErrors(errs);
    if (Object.keys(errs).length) return;
    setLoading(true);
    try {
      const body = { ...form, is_overnight: form.is_overnight ? 1 : 0 };
      if (initialData) await workShiftService.updateWorkShift(form.id, body);
      else await workShiftService.createWorkShift(body);
      if (onSuccess) onSuccess();
    } catch (err) {
      setErrors({ submit: "Có lỗi khi lưu ca làm việc hoặc mã ca đã tồn tại." });
    }
    setLoading(false);
  };

  const cls = (k) => `hrm-input ${errors[k] ? "is-invalid" : ""}`;
  const err = (k) => errors[k] && <div className="hrm-field-error">{errors[k]}</div>;

  return (
    <form className="flex flex-col gap-5" onSubmit={handleSubmit}>
      <div>
        <div className="text-xs font-semibold uppercase tracking-wider text-gray-500 mb-3">Thông tin chung</div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="hrm-label">
              Tên ca làm việc<span className="hrm-required">*</span>
            </label>
            <input name="shift_name" maxLength={50} value={form.shift_name} onChange={handleChange} className={cls("shift_name")} />
            {err("shift_name")}
          </div>
          <div>
            <label className="hrm-label">
              Mã ca viết tắt<span className="hrm-required">*</span>
            </label>
            <input name="id" maxLength={20} value={form.id} onChange={handleChange} readOnly={!!initialData} className={cls("id")} />
            {err("id")}
          </div>
        </div>
      </div>
      <div>
        <div className="text-xs font-semibold uppercase tracking-wider text-gray-500 mb-3">Thời gian làm việc</div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="hrm-label">
              Giờ bắt đầu ca<span className="hrm-required">*</span>
            </label>
            <input name="start_time" type="time" value={form.start_time} onChange={handleChange} className={cls("start_time")} />
            {err("start_time")}
          </div>
          <div>
            <label className="hrm-label">
              Giờ kết thúc ca<span className="hrm-required">*</span>
            </label>
            <input name="end_time" type="time" value={form.end_time} onChange={handleChange} className={cls("end_time")} />
            {err("end_time")}
          </div>
          <div>
            <label className="hrm-label">Giờ bắt đầu nghỉ</label>
            <input name="break_start" type="time" value={form.break_start || ""} onChange={handleChange} className="hrm-input" />
          </div>
          <div>
            <label className="hrm-label">Giờ kết thúc nghỉ</label>
            <input name="break_end" type="time" value={form.break_end || ""} onChange={handleChange} className="hrm-input" />
          </div>
        </div>
      </div>
      <label className="flex items-center gap-2 text-sm font-semibold cursor-pointer w-fit">
        <input type="checkbox" name="is_overnight" checked={form.is_overnight} onChange={handleChange} className="hrm-checkbox" />
        Ca qua đêm
      </label>
      {errors.submit && <div className="hrm-alert-error">{errors.submit}</div>}
      <div className="hrm-form-footer">
        <button type="button" className="hrm-btn hrm-btn-secondary" onClick={onClose} disabled={loading}>
          Hủy
        </button>
        <button type="submit" className="hrm-btn hrm-btn-primary" disabled={loading}>
          {loading && <span className="hrm-spinner" />}
          {initialData ? "Lưu" : "Thêm"}
        </button>
      </div>
    </form>
  );
};

export default WorkShiftForm;
