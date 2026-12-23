// Quản trị › Danh mục chung › Hợp đồng (Spec HRM_21.12 §1)
import React, { useCallback, useEffect, useState } from "react";
import contractCategoryService from "../services/contractCategoryService";
import ContractCategoryModal from "../components/ContractCategoryModal";
import { Icon, PageHeader, Pagination, SearchInput, StatusBadge, TableBodyState, parseApiError, toast } from "../components/ui";

const PAGE_SIZE = 20;

export default function ContractCategoryManagement() {
  const [filters, setFilters] = useState({ keyword: "", isActive: "" });
  const [page, setPage] = useState(1);
  const [data, setData] = useState({ items: [], total: 0 });
  const [loading, setLoading] = useState(false);
  const [modal, setModal] = useState({ open: false, id: null });

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await contractCategoryService.search({ ...filters, page, size: PAGE_SIZE });
      setData({ items: res?.items || [], total: res?.total || 0 });
    } catch (err) {
      toast.error(parseApiError(err).message);
    } finally {
      setLoading(false);
    }
  }, [filters, page]);

  useEffect(() => {
    load();
  }, [load]);

  const setFilter = (k, v) => {
    setFilters((f) => ({ ...f, [k]: v }));
    setPage(1);
  };

  return (
    <div>
      <PageHeader
        title="Danh mục hợp đồng"
        actions={
          <button className="hrm-btn hrm-btn-primary" onClick={() => setModal({ open: true, id: null })}>
            <Icon.Plus /> Thêm hợp đồng
          </button>
        }
      />

      <div className="hrm-filterbar">
        <select className="hrm-select" value={filters.isActive} onChange={(e) => setFilter("isActive", e.target.value)}>
          <option value="">Tất cả trạng thái</option>
          <option value="true">Hoạt động</option>
          <option value="false">Ngừng hoạt động</option>
        </select>
        <SearchInput value={filters.keyword} placeholder="Tìm kiếm hợp đồng..." onChange={(v) => setFilter("keyword", v)} />
      </div>

      <div className="hrm-table-wrap">
        <table className="hrm-table">
          <thead>
            <tr>
              <th style={{ width: 64 }}>STT</th>
              <th>Tên hợp đồng</th>
              <th style={{ width: 160 }}>Trạng thái</th>
              <th style={{ width: 90 }}>Thao tác</th>
            </tr>
          </thead>
          <tbody>
            <TableBodyState loading={loading} empty={!data.items.length} colSpan={4} />
            {!loading &&
              data.items.map((c, i) => (
                <tr key={c.id}>
                  <td>{(page - 1) * PAGE_SIZE + i + 1}</td>
                  <td className="font-semibold">{c.name}</td>
                  <td>
                    <StatusBadge active={c.isActive} />
                  </td>
                  <td>
                    <button className="hrm-icon-btn" title="Sửa" onClick={() => setModal({ open: true, id: c.id })}>
                      <Icon.Pencil />
                    </button>
                  </td>
                </tr>
              ))}
          </tbody>
        </table>
      </div>
      <Pagination page={page} size={PAGE_SIZE} total={data.total} onChange={setPage} />

      <ContractCategoryModal open={modal.open} categoryId={modal.id} onClose={() => setModal({ open: false, id: null })} onSaved={load} />
    </div>
  );
}
