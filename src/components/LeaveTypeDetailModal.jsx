import React, { useEffect, useState } from "react";
import { getLeaveTypeDetail } from "../services/leaveTypeService";
import { Modal } from "./ui";

const CATEGORY = { PAID: "Nghỉ hưởng lương", UNPAID: "Nghỉ không lương", BENEFIT: "Nghỉ chế độ" };

export default function LeaveTypeDetailModal({ open, onClose, leaveTypeId }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (open && leaveTypeId) {
      setLoading(true);
      setError("");
      getLeaveTypeDetail(leaveTypeId)
        .then((res) => setData(res.data))
        .catch(() => setError("Không lấy được thông tin chi tiết."))
        .finally(() => setLoading(false));
    } else {
      setData(null);
      setError("");
    }
  }, [open, leaveTypeId]);

  const rows = data
    ? [
        ["Tên loại nghỉ", data.name],
        ["Ký hiệu", data.code],
        ["Loại", CATEGORY[data.leave_category] || data.leave_category],
        ["Số công hưởng", data.paid_days],
        ["Số ngày nghỉ tối đa", data.max_days_per_request === 0 ? "Không giới hạn" : data.max_days_per_request],
        ["Đối tượng áp dụng", data.apply_object === "ALL" ? "Tất cả nhân viên" : "NV chính thức"],
      ]
    : [];

  return (
    <Modal open={open} title="Chi tiết loại nghỉ" width={480} onClose={onClose}>
      {loading ? (
        <div className="py-8 text-center text-gray-400">Đang tải...</div>
      ) : error ? (
        <div className="hrm-alert-error">{error}</div>
      ) : (
        <dl className="grid grid-cols-[160px_1fr] gap-y-3 text-sm m-0">
          {rows.map(([k, v]) => (
            <React.Fragment key={k}>
              <dt className="text-gray-500">{k}</dt>
              <dd className="m-0 font-semibold">{v ?? "-"}</dd>
            </React.Fragment>
          ))}
        </dl>
      )}
    </Modal>
  );
}
