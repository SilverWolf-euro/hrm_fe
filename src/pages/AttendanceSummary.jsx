import React, { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import workShiftService from "../services/workShiftService";
import { PageHeader, ListCard, TableBodyState, Icon, toast, parseApiError } from "../components/ui";
import { exportTableToExcel } from "../utils/excelExport";

// Spec HRM_09.12 §4 — Tổng hợp công (trang riêng, không còn popup)
const AREAS = [
  { value: "2", label: "Văn phòng" },
  { value: "4", label: "Nhà máy" },
];

const fmtNum = (v) => {
  if (v === null || v === undefined || v === "") return "";
  const n = Number(v);
  return isNaN(n) ? v : Math.round(n * 100) / 100;
};

// Dùng chung cho bảng hiển thị và file Excel để luôn khớp cột/dữ liệu
const columns = [
  { title: "STT", width: 6, center: true, value: (row, idx) => idx + 1 },
  { title: "Mã NV", width: 10, center: true, value: (row) => row.attendance_code || row.employee_id },
  { title: "Họ và tên", width: 28, value: (row) => row.full_name },
  { title: "Chức vụ", width: 22, value: (row) => row.position_name },
  { title: "Công TV", width: 10, center: true, value: (row) => fmtNum(row.total_work_day_tv) },
  { title: "Công CT", width: 10, center: true, value: (row) => fmtNum(row.total_work_day_ct) },
  { title: "Ngày phép", width: 11, center: true, value: (row) => fmtNum(row.total_leave_day) },
  { title: "Ngày nghỉ chế độ", width: 14, center: true, value: (row) => fmtNum(row.total_benefit_leave) },
  { title: "Ngày lễ", width: 10, center: true, value: (row) => fmtNum(row.total_holiday) },
  { title: "Giờ ngày thường", width: 14, center: true, value: (row) => fmtNum(row.total_ot_time) },
  { title: "Giờ ngày nghỉ", width: 13, center: true, value: (row) => fmtNum(row.total_ot_time_weekend) },
  { title: "Giờ ngày lễ", width: 12, center: true, value: (row) => fmtNum(row.total_ot_time_holiday) },
  { title: "Tổng số ngày hưởng lương", width: 16, center: true, value: (row) => fmtNum(row.total_paid_days) },
  { title: "Hỗ trợ ăn giữa ca", width: 14, center: true, value: (row) => fmtNum(row.total_meal_days) },
];

export default function AttendanceSummary() {
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const now = new Date();
  const month = Number(params.get("month")) || now.getMonth() + 1;
  const year = Number(params.get("year")) || now.getFullYear();
  const area = AREAS.some((a) => a.value === params.get("area")) ? params.get("area") : "2";
  const areaLabel = AREAS.find((a) => a.value === area)?.label || "";

  const [loading, setLoading] = useState(false);
  const [data, setData] = useState([]);
  const [showConfirm, setShowConfirm] = useState(false);

  const update = (patch) => {
    const next = { month, year, area, ...patch };
    setParams({ month: String(next.month), year: String(next.year), area: String(next.area) }, { replace: true });
  };

  const fetchData = async () => {
    setLoading(true);
    try {
      const res = await workShiftService.getAttendanceSummary(`${year}-${String(month).padStart(2, "0")}-01`, area);
      const body = res?.data;
      setData(Array.isArray(body) ? body : Array.isArray(body?.data) ? body.data : []);
    } catch (err) {
      setData([]);
      toast.error(parseApiError(err, "Lỗi khi lấy dữ liệu tổng hợp công").message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [month, year, area]);

  const title = `Bảng tổng hợp công ${areaLabel} - Tháng ${month}/${year}`;

  const handleExport = async () => {
    if (data.length === 0) {
      toast.error("Không có dữ liệu để xuất.");
      return;
    }
    await exportTableToExcel({
      fileName: `BangTongHopCong_${area === "2" ? "VP" : "NM"}_${year}_${String(month).padStart(2, "0")}.xlsx`,
      sheetName: `Tháng ${month}-${year}`,
      title,
      subtitles: [`Khu vực: ${areaLabel}`],
      columns,
      rows: data,
    });
  };

  return (
    <div className="hrm-page">
      <PageHeader
        title={title}
        actions={
          <>
            <button className="hrm-btn hrm-btn-secondary" onClick={() => navigate("/attendance")}>
              <Icon.ArrowLeft width="16" height="16" /> Bảng chấm công
            </button>
            <button className="hrm-btn hrm-btn-secondary" onClick={handleExport}>
              <Icon.ArrowDown width="16" height="16" /> Xuất Excel
            </button>
            <button className="hrm-btn hrm-btn-primary" onClick={() => setShowConfirm(true)}>
              Chuyển tính lương
            </button>
          </>
        }
      />
      <div className="flex gap-3 mb-4 items-end flex-wrap">
        <div>
          <label className="block text-sm mb-1">Khu vực</label>
          <select className="hrm-input" value={area} onChange={(e) => update({ area: e.target.value })}>
            {AREAS.map((a) => (
              <option key={a.value} value={a.value}>
                {a.label}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-sm mb-1">Tháng</label>
          <select className="hrm-input" value={month} onChange={(e) => update({ month: Number(e.target.value) })}>
            {[...Array(12)].map((_, i) => (
              <option key={i + 1} value={i + 1}>
                {i + 1}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-sm mb-1">Năm</label>
          <input
            type="number"
            className="hrm-input"
            style={{ width: 100 }}
            value={year}
            onChange={(e) => Number(e.target.value) > 1999 && update({ year: Number(e.target.value) })}
          />
        </div>
        <button className="hrm-btn hrm-btn-secondary" onClick={fetchData}>
          Tải dữ liệu
        </button>
      </div>
      <ListCard>
        <table className="hrm-table">
          <thead>
            <tr>
              {columns.map((col) => (
                <th key={col.title} className={col.center ? "text-center" : ""}>
                  {col.title}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            <TableBodyState loading={loading} empty={!loading && data.length === 0} colSpan={columns.length} />
            {!loading &&
              data.map((row, idx) => (
                <tr key={row.employee_id || idx}>
                  {columns.map((col) => (
                    <td key={col.title} className={col.center ? "text-center" : ""}>
                      {col.value(row, idx)}
                    </td>
                  ))}
                </tr>
              ))}
          </tbody>
        </table>
      </ListCard>

      {showConfirm && (
        <div className="hrm-modal-backdrop">
          <div className="hrm-modal" style={{ maxWidth: 440 }}>
            <div className="hrm-modal-header">
              <h2 className="hrm-modal-title">Xác nhận chốt công chuyển sang tính lương</h2>
            </div>
            <div className="hrm-modal-body">
              Bạn có chắc chắn muốn chốt công? Sau khi xác nhận sẽ không thể chỉnh sửa dữ liệu chấm công nữa.
            </div>
            <div className="hrm-modal-footer">
              <button className="hrm-btn hrm-btn-secondary" onClick={() => setShowConfirm(false)}>
                Hủy
              </button>
              <button
                className="hrm-btn hrm-btn-primary"
                onClick={() => {
                  setShowConfirm(false);
                  toast.success("Đã chốt công!");
                }}
              >
                Xác nhận
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
