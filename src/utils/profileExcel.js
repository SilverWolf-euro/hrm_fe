// File mẫu / Export hồ sơ nhân sự 10 sheet (Spec HRM_21.12 §3 — "Mau_Import_Export_Ho_So_Nhan_Vien.xlsx").
// Import đọc cột theo TIÊU ĐỀ (euro-hrm/internal/hrm/employee/profile/import.go) → không đổi tiêu đề cột ở đây
// nếu chưa sửa bảng headerKeys bên backend.
import { saveAs } from "file-saver";
import { fmtDate } from "./text";

// ---------------------------------------------------------------------------
// Chuyển giá trị DB → hiển thị
// ---------------------------------------------------------------------------
export const GENDER_LABEL = { M: "Nam", F: "Nữ", O: "Khác", Male: "Nam", Female: "Nữ" };
export const MARITAL_LABEL = { Single: "Độc thân", Married: "Đã kết hôn", Divorced: "Ly hôn", Widowed: "Góa" };
export const STATUS_LABEL = { Active: "Đang làm việc", Inactive: "Nghỉ việc" };
export const LOCATION_LABEL = { 2: "Văn phòng Hà Nội", 4: "Nhà máy" };
export const TERM_LABEL = { FIXED: "Xác định thời hạn", INDEFINITE: "Không xác định thời hạn" };

export const workLocationLabel = (v) => (v ? LOCATION_LABEL[v] || v : "");

// "YYYY-MM" → "MM/YYYY"
export const fmtMonth = (v) => {
  if (!v) return "";
  const [y, m] = String(v).slice(0, 7).split("-");
  return y && m ? `${m}/${y}` : String(v);
};

const parseISO = (v) => {
  if (!v) return null;
  const [y, m, d] = String(v).slice(0, 10).split("-").map(Number);
  if (!y || y < 1900 || !m) return null;
  return { y, m, d: d || 1 };
};

// Số tháng tròn giữa 2 ngày (ISO), mặc định đến hôm nay
export const monthsBetween = (from, to) => {
  const a = parseISO(from);
  if (!a) return null;
  const now = new Date();
  const b = parseISO(to) || { y: now.getFullYear(), m: now.getMonth() + 1, d: now.getDate() };
  let n = (b.y - a.y) * 12 + (b.m - a.m);
  if (b.d < a.d) n -= 1;
  return n < 0 ? 0 : n;
};

// Thâm niên: "X năm Y tháng" từ Ngày thử việc đến hiện tại (hoặc ngày nghỉ việc nếu đã nghỉ)
export const seniorityText = (from, to) => {
  const n = monthsBetween(from, to);
  if (n == null) return "";
  const y = Math.floor(n / 12);
  const m = n % 12;
  if (!y && !m) return "Dưới 1 tháng";
  return [y ? `${y} năm` : "", m ? `${m} tháng` : ""].filter(Boolean).join(" ");
};

// Thời gian đóng BH (tháng) từ "Ngày tham gia BH" (YYYY-MM) đến tháng hiện tại
export const insuranceMonthsCount = (month) => {
  if (!month) return null;
  const [y, m] = String(month).slice(0, 7).split("-").map(Number);
  if (!y || !m) return null;
  const now = new Date();
  const n = (now.getFullYear() - y) * 12 + (now.getMonth() + 1 - m);
  return n < 0 ? 0 : n;
};

const ageOf = (birth) => {
  const n = monthsBetween(birth);
  return n == null ? "" : Math.floor(n / 12);
};

const sameAddress = (e) => {
  if (!e.permanentAddress) return "";
  return e.temporaryAddress && e.temporaryAddress.trim() === e.permanentAddress.trim() ? "Có" : "Không";
};

const termText = (c) => {
  if (c.termType !== "FIXED" || (!c.fromDate && !c.toDate)) return "";
  return `${fmtDate(c.fromDate)} - ${fmtDate(c.toDate)}`;
};

