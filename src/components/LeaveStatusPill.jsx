// Badge trạng thái đơn nghỉ dùng chung (danh sách + chi tiết)
import React from "react";

const BY_LABEL = {
  "Chờ duyệt": "hrm-pill-orange",
  "Đang duyệt": "hrm-pill-warning",
  "Đã duyệt": "hrm-pill-success",
  "Từ chối": "hrm-pill-danger",
  "Đã thu hồi": "hrm-pill-muted",
};

export function leaveStatusLabel(status) {
  switch ((status || "").toUpperCase()) {
    case "WAITING":
    case "PENDING":
      return "Chờ duyệt";
    case "SENT":
    case "REVIEWING":
    case "IN_PROGRESS":
      return "Đang duyệt";
    case "APPROVED":
      return "Đã duyệt";
    case "REJECTED":
      return "Từ chối";
    case "CANCELLED":
      return "Đã thu hồi";
    default:
      return status || "-";
  }
}

// label: nhãn tiếng Việt có sẵn (VD statusDisplay), hoặc status: mã trạng thái
export default function LeaveStatusPill({ label, status }) {
  const text = label || leaveStatusLabel(status);
  return <span className={`hrm-pill ${BY_LABEL[text] || "hrm-pill-muted"}`}>{text}</span>;
}
