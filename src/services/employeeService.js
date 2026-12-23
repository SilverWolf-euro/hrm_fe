import api from "./api";

// Service tổng hợp cho Employee


// 1. Danh sách nhân viên (search)
function getList({ attendance_code = '', full_name = '', work_location = 2 }) {
  return api.get('/api/v1/employee', {
    params: { attendance_code, full_name, work_location },
  }).then(res => res.data);
}

// 1b. Hồ sơ nhân sự (Spec HRM UI v1 §8.5)
// params: { status: ALL|RESIGNED|PROBATION|OFFICIAL, departmentId, includeChildren, keyword, workLocation, page, size }
function searchDirectory(params = {}) {
  const clean = Object.fromEntries(Object.entries(params).filter(([, v]) => v !== "" && v != null));
  return api.get('/api/v1/employee/search', { params: clean }).then(res => res.data?.data);
}

// → { all, resigned, probation, official }
function countDirectory(params = {}) {
  const clean = Object.fromEntries(Object.entries(params).filter(([, v]) => v !== "" && v != null));
  return api.get('/api/v1/employee/counts', { params: clean }).then(res => res.data?.data);
}

// Import hồ sơ nhân sự từ Excel (File mẫu 10 sheet) → { total, created, updated, errors: [{ sheet, row, message }] }
// employeeId: import từ màn chi tiết — chỉ nhận dữ liệu của nhân viên đó
function importEmployees(file, employeeId) {
  const form = new FormData();
  form.append("file", file);
  if (employeeId) form.append("employeeId", employeeId);
  return api
    .post('/api/v1/employee/import', form, { headers: { "Content-Type": "multipart/form-data" }, timeout: 300000 })
    .then(res => res.data?.data);
}

// ===== HRM_21.12: hồ sơ mở rộng =====
// Dữ liệu đầy đủ để xuất Excel: ids = mã hệ thống (s_id)
function exportProfiles(ids) {
  return api.post('/api/v1/employee-profile/export', { ids }, { timeout: 300000 }).then(res => res.data?.data || []);
}

const profileList = (name) => ({
  get: (empId) => api.get(`/api/v1/employee-profile/${encodeURIComponent(empId)}/${name}`).then(res => res.data?.data || []),
  // Lưu toàn bộ danh sách (dòng không gửi lên sẽ bị xóa)
  save: (empId, items) => api.put(`/api/v1/employee-profile/${encodeURIComponent(empId)}/${name}`, items || []).then(res => res.data?.data || []),
});
const educations = profileList("educations");
const contracts = profileList("contracts");
const insuranceHistories = profileList("insurance-histories");
const dependents = profileList("dependents");
const bankAccounts = profileList("bank-accounts");

// Tệp đính kèm → { path, name }
function uploadProfileFile(file) {
  const form = new FormData();
  form.append("file", file);
  return api
    .post('/api/v1/employee-profile/files', form, { headers: { "Content-Type": "multipart/form-data" }, timeout: 300000 })
    .then(res => res.data?.data);
}

