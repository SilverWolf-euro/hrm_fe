import api from "./api";

// Spec HRM_09.12 §5 — Báo cáo đi muộn/về sớm
export const getLateEarlyReport = (month, year, workLocation) =>
  api
    .get("/api/v1/report/late_early", { params: { month, year, work_location: workLocation } })
    .then((res) => res.data?.data || []);
