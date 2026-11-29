import React, { useEffect, useState } from "react";
import { getHolidayDetail } from "../services/holidayTypeService";
import { applyUnitLabel } from "./HolidayModal";
import { Modal } from "./ui";

export default function HolidayDetailModal({ open, onClose, holidayId }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (open && holidayId) {
      setLoading(true);
      setError("");
      getHolidayDetail(holidayId)
        .then((res) => setData(res.data))
        .catch(() => setError("Không lấy được thông tin chi tiết."))
        .finally(() => setLoading(false));
    } else {
      setData(null);
      setError("");
    }
  }, [open, holidayId]);

  const rows = data
    ? [
        ["Tên ngày nghỉ", data.name],
        ["Thời gian", data.from_date === data.to_date ? data.from_date : `${data.from_date} - ${data.to_date}`],
        ["Đơn vị áp dụng", applyUnitLabel(data.apply_unit)],
        ["Ghi chú", data.description || "-"],
      ]
    : [];

  return (
    <Modal open={open} title="Chi tiết ngày nghỉ lễ" width={480} onClose={onClose}>
      {loading ? (
        <div className="py-8 text-center text-gray-400">Đang tải...</div>
      ) : error ? (
        <div className="hrm-alert-error">{error}</div>
      ) : (
        <dl className="grid grid-cols-[140px_1fr] gap-y-3 text-sm m-0">
          {rows.map(([k, v]) => (
            <React.Fragment key={k}>
              <dt className="text-gray-500">{k}</dt>
              <dd className="m-0 font-semibold">{v}</dd>
            </React.Fragment>
          ))}
        </dl>
      )}
    </Modal>
  );
}