// ---------------------------------------------------------------------------
// Định nghĩa sheet / cột
//   text: ô dạng Text (giữ số 0 đầu)   num: số   basic: thuộc "Mặc định cơ bản"
//   group: nhóm tiêu đề (dòng 3 sheet 1)
// ---------------------------------------------------------------------------
const CODE_HINT_MAIN = "Bắt buộc khi export/map (VD: NV001)";
const CODE_HINT_CHILD = "Khóa liên kết (VD: NV001)";
const codeCol = (hint) => ({ key: "code", title: "Mã nhân viên *", hint, width: 14, text: true, basic: true, locked: true });

const G1 = "1. THÔNG TIN CÁ NHÂN - CHUNG";
const G1b = "GIẤY TỜ TÙY THÂN";
const G1c = "ĐỊA CHỈ & LIÊN HỆ";
const G2 = "2. THÔNG TIN CÔNG VIỆC";
const G4 = "4. PHÁP LÝ, BẢO HIỂM & THUẾ";

const NOTE = (extra) => `Liên kết với sheet 1_Thong_Tin_Nhan_Vien qua cột [Mã nhân viên].${extra ? " " + extra : ""}`;

export const PROFILE_SHEETS = [
  {
    key: "main",
    name: "1_Thong_Tin_Nhan_Vien",
    label: "Thông tin nhân viên",
    desc: "Sheet chính · Lý lịch, giấy tờ, địa chỉ, công việc & bảo hiểm",
    title: "MẪU IMPORT / EXPORT HỒ SƠ NHÂN VIÊN (THÔNG TIN CHÍNH)",
    note:
      "Lưu ý: Các cột có dấu (*) là bắt buộc. Các bảng danh sách con (Gia đình, Liên hệ khẩn cấp, Bằng cấp, Mức lương, Phụ cấp, Người phụ thuộc, Quá trình đóng BH, Lịch sử hợp đồng, Số tài khoản) được tách riêng ở các sheet tiếp theo và liên kết qua [Mã nhân viên].",
    main: true,
    rows: (e) => [e],
    columns: [
      { ...codeCol(CODE_HINT_MAIN), group: G1, get: (e) => e.code },
      { key: "fullName", title: "Họ và tên *", hint: "Bắt buộc (VD: Nguyễn Văn A)", width: 24, basic: true, group: G1, get: (e) => e.fullName },
      { key: "gender", title: "Giới tính", hint: "Nam / Nữ / Khác", width: 10, basic: true, group: G1, get: (e) => GENDER_LABEL[e.gender] || e.gender },
      { key: "birthDate", title: "Ngày sinh", hint: "dd/mm/yyyy", width: 12, text: true, basic: true, group: G1, get: (e) => fmtDate(e.birthDate) },
      { key: "age", title: "Tuổi (Tự tính)", hint: "Công thức tự tính", width: 8, group: G1, computed: true, get: (e) => ageOf(e.birthDate) },
      { key: "marital", title: "Tình trạng hôn nhân", hint: "Độc thân / Đã kết hôn / Ly hôn / Góa", width: 16, group: G1, get: (e) => MARITAL_LABEL[e.maritalStatus] || e.maritalStatus },
      { key: "ethnicity", title: "Dân tộc", hint: "VD: Kinh", width: 10, group: G1, get: (e) => e.ethnicity },
      { key: "religion", title: "Tôn giáo", hint: "VD: Không", width: 10, group: G1, get: (e) => e.religion },
      { key: "birthPlace", title: "Nơi sinh", hint: "Tỉnh / Thành phố", width: 16, group: G1, get: (e) => e.birthPlace },
      { key: "homeTown", title: "Quê quán", hint: "Xã/Phường, Tỉnh/Thành phố", width: 22, group: G1, get: (e) => e.homeTown },
      { key: "citizenId", title: "Số CCCD / CMND", hint: "12 chữ số (Text)", width: 15, text: true, basic: true, group: G1b, get: (e) => e.citizenId },
      { key: "issueDate", title: "Ngày cấp", hint: "dd/mm/yyyy", width: 12, text: true, group: G1b, get: (e) => fmtDate(e.issueDate) },
      { key: "issuePlace", title: "Nơi cấp", hint: "VD: Cục CS QLHC về TTXH", width: 20, group: G1b, get: (e) => e.issuePlace },
      { key: "permanentAddress", title: "Địa chỉ thường trú", hint: "Số nhà, đường, phường/xã, tỉnh/TP", width: 32, group: G1c, get: (e) => e.permanentAddress },
      { key: "sameAddress", title: "Giống ĐC thường trú", hint: "Có / Không", width: 11, group: G1c, get: sameAddress },
      { key: "temporaryAddress", title: "Địa chỉ tạm trú", hint: "Số nhà, đường, phường/xã, tỉnh/TP", width: 32, group: G1c, get: (e) => e.temporaryAddress },
      { key: "personalPhone", title: "SĐT cá nhân", hint: "VD: 09xx xxx xxx", width: 14, text: true, basic: true, group: G1c, get: (e) => e.personalPhone },
      { key: "personalEmail", title: "Email cá nhân", hint: "ten@gmail.com", width: 24, basic: true, group: G1c, get: (e) => e.personalEmail },
      { key: "companyPhone", title: "SĐT công ty", hint: "Số máy lẻ hoặc di động", width: 14, text: true, group: G1c, get: (e) => e.companyPhone },
      { key: "companyEmail", title: "Email công ty", hint: "ten@eurostark.com.vn", width: 26, basic: true, group: G1c, get: (e) => e.companyEmail },
      { key: "position", title: "Chức danh / Vị trí *", hint: "Bắt buộc", width: 22, basic: true, group: G2, get: (e) => e.positionName },
      { key: "rank", title: "Cấp bậc", hint: "VD: Bậc 2", width: 10, group: G2, get: (e) => e.rank },
      { key: "department", title: "Phòng / Bộ phận *", hint: "Bắt buộc", width: 24, basic: true, group: G2, get: (e) => e.departmentName },
      { key: "workLocation", title: "Địa điểm làm việc", hint: "Văn phòng Hà Nội / Nhà máy / Khác", width: 18, group: G2, get: (e) => workLocationLabel(e.workLocation) },
      { key: "managerId", title: "Người quản lý trực tiếp", hint: "Tên người quản lý", width: 20, group: G2, get: (e) => e.managerId },
      { key: "leader", title: "Trưởng nhóm / Trưởng phòng", hint: "Tên", width: 20, group: G2, get: (e) => e.leader },
      { key: "status", title: "Trạng thái", hint: "Đang làm việc / Nghỉ việc", width: 14, basic: true, group: G2, get: (e) => STATUS_LABEL[e.status] || e.status },
      { key: "joinDate", title: "Ngày thử việc", hint: "dd/mm/yyyy", width: 12, text: true, basic: true, group: G2, get: (e) => fmtDate(e.joinDate) },
      { key: "startDate", title: "Ngày bắt đầu làm việc", hint: "dd/mm/yyyy", width: 12, text: true, group: G2, get: (e) => fmtDate(e.startDate) },
      { key: "officialDate", title: "Ngày làm việc chính thức", hint: "dd/mm/yyyy", width: 12, text: true, group: G2, get: (e) => fmtDate(e.officialDate) },
      { key: "resignDate", title: "Ngày nghỉ việc", hint: "Khi đã nghỉ việc", width: 12, text: true, group: G2, get: (e) => fmtDate(e.resignDate) },
      { key: "seniority", title: "Thâm niên", hint: "Tự tính", width: 14, group: G2, computed: true, get: (e) => seniorityText(e.joinDate, e.status === "Inactive" ? e.resignDate : null) },
      { key: "socialInsuranceNo", title: "Số sổ BHXH", hint: "10 chữ số (Text)", width: 14, text: true, group: G4, get: (e) => e.socialInsuranceNo },
      { key: "insuranceStatus", title: "Tình trạng bảo hiểm", hint: "Đang đóng / Tạm dừng...", width: 14, group: G4, get: (e) => e.insuranceStatus },
      { key: "insuranceMonth", title: "Ngày tham gia BH", hint: "mm/yyyy", width: 11, text: true, group: G4, get: (e) => fmtMonth(e.insuranceMonth) },
      { key: "insuranceMonths", title: "Thời gian đóng BH (tháng)", hint: "Số tháng", width: 11, num: true, group: G4, computed: true, get: (e) => insuranceMonthsCount(e.insuranceMonth) ?? "" },
      { key: "kcbPlace", title: "Nơi đăng ký KCB ban đầu", hint: "Tên bệnh viện / phòng khám", width: 22, group: G4, get: (e) => e.kcbPlace },
      { key: "healthInsurance", title: "Gói bảo hiểm sức khỏe", hint: "Tên gói / nhà cung cấp", width: 20, group: G4, get: (e) => e.healthInsurance },
      { key: "healthExpire", title: "Hiệu lực BHSK đến", hint: "dd/mm/yyyy", width: 12, text: true, group: G4, get: (e) => fmtDate(e.healthInsurExpire) },
      { key: "taxId", title: "Mã số thuế cá nhân", hint: "10 chữ số (Text)", width: 14, text: true, group: G4, get: (e) => e.taxId },
    ],
  },
  {
    key: "relatives",
    name: "2_Thanh_Phan_Gia_Dinh",
    label: "Thành phần gia đình",
    desc: "Sheet con · Danh sách người thân của nhân viên",
    title: "DANH SÁCH THÀNH PHẦN GIA ĐÌNH",
    note: NOTE("Một nhân viên có thể có nhiều dòng."),
    rows: (e) => e.relatives || [],
    columns: [
      codeCol(CODE_HINT_CHILD),
      { key: "fullName", title: "Họ và tên *", hint: "Bắt buộc", width: 24, basic: true, get: (r) => r.fullName },
      { key: "relationship", title: "Quan hệ *", hint: "Bố / Mẹ / Vợ / Chồng / Con...", width: 16, basic: true, get: (r) => r.relationship },
      { key: "birthDate", title: "Ngày sinh", hint: "dd/mm/yyyy", width: 12, text: true, get: (r) => fmtDate(r.birthDate) },
      { key: "gender", title: "Giới tính", hint: "Nam / Nữ / Khác", width: 10, get: (r) => GENDER_LABEL[r.gender] || r.gender },
    ],
  },
  {
    key: "emergencyContacts",
    name: "3_Lien_He_Khan_Cap",
    label: "Người liên hệ khẩn cấp",
    desc: "Sheet con · Đầu mối liên hệ khi khẩn cấp",
    title: "DANH SÁCH NGƯỜI LIÊN HỆ KHẨN CẤP",
    note: NOTE("Nên có ít nhất 1 người liên hệ khẩn cấp."),
    rows: (e) => e.emergencyContacts || [],
    columns: [
      codeCol(CODE_HINT_CHILD),
      { key: "fullName", title: "Họ và tên *", hint: "Bắt buộc", width: 24, basic: true, get: (r) => r.fullName },
      { key: "relationship", title: "Mối quan hệ *", hint: "Bắt buộc", width: 16, basic: true, get: (r) => r.relationship },
      { key: "phone", title: "Số điện thoại *", hint: "Bắt buộc (Text)", width: 15, text: true, basic: true, get: (r) => r.phone },
    ],
  },
  {
    key: "educations",
    name: "4_Bang_Cap_Chung_Chi",
    label: "Bằng cấp & chứng chỉ",
    desc: "Sheet con · Học vấn, chuyên môn & năng khiếu",
    title: "DANH SÁCH BẰNG CẤP & CHỨNG CHỈ LIÊN QUAN",
    note: NOTE("Năng khiếu chỉ cần nhập ở 1 dòng của nhân viên."),
    // Năng khiếu là thông tin của nhân viên → ghi ở dòng đầu; không có bằng cấp vẫn xuất 1 dòng nếu có năng khiếu
    rows: (e) => {
      const list = (e.educations || []).map((x, i) => ({ ...x, talent: i === 0 ? e.specialSkills : "" }));
      if (!list.length && e.specialSkills) list.push({ talent: e.specialSkills });
      return list;
    },
    columns: [
      codeCol(CODE_HINT_CHILD),
      { key: "degree", title: "Trình độ học vấn / chuyên môn", hint: "VD: Đại học / Cao đẳng / 12/12 / Khác", width: 22, basic: true, get: (r) => r.degree },
      { key: "major", title: "Chuyên ngành", hint: "VD: Kế toán", width: 22, basic: true, get: (r) => r.major },
      { key: "school", title: "Trường", hint: "Tên trường", width: 26, get: (r) => r.school },
      { key: "year", title: "Năm tốt nghiệp", hint: "yyyy", width: 10, num: true, get: (r) => r.graduationYear ?? "" },
      { key: "talent", title: "Năng khiếu", hint: "Không bắt buộc", width: 24, get: (r) => r.talent },
    ],
  },
  {
    key: "salaries",
    name: "5_Muc_Luong",
    label: "Mức lương",
    desc: "Sheet con · Lịch sử mức lương",
    title: "DANH SÁCH MỨC LƯƠNG",
    note: NOTE("Thêm lương cơ bản để tính bảo hiểm và bảng lương."),
    rows: (e) => e.salaries || [],
    columns: [
      codeCol(CODE_HINT_CHILD),
      { key: "type", title: "Loại lương *", hint: "Bắt buộc (VD: Lương cơ bản)", width: 18, basic: true, get: (r) => r.type },
      { key: "old", title: "Mức lương cũ *", hint: "Bắt buộc (VNĐ)", width: 14, num: true, basic: true, get: (r) => r.amountOld ?? "" },
      { key: "new", title: "Mức lương mới *", hint: "Bắt buộc (VNĐ)", width: 14, num: true, basic: true, get: (r) => r.amountNew ?? "" },
      { key: "start", title: "Hiệu lực từ *", hint: "Bắt buộc (dd/mm/yyyy)", width: 13, text: true, basic: true, get: (r) => fmtDate(r.startDate) },
    ],
  },
  {
    key: "allowances",
    name: "6_Phu_Cap",
    label: "Phụ cấp",
    desc: "Sheet con · Các khoản phụ cấp",
    title: "DANH SÁCH PHỤ CẤP",
    note: NOTE(),
    rows: (e) => e.allowances || [],
    columns: [
      codeCol(CODE_HINT_CHILD),
      { key: "type", title: "Nội dung / loại phụ cấp *", hint: "Bắt buộc (VD: Ăn trưa, Xăng xe)", width: 22, basic: true, get: (r) => r.type },
      { key: "amount", title: "Số tiền *", hint: "Bắt buộc (VNĐ)", width: 13, num: true, basic: true, get: (r) => r.amount ?? "" },
      { key: "currency", title: "Loại tiền *", hint: "Bắt buộc (VD: VND)", width: 9, basic: true, get: (r) => r.currency },
      { key: "end", title: "Hiệu lực đến *", hint: "Bắt buộc (dd/mm/yyyy)", width: 13, text: true, basic: true, get: (r) => fmtDate(r.endDate) },
    ],
  },
  {
    key: "dependents",
    name: "7_Nguoi_Phu_Thuoc",
    label: "Người phụ thuộc",
    desc: "Sheet con · Giảm trừ gia cảnh",
    title: "DANH SÁCH NGƯỜI PHỤ THUỘC (GIẢM TRỪ GIA CẢNH)",
    note: NOTE(),
    rows: (e) => e.dependents || [],
    columns: [
      codeCol(CODE_HINT_CHILD),
      { key: "fullName", title: "Họ tên *", hint: "Bắt buộc", width: 24, basic: true, get: (r) => r.fullName },
      { key: "birthDate", title: "Ngày sinh", hint: "dd/mm/yyyy", width: 12, text: true, get: (r) => fmtDate(r.birthDate) },
      { key: "idNumber", title: "Số CCCD / Mã định danh", hint: "12 chữ số (Text)", width: 16, text: true, get: (r) => r.idNumber },
      { key: "relationship", title: "Mối quan hệ", hint: "Con / Bố / Mẹ / Vợ / Chồng", width: 14, basic: true, get: (r) => r.relationship },
      { key: "taxCode", title: "Mã số thuế", hint: "10 chữ số (Text)", width: 14, text: true, get: (r) => r.taxCode },
    ],
  },
  {
    key: "insuranceHistories",
    name: "8_Qua_Trinh_Dong_BH",
    label: "Quá trình đóng BH",
    desc: "Sheet con · Lịch sử mức đóng bảo hiểm",
    title: "QUÁ TRÌNH ĐÓNG BẢO HIỂM",
    note: NOTE("Một nhân viên có thể có nhiều dòng lịch sử mức đóng."),
    rows: (e) => e.insuranceHistories || [],
    columns: [
      codeCol(CODE_HINT_CHILD),
      { key: "amount", title: "Mức đóng *", hint: "Bắt buộc (VNĐ)", width: 14, num: true, basic: true, get: (r) => r.amount ?? "" },
      { key: "start", title: "Thời gian bắt đầu *", hint: "Bắt buộc (mm/yyyy)", width: 13, text: true, basic: true, get: (r) => fmtMonth(r.startMonth) },
      { key: "end", title: "Thời gian kết thúc", hint: "Không bắt buộc (mm/yyyy)", width: 13, text: true, basic: true, get: (r) => fmtMonth(r.endMonth) },
      { key: "reason", title: "Lý do thay đổi", hint: "Không bắt buộc", width: 26, get: (r) => r.reason },
    ],
  },
  {
    key: "contracts",
    name: "9_Lich_Su_Hop_Dong",
    label: "Lịch sử hợp đồng",
    desc: "Sheet con · Mỗi hợp đồng là 1 dòng",
    title: "LỊCH SỬ HỢP ĐỒNG",
    note: NOTE("Mỗi hợp đồng thêm mới sẽ hiển thị thành 1 dòng."),
    rows: (e) => e.contracts || [],
    columns: [
      codeCol(CODE_HINT_CHILD),
      { key: "name", title: "Hợp đồng", hint: "Theo Danh mục Hợp đồng (VD: Chính thức / Thử việc…)", width: 20, basic: true, get: (r) => r.name },
      { key: "termType", title: "Loại", hint: "Xác định thời hạn / Không xác định thời hạn", width: 22, basic: true, get: (r) => TERM_LABEL[r.termType] || r.termType },
      { key: "term", title: "Thời hạn hợp đồng", hint: "dd/mm/yyyy - dd/mm/yyyy", width: 26, text: true, basic: true, get: termText },
    ],
  },
  {
    key: "bankAccounts",
    name: "10_So_tai_khoan",
    label: "Số tài khoản",
    desc: "Sheet con · Tài khoản nhận lương",
    title: "SỐ TÀI KHOẢN",
    note: NOTE("Mỗi số tài khoản là 1 dòng."),
    rows: (e) => e.bankAccounts || [],
    columns: [
      codeCol(CODE_HINT_CHILD),
      { key: "accountNo", title: "Số tài khoản", hint: "Text (tránh mất số 0)", width: 20, text: true, basic: true, get: (r) => r.accountNo },
      { key: "bankName", title: "Ngân hàng", hint: "Tên ngân hàng", width: 22, basic: true, get: (r) => r.bankName },
    ],
  },
];

