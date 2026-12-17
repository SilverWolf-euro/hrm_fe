// Spec HRM_09.12 §6 — Đơn xin nghỉ việc / Nhân sự nghỉ việc
import api from "./api";

const BASE = "/api/v1/resignations";
const DEC = "/api/v1/resignation-decisions";
const data = (res) => res.data?.data;

const resignationService = {
  list: (params) => api.get(BASE, { params }).then(data),
  me: () => api.get(`${BASE}/me`).then(data),
  // scope: "work" = cùng phòng ban + Ban Giám đốc; "asset" = Phòng HCNS; bỏ trống = tất cả
  employeeOptions: (scope) => api.get(`${BASE}/employee-options`, { params: scope ? { scope } : {} }).then(data),
  create: (body) => api.post(BASE, body).then((res) => res.data),
  detail: (id) => api.get(`${BASE}/${id}`).then(data),
  approve: (id, note) => api.post(`${BASE}/${id}/approve`, { note }).then((res) => res.data),
  reject: (id, note) => api.post(`${BASE}/${id}/reject`, { note }).then((res) => res.data),
  recall: (id) => api.post(`${BASE}/${id}/recall`).then((res) => res.data),
  createDecisionFromRequest: (id, body) => api.post(`${BASE}/${id}/decision`, body).then((res) => res.data),

  listDecisions: (params) => api.get(DEC, { params }).then(data),
  getDecision: (id) => api.get(`${DEC}/${id}`).then(data),
  createDecision: (body) => api.post(DEC, body).then((res) => res.data),
  lookupEmployee: (code) => api.get(`${DEC}/employee-lookup`, { params: { code } }).then(data),
};

export const REASON_TYPES = ["Tự nguyện", "Bị chấm dứt", "Hết hạn hợp đồng", "Điều chuyển đi"];

// Lấy tất cả các trang (dùng cho Xuất Excel)
export async function fetchAllPages(fn, params) {
  const size = 500;
  let page = 1;
  const all = [];
  for (;;) {
    const res = await fn({ ...params, page, size });
    const items = res?.items || [];
    all.push(...items);
    if (all.length >= (res?.total || 0) || items.length === 0) break;
    page += 1;
  }
  return all;
}

export default resignationService;
