import React, { useState, useEffect } from "react";
import { getLeaveRequestDetail, approveOrRejectLeaveRequest, approveLeaveRequestV2, rejectLeaveRequestV2 } from "../services/leaveRequestService";
import ApprovalTimeline, { FlowConfigErrorTag } from "../components/ApprovalTimeline";
import { fmtDate } from "../utils/text";
import { Modal, parseApiError, toast } from "../components/ui";
import LeaveStatusPill from "../components/LeaveStatusPill";

const ROLE_FLOW = ["HR", "MANAGER"];
const ROLE_LABELS = { HR: "Nhân sự", MANAGER: "Trưởng phòng" };


function getCurrentDate() {
  const d = new Date();
  return d.toLocaleDateString("vi-VN");
}

export default function LeaveRequestDetail({ code, userRole = "HR", onClose, onApprove, onReject, forceShowAction, currentUserCode }) {
  const [showActionPopup, setShowActionPopup] = useState(null); // null | 'APPROVED' | 'REJECTED'
  const [actionComment, setActionComment] = useState("");
  const [error, setError] = useState("");
  const [localData, setLocalData] = useState(null);

  // Map dữ liệu API sang localData (đơn V2: dùng approvalSteps của engine luồng duyệt mới)
  const toLocal = (apiData) => ({
    flowVersion: apiData.flowVersion,
    approvalSteps: apiData.approvalSteps || [],
    canApprove: !!apiData.canApprove,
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
    status: apiData.status_display || mapStatus(apiData.status),
    statusDisplay: apiData.status_display || mapStatus(apiData.status),
    approvalHistory: apiData.approval_history?.map(h => ({
      level: h.level,
      status: mapStatus(h.status),
      comment: h.comment || "",
      position: h.position,
      department: h.department,
      approvalDate: h.approval_date ? h.approval_date.slice(0, 10) : "",
      approverName: h.approver_name || "",
      approverEmail: h.approver_email || "",
    })) || [],
  });

  // Lấy chi tiết đơn nghỉ phép từ API
  useEffect(() => {
    async function fetchDetail() {
      const apiData = await getLeaveRequestDetail(code);
      if (apiData?.flowVersion === "V2") {
        setLocalData(toLocal(apiData));
        return;
      }
      // Map dữ liệu API sang localData cho UI cũ
      setLocalData({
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
        status: apiData.status_display || mapStatus(apiData.status),
        statusDisplay: apiData.status_display || mapStatus(apiData.status),
        approvalHistory: apiData.approval_history?.map(h => ({
          level: h.level,
          status: mapStatus(h.status),
          comment: h.comment || "",
          position: h.position,
          department: h.department,
          approvalDate: h.approval_date ? h.approval_date.slice(0, 10) : "",
          approverName: h.approver_name || "",
          approverEmail: h.approver_email || "",
        })) || [],
      });
    }
    fetchDetail();
    // eslint-disable-next-line
  }, [code]);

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


  // Find current role in flow
  const currentStepIdx = ROLE_FLOW.findIndex(r => r === userRole);
  const isLastStep = currentStepIdx === ROLE_FLOW.length - 1;
  const isFirstStep = currentStepIdx === 0;

  if (!localData) return (
    <Modal open title={`Chi tiết đơn nghỉ # ${code}`} width={720} onClose={onClose}>
      <div className="py-10 text-center text-gray-400">Đang tải...</div>
    </Modal>
  );

  // Xử lý gửi duyệt hoặc từ chối
  const handleActionSubmit = async () => {
    if (!actionComment.trim() && showActionPopup === 'REJECTED') {
      setError("Vui lòng nhập lý do từ chối.");
      return;
    }
    if (actionComment.length > 300) {
      setError("Nhận xét tối đa 300 ký tự.");
      return;
    }
    if (localData.flowVersion === "V2") {
      try {
        const res = showActionPopup === "APPROVED"
          ? await approveLeaveRequestV2(code, actionComment)
          : await rejectLeaveRequestV2(code, actionComment);
        toast.success(res?.data?.message || "Lưu thành công");
        setLocalData(toLocal(await getLeaveRequestDetail(code)));
        const action = showActionPopup;
        setShowActionPopup(null);
        setActionComment("");
        setError("");
        if (action === "APPROVED" && onApprove) onApprove();
        if (action === "REJECTED" && onReject) onReject();
      } catch (e) {
        // VD: "Đơn đã được xử lý bởi {tên}" (409) – hiển thị nguyên văn từ BE
        const msg = parseApiError(e, "Có lỗi khi gửi duyệt/từ chối đơn!").message;
        setError(msg);
        toast.error(msg);
        try { setLocalData(toLocal(await getLeaveRequestDetail(code))); } catch { /* giữ dữ liệu cũ */ }
      }
      return;
    }
    try {
      await approveOrRejectLeaveRequest(code, showActionPopup, actionComment);
      // Sau khi thao tác thành công, reload lại chi tiết đơn
      const apiData = await getLeaveRequestDetail(code);
      setLocalData({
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
        status: apiData.status_display || mapStatus(apiData.status),
        statusDisplay: apiData.status_display || mapStatus(apiData.status),
        approvalHistory: apiData.approval_history?.map(h => ({
          level: h.level,
          status: mapStatus(h.status),
          comment: h.comment || "",
          position: h.position,
          department: h.department,
          approvalDate: h.approval_date ? h.approval_date.slice(0, 10) : "",
          approverName: h.approver_name || "",
          approverEmail: h.approver_email || "",
        })) || [],
      });
      setShowActionPopup(null);
      setActionComment("");
      setError("");
      if (showActionPopup === 'APPROVED' && onApprove) onApprove();
      if (showActionPopup === 'REJECTED' && onReject) onReject();
    } catch (e) {
      setError("Có lỗi khi gửi duyệt/từ chối đơn!");
    }
  };

  const info = [
    ["Ngày tạo đơn", fmtDate(localData.createdDate)],
    ["Mã nhân viên", localData.employeeCode],
    ["Họ và tên", localData.name],
    ["Bộ phận", localData.department],
    ["Loại nghỉ phép", localData.leaveType],
    ["Số ngày nghỉ", localData.leaveDays],
    ["Từ ngày", fmtDate(localData.fromDate) || "-"],
    ["Đến ngày", fmtDate(localData.toDate) || "-"],
  ];
  const openAction = (type) => {
    setShowActionPopup(type);
    setActionComment("");
    setError("");
  };
  const actionButtons = (
    <div className="flex gap-2 justify-end">
      <button className="hrm-btn hrm-btn-danger" onClick={() => openAction("REJECTED")}>Từ chối đơn</button>
      <button className="hrm-btn hrm-btn-success" onClick={() => openAction("APPROVED")}>Duyệt đơn</button>
    </div>
  );

  // Nút thao tác ở footer (đơn V2: BE quyết định ai được duyệt qua canApprove)
  const renderActions = () => {
    if (localData.flowVersion === "V2") {
      if (localData.status === "Từ chối" || localData.status === "Đã duyệt") return null;
      return localData.canApprove ? actionButtons : null;
    }
    const hasApprovedOrRejected = localData.approvalHistory && localData.approvalHistory.some(
      (step) => step.position === ROLE_LABELS[userRole] && (step.status === "Đã duyệt" || step.status === "Từ chối")
    );
    if (localData.status === "Từ chối" || localData.status === "Đã duyệt" || hasApprovedOrRejected) return null;
    let currentUserEmail = "";
    try {
      const userJson = localStorage.getItem("userInfo");
      if (userJson) {
        const user = JSON.parse(userJson);
        currentUserEmail = user.Email || user.email || "";
      }
    } catch {}
    const firstPending = localData.approvalHistory && localData.approvalHistory.find((step) => step.status === "Chờ duyệt");
    const isMyTurn = firstPending && firstPending.approverEmail === currentUserEmail;
    // Ẩn nút nếu là đơn của chính mình, trừ khi forceShowAction
    if ((forceShowAction || isMyTurn) && localData.employeeCode !== undefined && localData.employeeCode !== (currentUserCode || window?.currentUser?.employeeCode)) {
      return actionButtons;
    }
    return null;
  };
  const actions = renderActions();

  return (
    <>
      <Modal
        open
        width={720}
        onClose={onClose}
        title={
          <span className="flex items-center gap-3 flex-wrap">
            Chi tiết đơn nghỉ # {localData.applicationCode}
            <LeaveStatusPill label={localData.statusDisplay} />
          </span>
        }
        footer={actions || undefined}
      >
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
            ) : localData.approvalHistory && localData.approvalHistory.length > 0 ? (
              <div className="flex flex-col gap-2">
                {localData.approvalHistory.map((step, idx) => (
                  <div key={idx} className="flex flex-col gap-0.5 rounded-lg border border-[var(--color-border)] p-3 bg-gray-50 text-sm">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold">{step.department}</span>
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
      </Modal>

      <Modal
        open={!!showActionPopup}
        width={460}
        title={showActionPopup === "REJECTED" ? "Từ chối đơn" : "Duyệt đơn"}
        onClose={() => { setShowActionPopup(null); setError(""); }}
        footer={
          <>
            <button className="hrm-btn hrm-btn-secondary" onClick={() => { setShowActionPopup(null); setError(""); }}>Hủy</button>
            <button className={`hrm-btn ${showActionPopup === "REJECTED" ? "hrm-btn-danger" : "hrm-btn-success"}`} onClick={handleActionSubmit}>Gửi</button>
          </>
        }
      >
        <label className="hrm-label">
          {showActionPopup === "REJECTED" ? <>Lý do từ chối<span className="hrm-required">*</span></> : "Nhận xét khi duyệt đơn"}
        </label>
        <textarea
          className="hrm-input"
          style={{ height: "auto", minHeight: 90, paddingTop: 8 }}
          rows={3}
          maxLength={300}
          autoFocus
          placeholder={showActionPopup === "REJECTED" ? "Nhập lý do từ chối..." : "Nhập nhận xét khi duyệt (không bắt buộc)..."}
          value={actionComment}
          onChange={(e) => setActionComment(e.target.value)}
        />
        {error && <div className="hrm-field-error">{error}</div>}
      </Modal>
    </>
  );
}
