// Quản trị › Chấm công - Tính lương › Nghỉ lễ
import React, { useCallback, useEffect, useState } from "react";
import HolidayDetailModal from "../components/HolidayDetailModal";
import HolidayModal, { applyUnitLabel } from "../components/HolidayModal";
import { deleteHoliday, getHolidayList } from "../services/holidayTypeService";
import { Icon, ListCard, PageHeader, RowActions, TableBodyState, parseApiError, toast, usePaged } from "../components/ui";

const CURRENT_YEAR = new Date().getFullYear();
const YEARS = Array.from({ length: 7 }, (_, i) => CURRENT_YEAR - 2 + i);
const PAGE_SIZE = 20;

export default function HolidayList() {
  const [year, setYear] = useState(CURRENT_YEAR);
  const [list, setList] = useState([]);
  const [loading, setLoading] = useState(false);
  const [detailId, setDetailId] = useState(null);
  const [modal, setModal] = useState({ open: false, id: null });

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await getHolidayList(year);
      setList(Array.isArray(data) ? data : []);
    } catch (err) {
      setList([]);
      toast.error(parseApiError(err, "Không tải được danh sách ngày nghỉ lễ").message);
    } finally {
      setLoading(false);
    }
  }, [year]);

  useEffect(() => {
    load();
  }, [load]);

  const { page, setPage, total, pageItems } = usePaged(list, PAGE_SIZE, [year]);

  const handleDelete = async (item) => {
    if (!window.confirm(`Bạn có chắc chắn muốn xóa ngày nghỉ "${item.name}"? Thao tác này không thể hoàn tác.`)) return;
    try {
      await deleteHoliday(item.id);
      toast.success("Đã xóa ngày nghỉ lễ");
      load();
    } catch (err) {
      toast.error(parseApiError(err, "Xóa không thành công. Vui lòng thử lại!").message);
    }
  };

  return (
    <div>
      <PageHeader
        title="Danh sách ngày nghỉ lễ"
        actions={
          <button className="hrm-btn hrm-btn-primary" onClick={() => setModal({ open: true, id: null })}>
            <Icon.Plus /> Thêm ngày nghỉ lễ
          </button>
        }
      />

      <div className="hrm-filterbar">
        <select className="hrm-select" value={year} onChange={(e) => setYear(Number(e.target.value))}>
          {YEARS.map((y) => (
            <option key={y} value={y}>
              Năm {y}
            </option>
          ))}
        </select>
      </div>

      <ListCard page={page} size={PAGE_SIZE} total={total} onPageChange={setPage} unit="ngày nghỉ">
        <table className="hrm-table">
          <thead>
            <tr>
              <th style={{ width: 64 }}>STT</th>
              <th>Tên ngày nghỉ</th>
              <th style={{ width: 240 }}>Thời gian</th>
              <th style={{ width: 180 }}>Đơn vị áp dụng</th>
              <th>Ghi chú</th>
              <th style={{ width: 130 }}>Thao tác</th>
            </tr>
          </thead>
          <tbody>
            <TableBodyState loading={loading} empty={!pageItems.length} colSpan={6} />
            {!loading &&
              pageItems.map((item, i) => (
                <tr key={item.id}>
                  <td>{(page - 1) * PAGE_SIZE + i + 1}</td>
                  <td>
                    <button className="hrm-link" onClick={() => setDetailId(item.id)}>
                      {item.name}
                    </button>
                  </td>
                  <td>{item.time_range}</td>
                  <td>{applyUnitLabel(item.apply_unit)}</td>
                  <td className="text-gray-600">{item.description}</td>
                  <td>
                    <RowActions
                      onView={() => setDetailId(item.id)}
                      onEdit={() => setModal({ open: true, id: item.id })}
                      onDelete={() => handleDelete(item)}
                    />
                  </td>
                </tr>
              ))}
          </tbody>
        </table>
      </ListCard>

      <HolidayDetailModal open={!!detailId} holidayId={detailId} onClose={() => setDetailId(null)} />
      <HolidayModal open={modal.open} holidayId={modal.id} onClose={() => setModal({ open: false, id: null })} onSaved={load} />
    </div>
  );
}
