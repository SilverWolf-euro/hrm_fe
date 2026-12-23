// Thành phần dùng trong form hồ sơ nhân viên (Spec HRM_21.12 §3.2 – 3.4)
import React, { useRef, useState } from "react";
import employeeService from "../../services/employeeService";
import { parseApiError, toast } from "../ui";

const ACCEPT = ".pdf,.png,.jpg,.jpeg";
const MAX_MB = 50;

/* ------------------------------- Tệp đính kèm ------------------------------- */

export function FileLink({ path, name, className = "" }) {
  if (!path) return <span className="text-[#8A93A0]">—</span>;
  const download = async () => {
    try {
      await employeeService.downloadProfileFile(path, name);
    } catch (err) {
      toast.error(parseApiError(err, "Không tải được tệp").message);
    }
  };
  return (
    <button type="button" onClick={download} title={name || "Tải về"}
      className={`inline-flex items-center gap-1 text-blue-700 hover:underline max-w-[220px] truncate ${className}`}>
      <svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="shrink-0"><path d="M21.44 11.05l-9.19 9.19a6 6 0 0 1-8.49-8.49l9.19-9.19a4 4 0 0 1 5.66 5.66l-9.2 9.19a2 2 0 0 1-2.83-2.83l8.49-8.48" /></svg>
      <span className="truncate">{name || "Tệp đính kèm"}</span>
    </button>
  );
}

