// Sắp xếp theo tên người Việt: ưu tiên TÊN (từ cuối), sau đó họ + tên đệm, cuối cùng email.
// VD: "Trần Minh Anh", "Đỗ Thị Bé", "Mai Thị Chi" → Anh < Bé < Chi
const collator = new Intl.Collator("vi", { sensitivity: "accent", numeric: true });

const splitName = (fullName) => {
  const parts = String(fullName || "").trim().split(/\s+/).filter(Boolean);
  const given = parts.pop() || "";
  return { given, rest: parts.join(" ") };
};

export function compareVietnameseName(nameA, nameB) {
  const a = splitName(nameA);
  const b = splitName(nameB);
  return collator.compare(a.given, b.given) || collator.compare(a.rest, b.rest);
}

// Danh sách tài khoản: tên hiển thị = full_name (fallback user_name / email)
export function sortUsersByName(list) {
  const nameOf = (u) => u.full_name || u.user_name || u.email || "";
  return [...list].sort(
    (a, b) => compareVietnameseName(nameOf(a), nameOf(b)) || collator.compare(a.email || "", b.email || "")
  );
}