// Lựa chọn cột: { [sheetKey]: string[] } — mặc định cơ bản / tất cả
export const basicSelection = () =>
  Object.fromEntries(PROFILE_SHEETS.map((s) => [s.key, s.columns.filter((c) => c.basic).map((c) => c.key)]));
export const allSelection = () => Object.fromEntries(PROFILE_SHEETS.map((s) => [s.key, s.columns.map((c) => c.key)]));

// ---------------------------------------------------------------------------
// Ghi workbook
// ---------------------------------------------------------------------------
const BORDER = { top: { style: "thin" }, left: { style: "thin" }, bottom: { style: "thin" }, right: { style: "thin" } };
const FILL = (argb) => ({ type: "pattern", pattern: "solid", fgColor: { argb } });

function writeSheet(wb, sheet, columns, employees) {
  const ws = wb.addWorksheet(sheet.name);
  const n = columns.length;
  ws.columns = columns.map((c) => ({ width: c.width || 14 }));

  // Dòng 1: tiêu đề, dòng 2: lưu ý
  ws.mergeCells(1, 1, 1, Math.max(n, 6));
  ws.getCell(1, 1).value = sheet.title;
  ws.getCell(1, 1).font = { bold: true, size: 14, color: { argb: "FF1F3864" } };
  ws.getRow(1).height = 24;
  ws.mergeCells(2, 1, 2, Math.max(n, 6));
  ws.getCell(2, 1).value = sheet.note;
  ws.getCell(2, 1).font = { italic: true, size: 10, color: { argb: "FF595959" } };
  ws.getCell(2, 1).alignment = { wrapText: true, vertical: "top" };
  ws.getRow(2).height = 30;

  let r = 3;
  // Sheet chính: dòng nhóm
  if (sheet.main) {
    let start = 0;
    for (let i = 1; i <= n; i++) {
      if (i === n || columns[i].group !== columns[start].group) {
        if (i - 1 > start) ws.mergeCells(r, start + 1, r, i);
        const cell = ws.getCell(r, start + 1);
        cell.value = columns[start].group;
        cell.font = { bold: true, color: { argb: "FFFFFFFF" } };
        cell.fill = FILL("FF2F5597");
        cell.alignment = { horizontal: "center", vertical: "middle" };
        cell.border = BORDER;
        start = i;
      }
    }
    r++;
  }

  // Tiêu đề cột
  const header = ws.getRow(r);
  header.values = columns.map((c) => c.title);
  header.height = 34;
  columns.forEach((c, i) => {
    const cell = header.getCell(i + 1);
    cell.font = { bold: true, color: { argb: c.title.includes("*") ? "FFC00000" : "FF000000" } };
    cell.fill = FILL("FFD9E1F2");
    cell.alignment = { horizontal: "center", vertical: "middle", wrapText: true };
    cell.border = BORDER;
  });
  r++;

  // Dòng gợi ý
  const hint = ws.getRow(r);
  hint.values = columns.map((c) => c.hint || "");
  hint.height = 30;
  columns.forEach((_, i) => {
    const cell = hint.getCell(i + 1);
    cell.font = { italic: true, size: 9, color: { argb: "FF7F7F7F" } };
    cell.fill = FILL("FFF2F2F2");
    cell.alignment = { horizontal: "center", vertical: "middle", wrapText: true };
    cell.border = BORDER;
  });
  r++;
  const firstData = r;

  for (const e of employees) {
    for (const row of sheet.rows(e)) {
      const values = columns.map((c) => {
        if (c.key === "code") return e.code || "";
        const v = c.get(row, e);
        return v == null ? "" : v;
      });
      const xr = ws.getRow(r++);
      xr.values = values;
      columns.forEach((c, i) => {
        const cell = xr.getCell(i + 1);
        cell.border = BORDER;
        if (c.text) {
          cell.numFmt = "@";
          if (cell.value !== "" && cell.value != null) cell.value = String(cell.value);
        } else if (c.num && typeof cell.value === "number") {
          cell.numFmt = "#,##0";
        }
      });
    }
  }

  // Ô trống để nhập thêm: cột text giữ định dạng Text (tránh mất số 0 / Excel tự đổi ngày)
  const lastBlank = Math.max(r + 200, firstData + 200);
  columns.forEach((c, i) => {
    if (c.text) for (let k = r; k < lastBlank; k++) ws.getCell(k, i + 1).numFmt = "@";
  });

  ws.views = [{ state: "frozen", ySplit: firstData - 1, xSplit: 1 }];
}

