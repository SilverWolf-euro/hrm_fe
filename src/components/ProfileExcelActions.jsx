// Nút File mẫu / Import excel / Export excel hồ sơ nhân sự (Spec HRM_21.12 §3)
// Dùng ở màn danh sách Hồ sơ nhân sự và màn chi tiết nhân viên (employeeId → chỉ import / export nhân viên đó).
import React, { useRef, useState } from "react";
import { createPortal } from "react-dom";
import dayjs from "dayjs";
import employeeService from "../services/employeeService";
import { Icon, Modal, parseApiError, toast } from "./ui";
import ProfileExportModal from "./ProfileExportModal";
import { downloadProfileTemplate, downloadProfileWorkbook } from "../utils/profileExcel";

const CHUNK = 1000;

/**
 * @param {{
 *   getIds: () => Promise<string[]> | string[],   // mã hệ thống (s_id) cần xuất
 *   employeeId?: string,                            // màn chi tiết: import chỉ nhận dữ liệu NV này
 *   exportName?: string,                            // tên file (không gồm .xlsx)
 *   exportSubtitle?: string,
 *   onImported?: () => void,
 *   disabled?: boolean,
 * }} props
 */
export default function ProfileExcelActions({ getIds, employeeId, exportName, exportSubtitle, onImported, disabled }) {
  const fileRef = useRef(null);
  const [importing, setImporting] = useState(false);
  const [importResult, setImportResult] = useState(null);
  const [exportOpen, setExportOpen] = useState(false);

  const handleTemplate = async () => {
    try {
      await downloadProfileTemplate();
    } catch (err) {
      toast.error(parseApiError(err, "Không tải được file mẫu").message);
    }
  };

  const handleImportFile = async (ev) => {
    const file = ev.target.files?.[0];
    ev.target.value = "";
    if (!file) return;
    if (!/\.xlsx$/i.test(file.name)) {
      toast.error("Chỉ hỗ trợ file .xlsx");
      return;
    }
    setImporting(true);
    try {
      const res = await employeeService.importEmployees(file, employeeId);
      setImportResult({ fileName: file.name, ...(res || {}) });
      if (res && !res.errors?.length) onImported && onImported();
    } catch (err) {
      toast.error(parseApiError(err, "Import thất bại").message);
    } finally {
      setImporting(false);
    }
  };

  const handleExport = async (selection) => {
    try {
      const ids = (await getIds()) || [];
      if (!ids.length) {
        toast.error("Không có dữ liệu để xuất.");
        throw new Error("empty");
      }
      const data = [];
      for (let i = 0; i < ids.length; i += CHUNK) {
        data.push(...(await employeeService.exportProfiles(ids.slice(i, i + CHUNK))));
      }
      if (!data.length) {
        toast.error("Không có dữ liệu để xuất.");
        throw new Error("empty");
      }
      await downloadProfileWorkbook(data, selection, `${exportName || "HoSoNhanSu"}_${dayjs().format("YYYYMMDD")}.xlsx`);
      toast.success(`Đã xuất ${data.length} nhân viên`);
    } catch (err) {
      if (err?.message !== "empty") toast.error(parseApiError(err, "Xuất excel thất bại").message);
      throw err;
    }
  };

  return (
    <>
      <button type="button" className="hrm-btn hrm-btn-secondary" onClick={handleTemplate}>
        <Icon.ArrowDown width="16" height="16" /> File mẫu
      </button>
      <button type="button" className="hrm-btn hrm-btn-secondary" onClick={() => fileRef.current?.click()} disabled={importing || disabled}>
        <Icon.ArrowDown width="16" height="16" style={{ transform: "rotate(180deg)" }} /> {importing ? "Đang import..." : "Import excel"}
      </button>
      <input
        ref={fileRef}
        type="file"
        accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
        className="hidden"
        onChange={handleImportFile}
      />
      <button type="button" className="hrm-btn hrm-btn-secondary" onClick={() => setExportOpen(true)} disabled={disabled}>
        <Icon.ArrowDown width="16" height="16" /> Export excel
      </button>

      {/* Portal: tránh lồng vào <form> của màn chi tiết (Enter trong ô tìm kiếm sẽ submit form) */}
      {createPortal(
        <>
      <ProfileExportModal open={exportOpen} subtitle={exportSubtitle} onClose={() => setExportOpen(false)} onExport={handleExport} />

      <Modal
        open={!!importResult}
        title="Kết quả import hồ sơ nhân sự"
        width={720}
        onClose={() => setImportResult(null)}
        footer={
          <button type="button" className="hrm-btn hrm-btn-primary" onClick={() => setImportResult(null)}>
            Đóng
          </button>
        }
      >
        {importResult && (
          <div className="text-[14px]">
            <div className="text-gray-500 mb-3">File: {importResult.fileName}</div>
            {importResult.errors?.length ? (
              <>
                <div className="mb-2 font-semibold" style={{ color: "#dc2626" }}>
                  Có {importResult.errors.length} lỗi — chưa import dữ liệu. Vui lòng sửa file và import lại.
                </div>
                <div className="hrm-table-wrap" style={{ maxHeight: 360 }}>
                  <table className="hrm-table is-compact">
                    <thead>
                      <tr>
                        <th style={{ width: 190 }}>Sheet</th>
                        <th style={{ width: 60 }}>Dòng</th>
                        <th>Lỗi</th>
                      </tr>
                    </thead>
                    <tbody>
                      {importResult.errors.map((er, i) => (
                        <tr key={i}>
                          <td>{er.sheet || "-"}</td>
                          <td>{er.row || "-"}</td>
                          <td>{er.message}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </>
            ) : (
              <div className="flex items-center gap-2" style={{ color: "var(--color-success, #16a34a)" }}>
                <Icon.CheckCircle />
                Import thành công {importResult.total} nhân viên: thêm mới {importResult.created}, cập nhật {importResult.updated}.
              </div>
            )}
          </div>
        )}
      </Modal>
        </>,
        document.body
      )}
    </>
  );
}
