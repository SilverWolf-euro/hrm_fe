// Quản trị › Chấm công - Tính lương › Loại nghỉ
import React, { useCallback, useEffect, useState } from "react";
import { searchLeaveTypes, deleteLeaveType } from "../services/leaveTypeService";
import LeaveTypeDetailModal from "../components/LeaveTypeDetailModal";
import LeaveTypeModal, { LEAVE_CATEGORY_OPTIONS } from "../components/LeaveTypeModal";
import { Icon, ListCard, PageHeader, RowActions, SearchInput, TableBodyState, parseApiError, toast, usePaged } from "../components/ui";

const PAGE_SIZE = 20;
const CATEGORY_PILL = {
  PAID: { label: "Nghỉ hưởng lương", cls: "hrm-pill-success" },
  UNPAID: { label: "Nghỉ không lương", cls: "hrm-pill-muted" },
  BENEFIT: { label: "Nghỉ chế độ", cls: "hrm-pill-primary" },
};

export default function LeaveTypeConfig() {
  const [list, setList] = useState([]);
  const [filterType, setFilterType] = useState("");
  const [keyword, setKeyword] = useState("");
  const [loading, setLoading] = useState(false);
  const [detailId, setDetailId] = useState(null);
  const [modal, setModal] = useState({ open: false, id: null });

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const params = {};
      if (filterType) params.leave_type = filterType;
      if (keyword.trim()) params.keywords = keyword.trim();
      const res = await searchLeaveTypes(params);
      setList(res.data || []);
    } catch (err) {
      setList([]);
      toast.error(parseApiError(err, "Không tải được danh sách loại nghỉ").message);
    } finally {
      setLoading(false);
    }
  }, [filterType, keyword]);

  useEffect(() => {
    load();
  }, [load]);

  const { page, setPage, total, pageItems } = usePaged(list, PAGE_SIZE, [filterType, keyword]);

  const handleDelete = async (item) => {
    if (!window.confirm(`Bạn có muốn xóa loại nghỉ "${item.leave_name}" không?`)) return;
    try {
      await deleteLeaveType(item.leave_id);
      toast.success("Đã xóa loại nghỉ");
      load();
    } catch (err) {
      toast.error(parseApiError(err, "Xóa thất bại").message);
    }
  };

  return (
    <div>
      <PageHeader
        title="Danh sách loại nghỉ"
        actions={
          <button className="hrm-btn hrm-btn-primary" onClick={() => setModal({ open: true, id: null })}>
            <Icon.Plus /> Thêm mới
          </button>
        }
      />

      <div className="hrm-filterbar">
        <select className="hrm-select" value={filterType} onChange={(e) => setFilterType(e.target.value)}>
          <option value="">Tất cả loại</option>
          {LEAVE_CATEGORY_OPTIONS.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
        <SearchInput value={keyword} placeholder="Tìm theo tên loại nghỉ..." onChange={setKeyword} />
      </div>

      <ListCard page={page} size={PAGE_SIZE} total={total} onPageChange={setPage} unit="loại nghỉ">
        <table className="hrm-table">
          <thead>
            <tr>
              <th style={{ width: 64 }}>STT</th>
              <th style={{ width: 110 }}>Ký hiệu</th>
              <th>Tên loại nghỉ</th>
              <th style={{ width: 190 }}>Loại</th>
              <th style={{ width: 140 }}>Số công hưởng</th>
              <th style={{ width: 180 }}>Số ngày nghỉ tối đa</th>
              <th style={{ width: 130 }}>Thao tác</th>
            </tr>
          </thead>
          <tbody>
            <TableBodyState loading={loading} empty={!pageItems.length} colSpan={7} />
            {!loading &&
              pageItems.map((item, i) => {
                const pill = CATEGORY_PILL[item.leave_category];
                return (
                  <tr key={item.leave_id || i}>
                    <td>{(page - 1) * PAGE_SIZE + i + 1}</td>
                    <td className="font-semibold">{item.leave_code}</td>
                    <td>
                      <button className="hrm-link" onClick={() => setDetailId(item.leave_id)}>
                        {item.leave_name}
                      </button>
                    </td>
                    <td>{pill ? <span className={`hrm-pill ${pill.cls}`}>{pill.label}</span> : item.leave_category}</td>
                    <td>{item.paid_days}</td>
                    <td>{item.max_days_per_request === 0 ? "Không giới hạn" : item.max_days_per_request}</td>
                    <td>
                      <RowActions
                        onView={() => setDetailId(item.leave_id)}
                        onEdit={() => setModal({ open: true, id: item.leave_id })}
                        onDelete={() => handleDelete(item)}
                      />
                    </td>
                  </tr>
                );
              })}
          </tbody>
        </table>
      </ListCard>

      <LeaveTypeDetailModal open={!!detailId} leaveTypeId={detailId} onClose={() => setDetailId(null)} />
      <LeaveTypeModal open={modal.open} leaveTypeId={modal.id} onClose={() => setModal({ open: false, id: null })} onSaved={load} />
    </div>
  );
}
