// Modal Thêm / Sửa hợp đồng (Danh mục Hợp đồng — Spec HRM_21.12 §1)
import React, { useEffect, useMemo, useState } from "react";
import contractCategoryService from "../services/contractCategoryService";
import { Modal, SubmitButton, parseApiError, toast } from "./ui";

const EMPTY = { name: "", isActive: true };

export default function ContractCategoryModal({ open, categoryId, onClose, onSaved }) {
  const isEdit = !!categoryId;
  const [form, setForm] = useState(EMPTY);
  const [initial, setInitial] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setErrors({});
    if (!isEdit) {
      setForm(EMPTY);
      setInitial(EMPTY);
      return;
    }
    setLoading(true);
    contractCategoryService
      .get(categoryId)
      .then((c) => {
        const f = { name: c?.name || "", isActive: !!c?.isActive };
        setForm(f);
        setInitial(f);
      })
      .catch((err) => toast.error(parseApiError(err).message))
      .finally(() => setLoading(false));
  }, [open, categoryId, isEdit]);

  const dirty = useMemo(() => JSON.stringify(form) !== JSON.stringify(initial), [form, initial]);

  const set = (k, v) => {
    setForm((f) => ({ ...f, [k]: v }));
    setErrors((e) => ({ ...e, [k]: undefined }));
  };

  const validate = () => {
    const e = {};
    const name = form.name.trim();
    if (!name) e.name = "Vui lòng nhập Tên hợp đồng";
    else if (name.length > 100) e.name = "Tên hợp đồng tối đa 100 ký tự";
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const submit = async () => {
    if (saving || !validate()) return;
    setSaving(true);
    const body = { name: form.name.trim(), isActive: form.isActive };
    try {
      if (isEdit) await contractCategoryService.update(categoryId, body);
      else await contractCategoryService.create(body);
      toast.success("Lưu thành công");
      onSaved && onSaved();
      onClose();
    } catch (err) {
      const pe = parseApiError(err);
      const fieldErrors = {};
      pe.errors.forEach((x) => {
        if (x.field && !fieldErrors[x.field]) fieldErrors[x.field] = x.message;
      });
      if (Object.keys(fieldErrors).length) setErrors(fieldErrors);
      toast.error(pe.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={open}
      title={isEdit ? "Cập nhật hợp đồng" : "Thêm hợp đồng"}
      width={480}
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
        <form
          className="flex flex-col gap-4"
          onSubmit={(e) => {
            e.preventDefault();
            submit();
          }}
        >
          <div>
            <label className="hrm-label">
              Tên hợp đồng<span className="hrm-required">*</span>
            </label>
            <input
              className={`hrm-input ${errors.name ? "is-invalid" : ""}`}
              placeholder="VD: Hợp đồng lao động, Hợp đồng thử việc..."
              value={form.name}
              maxLength={110}
              autoFocus
              onChange={(e) => set("name", e.target.value)}
            />
            {errors.name && <div className="hrm-field-error">{errors.name}</div>}
          </div>
          <label className="flex items-center gap-2 text-sm font-semibold cursor-pointer w-fit">
            <input type="checkbox" className="hrm-checkbox" checked={form.isActive} onChange={(e) => set("isActive", e.target.checked)} />
            Hoạt động
          </label>
          <button type="submit" hidden />
        </form>
      )}
    </Modal>
  );
}
