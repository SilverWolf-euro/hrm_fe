// Bỏ dấu tiếng Việt + chữ thường để tìm kiếm không phân biệt dấu
export const foldVN = (s) =>
  String(s ?? "")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .toLowerCase()
    .trim();

export const containsFold = (haystack, needle) => {
  const n = foldVN(needle);
  return !n || foldVN(haystack).includes(n);
};

// yyyy-mm-dd → dd/mm/yyyy
export const fmtDate = (v) => {
  if (!v) return "";
  const s = String(v).slice(0, 10);
  const [y, m, d] = s.split("-");
  if (y && Number(y) < 1900) return ""; // ngày rỗng của Go (0001-01-01)
  return y && m && d ? `${d}/${m}/${y}` : s;
};

export const todayISO = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};
