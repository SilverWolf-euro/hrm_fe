// Chấm công › Đơn nghỉ của tôi
import React, { useCallback, useEffect, useState } from "react";
import dayjs from "dayjs";
import { getMyLeaveRequests, recallLeaveRequest } from "../services/leaveRequestService";
import LeaveRequestDetailViewOnly from "../components/LeaveRequestDetailViewOnly";
import LeaveStatusPill from "../components/LeaveStatusPill";
import { LeaveRequestFormBody } from "./LeaveRequestForm";
import { getDecodedToken } from "../utils/jwt";
import { Icon, ListCard, Modal, PageHeader, RowActions, TableBodyState, parseApiError, toast, usePaged } from "../components/ui";

const PAGE_SIZE = 20;
const fmt = (d) => (d ? dayjs(d).format("DD/MM/YYYY") : "");

export default function LeaveRequestSent() {
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(false);
  const [showCreate, setShowCreate] = useState(false);
  const [selectedCode, setSelectedCode] = useState(null);
  const [currentUserCode] = useState(() => {
    const decoded = getDecodedToken();
    return decoded?.employeeCode || decoded?.emp_code || "";
  });

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await getMyLeaveRequests();
      // Mới nhất lên đầu
      setData([...(res || [])].sort((a, b) => new Date(b.create_date) - new Date(a.create_date)));
    } catch (err) {
      setData([]);
      toast.error(parseApiError(err, "Không tải được danh sách đơn").message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const { page, setPage, total, pageItems } = usePaged(data, PAGE_SIZE);

  const handleRecall = async (code) => {
    if (!window.confirm("Bạn có chắc chắn muốn thu hồi đơn này?")) return;
    try {
      await recallLeaveRequest(code);
      toast.success("Thu hồi đơn thành công");
      load();
    } catch (err) {
      toast.error(parseApiError(err, "Có lỗi xảy ra khi thu hồi đơn").message);
    }
  };

  const canRecall = (item) => ["WAITING", "SENT"].includes((item.status || "").toUpperCase());

  return (
    <div>
      <PageHeader
        title="Đơn xin nghỉ đã gửi"
        actions={
          <button className="hrm-btn hrm-btn-primary" onClick={() => setShowCreate(true)}>
            <Icon.Plus /> Tạo đơn
          </button>
        }
      />

      <ListCard page={page} size={PAGE_SIZE} total={total} onPageChange={setPage} unit="đơn">
        <table className="hrm-table">
          <thead>
            <tr>
              <th style={{ width: 64 }}>STT</th>
              <th>Mã đơn</th>
              <th>Ngày tạo đơn</th>
              <th>Loại nghỉ</th>
              <th>Từ ngày</th>
              <th>Đến ngày</th>
              <th>Số ngày</th>
              <th style={{ minWidth: 200 }}>Lý do</th>
              <th>Trạng thái</th>
              <th style={{ width: 110 }}>Thao tác</th>
            </tr>
          </thead>
          <tbody>
            <TableBodyState loading={loading} empty={!pageItems.length} colSpan={10} />
            {!loading &&
              pageItems.map((item, i) => (
                <tr key={item.leave_code}>
                  <td>{(page - 1) * PAGE_SIZE + i + 1}</td>
                  <td>
                    <button className="hrm-link" onClick={() => setSelectedCode(item.leave_code)}>
                      {item.leave_code}
                    </button>
                  </td>
                  <td>{fmt(item.create_date)}</td>
                  <td>{item.leave_type}</td>
                  <td>{fmt(item.from_date)}</td>
                  <td>{fmt(item.to_date)}</td>
                  <td>{item.total_days}</td>
                  <td className="text-gray-600">{item.reason}</td>
                  <td>
                    <LeaveStatusPill status={item.status} />
                  </td>
                  <td>
                    <RowActions
                      onView={() => setSelectedCode(item.leave_code)}
                      extra={
                        canRecall(item) && (
                          <button type="button" className="hrm-icon-btn is-danger" title="Thu hồi đơn" onClick={() => handleRecall(item.leave_code)}>
                            <Icon.Undo />
                          </button>
                        )
                      }
                    />
                  </td>
                </tr>
              ))}
          </tbody>
        </table>
      </ListCard>

      <Modal open={showCreate} title="Tạo đơn nghỉ" width={680} onClose={() => setShowCreate(false)} footer={null}>
        {showCreate && (
          <LeaveRequestFormBody
            onCancel={() => setShowCreate(false)}
            onSuccess={() => {
              toast.success("Gửi đơn nghỉ thành công");
              setShowCreate(false);
              load();
            }}
          />
        )}
      </Modal>

      {selectedCode && (
        <LeaveRequestDetailViewOnly code={selectedCode} onClose={() => setSelectedCode(null)} currentUserCode={currentUserCode} />
      )}
    </div>
  );
}
