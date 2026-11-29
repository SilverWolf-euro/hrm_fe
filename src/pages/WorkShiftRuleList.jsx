// Quản trị › Chấm công - Tính lương › Phân ca làm việc
import React, { useCallback, useEffect, useMemo, useState } from "react";
import workShiftService from "../services/workShiftService";
import WorkShiftDetailPopup from "../components/WorkShiftDetailPopup";
import employeeService from "../services/employeeService";
import { getDepartments } from "../services/departmentService";
import { ShiftAssignmentForm } from "./ShiftAssignmentPage";
import { Icon, ListCard, Modal, PageHeader, RowActions, SearchInput, TableBodyState, parseApiError, toast, usePaged } from "../components/ui";

const PAGE_SIZE = 20;
const UNIT_OPTIONS = [
  { label: "Tất cả đơn vị", value: "ALL" },
  { label: "Văn phòng", value: "2" },
  { label: "Nhà máy", value: "4" },
];
const STATUS_OPTIONS = [
  { label: "Tất cả trạng thái", value: "ALL" },
  { label: "Đang áp dụng", value: "active" },
  { label: "Chưa áp dụng", value: "inactive" },
  { label: "Hết hiệu lực", value: "expired" },
];

function getStatus(rule) {
  const now = new Date();
  const from = new Date(rule.effective_from);
  const to = rule.effective_to ? new Date(rule.effective_to) : null;
  if (to && now > to) return { key: "expired", label: "Hết hiệu lực", cls: "hrm-pill-muted" };
  if (now < from) return { key: "inactive", label: "Chưa áp dụng", cls: "hrm-pill-primary" };
  return { key: "active", label: "Đang áp dụng", cls: "hrm-pill-success" };
}

function getApplyType(rule) {
  if (rule.apply_type === "DEPARTMENT") return "Theo phòng ban";
  if (rule.apply_type === "EMPLOYEE") return "Theo nhân viên";
  if (rule.apply_type === "ALL" || !rule.apply_type) return "Toàn đơn vị";
  return rule.apply_type;
}

function getUnitLabel(scope) {
  if (scope === "ALL") return "Tất cả đơn vị";
  if (scope === "2") return "Văn phòng";
  if (scope === "4") return "Nhà máy";
  return scope || "-";
}

const fmtDate = (d) => (d ? new Date(d).toLocaleDateString("vi-VN") : "");

