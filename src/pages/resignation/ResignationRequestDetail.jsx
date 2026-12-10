import React, { useCallback, useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { PageHeader, Modal, SubmitButton, toast, parseApiError } from "../../components/ui";
import ApprovalTimeline from "../../components/ApprovalTimeline";
import DecisionModal from "../../components/resignation/DecisionModal";
import DecisionPreview from "../../components/resignation/DecisionPreview";
import resignationService from "../../services/resignationService";
import { ResignationStatusPill } from "./ResignationRequestList";
import { fmtDate } from "../../utils/text";

// Spec HRM_09.12 §6.1.4 — Chi tiết đơn xin nghỉ việc
const optLabel = (o) => (o ? [o.fullName, o.positionName, o.departmentName].filter(Boolean).join(" – ") : "-");

export default function ResignationRequestDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [d, setD] = useState(null);
  const [loading, setLoading] = useState(true);
  const [action, setAction] = useState(null); // approve | reject | recall
  const [note, setNote] = useState("");
  const [noteErr, setNoteErr] = useState("");
  const [busy, setBusy] = useState(false);
  const [showDecision, setShowDecision] = useState(false);
  const [showDecisionView, setShowDecisionView] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setD(await resignationService.detail(id));
    } catch (err) {
      toast.error(parseApiError(err, "Không tải được đơn").message);
      setD(null);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  const doAction = async () => {
    if (action === "reject" && !note.trim()) {
      setNoteErr("Vui lòng nhập Lý do từ chối.");
      return;
    }
    setBusy(true);
    try {
      const res =
        action === "approve"
          ? await resignationService.approve(id, note.trim())
          : action === "reject"
          ? await resignationService.reject(id, note.trim())
          : await resignationService.recall(id);
      toast.success(res?.message || "Thành công");
      setAction(null);
      setNote("");
      await load();
    } catch (err) {
      toast.error(parseApiError(err).message);
      await load();
    } finally {
      setBusy(false);
    }
  };

  if (loading && !d) return <div className="py-10 text-center text-gray-400">Đang tải...</div>;
  if (!d)
    return (
      <div className="py-10 text-center text-gray-500">
        Không tìm thấy đơn.{" "}
        <button className="hrm-link" onClick={() => navigate("/resignation-requests")}>
          Quay lại danh sách
        </button>
      </div>
    );

  const info = [
    ["Mã đơn", d.code],
    ["Ngày làm đơn", fmtDate(d.requestDate)],
    ["Mã nhân viên", d.employeeCode],
    ["Họ và tên", d.fullName],
    ["Chức vụ", d.positionName],
    ["Bộ phận", d.departmentName],
    ["Ngày dừng làm việc", fmtDate(d.lastWorkingDate)],
    ["Mã quyết định", d.decisionCode ? (
      <button className="hrm-link" onClick={() => setShowDecisionView(true)}>{d.decisionCode}</button>
    ) : "-"],
  ];
  // Timeline: bước mới nhất ở trên cùng
  const steps = [...(d.approvalSteps || [])].reverse();

  return (
    <div>
      <PageHeader
        title={
          <span className="flex items-center gap-3 flex-wrap">
            Đơn xin nghỉ việc {d.code} <ResignationStatusPill item={d} />
          </span>
        }
        actions={
          <>
            <button className="hrm-btn hrm-btn-secondary" onClick={() => navigate("/resignation-requests")}>
              Quay lại
            </button>
            {d.canRecall && (
              <button className="hrm-btn hrm-btn-outline" onClick={() => setAction("recall")}>
                Thu hồi
              </button>
            )}
            {d.canApprove && (
              <>
                <button className="hrm-btn hrm-btn-danger" onClick={() => { setAction("reject"); setNote(""); setNoteErr(""); }}>
                  Từ chối
                </button>
                <button className="hrm-btn hrm-btn-success" onClick={() => { setAction("approve"); setNote(""); setNoteErr(""); }}>
                  Duyệt
                </button>
              </>
            )}
            {d.canCreateDecision && (
              <button className="hrm-btn hrm-btn-primary" onClick={() => setShowDecision(true)}>
                Tạo quyết định
              </button>
            )}
          </>
        }
      />

      <div className="grid grid-cols-1 xl:grid-cols-[1fr_380px] gap-4">
        <div className="flex flex-col gap-4">
          <div className="hrm-card p-5">
            <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-3 text-sm m-0">
              {info.map(([k, v]) => (
                <div key={k} className="grid grid-cols-[150px_1fr] gap-2">
                  <dt className="text-gray-500">{k}</dt>
                  <dd className="m-0 font-semibold">{v || "-"}</dd>
                </div>
              ))}
              <div className="grid grid-cols-[150px_1fr] gap-2 sm:col-span-2">
                <dt className="text-gray-500">Lý do</dt>
                <dd className="m-0 font-semibold whitespace-pre-wrap">{d.reason || "-"}</dd>
              </div>
            </dl>
          </div>

          <div className="hrm-card p-5">
            <div className="font-semibold mb-1">Bàn giao công việc</div>
            <div className="text-sm text-gray-600 mb-3">Người nhận bàn giao: <b>{optLabel(d.workReceiver)}</b></div>
            <div className="hrm-table-wrap">
              <table className="hrm-table is-compact">
                <thead>
                  <tr>
                    <th>STT</th>
                    <th>Công việc đã hoàn thành</th>
                    <th>Công việc chưa hoàn thành</th>
                    <th>Kế hoạch hoàn thành</th>
                    <th>Ghi chú</th>
                  </tr>
                </thead>
                <tbody>
                  {d.workItems.length === 0 ? (
                    <tr><td colSpan={5} className="hrm-empty">Không có dữ liệu</td></tr>
                  ) : (
                    d.workItems.map((w) => (
                      <tr key={w.lineNo}>
                        <td>{w.lineNo}</td>
                        <td>{w.completed}</td>
                        <td>{w.uncompleted}</td>
                        <td>{w.plan}</td>
                        <td>{w.note}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>

          <div className="hrm-card p-5">
            <div className="font-semibold mb-1">Bàn giao tài sản</div>
            <div className="text-sm text-gray-600 mb-3">Người nhận bàn giao: <b>{optLabel(d.assetReceiver)}</b></div>
            <div className="hrm-table-wrap">
              <table className="hrm-table is-compact">
                <thead>
                  <tr>
                    <th>STT</th>
                    <th>Tên tài sản</th>
                    <th>Số lượng</th>
                    <th>Tình trạng</th>
                    <th>Ghi chú</th>
                  </tr>
                </thead>
                <tbody>
                  {d.assetItems.length === 0 ? (
                    <tr><td colSpan={5} className="hrm-empty">Không có dữ liệu</td></tr>
                  ) : (
                    d.assetItems.map((a) => (
                      <tr key={a.lineNo}>
                        <td>{a.lineNo}</td>
                        <td>{a.assetName}</td>
                        <td>{a.quantity}</td>
                        <td>{a.condition}</td>
                        <td>{a.note}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        <div className="hrm-card p-5 self-start">
          <div className="font-semibold mb-3">Tiến trình duyệt</div>
          <ApprovalTimeline steps={steps} />
          <div className="text-xs text-gray-500 mt-2">Tạo đơn: {new Date(d.createdAt).toLocaleString("vi-VN")}</div>
        </div>
      </div>

      <Modal
        open={!!action}
        width={460}
        title={action === "approve" ? "Duyệt đơn" : action === "reject" ? "Từ chối đơn" : "Thu hồi đơn"}
        onClose={() => setAction(null)}
        footer={
          <>
            <button className="hrm-btn hrm-btn-secondary" onClick={() => setAction(null)}>Hủy</button>
            <SubmitButton
              loading={busy}
              className={`hrm-btn ${action === "reject" ? "hrm-btn-danger" : action === "approve" ? "hrm-btn-success" : "hrm-btn-primary"}`}
              onClick={doAction}
            >
              Xác nhận
            </SubmitButton>
          </>
        }
      >
        {action === "recall" ? (
          <div>Bạn có chắc chắn muốn thu hồi đơn xin nghỉ việc này?</div>
        ) : (
          <>
            <label className="hrm-label">
              {action === "reject" ? <>Lý do từ chối<span className="hrm-required">*</span></> : "Nhận xét (không bắt buộc)"}
            </label>
            <textarea
              className="hrm-input"
              style={{ height: "auto", minHeight: 90, paddingTop: 8 }}
              maxLength={500}
              autoFocus
              value={note}
              onChange={(e) => { setNote(e.target.value); setNoteErr(""); }}
            />
            {noteErr && <div className="hrm-field-error">{noteErr}</div>}
          </>
        )}
      </Modal>

      <DecisionModal
        open={showDecision}
        requestId={d.id}
        employee={d.employee}
        defaultLastWorkingDate={d.lastWorkingDate}
        directorName={d.directorName}
        onClose={() => setShowDecision(false)}
        onCreated={() => {
          setShowDecision(false);
          load();
        }}
      />

      {d.decision && (
        <Modal open={showDecisionView} width={860} title={`Quyết định ${d.decision.decisionCode}`} onClose={() => setShowDecisionView(false)} bodyClassName="bg-gray-100">
          <DecisionPreview
            decisionNo={d.decision.decisionNo}
            issueDate={d.decision.issueDate}
            lastWorkingDate={d.decision.lastWorkingDate}
            effectiveDate={d.decision.effectiveDate}
            fullName={d.decision.fullName}
            gender={d.decision.gender}
            positionName={d.decision.positionName}
            directorName={d.decision.directorName || d.directorName}
          />
        </Modal>
      )}
    </div>
  );
}
