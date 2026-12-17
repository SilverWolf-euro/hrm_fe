import React, { useState, useEffect, useMemo } from "react";
import { PlusIcon, MagnifyingGlassIcon, PencilSquareIcon, KeyIcon, EyeIcon, EyeSlashIcon, ChevronDownIcon } from "@heroicons/react/24/outline";
import { getUserList, createUser, updateUserPassword, updateUserInfo, getAllUsersRoles } from "../../services/authManageService";
import employeeService from "../../services/employeeService";
import Pagination from "../../components/common/Pagination";
import { sortUsersByName } from "../../utils/sortVietnameseName";

const PAGE_SIZE = 10;

const errorMessage = (err) =>
  err?.response?.data?.error || err?.response?.data?.msg || err?.response?.data?.message || "Vui lòng thử lại";

/**
 * Badge hiển thị trạng thái của người dùng
 */
const isActiveStatus = (s) => s === "Active" || s === true || s === 1 || s === "1";

function StatusBadge({ active }) {
  const isActive = isActiveStatus(active);
  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border
      ${isActive ? "bg-green-50 text-green-700 border-green-200" : "bg-red-50 text-red-600 border-red-200"}`}>
      {isActive ? "Hoạt động" : "Khóa"}
    </span>
  );
}

/**
 * Ô nhập mật khẩu có nút ẩn/hiện
 */
function PasswordInput({ value, onChange }) {
  const [show, setShow] = useState(false);
  return (
    <div className="relative">
      <input type={show ? "text" : "password"} required value={value} onChange={onChange} className="w-full pl-3 pr-10 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-100 focus:border-blue-400 outline-none transition-all" />
      <button type="button" onClick={() => setShow(!show)} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600">
        {show ? <EyeSlashIcon className="h-5 w-5" /> : <EyeIcon className="h-5 w-5" />}
      </button>
    </div>
  );
}

/**
 * Popup Đổi mật khẩu
 */
function ChangePasswordModal({ isOpen, onClose, onSave, email }) {
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    if (isOpen) {
      setPassword("");
      setConfirmPassword("");
      setError("");
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    setError("");
    if (password !== confirmPassword) {
      setError("Mật khẩu nhập lại không khớp!");
      return;
    }
    onSave({ email, password });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between bg-gray-50/50">
          <h2 className="text-lg font-bold text-gray-800">Đổi mật khẩu</h2>
          <button onClick={onClose} type="button" className="text-gray-400 hover:text-gray-600 text-2xl leading-none">&times;</button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <p className="text-sm text-gray-500">Tài khoản: <span className="font-medium text-gray-700">{email}</span></p>
          {error && <div className="text-red-500 text-sm">{error}</div>}
          <div className="space-y-1">
            <label className="text-sm font-semibold text-gray-700">Mật khẩu mới*</label>
            <PasswordInput value={password} onChange={e => setPassword(e.target.value)} />
          </div>
          <div className="space-y-1">
            <label className="text-sm font-semibold text-gray-700">Nhập lại mật khẩu mới*</label>
            <PasswordInput value={confirmPassword} onChange={e => setConfirmPassword(e.target.value)} />
          </div>
          <div className="flex gap-3 pt-4 border-t border-gray-50">
            <button type="button" onClick={onClose} className="flex-1 px-4 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-lg text-sm font-bold transition-colors">Hủy</button>
            <button type="submit" className="flex-1 px-4 py-2 bg-orange-600 hover:bg-orange-700 text-white rounded-lg text-sm font-bold shadow-sm transition-colors">Cập nhật</button>
          </div>
        </form>
      </div>
    </div>
  );
}

const PASSWORD_RULE = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9\s]).{8,}$/;
const USERNAME_RULE = /^[A-Za-z0-9._@-]{3,50}$/;
const EMAIL_RULE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const inputCls =
  "w-full px-3 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-100 focus:border-blue-400 outline-none transition-all text-sm";

const foldVN = (s) => (s || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/đ/g, "d");

function Req({ children }) {
  return (
    <label className="text-sm font-semibold text-gray-700">
      {children} <span className="text-red-500">*</span>
    </label>
  );
}

/**
 * Chọn nhân viên có ô tìm kiếm (mã, họ tên, email)
 */
function EmployeeSelect({ employees, value, onChange, usedEmails }) {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const boxRef = React.useRef(null);
  const selected = employees.find((e) => e.id === value);

  useEffect(() => {
    if (!open) return undefined;
    const onDoc = (ev) => {
      if (boxRef.current && !boxRef.current.contains(ev.target)) setOpen(false);
    };
    document.addEventListener("mousedown", onDoc);
    return () => document.removeEventListener("mousedown", onDoc);
  }, [open]);

  const list = useMemo(() => {
    const k = foldVN(q.trim());
    const items = k
      ? employees.filter((e) => foldVN(`${e.attendanceCode || ""} ${e.fullName} ${e.companyEmail || ""}`).includes(k))
      : employees;
    return items.slice(0, 200);
  }, [employees, q]);

  return (
    <div className="relative" ref={boxRef}>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className={`${inputCls} flex items-center justify-between text-left bg-white`}
      >
        <span className={selected ? "text-gray-800" : "text-gray-400"}>
          {selected ? `${selected.attendanceCode ? selected.attendanceCode + " - " : ""}${selected.fullName}` : "Chọn nhân viên"}
        </span>
        <ChevronDownIcon className="h-4 w-4 text-gray-400" />
      </button>
      {open && (
        <div className="absolute z-10 mt-1 w-full bg-white border border-gray-200 rounded-lg shadow-lg">
          <div className="p-2 border-b border-gray-100">
            <input autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder="Tìm mã, họ tên, email..." className={inputCls} />
          </div>
          <ul className="max-h-60 overflow-y-auto py-1 text-sm">
            {list.length === 0 && <li className="px-3 py-2 text-gray-400">Không có nhân viên phù hợp</li>}
            {list.map((e) => {
              const used = e.companyEmail && usedEmails.has(e.companyEmail.toLowerCase());
              return (
                <li key={e.id}>
                  <button
                    type="button"
                    disabled={used}
                    onClick={() => {
                      onChange(e);
                      setOpen(false);
                      setQ("");
                    }}
                    className={`w-full text-left px-3 py-2 ${used ? "text-gray-300 cursor-not-allowed" : "hover:bg-blue-50"} ${e.id === value ? "bg-blue-50 font-semibold" : ""}`}
                  >
                    <div>{`${e.attendanceCode ? e.attendanceCode + " - " : ""}${e.fullName}`}</div>
                    <div className="text-xs text-gray-400">
                      {[e.departmentName, e.companyEmail].filter(Boolean).join(" · ")}
                      {used ? " · đã có tài khoản" : ""}
                    </div>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </div>
  );
}

/**
 * Popup Tạo tài khoản mới: chọn nhân viên → email, vai trò, tên đăng nhập, mật khẩu
 */
function CreateUserModal({ isOpen, onClose, onSave, roles, employees, usedEmails }) {
  const empty = { employeeId: "", fullName: "", email: "", rolesId: "", userName: "", password: "", confirm: "", status: true };
  const [form, setForm] = useState(empty);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setForm(empty);
      setError("");
      setSaving(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen]);

  if (!isOpen) return null;
  const set = (patch) => setForm((f) => ({ ...f, ...patch }));

  const pickEmployee = (e) => {
    const email = e.companyEmail || "";
    set({
      employeeId: e.id,
      fullName: e.fullName,
      email,
      // gợi ý tên đăng nhập = phần trước @ của email công ty
      userName: form.userName || (email.includes("@") ? email.split("@")[0] : ""),
    });
  };

  const handleSubmit = async (ev) => {
    ev.preventDefault();
    setError("");
    if (!form.employeeId) return setError("Vui lòng chọn nhân viên.");
    if (!EMAIL_RULE.test(form.email.trim())) return setError("Email không hợp lệ.");
    if (usedEmails.has(form.email.trim().toLowerCase())) return setError("Email này đã có tài khoản.");
    if (!form.rolesId) return setError("Vui lòng chọn vai trò.");
    if (!USERNAME_RULE.test(form.userName.trim()))
      return setError("Tên đăng nhập 3–50 ký tự, chỉ gồm chữ không dấu, số và . _ - @");
    if (!PASSWORD_RULE.test(form.password))
      return setError("Mật khẩu tối thiểu 8 ký tự, gồm chữ hoa, chữ thường, chữ số và ký tự đặc biệt.");
    if (form.password !== form.confirm) return setError("Mật khẩu nhập lại không khớp.");
    setSaving(true);
    try {
      await onSave({
        email: form.email.trim(),
        user_name: form.userName.trim(),
        full_name: form.fullName,
        password: form.password,
        roles_id: form.rolesId,
        status: form.status ? 1 : 0,
      });
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md max-h-[95vh] overflow-y-auto">
        <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between bg-gray-50/50">
          <h2 className="text-lg font-bold text-gray-800">Tạo tài khoản mới</h2>
          <button onClick={onClose} type="button" className="text-gray-400 hover:text-gray-600 text-2xl leading-none">&times;</button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4" noValidate>
          {error && <div className="text-red-600 text-sm bg-red-50 border border-red-100 rounded-lg px-3 py-2">{error}</div>}
          <div className="space-y-1">
            <Req>Họ và Tên</Req>
            <EmployeeSelect employees={employees} value={form.employeeId} onChange={pickEmployee} usedEmails={usedEmails} />
          </div>
          <div className="space-y-1">
            <Req>Email</Req>
            <input type="email" value={form.email} onChange={(e) => set({ email: e.target.value })} placeholder="VD: anv@eurostark.com.vn" className={inputCls} />
          </div>
          <div className="space-y-1">
            <Req>Vai trò hệ thống</Req>
            <select value={form.rolesId} onChange={(e) => set({ rolesId: e.target.value })} className={`${inputCls} bg-white ${form.rolesId ? "" : "text-gray-400"}`}>
              <option value="">Chọn vai trò</option>
              {roles.map((r) => (
                <option key={r.id} value={r.id} className="text-gray-800">{r.name}</option>
              ))}
            </select>
          </div>
          <div className="space-y-1">
            <Req>Tên đăng nhập</Req>
            <input value={form.userName} onChange={(e) => set({ userName: e.target.value })} autoComplete="off" className={inputCls} />
          </div>
          <div className="space-y-1">
            <Req>Mật khẩu</Req>
            <PasswordInput value={form.password} onChange={(e) => set({ password: e.target.value })} />
            <p className="text-xs text-gray-500">Tối thiểu 8 ký tự, gồm chữ hoa, chữ thường, chữ số và ký tự đặc biệt.</p>
          </div>
          <div className="space-y-1">
            <Req>Nhập lại mật khẩu</Req>
            <PasswordInput value={form.confirm} onChange={(e) => set({ confirm: e.target.value })} />
          </div>
          <div className="flex items-center gap-2 py-1">
            <input type="checkbox" id="new-status" checked={form.status} onChange={(e) => set({ status: e.target.checked })} className="h-4 w-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500 cursor-pointer" />
            <label htmlFor="new-status" className="text-sm font-medium text-gray-700 cursor-pointer">Hoạt động</label>
          </div>
          <div className="flex gap-3 pt-2">
            <button type="button" onClick={onClose} className="flex-1 px-4 py-2.5 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-lg text-sm font-bold transition-colors">Hủy</button>
            <button type="submit" disabled={saving} className="flex-1 px-4 py-2.5 bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white rounded-lg text-sm font-bold shadow-sm transition-colors">
              {saving ? "Đang tạo..." : "Tạo tài khoản"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

/**
 * Popup chỉnh sửa tài khoản
 */
function UserFormModal({ isOpen, onClose, onSave, initialData, roles }) {
  const [formData, setFormData] = useState({ user_name: "", email: "", password: "", rolesId: "", status: true });

  useEffect(() => {
    if (!isOpen) return;
    if (initialData) {
      setFormData({
        user_name: initialData.full_name || initialData.user_name || "",
        email: initialData.email || "",
        password: "",
        rolesId: initialData.roles || "",
        status: isActiveStatus(initialData.status),
      });
    } else {
      setFormData({ user_name: "", email: "", password: "", rolesId: "", status: true });
    }
  }, [initialData, isOpen]);

  if (!isOpen) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    onSave(formData);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between bg-gray-50/50">
          <h2 className="text-lg font-bold text-gray-800">
            {initialData ? "Chỉnh sửa tài khoản" : "Tạo tài khoản mới"}
          </h2>
          <button onClick={onClose} type="button" className="text-gray-400 hover:text-gray-600 text-2xl leading-none">&times;</button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div className="space-y-1">
            <label className="text-sm font-semibold text-gray-700">Email*</label>
            <input type="email" required disabled={!!initialData} value={formData.email} onChange={e => setFormData({ ...formData, email: e.target.value })} className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-100 focus:border-blue-400 outline-none transition-all disabled:bg-gray-50 disabled:text-gray-500" />
          </div>
          <div className="space-y-1">
            <label className="text-sm font-semibold text-gray-700">Họ và Tên*</label>
            <input type="text" required disabled={!!initialData} value={formData.user_name} onChange={e => setFormData({ ...formData, user_name: e.target.value })} className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-100 focus:border-blue-400 outline-none transition-all disabled:bg-gray-50 disabled:text-gray-500" />
          </div>
          {initialData && (
            <div className="space-y-1">
              <label className="text-sm font-semibold text-gray-700">Vai trò hệ thống*</label>
              <select required value={formData.rolesId} onChange={e => setFormData({ ...formData, rolesId: e.target.value })} className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-100 focus:border-blue-400 outline-none transition-all">
                <option value="">Chọn vai trò</option>
                {roles.map(r => <option key={r.id} value={r.id}>{r.name}</option>)}
              </select>
            </div>
          )}
          {!initialData && (
            <div className="space-y-1">
              <label className="text-sm font-semibold text-gray-700">Mật khẩu*</label>
              <PasswordInput value={formData.password} onChange={e => setFormData({ ...formData, password: e.target.value })} />
            </div>
          )}
          {initialData && (
            <div className="flex items-center gap-2 py-1">
              <input type="checkbox" id="status" checked={formData.status} onChange={e => setFormData({ ...formData, status: e.target.checked })} className="h-4 w-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500 cursor-pointer" />
              <label htmlFor="status" className="text-sm font-medium text-gray-700 cursor-pointer">Hoạt động</label>
            </div>
          )}
          <div className="flex gap-3 pt-4 border-t border-gray-50">
            <button type="button" onClick={onClose} className="flex-1 px-4 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-lg text-sm font-bold transition-colors">Hủy</button>
            <button type="submit" className="flex-1 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm font-bold shadow-sm transition-colors">
              {initialData ? "Lưu cập nhật" : "Tạo tài khoản"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}


export default function UserManagement() {
  const [search, setSearch] = useState("");
  const [data, setData] = useState([]);
  const [roles, setRoles] = useState([]);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [selectedData, setSelectedData] = useState(null);
  const [refreshKey, setRefreshKey] = useState(0);
  const [passwordEmail, setPasswordEmail] = useState(null);
  const [showCreate, setShowCreate] = useState(false);
  const [employees, setEmployees] = useState([]);

  // Nhân viên đang làm việc cho ô "Họ và Tên" (tải khi mở popup tạo lần đầu)
  useEffect(() => {
    if (!showCreate || employees.length) return;
    (async () => {
      try {
        const all = [];
        for (let p = 1; ; p++) {
          const res = await employeeService.searchDirectory({ status: "ALL", page: p, size: 500 });
          const items = res?.items || [];
          all.push(...items);
          if (!items.length || all.length >= (res?.total || 0)) break;
        }
        setEmployees(all.filter((e) => e.status !== "RESIGNED").sort((a, b) => a.fullName.localeCompare(b.fullName, "vi")));
      } catch {
        setEmployees([]);
      }
    })();
  }, [showCreate, employees.length]);

  const usedEmails = useMemo(
    () => new Set(data.map((u) => (u.email || "").toLowerCase()).filter(Boolean)),
    [data]
  );

  const handleCreate = async (payload) => {
    await createUser(payload); // lỗi → popup hiển thị
    alert("Tạo tài khoản thành công!");
    setShowCreate(false);
    setRefreshKey((k) => k + 1);
  };

  // Danh mục vai trò cho popup chỉnh sửa
  useEffect(() => {
    getAllUsersRoles().then(res => {
      const apiRes = res?.data?.data || res?.data || {};
      setRoles(apiRes.roles || []);
    }).catch(() => {
      setRoles([]);
    });
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);

    getUserList(controller.signal)
      .then(res => {
        const apiRes = res?.data?.data || res?.data || [];
        const items = Array.isArray(apiRes) ? apiRes : (apiRes.users || apiRes.items || []);
        setData(sortUsersByName(items || []));
      })
      .catch(err => {
        if (err?.name === "CanceledError") return;
        setData([]);
      })
      .finally(() => setLoading(false));

    return () => controller.abort();
  }, [refreshKey]);

  // Lọc & phân trang phía client (API trả về toàn bộ tài khoản)
  const filtered = useMemo(() => {
    const s = search.trim().toLowerCase();
    if (!s) return data;
    return data.filter(u =>
      [u.full_name, u.user_name, u.email].some(v => (v || "").toLowerCase().includes(s))
    );
  }, [data, search]);
  const pageData = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const handlePasswordSave = async (payload) => {
    try {
      await updateUserPassword(payload);
      alert("Đổi mật khẩu thành công!");
      setPasswordEmail(null);
    } catch (error) {
      alert("Đã xảy ra lỗi: " + errorMessage(error));
    }
  };

  const handleEdit = (item) => {
    setSelectedData(item);
    setShowForm(true);
  };

  const handleCloseForm = () => {
    setShowForm(false);
    setSelectedData(null);
  };

  const handleSave = async (formData) => {
    if (!selectedData) return; // tạo mới dùng CreateUserModal
    try {
      await updateUserInfo({
        user_id: selectedData.user_id,
        email: formData.email,
        full_name: formData.user_name,
        roles_id: formData.rolesId,
        status: formData.status ? 1 : 0,
      });
      alert("Cập nhật thành công!");
      handleCloseForm();
      setRefreshKey(k => k + 1);
    } catch (error) {
      alert("Đã xảy ra lỗi: " + errorMessage(error));
    }
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold text-gray-800">Quản lý tài khoản</h1>
        <button
          onClick={() => setShowCreate(true)}
          className="inline-flex items-center gap-1.5 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium rounded-lg shadow-sm transition-colors"
        >
          <PlusIcon className="h-4 w-4" />
          Tạo tài khoản
        </button>
      </div>

      {/* Filter bar */}
      <div className="bg-white rounded-xl border border-gray-200 shadow-sm px-5 py-4">
        <div className="flex items-center gap-2 text-sm font-medium text-gray-600 mb-3">
          <MagnifyingGlassIcon className="h-4 w-4 text-gray-400" />
          Bộ lọc & Tìm kiếm
        </div>
        <div className="relative">
          <MagnifyingGlassIcon className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={e => { setSearch(e.target.value); setPage(1); }}
            placeholder="Tìm kiếm họ tên hoặc email..."
            className="w-full pl-9 pr-4 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-100 focus:border-blue-400"
          />
        </div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-200 bg-gray-50/60">
                {["STT", "Email", "Tên đăng nhập", "Họ và tên", "Trạng thái", "Thao tác"].map(h => (
                  <th key={h} className="px-4 py-3 text-left text-xs font-semibold text-gray-500 whitespace-nowrap">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {loading ? (
                <tr><td colSpan={6} className="px-4 py-10 text-center text-gray-400">Đang tải...</td></tr>
              ) : pageData.length === 0 ? (
                <tr><td colSpan={6} className="px-4 py-10 text-center text-gray-400">Không có dữ liệu</td></tr>
              ) : (
                pageData.map((row, idx) => (
                  <tr key={row.user_id || row.email} className="hover:bg-blue-50/30 transition-colors">
                    <td className="px-4 py-3 w-12 text-gray-400 text-xs">{(page - 1) * PAGE_SIZE + idx + 1}</td>
                    <td className="px-4 py-3 font-semibold text-blue-600">{row.email}</td>
                    <td className="px-4 py-3 text-gray-700">{row.user_name || "—"}</td>
                    <td className="px-4 py-3 font-medium text-gray-800">{row.full_name || row.user_name}</td>
                    <td className="px-4 py-3">
                      <StatusBadge active={row.status} />
                    </td>
                    <td className="px-4 py-3 w-[100px]">
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => setPasswordEmail(row.email)}
                          className="p-1.5 rounded-lg bg-orange-50 text-orange-500 hover:bg-orange-600 hover:text-white transition-all duration-150 shadow-sm"
                          title="Đổi mật khẩu"
                        >
                          <KeyIcon className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => handleEdit(row)}
                          className="p-1.5 rounded-lg bg-blue-50 text-blue-500 hover:bg-blue-600 hover:text-white transition-all duration-150 shadow-sm"
                          title="Chỉnh sửa"
                        >
                          <PencilSquareIcon className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <UserFormModal
        isOpen={showForm}
        onClose={handleCloseForm}
        onSave={handleSave}
        initialData={selectedData}
        roles={roles}
      />

      <CreateUserModal
        isOpen={showCreate}
        onClose={() => setShowCreate(false)}
        onSave={handleCreate}
        roles={roles}
        employees={employees}
        usedEmails={usedEmails}
      />

      <ChangePasswordModal
        isOpen={!!passwordEmail}
        onClose={() => setPasswordEmail(null)}
        onSave={handlePasswordSave}
        email={passwordEmail}
      />

      <Pagination
        page={page}
        pageSize={PAGE_SIZE}
        count={pageData.length}
        total={filtered.length}
        itemLabel="tài khoản"
        loading={loading}
        onPrev={() => setPage(p => p - 1)}
        onNext={() => setPage(p => p + 1)}
        onPageChange={setPage}
      />
    </div>
  );
}
