import React, { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { PageHeader, Icon, SubmitButton, toast, parseApiError } from "../../components/ui";
import resignationService from "../../services/resignationService";
import { fmtDate, todayISO } from "../../utils/text";

// Spec HRM_09.12 §6.1.1 — Tạo đơn xin nghỉ việc
const emptyWork = () => ({ completed: "", uncompleted: "", plan: "", note: "" });
const emptyAsset = () => ({ assetName: "", quantity: "", condition: "", note: "" });
const optLabel = (o) => [o.fullName, o.positionName, o.departmentName].filter(Boolean).join(" – ");

export default function ResignationRequestForm() {
  const navigate = useNavigate();
  const [me, setMe] = useState(null);
  const [options, setOptions] = useState([]);
  const [lastWorkingDate, setLastWorkingDate] = useState("");
  const [reason, setReason] = useState("");
  const [workReceiverId, setWorkReceiverId] = useState("");
  const [assetReceiverId, setAssetReceiverId] = useState("");
  const [works, setWorks] = useState([emptyWork()]);
  const [assets, setAssets] = useState([emptyAsset()]);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    resignationService.me().then(setMe).catch((err) => toast.error(parseApiError(err).message));
    resignationService.employeeOptions().then((o) => setOptions(o || [])).catch(() => setOptions([]));
  }, []);

  const receiverOptions = useMemo(() => options.filter((o) => o.id !== me?.employee?.id), [options, me]);
  const today = todayISO();

  const updRow = (setter, idx, key, value) => setter((rows) => rows.map((r, i) => (i === idx ? { ...r, [key]: value } : r)));
  const delRow = (setter, idx) => setter((rows) => (rows.length > 1 ? rows.filter((_, i) => i !== idx) : rows));

  const isFilled = (obj) => Object.values(obj).some((v) => String(v ?? "").trim() !== "");

  const validate = () => {
    const e = {};
    if (!lastWorkingDate) e.lastWorkingDate = "Vui lòng nhập Ngày dừng làm việc.";
    else if (lastWorkingDate <= today) e.lastWorkingDate = "Ngày dừng làm việc phải sau ngày làm đơn.";
    if (reason.length > 500) e.reason = "Lý do tối đa 500 ký tự.";
    const filledWorks = works.filter(isFilled);
    const filledAssets = assets.filter(isFilled);
    if (filledWorks.length && !workReceiverId) e.workReceiverId = "Vui lòng nhập Người nhận bàn giao công việc.";
    if (filledAssets.length && !assetReceiverId) e.assetReceiverId = "Vui lòng nhập Người nhận bàn giao tài sản.";
    assets.forEach((a, i) => {
      if (!isFilled(a)) return;
      if (!a.assetName.trim()) e[`asset_${i}_assetName`] = "Vui lòng nhập Tên tài sản.";
      const q = Number(a.quantity);
      if (a.quantity === "" || a.quantity === null) e[`asset_${i}_quantity`] = "Vui lòng nhập Số lượng.";
      else if (!(q > 0)) e[`asset_${i}_quantity`] = "Số lượng phải lớn hơn 0.";
    });
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const submit = async () => {
    if (!validate()) {
      toast.error("Vui lòng kiểm tra lại thông tin đơn.");
      return;
    }
    setSaving(true);
    try {
      const res = await resignationService.create({
        lastWorkingDate,
        reason: reason.trim(),
        workReceiverId,
        assetReceiverId,
        workItems: works.filter(isFilled),
        assetItems: assets.filter(isFilled).map((a) => ({ ...a, quantity: Number(a.quantity) })),
      });
      toast.success(res?.message || "Gửi đơn thành công");
      navigate(res?.data?.id ? `/resignation-requests/${res.data.id}` : "/resignation-requests");
    } catch (err) {
      const pe = parseApiError(err, "Không gửi được đơn");
      if (pe.errors.length) {
        const e = {};
        pe.errors.forEach((x) => (e[x.field] = x.message));
        setErrors((prev) => ({ ...prev, ...e }));
      }
      toast.error(pe.message);
    } finally {
      setSaving(false);
    }
  };

  const emp = me?.employee;
  const ro = (label, value) => (
    <div>
      <label className="hrm-label">{label}</label>
      <input className="hrm-input" readOnly value={value || ""} />
    </div>
  );
  const err = (k) => errors[k] && <div className="hrm-field-error">{errors[k]}</div>;
  const ReceiverSelect = ({ value, onChange, invalid }) => (
    <select className={`hrm-select ${invalid ? "is-invalid" : ""}`} value={value} onChange={(e) => onChange(e.target.value)}>
      <option value="">-- Chọn người nhận bàn giao --</option>
      {receiverOptions.map((o) => (
        <option key={o.id} value={o.id}>
          {optLabel(o)}
        </option>
      ))}
    </select>
  );

  return (
    <div>
      <PageHeader
        title="Tạo đơn xin nghỉ việc"
        actions={
          <>
            <button className="hrm-btn hrm-btn-secondary" onClick={() => navigate("/resignation-requests")}>
              Hủy
            </button>
            <SubmitButton loading={saving} onClick={submit} disabled={!emp}>
              Gửi đơn
            </SubmitButton>
          </>
        }
      />
      {me && !emp && <div className="hrm-card p-4 mb-4 text-red-600">Tài khoản của bạn chưa được gắn với hồ sơ nhân sự nên không thể tạo đơn.</div>}

      <div className="hrm-card p-5 mb-4">
        <div className="font-semibold mb-3">Thông tin chung</div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {ro("Ngày làm đơn", fmtDate(today))}
          {ro("Mã nhân viên", emp?.code)}
          {ro("Họ và tên", emp?.fullName)}
          {ro("Chức vụ", emp?.positionName)}
          {ro("Bộ phận", emp?.departmentName)}
          <div>
            <label className="hrm-label">
              Ngày dừng làm việc<span className="hrm-required">*</span>
            </label>
            <input
              type="date"
              min={today}
              className={`hrm-input ${errors.lastWorkingDate ? "is-invalid" : ""}`}
              value={lastWorkingDate}
              onChange={(e) => {
                setLastWorkingDate(e.target.value);
                setErrors((x) => ({ ...x, lastWorkingDate: undefined }));
              }}
            />
            {err("lastWorkingDate")}
          </div>
          <div className="md:col-span-3">
            <label className="hrm-label">Lý do</label>
            <textarea
              className={`hrm-input ${errors.reason ? "is-invalid" : ""}`}
              style={{ height: "auto", minHeight: 80, paddingTop: 8 }}
              maxLength={500}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Nhập lý do nghỉ việc (tối đa 500 ký tự)"
            />
            <div className="text-xs text-gray-400 text-right">{reason.length}/500</div>
            {err("reason")}
          </div>
        </div>
      </div>

      <div className="hrm-card p-5 mb-4">
        <div className="font-semibold mb-3">Bàn giao công việc</div>
        <div className="mb-3" style={{ maxWidth: 520 }}>
          <label className="hrm-label">Người nhận bàn giao</label>
          <ReceiverSelect value={workReceiverId} onChange={setWorkReceiverId} invalid={!!errors.workReceiverId} />
          {err("workReceiverId")}
        </div>
        <div className="hrm-table-wrap">
          <table className="hrm-table is-compact">
            <thead>
              <tr>
                <th style={{ width: 50 }}>STT</th>
                <th>Công việc đã hoàn thành</th>
                <th>Công việc chưa hoàn thành</th>
                <th>Kế hoạch hoàn thành</th>
                <th>Ghi chú</th>
                <th style={{ width: 50 }} />
              </tr>
            </thead>
            <tbody>
              {works.map((w, i) => (
                <tr key={i}>
                  <td className="text-center">{i + 1}</td>
                  {["completed", "uncompleted", "plan", "note"].map((k) => (
                    <td key={k} className="py-1">
                      <input className="hrm-input" maxLength={300} value={w[k]} onChange={(e) => updRow(setWorks, i, k, e.target.value)} />
                    </td>
                  ))}
                  <td>
                    <button className="hrm-icon-btn is-danger" title="Xóa dòng" onClick={() => delRow(setWorks, i)} disabled={works.length <= 1}>
                      <Icon.Trash />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <button className="hrm-btn hrm-btn-outline mt-3" onClick={() => setWorks((r) => [...r, emptyWork()])}>
          <Icon.Plus /> Thêm dòng
        </button>
      </div>

      <div className="hrm-card p-5 mb-4">
        <div className="font-semibold mb-3">Bàn giao tài sản</div>
        <div className="mb-3" style={{ maxWidth: 520 }}>
          <label className="hrm-label">Người nhận bàn giao</label>
          <ReceiverSelect value={assetReceiverId} onChange={setAssetReceiverId} invalid={!!errors.assetReceiverId} />
          {err("assetReceiverId")}
        </div>
        <div className="hrm-table-wrap">
          <table className="hrm-table is-compact">
            <thead>
              <tr>
                <th style={{ width: 50 }}>STT</th>
                <th>Tên tài sản</th>
                <th style={{ width: 120 }}>Số lượng</th>
                <th>Tình trạng</th>
                <th>Ghi chú</th>
                <th style={{ width: 50 }} />
              </tr>
            </thead>
            <tbody>
              {assets.map((a, i) => (
                <tr key={i}>
                  <td className="text-center">{i + 1}</td>
                  <td className="py-1">
                    <input
                      className={`hrm-input ${errors[`asset_${i}_assetName`] ? "is-invalid" : ""}`}
                      maxLength={100}
                      value={a.assetName}
                      onChange={(e) => updRow(setAssets, i, "assetName", e.target.value)}
                    />
                    {err(`asset_${i}_assetName`)}
                  </td>
                  <td className="py-1">
                    <input
                      type="number"
                      min="0"
                      step="any"
                      className={`hrm-input ${errors[`asset_${i}_quantity`] ? "is-invalid" : ""}`}
                      value={a.quantity}
                      onChange={(e) => updRow(setAssets, i, "quantity", e.target.value)}
                    />
                    {err(`asset_${i}_quantity`)}
                  </td>
                  <td className="py-1">
                    <input className="hrm-input" maxLength={100} value={a.condition} onChange={(e) => updRow(setAssets, i, "condition", e.target.value)} />
                  </td>
                  <td className="py-1">
                    <input className="hrm-input" maxLength={300} value={a.note} onChange={(e) => updRow(setAssets, i, "note", e.target.value)} />
                  </td>
                  <td>
                    <button className="hrm-icon-btn is-danger" title="Xóa dòng" onClick={() => delRow(setAssets, i)} disabled={assets.length <= 1}>
                      <Icon.Trash />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <button className="hrm-btn hrm-btn-outline mt-3" onClick={() => setAssets((r) => [...r, emptyAsset()])}>
          <Icon.Plus /> Thêm dòng
        </button>
      </div>
    </div>
  );
}
