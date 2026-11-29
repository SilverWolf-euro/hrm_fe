// Chấm công › Danh sách đơn nghỉ nhân viên
import React, { useCallback, useEffect, useState } from "react";
import { getAllLeaveRequests, exportLeaveRequests } from "../services/leaveRequestAllService";
import { getDepartments } from "../services/departmentService";
import LeaveRequestDetail from "./LeaveRequestDetail";
import LeaveStatusPill from "../components/LeaveStatusPill";
import { ListCard, PageHeader, RowActions, SearchInput, TableBodyState, parseApiError, toast } from "../components/ui";

const PAGE_SIZE = 20;
const STATUS_OPTIONS = [
  { value: "", label: "Tất cả trạng thái" },
  { value: "PENDING", label: "Chờ duyệt" },
  { value: "IN_PROGRESS", label: "Đang duyệt" },
  { value: "APPROVED", label: "Đã duyệt" },
  { value: "REJECTED", label: "Từ chối" },
];

export default function LeaveRequestAllList() {
  const [filters, setFilters] = useState({ fromDate: "", toDate: "", department: "", status: "", keyword: "" });
  const [departments, setDepartments] = useState([]);
  const [data, setData] = useState({ items: [], total: 0 });
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(false);
  const [viewCode, setViewCode] = useState(null);
  const [exporting, setExporting] = useState(false);

  useEffect(() => {
    getDepartments()
      .then((d) => setDepartments(Array.isArray(d) ? d : []))
      .catch(() => setDepartments([]));
  }, []);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await getAllLeaveRequests({
        from_date: filters.fromDate,
        to_date: filters.toDate,
        department_code: filters.department || undefined,
        keywords: filters.keyword,
        status: filters.status || undefined,
        page,
        size: PAGE_SIZE,
      });
      setData({ items: res?.items || [], total: res?.total || 0 });
    } catch (err) {
      setData({ items: [], total: 0 });
      toast.error(parseApiError(err, "Không tải được danh sách đơn nghỉ").message);
    } finally {
      setLoading(false);
    }
  }, [filters, page]);

  useEffect(() => {
    load();
  }, [load]);

  const setFilter = (k, v) => {
    setFilters((f) => ({ ...f, [k]: v }));
    setPage(1);
  };

  async function handleExport() {
    setExporting(true);
    try {
      const blob = await exportLeaveRequests({
        from_date: filters.fromDate,
        to_date: filters.toDate,
        department_code: filters.department,
        keywords: filters.keyword,
        status: filters.status,
      });
      const url = window.URL.createObjectURL(new Blob([blob]));
      const link = document.createElement("a");
      link.href = url;
      link.setAttribute("download", `DanhSachDonNghi_${new Date().toISOString().slice(0, 10)}.xlsx`);
      document.body.appendChild(link);
      link.click();
      link.parentNode.removeChild(link);
      window.URL.revokeObjectURL(url);
    } catch (err) {
      toast.error("Lỗi khi tải file danh sách đơn nghỉ!");
    } finally {
      setExporting(false);
    }
  }

  return (
    <div>
      <PageHeader
        title="Danh sách đơn nghỉ nhân viên"
        actions={
          <button className="hrm-btn hrm-btn-success" onClick={handleExport} disabled={exporting}>
            {exporting && <span className="hrm-spinner" />}
            Tải file
          </button>
        }
      />

      <div className="hrm-filterbar flex-wrap">
        <input
          className="hrm-input"
          style={{ width: 160 }}
          type="date"
          title="Từ ngày"
          value={filters.fromDate}
          onChange={(e) => setFilter("fromDate", e.target.value)}
        />
        <input
          className="hrm-input"
          style={{ width: 160 }}
          type="date"
          title="Đến ngày"
          value={filters.toDate}
          min={filters.fromDate || undefined}
          onChange={(e) => setFilter("toDate", e.target.value)}
        />
        <select className="hrm-select" value={filters.department} onChange={(e) => setFilter("department", e.target.value)}>
          <option value="">Tất cả phòng ban</option>
          {departments.map((dep) => (
            <option key={dep.code} value={dep.code}>
              {dep.name_vi || dep.name_en || dep.name || dep.code}
            </option>
          ))}
        </select>
        <select className="hrm-select" value={filters.status} onChange={(e) => setFilter("status", e.target.value)}>
          {STATUS_OPTIONS.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
        <SearchInput value={filters.keyword} placeholder="Tìm mã đơn, mã NV, tên NV..." onChange={(v) => setFilter("keyword", v)} />
      </div>

      <ListCard page={page} size={PAGE_SIZE} total={data.total} onPageChange={setPage} unit="đơn">
        <table className="hrm-table" style={{ minWidth: 1300 }}>
          <thead>
            <tr>
              <th style={{ width: 64 }}>STT</th>
              <th>Mã đơn</th>
              <th>Ngày tạo đơn</th>
              <th>Mã NV</th>
              <th>Nhân viên</th>
              <th>Phòng ban</th>
              <th>Loại nghỉ</th>
              <th>Ngày bắt đầu nghỉ</th>
              <th>Ngày kết thúc nghỉ</th>
              <th>Số ngày</th>
              <th>Trạng thái</th>
              <th style={{ width: 90 }}>Thao tác</th>
            </tr>
          </thead>
          <tbody>
            <TableBodyState loading={loading} empty={!data.items.length} colSpan={12} />
            {!loading &&
              data.items.map((item, i) => {
                const [from = "", to = ""] = (item.duration_leaves || "").split(" - ");
                return (
                  <tr key={item.leave_code}>
                    <td>{(page - 1) * PAGE_SIZE + i + 1}</td>
                    <td>
                      <button className="hrm-link" onClick={() => setViewCode(item.leave_code)}>
                        {item.leave_code}
                      </button>
                    </td>
                    <td>{item.created_date?.slice(0, 10).split("-").reverse().join("/")}</td>
                    <td className="whitespace-nowrap">{item.employee_code}</td>
                    <td className="whitespace-nowrap">{item.employee_name}</td>
                    <td className="whitespace-nowrap">{item.department_name}</td>
                    <td>{item.leave_name}</td>
                    <td>{from}</td>
                    <td>{to}</td>
                    <td>{item.total_days}</td>
                    <td>
                      <div className="flex flex-col items-start gap-1 py-1">
                        <LeaveStatusPill label={item.statusDisplay} />
                        {item.flowConfigError && <span className="hrm-pill hrm-pill-danger">Lỗi cấu hình luồng duyệt</span>}
                      </div>
                    </td>
                    <td>
                      <RowActions onView={() => setViewCode(item.leave_code)} />
                    </td>
                  </tr>
                );
              })}
          </tbody>
        </table>
      </ListCard>

      {viewCode && (
        <LeaveRequestDetail
          code={viewCode}
          onClose={() => setViewCode(null)}
          onApprove={() => {
            setViewCode(null);
            load();
          }}
          onReject={() => {
            setViewCode(null);
            load();
          }}
        />
      )}
    </div>
  );
}
