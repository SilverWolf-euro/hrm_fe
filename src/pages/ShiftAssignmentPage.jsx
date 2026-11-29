import React, { useEffect, useState, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { getDepartments } from "../services/departmentService";
import workShiftService from "../services/workShiftService";
import employeeService from "../services/employeeService";
import { PageHeader } from "../components/ui";

const weekdays = [
  { label: "Thứ 2", value: 1 },
  { label: "Thứ 3", value: 2 },
  { label: "Thứ 4", value: 3 },
  { label: "Thứ 5", value: 4 },
  { label: "Thứ 6", value: 5 },
  { label: "Thứ 7", value: 6 },
  { label: "Chủ nhật", value: 0 },
];

const units = [
  { id: "ALL", name: "Tất cả đơn vị" },
  { id: "2", name: "Văn phòng" },
  { id: "4", name: "Nhà máy" },
];

const checkListCls = "max-h-56 overflow-y-auto bg-white rounded-lg border border-[var(--color-border)] divide-y divide-gray-100";

// Form phân ca: dùng trong popup (màn Phân ca làm việc) và trang /shift-assignment cũ
export function ShiftAssignmentForm({ onCancel, onSuccess }) {
  const [shifts, setShifts] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [departmentSearch, setDepartmentSearch] = useState("");
  const [employees, setEmployees] = useState([]);
  const [employeeSearch, setEmployeeSearch] = useState("");

  const [selectedShift, setSelectedShift] = useState("");
  const [selectedUnit, setSelectedUnit] = useState("");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [selectedWeekdays, setSelectedWeekdays] = useState([]);
  const [applyType, setApplyType] = useState("unit");
  const [selectedDepartments, setSelectedDepartments] = useState([]);
  const [selectedEmployees, setSelectedEmployees] = useState([]);
  const [message, setMessage] = useState("");
  const [saving, setSaving] = useState(false);

  const searchTimeout = useRef();

  useEffect(() => {
    if (applyType === "department") {
      getDepartments()
        .then((data) => setDepartments(Array.isArray(data) ? data : []))
        .catch(() => setDepartments([]));
    }
    setSelectedDepartments([]);
    setSelectedEmployees([]);
  }, [applyType]);

  useEffect(() => {
    workShiftService
      .getWorkShiftList()
      .then((res) => {
        if (Array.isArray(res?.data)) setShifts(res.data);
        else if (Array.isArray(res)) setShifts(res);
        else if (Array.isArray(res?.items)) setShifts(res.items);
        else setShifts([]);
      })
      .catch(() => setShifts([]));
  }, []);

  useEffect(() => {
    if (applyType !== "employee") return undefined;
    if (searchTimeout.current) clearTimeout(searchTimeout.current);
    searchTimeout.current = setTimeout(() => {
      const work_location = selectedUnit === "4" ? 4 : selectedUnit === "2" ? 2 : "";
      employeeService
        .getList({ attendance_code: "", full_name: employeeSearch, work_location })
        .then((data) => setEmployees(Array.isArray(data) ? data : []))
        .catch(() => setEmployees([]));
    }, 400);
    return () => clearTimeout(searchTimeout.current);
  }, [applyType, employeeSearch, selectedUnit]);

  const toggle = (list, setList, v, on) => setList(on ? [...list, v] : list.filter((x) => x !== v));

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (saving) return;
    setMessage("");
    if (!selectedShift) return setMessage("Vui lòng chọn ca làm việc.");
    if (!selectedUnit) return setMessage("Vui lòng chọn đơn vị áp dụng.");
    if (!selectedWeekdays.length) return setMessage("Vui lòng chọn ít nhất một ngày trong tuần.");
    if (applyType === "department" && !selectedDepartments.length) return setMessage("Vui lòng chọn ít nhất một phòng ban.");
    if (applyType === "employee" && !selectedEmployees.length) return setMessage("Vui lòng chọn ít nhất một nhân viên.");
    if (fromDate && toDate && toDate < fromDate) return setMessage("Đến ngày phải lớn hơn hoặc bằng Từ ngày.");

    let apply_scope = selectedUnit; // ALL | 2 | 4
    let apply_type = "ALL";
    if (applyType === "department") apply_type = "DEPARTMENT";
    else if (applyType === "employee") apply_type = "EMPLOYEE";
    if (apply_type !== "ALL" && apply_scope === "ALL") apply_scope = "";

    const weekdayFlags = {
      is_monday: selectedWeekdays.includes(1),
      is_tuesday: selectedWeekdays.includes(2),
      is_wednesday: selectedWeekdays.includes(3),
      is_thursday: selectedWeekdays.includes(4),
      is_friday: selectedWeekdays.includes(5),
      is_saturday: selectedWeekdays.includes(6),
      is_sunday: selectedWeekdays.includes(0),
    };

    const effectiveFrom = fromDate ? new Date(fromDate) : new Date();
    let effectiveTo;
    if (toDate) effectiveTo = new Date(toDate);
    else {
      // Không chọn Đến ngày → mặc định 1 năm
      effectiveTo = new Date(effectiveFrom);
      effectiveTo.setFullYear(effectiveFrom.getFullYear() + 1);
    }

    const payload = {
      id: "",
      shift_id: selectedShift,
      apply_scope,
      effective_from: effectiveFrom.toISOString(),
      effective_to: effectiveTo ? effectiveTo.toISOString() : null,
      ...weekdayFlags,
      apply_type,
      department_id: apply_type === "DEPARTMENT" ? selectedDepartments.map(String) : [],
      employee_id: apply_type === "EMPLOYEE" ? selectedEmployees.map(String) : [],
    };

    setSaving(true);
    try {
      await workShiftService.createWorkShiftRule(payload);
      onSuccess && onSuccess();
    } catch (err) {
      setMessage("Có lỗi khi phân ca!");
    } finally {
      setSaving(false);
    }
  };

  const ds = departmentSearch.toLowerCase();

  return (
    <form className="flex flex-col gap-4" onSubmit={handleSubmit}>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="hrm-label">
            Ca làm việc<span className="hrm-required">*</span>
          </label>
          <select className="hrm-select" value={selectedShift} onChange={(e) => setSelectedShift(e.target.value)}>
            <option value="">Chọn ca làm việc</option>
            {shifts.map((s, idx) => (
              <option key={s.id || idx} value={s.id}>
                {s.id} - {s.shift_name}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="hrm-label">
            Đơn vị áp dụng<span className="hrm-required">*</span>
          </label>
          <select className="hrm-select" value={selectedUnit} onChange={(e) => setSelectedUnit(e.target.value)}>
            <option value="">Chọn đơn vị</option>
            {units.map((u) => (
              <option key={u.id} value={u.id}>
                {u.name}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="hrm-label">Từ ngày</label>
          <input type="date" className="hrm-input" value={fromDate} onChange={(e) => setFromDate(e.target.value)} />
        </div>
        <div>
          <label className="hrm-label">Đến ngày</label>
          <input type="date" className="hrm-input" value={toDate} min={fromDate || undefined} onChange={(e) => setToDate(e.target.value)} />
        </div>
      </div>

      <div>
        <label className="hrm-label">
          Áp dụng vào các ngày<span className="hrm-required">*</span>
        </label>
        <div className="flex gap-4 flex-wrap text-sm">
          {weekdays.map((w) => (
            <label key={w.value} className="flex items-center gap-1.5 cursor-pointer">
              <input
                type="checkbox"
                className="hrm-checkbox"
                checked={selectedWeekdays.includes(w.value)}
                onChange={(e) => toggle(selectedWeekdays, setSelectedWeekdays, w.value, e.target.checked)}
              />
              {w.label}
            </label>
          ))}
        </div>
      </div>

      <div>
        <label className="hrm-label">Đối tượng áp dụng</label>
        <div className="flex gap-5 mb-3 text-sm">
          {[
            ["unit", "Toàn đơn vị"],
            ["department", "Theo phòng ban"],
            ["employee", "Theo nhân viên"],
          ].map(([v, l]) => (
            <label key={v} className="flex items-center gap-1.5 cursor-pointer">
              <input type="radio" name="applyType" value={v} checked={applyType === v} onChange={() => setApplyType(v)} />
              {l}
            </label>
          ))}
        </div>
        {applyType === "department" && (
          <div className="flex flex-col gap-2">
            <input className="hrm-input" placeholder="Tìm kiếm tên phòng ban..." value={departmentSearch} onChange={(e) => setDepartmentSearch(e.target.value)} />
            <div className={checkListCls}>
              {departments
                .filter((d) => d.name_vi?.toLowerCase().includes(ds) || d.name_en?.toLowerCase().includes(ds))
                .map((d) => (
                  <label key={d.code} className="flex items-center gap-2 px-4 py-2 cursor-pointer hover:bg-gray-50 text-sm">
                    <input
                      type="checkbox"
                      className="hrm-checkbox"
                      checked={selectedDepartments.includes(d.code)}
                      onChange={(e) => toggle(selectedDepartments, setSelectedDepartments, d.code, e.target.checked)}
                    />
                    <span>{d.name_vi}</span>
                  </label>
                ))}
              {departments.length === 0 && <div className="text-gray-400 px-4 py-2 text-sm">Không có phòng ban</div>}
            </div>
          </div>
        )}
        {applyType === "employee" && (
          <div className="flex flex-col gap-2">
            <input className="hrm-input" placeholder="Tìm kiếm tên hoặc mã chấm công..." value={employeeSearch} onChange={(e) => setEmployeeSearch(e.target.value)} />
            <div className={checkListCls}>
              {employees.length > 0 ? (
                employees.map((emp) => (
                  <label key={emp.id} className="flex items-center gap-2 px-4 py-2 cursor-pointer hover:bg-gray-50 text-sm">
                    <input
                      type="checkbox"
                      className="hrm-checkbox"
                      checked={selectedEmployees.includes(emp.id)}
                      onChange={(e) => toggle(selectedEmployees, setSelectedEmployees, emp.id, e.target.checked)}
                    />
                    <span>
                      {emp.full_name} ({emp.attendance_code})
                    </span>
                  </label>
                ))
              ) : (
                <div className="text-gray-400 px-4 py-2 text-sm">Không có nhân viên</div>
              )}
            </div>
          </div>
        )}
      </div>

      {message && <div className="hrm-alert-error">{message}</div>}
      <div className="hrm-form-footer">
        <button type="button" className="hrm-btn hrm-btn-secondary" onClick={onCancel} disabled={saving}>
          Hủy
        </button>
        <button type="submit" className="hrm-btn hrm-btn-primary" disabled={saving}>
          {saving && <span className="hrm-spinner" />}
          Thêm
        </button>
      </div>
    </form>
  );
}

// Trang cũ /shift-assignment (giữ cho link cũ)
export default function ShiftAssignmentPage() {
  const navigate = useNavigate();
  return (
    <div className="max-w-3xl">
      <PageHeader title="Phân ca làm việc" />
      <div className="hrm-card hrm-modal-body">
        <ShiftAssignmentForm onCancel={() => navigate("/work-shift-rules")} onSuccess={() => navigate("/work-shift-rules")} />
      </div>
    </div>
  );
}