async function downloadProfileFile(path, name) {
  const res = await api.get('/api/v1/employee-profile/files', { params: { path, name }, responseType: 'blob' });
  const url = URL.createObjectURL(res.data);
  const a = document.createElement('a');
  a.href = url;
  a.download = name || 'tep-dinh-kem';
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

// 2. Chi tiết nhân viên theo id
function getDetail(id) {
  return api.get(`/api/v1/employee/${id}`).then(res => res.data);
}

// 3. Thành phần gia đình
function getRelatives(employee_id) {
  return api.get(`/api/v1/employee/relatives/${employee_id}`).then(res => res.data);
}

// 4. Người liên hệ khẩn cấp
function getEmergencyContacts(employee_id) {
  return api.get(`/api/v1/employee/emergency_contacts/${employee_id}`).then(res => res.data);
}

// 5. Bằng cấp/chứng nhận
function getCertificates(employee_id) {
  return api.get(`/api/v1/employee/certificates/${employee_id}`).then(res => res.data);
}

// 6. Lịch sử lương, phí, thưởng
function getSalaries(employee_id) {
  return api.get(`/api/v1/employee/salaries/${employee_id}`).then(res => res.data);
}

// 6.1. Lương phụ cấp
function getAllowances(employee_id) {
  return api.get(`/api/v1/employee/allowances/${employee_id}`).then(res => res.data);
}

// 7. Quá trình công tác/thăng tiến
function getCareerHistories(employee_id) {
  return api.get(`/api/v1/employee/career_histories/${employee_id}`).then(res => res.data);
}

// 8. Khen thưởng/kỷ luật
function getRewardDisciplines(employee_id) {
  return api.get(`/api/v1/employee/reward_disciplines/${employee_id}`).then(res => res.data);
}

// Lấy danh sách hợp đồng của nhân viên
function getContractHistories(employee_id) {
  return api.get(`/api/v1/employee/contract_histories/${employee_id}`).then(res => res.data);
}

// Insert/Update Thành phần gia đình
function upsertRelatives(data) {
  return api.put('/api/v1/employee/relatives', data).then(res => res.data);
}

// Insert/Update Người liên hệ khẩn cấp
function upsertEmergencyContacts(data) {
  return api.put('/api/v1/employee/emergency_contacts', data).then(res => res.data);
}

// Insert/Update Bằng cấp/chứng chỉ
function upsertCertificates(data) {
  return api.put('/api/v1/employee/certificates', data).then(res => res.data);
}

// Insert/Update Lịch sử lương, phí, thưởng
function upsertSalaries({ file, salary }) {
  const formData = new FormData();
  if (file) {
    formData.append('file', file);
  }
  formData.append('salary', JSON.stringify(salary));
  return api.put('/api/v1/employee/salaries', formData, {
    headers: {
      'Content-Type': 'multipart/form-data',
    },
  }).then(res => res.data);
}

// Insert/Update Lương phụ cấp
function upsertAllowances(data) {
  return api.put('/api/v1/employee/allowances', data).then(res => res.data);
}

// Insert/Update Quá trình công tác/thăng tiến
function upsertCareerHistories(data) {
  return api.put('/api/v1/employee/career_histories', data).then(res => res.data);
}

// Insert/Update Khen thưởng/kỷ luật
function upsertRewardDisciplines(data) {
  return api.put('/api/v1/employee/reward_disciplines', data).then(res => res.data);
}

// Insert/Update Quản lý hợp đồng
function upsertContractHistories({ file, contractHistory }) {
  const formData = new FormData();
  if (file) {
    formData.append('file', file);
  }
  formData.append('contractHistory', JSON.stringify(contractHistory));
  return api.put('/api/v1/employee/contract_histories', formData, {
    headers: {
      'Content-Type': 'multipart/form-data',
    },
  }).then(res => res.data);
}

// Insert/Update nhân viên (có upload file)
function upsertEmployee({ file, employee }) {
  const formData = new FormData();
  if (file) {
    formData.append('file', file);
  }
  formData.append('employee', JSON.stringify(employee));
  return api.post('/api/v1/employee', formData, {
    headers: {
      'Content-Type': 'multipart/form-data',
    },
  }).then(res => res.data);
}

// Xóa thành phần gia đình
function removeRelative(id) {
  return api.delete(`/api/v1/employee/relatives/${id}`).then(res => res.data);
}

// Xóa người liên hệ khẩn cấp
function removeEmergencyContact(id) {
  return api.delete(`/api/v1/employee/emergency_contacts/${id}`).then(res => res.data);
}

// Xóa lịch sử lương
function removeSalaryHistory(id) {
  return api.delete(`/api/v1/employee/salaries/${id}`).then(res => res.data);
}

// Xóa quá trình công tác/thăng tiến
function removeCareerHistory(id) {
  return api.delete(`/api/v1/employee/career_histories/${id}`).then(res => res.data);
}

// Xóa khen thưởng/kỷ luật
function removeRewardDiscipline(id) {
  return api.delete(`/api/v1/employee/reward_disciplines/${id}`).then(res => res.data);
}

// Xóa hợp đồng
function removeContractHistory(id) {
  return api.delete(`/api/v1/employee/contract_histories/${id}`).then(res => res.data);
}

// Lấy dữ liệu chấm công theo tháng/năm/khu vực
function getAttendanceByMonthYear(month, year, work_location) {
  return api.get('/api/v1/attendance', {
    params: { month, year, work_location },
  }).then(res => res.data);
}

// Download file chấm công theo tháng/năm/khu vực
function downloadAttendanceByMonthYear(month, year, work_location) {
  return api.get('/api/v1/attendance/download', {
    params: { month, year, work_location },
    responseType: 'blob', // To handle binary response
  }).then(res => res.data);
}

// Lấy danh sách giá trị cho các combobox (POSITION, DEPARTMENT, WORK_LOCATION, EMPLOYEE_CONTRACT, SALARY, ALLOWANCE)
// Trả về mảng [{ value, label, filter }]
// Cache promise để chỉ gọi API 1 lần cho mọi component (kể cả khi remount / StrictMode)
let filterPromise = null;
function getFilter({ force = false } = {}) {
  if (!filterPromise || force) {
    filterPromise = api.get('/api/v1/employee/filter')
      .then(res => res.data)
      .catch(err => {
        // Lỗi thì xóa cache để lần sau gọi lại
        filterPromise = null;
        throw err;
      });
  }
  return filterPromise;
}

const employeeService = {
  getList,
  searchDirectory,
  countDirectory,
  importEmployees,
  exportProfiles,
  educations,
  contracts,
  insuranceHistories,
  dependents,
  bankAccounts,
  uploadProfileFile,
  downloadProfileFile,
  getFilter,
  getDetail,
  getRelatives,
  getEmergencyContacts,
  getCertificates,
  getSalaries,
  getAllowances,
  getCareerHistories,
  getRewardDisciplines,
  upsertRelatives,
  upsertEmergencyContacts,
  upsertCertificates,
  upsertSalaries,
  upsertAllowances,
  upsertCareerHistories,
  upsertRewardDisciplines,
  upsertContractHistories,
  getContractHistories,
  upsertEmployee,
  removeRelative,
  removeEmergencyContact,
  removeSalaryHistory,
  removeCareerHistory,
  removeRewardDiscipline,
  removeContractHistory,
  getAttendanceByMonthYear,
  downloadAttendanceByMonthYear,
};

export default employeeService;

