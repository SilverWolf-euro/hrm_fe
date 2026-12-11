import React, { useCallback, useEffect, useState } from "react";
import { PageHeader, ListCard, SearchInput, Icon, Modal, toast, parseApiError } from "../../components/ui";
import DecisionModal from "../../components/resignation/DecisionModal";
import DecisionPreview from "../../components/resignation/DecisionPreview";
import resignationService, { fetchAllPages } from "../../services/resignationService";
import employeeService from "../../services/employeeService";
import { exportTableToExcel } from "../../utils/excelExport";
import { fmtDate } from "../../utils/text";

// Spec HRM_09.12 §6.2 — Danh sách nhân sự nghỉ việc
const SIZE = 20;

export default function ResignedEmployeeList() {
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [keyword, setKeyword] = useState("");
  const [page, setPage] = useState(1);
  const [result, setResult] = useState({ items: [], total: 0 });
  const [loading, setLoading] = useState(false);
  const [contractLabels, setContractLabels] = useState({});
  const [showCreate, setShowCreate] = useState(false);
  const [viewing, setViewing] = useState(null);
  const [directorName, setDirectorName] = useState("");

  useEffect(() => {
    employeeService
      .getFilter()
      .then((opts) => {
        const map = {};
        (opts || []).filter((o) => o.filter === "EMPLOYEE_CONTRACT").forEach((o) => (map[String(o.value)] = o.label));
        setContractLabels(map);
      })
      .catch(() => {});
    resignationService.me().then((m) => setDirectorName(m?.directorName || "")).catch(() => {});
  }, []);

  const contractLabel = (v) => (v ? contractLabels[String(v)] || v : "");

  const columns = [
    { title: "STT", width: 6, center: true, value: (r, i) => i + 1 },
    { title: "Mã QĐ", width: 16, value: (r) => r.decisionCode },
    { title: "Mã NV", width: 10, center: true, value: (r) => r.employeeCode },
    { title: "Họ tên", width: 26, value: (r) => r.fullName },
    { title: "Chức vụ", width: 22, value: (r) => r.positionName },
    { title: "Bộ phận", width: 22, value: (r) => r.departmentName },
    { title: "Ngày dừng làm việc", width: 14, center: true, value: (r) => fmtDate(r.lastWorkingDate) },
    { title: "Thời gian làm việc", width: 20, value: (r) => r.workDuration },
    { title: "Lý do", width: 16, value: (r) => r.reasonType },
    { title: "Loại HĐLĐ", width: 20, value: (r) => contractLabel(r.contractType) },
  ];

  const params = { fromDate: fromDate || undefined, toDate: toDate || undefined, keyword: keyword || undefined };

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await resignationService.listDecisions({ ...params, page, size: SIZE });
      setResult({ items: res?.items || [], total: res?.total || 0 });
    } catch (err) {
      setResult({ items: [], total: 0 });
      toast.error(parseApiError(err, "Lỗi khi tải danh sách").message);
    } finally {
      setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fromDate, toDate, keyword, page]);

  useEffect(() => {
    load();
  }, [load]);

  const invalidRange = fromDate && toDate && fromDate > toDate;

  const handleExport = async () => {
    try {
      const all = await fetchAllPages(resignationService.listDecisions, params);
      if (!all.length) {
        toast.error("Không có dữ liệu để xuất.");
        return;
      }
      const range = fromDate || toDate ? `Từ ngày ${fmtDate(fromDate) || "..."} đến ngày ${fmtDate(toDate) || "..."}` : "";
      await exportTableToExcel({
        fileName: `NhanSuNghiViec_${new Date().toISOString().slice(0, 10)}.xlsx`,
        sheetName: "Nhân sự nghỉ việc",
        title: "DANH SÁCH NHÂN SỰ NGHỈ VIỆC",
        subtitles: range ? [range] : [],
        columns,
        rows: all,
      });
    } catch (err) {
      toast.error(parseApiError(err, "Xuất Excel thất bại").message);
    }
  };

  const reset = (fn) => (v) => {
    fn(v);
    setPage(1);
  };

  return (
    <div>
      <PageHeader
        title="Nhân sự nghỉ việc"
        actions={
          <>
            <button className="hrm-btn hrm-btn-secondary" onClick={handleExport}>
              <Icon.ArrowDown width="16" height="16" /> Xuất Excel
            </button>
            <button className="hrm-btn hrm-btn-primary" onClick={() => setShowCreate(true)}>
              <Icon.Plus /> Thôi việc nhân sự
            </button>
          </>
        }
      />
      <div className="hrm-filterbar">
        <div className="flex items-center gap-2">
          <span className="text-sm text-gray-600">Từ ngày</span>
          <input type="date" className="hrm-input" style={{ width: 160 }} value={fromDate} max={toDate || undefined} onChange={(e) => reset(setFromDate)(e.target.value)} />
        </div>
        <div className="flex items-center gap-2">
          <span className="text-sm text-gray-600">Đến ngày</span>
          <input type="date" className="hrm-input" style={{ width: 160 }} value={toDate} min={fromDate || undefined} onChange={(e) => reset(setToDate)(e.target.value)} />
        </div>
        <SearchInput value={keyword} onChange={reset(setKeyword)} placeholder="Tìm theo mã NV hoặc họ tên" />
      </div>
      {invalidRange && <div className="hrm-field-error mb-2">Từ ngày không được lớn hơn Đến ngày.</div>}
      <ListCard page={page} size={SIZE} total={result.total} onPageChange={setPage} unit="nhân sự">
        <table className="hrm-table">
          <thead>
            <tr>
              {columns.map((c) => (
                <th key={c.title} className={c.center ? "text-center" : ""}>
                  {c.title}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={columns.length} className="hrm-empty">Đang tải...</td>
              </tr>
            ) : result.items.length === 0 ? (
              <tr>
                <td colSpan={columns.length} className="hrm-empty">
                  {keyword || fromDate || toDate ? "Không có kết quả phù hợp với yêu cầu tìm kiếm" : "Không có dữ liệu"}
                </td>
              </tr>
            ) : (
              result.items.map((r, i) => (
                <tr key={r.noDecision ? `emp-${r.employeeId}` : r.id}>
                  {columns.map((c) => (
                    <td key={c.title} className={c.center ? "text-center" : ""}>
                      {c.title === "Mã QĐ" && r.noDecision ? (
                        <span className="text-gray-400">Chưa có QĐ</span>
                      ) : c.title === "Mã QĐ" ? (
                        <button className="hrm-link" onClick={() => setViewing(r)}>
                          {r.decisionCode}
                        </button>
                      ) : (
                        c.value(r, (page - 1) * SIZE + i)
                      )}
                    </td>
                  ))}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </ListCard>

      <DecisionModal
        open={showCreate}
        directorName={directorName}
        onClose={() => setShowCreate(false)}
        onCreated={() => {
          setShowCreate(false);
          setPage(1);
          load();
        }}
      />

      <Modal open={!!viewing} width={860} title={viewing ? `Quyết định ${viewing.decisionCode}` : ""} onClose={() => setViewing(null)} bodyClassName="bg-gray-100">
        {viewing && (
          <DecisionPreview
            decisionNo={viewing.decisionNo}
            issueDate={viewing.issueDate}
            lastWorkingDate={viewing.lastWorkingDate}
            effectiveDate={viewing.effectiveDate}
            fullName={viewing.fullName}
            gender={viewing.gender}
            positionName={viewing.positionName}
            directorName={directorName}
          />
        )}
      </Modal>
    </div>
  );
}
