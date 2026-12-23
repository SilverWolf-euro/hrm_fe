// Popup "Xuất dữ liệu nhân viên": tick chọn sheet và từng cột thông tin cần tải về (Spec HRM_21.12 §3)
import React, { useEffect, useMemo, useState } from "react";
import { Modal, SubmitButton } from "./ui";
import { PROFILE_SHEETS, allSelection, basicSelection } from "../utils/profileExcel";
import { containsFold } from "../utils/text";

const STORAGE_KEY = "hrm.profileExport.selection";

const loadSaved = () => {
  try {
    const v = JSON.parse(localStorage.getItem(STORAGE_KEY) || "null");
    if (v && typeof v === "object") {
      // chỉ giữ cột còn tồn tại, luôn có Mã nhân viên
      return Object.fromEntries(
        PROFILE_SHEETS.map((s) => {
          const keys = new Set((v[s.key] || []).filter((k) => s.columns.some((c) => c.key === k)));
          keys.add("code");
          return [s.key, [...keys]];
        })
      );
    }
  } catch {
    /* bỏ qua */
  }
  return basicSelection();
};

const TOTAL_COLS = PROFILE_SHEETS.reduce((n, s) => n + s.columns.length, 0);

function Check({ checked, indeterminate, disabled, onChange, children, className = "" }) {
  return (
    <label className={`flex items-center gap-2 text-sm select-none ${disabled ? "text-gray-400" : "cursor-pointer"} ${className}`}>
      <input
        type="checkbox"
        className="hrm-checkbox"
        checked={!!checked}
        disabled={disabled}
        ref={(el) => el && (el.indeterminate = !!indeterminate && !checked)}
        onChange={(e) => onChange && onChange(e.target.checked)}
      />
      {children}
    </label>
  );
}

/**
 * @param {{ open: boolean, onClose: () => void, onExport: (selection) => Promise<void>, subtitle?: string }} props
 */
export default function ProfileExportModal({ open, onClose, onExport, subtitle }) {
  const [sel, setSel] = useState(loadSaved);
  const [keyword, setKeyword] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (open) {
      setSel(loadSaved());
      setKeyword("");
    }
  }, [open]);

  const counts = useMemo(() => {
    let cols = 0;
    let sheets = 0;
    PROFILE_SHEETS.forEach((s) => {
      const n = (sel[s.key] || []).length;
      cols += n;
      if ((sel[s.key] || []).some((k) => k !== "code")) sheets++;
    });
    return { cols, sheets };
  }, [sel]);

  const allChecked = counts.cols === TOTAL_COLS;

  const toggleCol = (sheetKey, colKey, on) =>
    setSel((prev) => {
      const set = new Set(prev[sheetKey] || []);
      if (on) set.add(colKey);
      else set.delete(colKey);
      set.add("code");
      return { ...prev, [sheetKey]: [...set] };
    });

  const toggleSheet = (sheet, on) =>
    setSel((prev) => ({ ...prev, [sheet.key]: on ? sheet.columns.map((c) => c.key) : ["code"] }));

  const visible = (sheet, col) => !keyword || containsFold(col.title, keyword) || containsFold(sheet.label, keyword);

  const submit = async () => {
    if (!counts.sheets) return;
    setBusy(true);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(sel));
      await onExport(sel);
      onClose();
    } catch {
      /* lỗi đã báo ở onExport */
    } finally {
      setBusy(false);
    }
  };

  const title = (
    <span className="flex items-center justify-between gap-4 flex-wrap w-full">
      <span>
        Xuất dữ liệu nhân viên
        <span className="block text-xs font-normal text-gray-500 mt-0.5">
          {subtitle || "Tick chọn sheet và từng cột thông tin cần tải về"}
        </span>
      </span>
      <span className="hrm-pill hrm-pill-success" style={{ height: 24 }}>
        Đã chọn: {counts.cols}/{TOTAL_COLS} cột · {counts.sheets}/{PROFILE_SHEETS.length} sheet
      </span>
    </span>
  );

  return (
    <Modal
      open={open}
      title={title}
      width={1040}
      onClose={() => !busy && onClose()}
      footer={
        <div className="flex items-center justify-between gap-4 w-full">
          <div className="text-xs text-gray-500 leading-5">
            <b>* Mã nhân viên</b> luôn được giữ làm khóa định danh ở mỗi sheet.
            <br />
            File xuất tách nhiều sheet, liên kết qua Mã nhân viên — có thể sửa và Import lại.
          </div>
          <div className="flex gap-2 shrink-0">
            <button className="hrm-btn hrm-btn-secondary" disabled={busy} onClick={onClose}>
              Hủy
            </button>
            <SubmitButton loading={busy} disabled={!counts.sheets} onClick={submit}>
              Xuất Excel
            </SubmitButton>
          </div>
        </div>
      }
    >
      <div className="flex items-center gap-4 flex-wrap mb-4">
        <input
          className="hrm-input"
          style={{ maxWidth: 380 }}
          placeholder="Tìm nhanh sheet hoặc tên cột..."
          value={keyword}
          onChange={(e) => setKeyword(e.target.value)}
        />
        <div className="flex-1" />
        <Check checked={allChecked} indeterminate={counts.cols > PROFILE_SHEETS.length} onChange={(on) => setSel(on ? allSelection() : Object.fromEntries(PROFILE_SHEETS.map((s) => [s.key, ["code"]])))}>
          <b>Chọn tất cả</b>
        </Check>
        <button type="button" className="text-sm font-semibold" style={{ color: "var(--color-primary)" }} onClick={() => setSel(basicSelection())}>
          Mặc định cơ bản
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {PROFILE_SHEETS.map((sheet, idx) => {
          const cols = sheet.columns.filter((c) => visible(sheet, c));
          if (keyword && !cols.length) return null;
          const chosen = sel[sheet.key] || [];
          const full = chosen.length === sheet.columns.length;
          const any = chosen.some((k) => k !== "code");
          return (
            <div
              key={sheet.key}
              className={`rounded-xl border p-4 ${sheet.main ? "md:col-span-2" : ""}`}
              style={{ borderColor: any ? "var(--color-primary)" : "var(--color-border)" }}
            >
              <div className="flex items-start justify-between gap-2 pb-2 mb-3 border-b" style={{ borderColor: "var(--color-border)" }}>
                <div>
                  <Check checked={full} indeterminate={any} onChange={(on) => toggleSheet(sheet, on)}>
                    <b>
                      Sheet {idx + 1} - {sheet.label}
                    </b>
                    <span className="hrm-pill" style={{ height: 20, fontSize: 11 }}>
                      {sheet.main ? "Sheet chính" : "Sheet con"}
                    </span>
                  </Check>
                  <div className="text-xs text-gray-500 ml-6">{sheet.desc}</div>
                </div>
                <span className="hrm-pill shrink-0" style={{ height: 22 }}>
                  {chosen.length}/{sheet.columns.length} cột
                </span>
              </div>
              <div className={`grid gap-x-4 gap-y-2 ${sheet.main ? "grid-cols-2 md:grid-cols-4" : "grid-cols-2"}`}>
                {cols.map((c) => (
                  <Check
                    key={c.key}
                    checked={c.locked || chosen.includes(c.key)}
                    disabled={c.locked}
                    onChange={(on) => toggleCol(sheet.key, c.key, on)}
                  >
                    {c.title.replace(/\s*\*$/, "")}
                    {c.locked && <span className="text-xs text-gray-400">(Khóa)</span>}
                  </Check>
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </Modal>
  );
}
