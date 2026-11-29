// Quản trị › Chấm công - Tính lương › Ca làm việc
import React, { useCallback, useEffect, useMemo, useState } from "react";
import workShiftService from "../services/workShiftService";
import WorkShiftForm from "../components/WorkShiftForm";
import { Icon, ListCard, Modal, PageHeader, RowActions, SearchInput, TableBodyState, parseApiError, toast, usePaged } from "../components/ui";

const PAGE_SIZE = 20;

function calcWorkingHours(start, end, breakMinutes = 0) {
  if (!start || !end) return "-";
  const [sh, sm] = start.split(":").map(Number);
  const [eh, em] = end.split(":").map(Number);
  const startMins = sh * 60 + sm;
  let endMins = eh * 60 + em;
  if (endMins < startMins) endMins += 24 * 60; // qua ngày
  const total = endMins - startMins - (breakMinutes || 0);
  return total % 60 === 0 ? `${total / 60}h` : `${(total / 60).toFixed(1)}h`;
}

export default function WorkShiftList() {
  const [shifts, setShifts] = useState([]);
  const [keyword, setKeyword] = useState("");
  const [loading, setLoading] = useState(false);
  const [modal, setModal] = useState({ open: false, data: null });

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await workShiftService.getWorkShiftList("");
      setShifts(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      toast.error(parseApiError(err, "Lỗi khi tải danh sách ca làm việc").message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const filtered = useMemo(() => {
    const k = keyword.trim().toLowerCase();
    if (!k) return shifts;
    return shifts.filter((s) => [s.id, s.shift_name].some((v) => String(v || "").toLowerCase().includes(k)));
  }, [shifts, keyword]);
  const { page, setPage, total, pageItems } = usePaged(filtered, PAGE_SIZE, [keyword]);

  const handleDelete = async (shift) => {
    if (!window.confirm(`Bạn có chắc muốn xóa ca ${shift.id}?`)) return;
    try {
      await workShiftService.deleteWorkShift(shift.id);
      toast.success("Đã xóa ca làm việc");
      load();
    } catch (err) {
      toast.error(parseApiError(err, "Không xóa được ca làm việc").message);
    }
  };

  const close = () => setModal({ open: false, data: null });

  return (
    <div>
      <PageHeader
        title="Danh sách ca làm việc"
        actions={
          <button className="hrm-btn hrm-btn-primary" onClick={() => setModal({ open: true, data: null })}>
            <Icon.Plus /> Thêm ca làm việc
          </button>
        }
      />

      <div className="hrm-filterbar">
        <SearchInput value={keyword} placeholder="Tìm theo mã, tên ca..." onChange={setKeyword} />
      </div>

      <ListCard page={page} size={PAGE_SIZE} total={total} onPageChange={setPage} unit="ca">
        <table className="hrm-table">
          <thead>
            <tr>
              <th style={{ width: 64 }}>STT</th>
              <th style={{ width: 120 }}>Mã ca</th>
              <th>Tên ca</th>
              <th style={{ width: 160 }}>Giờ bắt đầu ca</th>
              <th style={{ width: 160 }}>Giờ kết thúc ca</th>
              <th style={{ width: 120 }}>Giờ công</th>
              <th style={{ width: 110 }}>Thao tác</th>
            </tr>
          </thead>
          <tbody>
            <TableBodyState loading={loading} empty={!pageItems.length} colSpan={7} />
            {!loading &&
              pageItems.map((s, i) => (
                <tr key={s.id}>
                  <td>{(page - 1) * PAGE_SIZE + i + 1}</td>
                  <td>
                    <button className="hrm-link" onClick={() => setModal({ open: true, data: s })}>
                      {s.id}
                    </button>
                  </td>
                  <td className="font-semibold">{s.shift_name}</td>
                  <td>{s.start_time}</td>
                  <td>{s.end_time}</td>
                  <td>{calcWorkingHours(s.start_time, s.end_time, s.break_minutes)}</td>
                  <td>
                    <RowActions onEdit={() => setModal({ open: true, data: s })} onDelete={() => handleDelete(s)} />
                  </td>
                </tr>
              ))}
          </tbody>
        </table>
      </ListCard>

      <Modal open={modal.open} title={modal.data ? "Cập nhật ca làm việc" : "Thêm ca làm việc"} width={640} onClose={close} footer={null}>
        <WorkShiftForm
          key={modal.data?.id || "new"}
          initialData={modal.data}
          onClose={close}
          onSuccess={() => {
            toast.success("Lưu thành công");
            close();
            load();
          }}
        />
      </Modal>
    </div>
  );
}
