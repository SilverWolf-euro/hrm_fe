import React, { useEffect, useMemo, useState } from "react";
import { PageHeader, ListCard, TableBodyState, SearchInput, Icon, toast, parseApiError, usePaged } from "../components/ui";
import { getLateEarlyReport } from "../services/lateEarlyReportService";
import { exportTableToExcel } from "../utils/excelExport";
import { containsFold } from "../utils/text";

// Spec HRM_09.12 §5 — Báo cáo đi muộn/về sớm
const AREAS = [
  { value: "2", label: "Văn phòng" },
  { value: "4", label: "Nhà máy" },
];
const PAGE_SIZE = 50;

const columns = [
  { title: "STT", width: 6, center: true, value: (r, i) => i + 1 },
  { title: "Mã NV", width: 10, center: true, value: (r) => r.employeeCode },
  { title: "Họ tên", width: 26, value: (r) => r.fullName },
  { title: "Chức vụ", width: 22, value: (r) => r.positionName },
  { title: "Phòng ban", width: 24, value: (r) => r.departmentName },
  { title: "Tổng ngày công", width: 12, center: true, value: (r) => r.totalWorkDays },
  { title: "Số lần đi muộn", width: 12, center: true, value: (r) => r.lateCount },
  { title: "Tổng phút đi muộn", width: 12, center: true, value: (r) => r.lateMinutes },
  { title: "Số lần về sớm", width: 12, center: true, value: (r) => r.earlyCount },
  { title: "Tổng phút về sớm", width: 12, center: true, value: (r) => r.earlyMinutes },
  { title: "Tổng lần muộn + sớm", width: 14, center: true, value: (r) => r.totalCount },
  { title: "Tổng phút muộn + sớm", width: 14, center: true, value: (r) => r.totalMinutes },
];

export default function LateEarlyReport() {
  const now = new Date();
  const [monthValue, setMonthValue] = useState(`${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`);
  const [area, setArea] = useState("2");
  const [dept, setDept] = useState("");
  const [keyword, setKeyword] = useState("");
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(false);

  const [year, month] = monthValue.split("-").map(Number);

  useEffect(() => {
    if (!year || !month) return;
    let cancelled = false;
    setLoading(true);
    getLateEarlyReport(month, year, area)
      .then((data) => !cancelled && setRows(Array.isArray(data) ? data : []))
      .catch((err) => {
        if (cancelled) return;
        setRows([]);
        toast.error(parseApiError(err, "Lỗi khi tải báo cáo").message);
      })
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, [year, month, area]);

  const departments = useMemo(
    () => [...new Set(rows.map((r) => r.departmentName).filter(Boolean))].sort((a, b) => a.localeCompare(b, "vi")),
    [rows]
  );

  const filtered = useMemo(
    () =>
      rows.filter(
        (r) =>
          (!dept || r.departmentName === dept) &&
          (!keyword || containsFold(r.fullName, keyword) || containsFold(r.employeeCode, keyword))
      ),
    [rows, dept, keyword]
  );
  const { page, setPage, total, pageItems } = usePaged(filtered, PAGE_SIZE, [filtered]);
  const areaLabel = AREAS.find((a) => a.value === area)?.label;

  const handleExport = async () => {
    if (filtered.length === 0) {
      toast.error("Không có dữ liệu để xuất.");
      return;
    }
    await exportTableToExcel({
      fileName: `BaoCaoDiMuonVeSom_${area === "2" ? "VP" : "NM"}_${year}_${String(month).padStart(2, "0")}.xlsx`,
      sheetName: `Tháng ${month}-${year}`,
      title: `BÁO CÁO ĐI MUỘN/VỀ SỚM - THÁNG ${month}/${year}`,
      subtitles: [`Khu vực: ${areaLabel}${dept ? ` - Phòng ban: ${dept}` : ""}`],
      columns,
      rows: filtered,
    });
  };

  return (
    <div>
      <PageHeader
        title="Báo cáo đi muộn/về sớm"
        actions={
          <button className="hrm-btn hrm-btn-secondary" onClick={handleExport}>
            <Icon.ArrowDown width="16" height="16" /> Xuất Excel
          </button>
        }
      />
      <div className="hrm-filterbar">
        <input
          type="month"
          className="hrm-input"
          style={{ width: 170 }}
          value={monthValue}
          onChange={(e) => e.target.value && setMonthValue(e.target.value)}
        />
        <select className="hrm-select" value={area} onChange={(e) => { setArea(e.target.value); setDept(""); }}>
          {AREAS.map((a) => (
            <option key={a.value} value={a.value}>
              {a.label}
            </option>
          ))}
        </select>
        <select className="hrm-select" style={{ width: 220 }} value={dept} onChange={(e) => setDept(e.target.value)}>
          <option value="">Tất cả phòng ban</option>
          {departments.map((d) => (
            <option key={d} value={d}>
              {d}
            </option>
          ))}
        </select>
        <SearchInput value={keyword} onChange={setKeyword} placeholder="Tìm theo mã NV hoặc họ tên" />
      </div>
      <ListCard page={page} size={PAGE_SIZE} total={total} onPageChange={setPage} unit="nhân viên">
        <table className="hrm-table is-compact">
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
            <TableBodyState loading={loading} empty={!loading && filtered.length === 0} colSpan={columns.length} />
            {!loading &&
              pageItems.map((r, i) => (
                <tr key={r.employeeId}>
                  {columns.map((c) => (
                    <td key={c.title} className={c.center ? "text-center" : ""}>
                      {c.value(r, (page - 1) * PAGE_SIZE + i)}
                    </td>
                  ))}
                </tr>
              ))}
          </tbody>
        </table>
      </ListCard>
    </div>
  );
}
