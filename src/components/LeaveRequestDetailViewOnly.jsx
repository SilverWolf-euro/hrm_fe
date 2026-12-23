import React, { useState, useEffect } from "react";
import { getLeaveRequestDetail } from "../services/leaveRequestService";
import ApprovalTimeline, { FlowConfigErrorTag } from "./ApprovalTimeline";
import { fmtDate } from "../utils/text";
import LeaveStatusPill from "./LeaveStatusPill";
import { Modal } from "./ui";

function mapStatus(status) {
  switch (status) {
    case "PENDING": return "Chờ duyệt";
    case "SENT": return "Đang duyệt";
    case "REVIEWING": return "Đang duyệt";
    case "APPROVED": return "Đã duyệt";
    case "REJECTED": return "Từ chối";
    default: return status;
  }
}

export default function LeaveRequestDetailViewOnly({ code, onClose, currentUserCode }) {
  const [localData, setLocalData] = useState(null);

  useEffect(() => {
    async function fetchDetail() {
      const apiData = await getLeaveRequestDetail(code);
      setLocalData({
        flowVersion: apiData.flowVersion,
        approvalSteps: apiData.approvalSteps || [],
        flowConfigError: !!apiData.flowConfigError,
        applicationCode: apiData.leave_code,
        createdDate: apiData.created_date?.slice(0, 10),
        employeeCode: apiData.employee_code,
        name: apiData.employee_name,
        department: apiData.department_name,
        leaveType: apiData.leave_type,
        leaveDays: apiData.total_days,
        fromDate: apiData.from_date?.slice(0, 10),
        toDate: apiData.to_date?.slice(0, 10),
        leaveReason: apiData.reason,
        status: mapStatus(apiData.status),
        approvalHistory: apiData.approval_history?.map(h => ({
          level: h.level,
          status: mapStatus(h.status),
          comment: h.comment || "",
          position: h.position,
          department: h.department,
          approvalDate: h.approval_date ? h.approval_date.slice(0, 10) : "",
          approverName: h.approver_name || "",
        })) || [],
      });
    }
    fetchDetail();
  }, [code]);

  const title = (
    <span className="flex items-center gap-3 flex-wrap">
      Chi tiết đơn nghỉ # {localData?.applicationCode || code}
      {localData && <LeaveStatusPill label={localData.status} />}
    </span>
  );
  const info = localData
    ? [
        ["Ngày tạo đơn", fmtDate(localData.createdDate)],
        ["Mã nhân viên", localData.employeeCode],
        ["Họ và tên", localData.name],
        ["Bộ phận", localData.department],
        ["Loại nghỉ phép", localData.leaveType],
        ["Số ngày nghỉ", localData.leaveDays],
        ["Từ ngày", fmtDate(localData.fromDate) || "-"],
        ["Đến ngày", fmtDate(localData.toDate) || "-"],
      ]
    : [];

  return (
    <Modal open title={title} width={720} onClose={onClose}>
      {!localData ? (
        <div className="py-10 text-center text-gray-400">Đang tải...</div>
      ) : (
        <div className="flex flex-col gap-5">
          <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-3 text-sm m-0">
            {info.map(([k, v]) => (
              <div key={k} className="grid grid-cols-[130px_1fr] gap-2">
                <dt className="text-gray-500">{k}</dt>
                <dd className="m-0 font-semibold">{v ?? "-"}</dd>
              </div>
            ))}
            <div className="grid grid-cols-[130px_1fr] gap-2 sm:col-span-2">
              <dt className="text-gray-500">Lý do nghỉ phép</dt>
              <dd className="m-0 font-semibold">{localData.leaveReason || "-"}</dd>
            </div>
          </dl>
          <div>
            <div className="font-semibold mb-2 flex items-center gap-2">
              Tiến trình duyệt {localData.flowConfigError && <FlowConfigErrorTag />}
            </div>
            {localData.flowVersion === "V2" ? (
              <ApprovalTimeline steps={localData.approvalSteps} hideLevel />
            ) : localData.approvalHistory.length > 0 ? (
              <div className="flex flex-col gap-2">
                {localData.approvalHistory.map((step, idx) => (
                  <div key={idx} className="flex flex-col gap-0.5 rounded-lg border border-[var(--color-border)] p-3 bg-gray-50 text-sm">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold">{step.position}</span>
                      <LeaveStatusPill label={step.status} />
                    </div>
                    <div className="text-xs text-gray-700">Người duyệt: <b>{step.approverName}</b></div>
                    <div className="text-xs text-gray-700">Ngày duyệt: <b>{fmtDate(step.approvalDate)}</b></div>
                    {step.comment && <div className="text-xs text-gray-700">Nhận xét: <b>{step.comment}</b></div>}
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-xs text-gray-400">Chưa có tiến trình duyệt</div>
            )}
          </div>
        </div>
      )}
    </Modal>
  );
}
