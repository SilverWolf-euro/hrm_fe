// Xuất Excel dùng chung: cột = [{ title, width, center?, value(row, idx) }]
import { saveAs } from "file-saver";

const BORDER = { top: { style: "thin" }, left: { style: "thin" }, bottom: { style: "thin" }, right: { style: "thin" } };

// Giữ số là số trong Excel (API có thể trả về chuỗi "1.5")
export function toCellValue(v) {
  if (v === null || v === undefined) return "";
  if (typeof v === "string" && v.trim() !== "" && !isNaN(Number(v)) && !/^0\d/.test(v.trim())) return Number(v);
  return v;
}

/**
 * @param {object} opts
 * @param {string} opts.fileName  tên file (.xlsx)
 * @param {string} opts.sheetName
 * @param {string} opts.title     dòng tiêu đề
 * @param {string[]} [opts.subtitles] các dòng phụ dưới tiêu đề
 * @param {Array} opts.columns
 * @param {Array} opts.rows
 */
export async function exportTableToExcel({ fileName, sheetName = "Sheet1", title, subtitles = [], columns, rows }) {
  const ExcelJS = (await import("exceljs")).default;
  const wb = new ExcelJS.Workbook();
  const sheet = wb.addWorksheet(sheetName.slice(0, 31));
  sheet.columns = columns.map((c) => ({ width: c.width || 16 }));

  let r = 1;
  if (title) {
    sheet.mergeCells(r, 1, r, columns.length);
    const cell = sheet.getCell(r, 1);
    cell.value = title;
    cell.font = { bold: true, size: 14 };
    cell.alignment = { horizontal: "center" };
    r++;
  }
  subtitles.forEach((s) => {
    sheet.mergeCells(r, 1, r, columns.length);
    const cell = sheet.getCell(r, 1);
    cell.value = s;
    cell.alignment = { horizontal: "center" };
    r++;
  });
  if (title || subtitles.length) r++;

  const headerRowNo = r;
  const header = sheet.getRow(headerRowNo);
  header.values = columns.map((c) => c.title);
  header.height = 32;
  header.eachCell((cell) => {
    cell.font = { bold: true };
    cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFF3F4F6" } };
    cell.alignment = { horizontal: "center", vertical: "middle", wrapText: true };
    cell.border = BORDER;
  });

  rows.forEach((row, idx) => {
    const xr = sheet.addRow(columns.map((c) => toCellValue(c.value(row, idx))));
    xr.eachCell({ includeEmpty: true }, (cell, colNo) => {
      cell.border = BORDER;
      const col = columns[colNo - 1];
      cell.alignment = { vertical: "top", wrapText: !!col?.wrap, horizontal: col?.center ? "center" : undefined };
    });
  });
  sheet.views = [{ state: "frozen", ySplit: headerRowNo }];

  const buffer = await wb.xlsx.writeBuffer();
  saveAs(new Blob([buffer], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" }), fileName);
}