/**
 * Tạo file Excel 10 sheet.
 * @param {object[]} employees  dữ liệu từ POST /employee-profile/export ([] = File mẫu)
 * @param {{ [sheetKey]: string[] }} selection  cột được chọn; bỏ trống = tất cả cột
 * @param {string} fileName
 */
export async function downloadProfileWorkbook(employees = [], selection = null, fileName = "Mau_Import_Export_Ho_So_Nhan_Vien.xlsx") {
  const ExcelJS = (await import("exceljs")).default;
  const wb = new ExcelJS.Workbook();
  let count = 0;
  for (const sheet of PROFILE_SHEETS) {
    const keys = selection ? selection[sheet.key] || [] : sheet.columns.map((c) => c.key);
    // Sheet chỉ có Mã nhân viên (không chọn cột nào khác) → bỏ qua
    if (!keys.some((k) => k !== "code")) continue;
    const cols = sheet.columns.filter((c) => c.key === "code" || keys.includes(c.key));
    writeSheet(wb, sheet, cols, employees);
    count++;
  }
  if (!count) throw new Error("Vui lòng chọn ít nhất 1 cột thông tin để xuất");
  const buffer = await wb.xlsx.writeBuffer();
  saveAs(new Blob([buffer], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" }), fileName);
}

export const downloadProfileTemplate = () => downloadProfileWorkbook([], null, "Mau_Import_Export_Ho_So_Nhan_Vien.xlsx");