/** Chọn tệp → tải lên ngay, trả { path, name } qua onChange (null = bỏ tệp). */
export function FileField({ path, name, onChange, compact = false, disabled = false }) {
  const ref = useRef(null);
  const [busy, setBusy] = useState(false);

  const pick = async (e) => {
    const f = e.target.files?.[0];
    e.target.value = "";
    if (!f) return;
    if (!/\.(pdf|png|jpe?g)$/i.test(f.name)) {
      toast.error("Chỉ hỗ trợ tệp pdf, png, jpg");
      return;
    }
    if (f.size > MAX_MB * 1024 * 1024) {
      toast.error(`Tệp tối đa ${MAX_MB}MB`);
      return;
    }
    setBusy(true);
    try {
      const res = await employeeService.uploadProfileFile(f);
      onChange({ path: res.path, name: res.name || f.name });
    } catch (err) {
      toast.error(parseApiError(err, "Tải tệp thất bại").message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className={`flex items-center gap-2 min-w-0 ${compact ? "" : "h-[42px]"}`}>
      {path ? (
        <>
          <FileLink path={path} name={name} />
          {!disabled && (
            <button type="button" title="Bỏ tệp" onClick={() => onChange(null)}
              className="w-6 h-6 rounded-md text-[#B42318] hover:bg-[#FEF3F2] shrink-0">×</button>
          )}
        </>
      ) : (
        <button type="button" disabled={busy || disabled} onClick={() => ref.current?.click()}
          className={`inline-flex items-center gap-1.5 ${compact ? "h-8 px-2" : "h-[42px] px-3"} rounded-lg border border-dashed border-[#93B4F5] text-[13px] font-medium text-blue-700 hover:bg-[#EFF4FF] disabled:opacity-60 whitespace-nowrap`}>
          <svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" /><path d="M17 8l-5-5-5 5" /><path d="M12 3v12" /></svg>
          {busy ? "Đang tải..." : "Tải tệp lên"}
        </button>
      )}
      <input ref={ref} type="file" accept={ACCEPT} className="hidden" onChange={pick} />
    </div>
  );
}

/* --------------------- Nhập liệu → "Thêm" → bảng chỉ xem --------------------- */

const thCls = "font-semibold text-gray-700 bg-[#F8F9FB] px-3.5 py-2.5 border-b border-[#E3E6EB] whitespace-nowrap text-left";
const btnAdd =
  "inline-flex items-center justify-center gap-1.5 h-[42px] px-4 rounded-lg text-sm font-semibold whitespace-nowrap border transition";

/**
 * Ô nhập liệu phía trên + nút Thêm; các dòng đã thêm hiển thị ở bảng (chỉ xem) với nút Sửa / Xóa.
 *  - fields:  [{ key, label, required, className, render(draft, patch) }]
 *  - columns: [{ label, render(row), className }]
 *  - validate(draft) → chuỗi lỗi | null
 *  - normalize(draft) → dòng lưu vào danh sách
 *  - toDraft(row) → draft khi bấm Sửa
 */
export function InlineList({
  fields, columns, rows, onChange, emptyDraft, validate, normalize = (d) => d, toDraft = (r) => r,
  newKey, emptyTitle, emptyHint, gridClass = "grid gap-x-5 gap-y-[18px] grid-cols-1 sm:grid-cols-2 lg:grid-cols-4",
}) {
  const [draft, setDraft] = useState(emptyDraft);
  const [editing, setEditing] = useState(null); // _key đang sửa
  const [error, setError] = useState("");

  const patch = (p) => {
    setDraft((d) => ({ ...d, ...p }));
    setError("");
  };
  const reset = () => {
    setDraft(emptyDraft);
    setEditing(null);
    setError("");
  };

  const submit = () => {
    const missing = fields.find((f) => f.required && !String(draft[f.key] ?? "").trim());
    if (missing) return setError(`Vui lòng nhập ${missing.label}`);
    const msg = validate ? validate(draft) : null;
    if (msg) return setError(msg);
    const row = normalize(draft);
    if (editing) onChange(rows.map((r) => (r._key === editing ? { ...r, ...row, _key: r._key } : r)));
    else onChange([...rows, { id: null, ...row, _key: newKey() }]);
    reset();
  };

  const edit = (r) => {
    setDraft({ ...emptyDraft, ...toDraft(r) });
    setEditing(r._key);
    setError("");
  };
  const remove = (r) => {
    if (!window.confirm("Bạn có chắc chắn muốn xóa dòng này?")) return;
    onChange(rows.filter((x) => x._key !== r._key));
    if (editing === r._key) reset();
  };

  return (
    <div className="flex flex-col gap-3.5">
      <div className={`${gridClass} items-end`}>
        {fields.map((f) => (
          <div key={f.key} className={f.className || ""}>
            {f.label && (
              <label className="block text-[13px] font-medium text-gray-700 mb-1.5">
                {f.label}
                {f.required && <span className="text-[#C2410C] ml-0.5">*</span>}
              </label>
            )}
            {f.render(draft, patch)}
          </div>
        ))}
        <div className="flex gap-2">
          <button type="button" onClick={submit} className={`${btnAdd} bg-blue-600 text-white border-transparent hover:bg-blue-700`}>
            {editing ? "Cập nhật" : (
              <>
                <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M12 5v14M5 12h14" /></svg>
                Thêm
              </>
            )}
          </button>
          {editing && (
            <button type="button" onClick={reset} className={`${btnAdd} bg-white text-gray-800 border-[#D5DAE1] hover:bg-[#F8F9FB]`}>
              Hủy sửa
            </button>
          )}
        </div>
      </div>
      {error && <div className="text-[13px] text-[#B42318]">{error}</div>}

      <div className="border border-[#E3E6EB] rounded-[10px] overflow-x-auto bg-white">
        <table className="w-full border-collapse text-[13px]">
          <thead>
            <tr>
              <th className={`${thCls} w-[48px]`}>STT</th>
              {columns.map((c) => <th key={c.label} className={`${thCls} ${c.className || ""}`}>{c.label}</th>)}
              <th className={`${thCls} w-[1%]`}>Thao tác</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r, i) => (
              <tr key={r._key} className={`border-b border-[#EEF0F3] last:border-b-0 ${editing === r._key ? "bg-[#EFF4FF]" : ""}`}>
                <td className="px-3.5 py-2.5 text-[#5B6472]">{i + 1}</td>
                {columns.map((c) => <td key={c.label} className={`px-3.5 py-2.5 ${c.className || ""}`}>{c.render(r)}</td>)}
                <td className="px-3.5 py-2 whitespace-nowrap">
                  <button type="button" title="Sửa" onClick={() => edit(r)}
                    className="px-1.5 py-1 rounded-md text-[13px] font-medium text-blue-700 hover:bg-[#F4F6F8]">Sửa</button>
                  <button type="button" title="Xóa" onClick={() => remove(r)}
                    className="px-1.5 py-1 rounded-md text-[13px] font-medium text-[#B42318] hover:bg-[#F4F6F8]">Xóa</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {rows.length === 0 && (
          <div className="py-[22px] px-4 flex flex-col items-center gap-1 text-[13px] text-[#5B6472] border-t border-[#EEF0F3] text-center">
            <b className="font-medium text-gray-700">{emptyTitle}</b>
            <span>{emptyHint}</span>
          </div>
        )}
      </div>
    </div>
  );
}
