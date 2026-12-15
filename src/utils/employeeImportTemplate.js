// File mẫu import hồ sơ nhân sự (tab "File mẫu import") — cột khớp với API POST /employee/import
import { saveAs } from "file-saver";

const BORDER = { top: { style: "thin" }, left: { style: "thin" }, bottom: { style: "thin" }, right: { style: "thin" } };

export const IMPORT_COLUMNS = [
  { title: "STT", width: 6 },
  { title: "Mã NV", width: 10, text: true },
  { title: "Họ và tên", width: 26, required: true },
  { title: "Phòng ban", width: 28, required: true },
  { title: "Vị trí công việc", width: 22, required: true },
  { title: "Trạng thái", width: 14 },
  { title: "Số điện thoại cá nhân", width: 16, text: true },
  { title: "Email công ty", width: 28 },
  { title: "Ngày sinh", width: 13, text: true },
  { title: "Giới tính", width: 10 },
  { title: "Dân tộc", width: 10 },
  { title: "Địa chỉ thường trú", width: 40 },
  { title: "CMND/CCCD", width: 16, text: true },
  { title: "Ngày vào làm", width: 13, text: true },
  { title: "Ngày nghỉ việc", width: 13, text: true },
  { title: "Thâm niên", width: 14 },
  { title: "Trình độ", width: 14 },
];

const EXAMPLE = [
  1, "0001", "Nguyễn Văn A", "Phòng Cung ứng", "Nhân viên", "Chính thức", "09xxxxxxxx", "anv@eurostark.com.vn",
  "01/01/1999", "Nam", "Kinh", "Số 1, đường Mỹ Đình, Nam Từ Liêm, Hà Nội", "03030300xxxx", "01/01/2026", "", "", "Đại học",
];

const styleHeader = (row) => {
  row.height = 32;
  row.eachCell((cell) => {
    cell.font = { bold: true };
    cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFF2F2F2" } };
    cell.alignment = { horizontal: "center", vertical: "middle", wrapText: true };
    cell.border = BORDER;
  });
};

/** @param {{ departments: string[], positions: string[] }} lists danh mục để tra cứu */
export async function downloadEmployeeImportTemplate({ departments = [], positions = [] } = {}) {
  const ExcelJS = (await import("exceljs")).default;
  const wb = new ExcelJS.Workbook();

  // 1. Sheet nhập liệu
  const sh = wb.addWorksheet("File mẫu import");
  sh.columns = IMPORT_COLUMNS.map((c) => ({ width: c.width, style: c.text ? { numFmt: "@" } : {} }));
  const header = sh.getRow(1);
  header.values = IMPORT_COLUMNS.map((c) => c.title);
  styleHeader(header);
  IMPORT_COLUMNS.forEach((c, i) => {
    if (c.required) header.getCell(i + 1).font = { bold: true, color: { argb: "FFDC2626" } };
  });
  for (let r = 2; r <= 201; r++) {
    IMPORT_COLUMNS.forEach((c, i) => {
      if (c.text) sh.getCell(r, i + 1).numFmt = "@";
    });
  }
  sh.views = [{ state: "frozen", ySplit: 1 }];

  // 2. Hướng dẫn + dòng ví dụ (không đặt ví dụ ở sheet nhập liệu để tránh import nhầm)
  const guide = wb.addWorksheet("Hướng dẫn");
  guide.columns = IMPORT_COLUMNS.map((c) => ({ width: c.width }));
  const notes = [
    "HƯỚNG DẪN IMPORT HỒ SƠ NHÂN SỰ",
    "• Nhập dữ liệu ở sheet \"File mẫu import\", mỗi dòng 1 nhân viên. Không đổi tên cột.",
    "• Cột chữ đỏ bắt buộc khi thêm nhân viên mới: Họ và tên, Phòng ban, Vị trí công việc.",
    "• Mã NV = mã chấm công. Nhân viên đã có (trùng Mã NV, hoặc trùng CMND/CCCD khi để trống Mã NV) sẽ được CẬP NHẬT các ô có dữ liệu; ô trống giữ nguyên.",
    "• Phòng ban / Vị trí công việc: nhập đúng tên hoặc mã theo sheet \"Danh mục\".",
    "• Trạng thái: Chính thức / Thử việc / Nghỉ việc (Nghỉ việc cần có Ngày nghỉ việc). Giới tính: Nam / Nữ.",
    "• Ngày: dd/mm/yyyy (VD 25/09/1983). Cột STT, Thâm niên không cần nhập.",
    "• Nếu có dòng lỗi, hệ thống không import dòng nào và hiển thị danh sách lỗi theo số dòng.",
    "",
    "Ví dụ:",
  ];
  notes.forEach((t, i) => {
    const cell = guide.getCell(i + 1, 1);
    cell.value = t;
    if (i === 0) cell.font = { bold: true, size: 14 };
  });
  const exHeader = guide.getRow(notes.length + 1);
  exHeader.values = IMPORT_COLUMNS.map((c) => c.title);
  styleHeader(exHeader);
  const exRow = guide.getRow(notes.length + 2);
  exRow.values = EXAMPLE;
  exRow.eachCell({ includeEmpty: true }, (cell) => {
    cell.border = BORDER;
  });

  // 3. Danh mục tra cứu
  const cat = wb.addWorksheet("Danh mục");
  cat.columns = [{ width: 40 }, { width: 30 }, { width: 14 }, { width: 14 }, { width: 14 }];
  const catHeader = cat.getRow(1);
  catHeader.values = ["Phòng ban", "Vị trí công việc", "Trạng thái", "Giới tính"];
  styleHeader(catHeader);
  const statuses = ["Chính thức", "Thử việc", "Nghỉ việc"];
  const genders = ["Nam", "Nữ"];
  const n = Math.max(departments.length, positions.length, statuses.length);
  for (let i = 0; i < n; i++) {
    cat.getRow(i + 2).values = [departments[i] || "", positions[i] || "", statuses[i] || "", genders[i] || ""];
  }

  const buffer = await wb.xlsx.writeBuffer();
  saveAs(new Blob([buffer], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" }), "FileMauImportNhanSu.xlsx");
}