export default function WorkShiftRuleList() {
  const [rules, setRules] = useState([]);
  const [loading, setLoading] = useState(false);
  const [unit, setUnit] = useState("ALL");
  const [status, setStatus] = useState("ALL");
  const [keyword, setKeyword] = useState("");
  const [showCreate, setShowCreate] = useState(false);
  const [selectedRule, setSelectedRule] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await workShiftService.getWorkShiftRuleList();
      setRules(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      setRules([]);
      toast.error(parseApiError(err, "Không tải được danh sách phân ca").message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  // Debounce tìm nhân viên cho popup chi tiết
  const fetchEmployees = useMemo(() => {
    let timeout = null;
    return (search = "", work_location = "") => {
      if (timeout) clearTimeout(timeout);
      return new Promise((resolve) => {
        timeout = setTimeout(() => {
          employeeService
            .getList({ attendance_code: "", full_name: search, work_location })
            .then(resolve)
            .catch(() => resolve([]));
        }, 400);
      });
    };
  }, []);

  const fetchDepartments = async (search = "") => {
    try {
      const data = await getDepartments();
      if (!search) return data;
      const s = search.toLowerCase();
      return data.filter((d) => [d.name_vi, d.name_en, d.name].some((v) => v && v.toLowerCase().includes(s)));
    } catch {
      return [];
    }
  };

  const filtered = useMemo(() => {
    const s = keyword.trim().toLowerCase();
    return rules.filter((rule) => {
      if (unit !== "ALL" && rule.apply_scope !== unit) return false;
      if (status !== "ALL" && getStatus(rule).key !== status) return false;
      if (s) {
        const hay = [rule.id, rule.shift_id, rule.shift_code, rule.shift_name, getUnitLabel(rule.apply_scope)];
        if (!hay.some((v) => String(v || "").toLowerCase().includes(s))) return false;
      }
      return true;
    });
  }, [rules, unit, status, keyword]);
  const { page, setPage, total, pageItems } = usePaged(filtered, PAGE_SIZE, [unit, status, keyword]);

  const handleDelete = async (rule) => {
    if (!window.confirm("Bạn có chắc chắn muốn xóa phân ca này không?")) return;
    try {
      await workShiftService.deleteWorkShiftRule(rule.id);
      toast.success("Xóa phân ca thành công");
      load();
    } catch (err) {
      toast.error(parseApiError(err, "Có lỗi khi xóa phân ca").message);
    }
  };

  return (
    <div>
      <PageHeader
        title="Danh sách phân ca làm việc"
        actions={
          <button className="hrm-btn hrm-btn-primary" onClick={() => setShowCreate(true)}>
            <Icon.Plus /> Phân ca
          </button>
        }
      />

      <div className="hrm-filterbar">
        <select className="hrm-select" value={unit} onChange={(e) => setUnit(e.target.value)}>
          {UNIT_OPTIONS.map((u) => (
            <option key={u.value} value={u.value}>
              {u.label}
            </option>
          ))}
        </select>
        <select className="hrm-select" value={status} onChange={(e) => setStatus(e.target.value)}>
          {STATUS_OPTIONS.map((s) => (
            <option key={s.value} value={s.value}>
              {s.label}
            </option>
          ))}
        </select>
        <SearchInput value={keyword} placeholder="Tìm theo ca, đơn vị..." onChange={setKeyword} />
      </div>

      <ListCard page={page} size={PAGE_SIZE} total={total} onPageChange={setPage} unit="phân ca">
        <table className="hrm-table">
          <thead>
            <tr>
              <th style={{ width: 64 }}>STT</th>
              <th style={{ width: 140 }}>Ca làm việc</th>
              <th>Đơn vị áp dụng</th>
              <th>Thời gian áp dụng</th>
              <th>Đối tượng áp dụng</th>
              <th style={{ width: 160 }}>Trạng thái</th>
              <th style={{ width: 110 }}>Thao tác</th>
            </tr>
          </thead>
          <tbody>
            <TableBodyState loading={loading} empty={!pageItems.length} colSpan={7} />
            {!loading &&
              pageItems.map((rule, idx) => {
                const st = getStatus(rule);
                return (
                  <tr key={rule.id}>
                    <td>{(page - 1) * PAGE_SIZE + idx + 1}</td>
                    <td>
                      <button className="hrm-link" onClick={() => setSelectedRule(rule)}>
                        {rule.shift_name || rule.shift_code || rule.shift_id}
                      </button>
                    </td>
                    <td>{getUnitLabel(rule.apply_scope)}</td>
                    <td>
                      {fmtDate(rule.effective_from)}
                      {rule.effective_to ? ` - ${fmtDate(rule.effective_to)}` : ""}
                    </td>
                    <td>{getApplyType(rule)}</td>
                    <td>
                      <span className={`hrm-pill ${st.cls}`}>{st.label}</span>
                    </td>
                    <td>
                      <RowActions onView={() => setSelectedRule(rule)} onDelete={() => handleDelete(rule)} />
                    </td>
                  </tr>
                );
              })}
          </tbody>
        </table>
      </ListCard>

      <Modal open={showCreate} title="Phân ca làm việc" width={720} onClose={() => setShowCreate(false)} footer={null}>
        {showCreate && (
          <ShiftAssignmentForm
            onCancel={() => setShowCreate(false)}
            onSuccess={() => {
              toast.success("Phân ca thành công");
              setShowCreate(false);
              load();
            }}
          />
        )}
      </Modal>

      <WorkShiftDetailPopup
        open={!!selectedRule}
        onClose={() => setSelectedRule(null)}
        shiftRuleId={selectedRule?.id || ""}
        rule={selectedRule}
        onSubmit={() => {}}
        fetchEmployees={fetchEmployees}
        fetchDepartments={fetchDepartments}
        loading={false}
        message=""
        readOnly
      />
    </div>
  );
}
