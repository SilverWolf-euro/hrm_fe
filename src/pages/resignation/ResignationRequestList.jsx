import React, { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { PageHeader, ListCard, TableBodyState, SearchInput, Icon, RowActions, toast, parseApiError } from "../../components/ui";
import resignationService from "../../services/resignationService";
import { fmtDate } from "../../utils/text";

// Spec HRM_09.12 §6.1 — Danh sách Đơn xin nghỉ việc (theo quyền người xem)
export const STATUS_PILL = {
  PENDING: "hrm-pill-warning",
  REVIEWING: "hrm-pill-primary",
  APPROVED: "hrm-pill-success",
  REJECTED: "hrm-pill-danger",
  CANCELLED: "hrm-pill-muted",
};

export function ResignationStatusPill({ item }) {
  if (!item?.statusLabel) return null;
  return <span className={`hrm-pill ${STATUS_PILL[item.statusKey] || "hrm-pill-muted"}`}>{item.statusLabel}</span>;
}

const STATUS_OPTIONS = [
  { value: "", label: "Tất cả trạng thái" },
  { value: "PENDING", label: "Chờ duyệt" },
  { value: "REVIEWING", label: "Đang duyệt" },
  { value: "APPROVED", label: "Đã duyệt" },
  { value: "REJECTED", label: "Từ chối" },
  { value: "CANCELLED", label: "Đã thu hồi" },
];
const SIZE = 20;

export default function ResignationRequestList() {
  const navigate = useNavigate();
  const [keyword, setKeyword] = useState("");
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);
  const [result, setResult] = useState({ items: [], total: 0 });
  const [loading, setLoading] = useState(false);
  const [me, setMe] = useState(null);

  useEffect(() => {
    resignationService.me().then(setMe).catch(() => setMe(null));
  }, []);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await resignationService.list({ keyword, status, page, size: SIZE });
      setResult({ items: res?.items || [], total: res?.total || 0 });
    } catch (err) {
      setResult({ items: [], total: 0 });
      toast.error(parseApiError(err, "Lỗi khi tải danh sách đơn").message);
    } finally {
      setLoading(false);
    }
  }, [keyword, status, page]);

  useEffect(() => {
    load();
  }, [load]);

  const COLS = 10;
  return (
    <div>
      <PageHeader
        title="Đơn xin nghỉ việc"
        actions={
          me?.employee && (
            <button className="hrm-btn hrm-btn-primary" onClick={() => navigate("/resignation-requests/new")}>
              <Icon.Plus /> Tạo đơn
            </button>
          )
        }
      />
      <div className="hrm-filterbar">
        <SearchInput
          value={keyword}
          onChange={(v) => {
            setKeyword(v);
            setPage(1);
          }}
          placeholder="Tìm theo mã đơn, mã NV, họ tên"
        />
        <select
          className="hrm-select"
          value={status}
          onChange={(e) => {
            setStatus(e.target.value);
            setPage(1);
          }}
        >
          {STATUS_OPTIONS.map((s) => (
            <option key={s.value} value={s.value}>
              {s.label}
            </option>
          ))}
        </select>
      </div>
      <ListCard page={page} size={SIZE} total={result.total} onPageChange={setPage} unit="đơn">
        <table className="hrm-table">
          <thead>
            <tr>
              <th>Mã đơn</th>
              <th>Mã NV</th>
              <th>Họ tên</th>
              <th>Chức vụ</th>
              <th>Bộ phận</th>
              <th>Ngày làm đơn</th>
              <th>Ngày dừng làm việc</th>
              <th>Trạng thái</th>
              <th>Mã QĐ</th>
              <th className="text-center">Thao tác</th>
            </tr>
          </thead>
          <tbody>
            <TableBodyState loading={loading} empty={!loading && result.items.length === 0} colSpan={COLS} />
            {!loading &&
              result.items.map((r) => (
                <tr key={r.id}>
                  <td>
                    <button className="hrm-link" onClick={() => navigate(`/resignation-requests/${r.id}`)}>
                      {r.code}
                    </button>
                  </td>
                  <td>{r.employeeCode}</td>
                  <td>{r.fullName}</td>
                  <td>{r.positionName}</td>
                  <td>{r.departmentName}</td>
                  <td>{fmtDate(r.requestDate)}</td>
                  <td>{fmtDate(r.lastWorkingDate)}</td>
                  <td>
                    <ResignationStatusPill item={r} />
                  </td>
                  <td>{r.decisionCode || "-"}</td>
                  <td className="text-center">
                    <RowActions onView={() => navigate(`/resignation-requests/${r.id}`)} />
                  </td>
                </tr>
              ))}
          </tbody>
        </table>
      </ListCard>
    </div>
  );
}
