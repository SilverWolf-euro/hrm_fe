import api from "./api";

// Danh mục Hợp đồng (Spec HRM_21.12 §1)
const contractCategoryService = {
  // { keyword, isActive, page, size } → { items: [{ id, name, isActive }], page, size, total }
  async search(params = {}) {
    const clean = Object.fromEntries(Object.entries({ page: 1, size: 20, ...params }).filter(([, v]) => v !== "" && v != null));
    const res = await api.get("/api/v1/contract-categories", { params: clean });
    return res.data?.data;
  },
  // Danh sách hợp đồng đang hoạt động cho dropdown → [{ id, name, isActive }]
  async options() {
    const res = await api.get("/api/v1/contract-categories", { params: { isActive: true, page: 1, size: 500 } });
    return res.data?.data?.items || [];
  },
  async get(id) {
    const res = await api.get(`/api/v1/contract-categories/${id}`);
    return res.data?.data;
  },
  // body { name, isActive }
  async create(body) {
    const res = await api.post("/api/v1/contract-categories", body);
    return res.data?.data;
  },
  async update(id, body) {
    const res = await api.put(`/api/v1/contract-categories/${id}`, body);
    return res.data?.data;
  },
};

export default contractCategoryService;
