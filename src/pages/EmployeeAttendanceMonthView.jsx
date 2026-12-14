import React from "react";

// Lịch công 1 nhân viên (dùng khi bảng chấm công chỉ có 1 mã NV).
// Mỗi ô: ngày, số công (1 / 0 / × / N / L / ký hiệu nghỉ), giờ vào - ra, mã ca.

const WEEKDAYS = ["Thứ 2", "Thứ 3", "Thứ 4", "Thứ 5", "Thứ 6", "Thứ 7", "Chủ nhật"];
const HOURS_PER_DAY = 8;

function hm(t) {
  if (!t) return "";
  const p = String(t).split(":");
  if (p.length < 2) return String(t);
  return `${Number(p[0])}:${p[1].padStart(2, "0")}`;
}

function pad2(n) {
  return String(n).padStart(2, "0");
}

function fmtNum(n) {
  return Number.isInteger(n) ? String(n) : n.toFixed(1);
}

function firstIn(rec) {
  return rec.checkInShift1 || rec.checkInShift2 || rec.checkIn || "";
}

function lastOut(rec) {
  return rec.checkOutShift2 || rec.checkOutShift1 || rec.checkOut || "";
}

// Phân loại 1 ngày → { kind, label, value }
//   value: số công thực tế được tính cho ngày đó
export function classifyDay(rec, dateObj, today) {
  const weekday = dateObj.getDay();
  const leave = rec.leaveType ? String(rec.leaveType) : "";
  const inT = firstIn(rec);
  const outT = lastOut(rec);
  const hasAny = !!(inT || outT);
  const hasBoth = !!(inT && outT);
  const isFuture = dateObj > today;

  if (leave === "L") return { kind: "holiday", label: "L", value: 0 };
  if (leave && leave !== "TN") {
    // P/1: nghỉ nửa ngày có chấm công → 1 công (theo quy định bảng công)
    const worked = leave.endsWith("/1") ? 1 : 0;
    return { kind: "leave", label: leave, value: worked };
  }
  if (weekday === 0 && !hasAny) return { kind: "off", label: "N", value: 0 };
  if (hasBoth) return { kind: "full", label: "1", value: 1 };
  if (hasAny) return { kind: "missing", label: "0", value: 0 };
  if (isFuture || dateObj.getTime() === today.getTime()) return { kind: "pending", label: "0", value: 0 };
  return { kind: "absent", label: "×", value: 0 };
}

const LABEL_STYLE = {
  full: "text-green-500 border-green-400",
  missing: "text-orange-400 border-orange-300",
  absent: "text-orange-400 border-orange-300",
  pending: "text-gray-400 border-gray-300",
  off: "text-green-600 border-green-400",
  holiday: "text-green-600 border-green-400",
  leave: "text-blue-600 border-blue-400",
};

// sideBySide: luôn đặt bảng tổng hợp bên phải (dùng trong popup), không phụ thuộc breakpoint màn hình
export default function EmployeeAttendanceMonthView({ employee, year, month, area, onDayClick, sideBySide = false }) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const lastDay = new Date(year, month, 0).getDate();
  const startOffset = (new Date(year, month - 1, 1).getDay() + 6) % 7; // 0 = Thứ 2
  const totalCells = Math.ceil((lastDay + startOffset) / 7) * 7;

  let worked = 0;
  let standard = 0;
  let absent = 0;
  let holidays = 0;
  let leaves = 0;
  let lateCount = 0;
  let earlyCount = 0;

  const dayInfos = [];
  for (let day = 1; day <= lastDay; day++) {
    const dateObj = new Date(year, month - 1, day);
    const rec = employee.records[day - 1] || {};
    const info = classifyDay(rec, dateObj, today);
    dayInfos.push({ day, dateObj, rec, info });
    if (dateObj.getDay() !== 0 && info.kind !== "holiday") standard += 1;
    worked += info.value;
    if (info.kind === "absent") absent += 1;
    if (info.kind === "holiday") holidays += 1;
    if (info.kind === "leave") leaves += 1;
    if (rec.late_minutes > 0) lateCount += 1;
    if (rec.early_minutes > 0) earlyCount += 1;
  }

  const stats = [
    ["Công làm việc", fmtNum(worked)],
    ["Giờ làm việc thực tính", fmtNum(worked * HOURS_PER_DAY)],
    ["Số công chuẩn", fmtNum(standard)],
    ["Số công nghỉ không lý do", fmtNum(absent)],
    ["Ngày nghỉ lễ (L)", fmtNum(holidays)],
    ["Ngày nghỉ có ký hiệu", fmtNum(leaves)],
    ["Số lần đi muộn", fmtNum(lateCount)],
    ["Số lần về sớm", fmtNum(earlyCount)],
  ];

  const isFactory = area === "Nhà máy";

  return (
    <div className={"flex gap-4 " + (sideBySide ? "flex-row" : "flex-col xl:flex-row")}>
      <div className="flex-1 min-w-0 bg-white border rounded overflow-x-auto">
        <div className="px-4 py-3 border-b flex items-baseline gap-3">
          <span className="font-semibold text-blue-700 text-base">{employee.employeeName}</span>
          <span className="text-xs text-gray-500">Mã NV: {employee.employeeId}</span>
          <span className="ml-auto text-sm text-gray-600">Tháng {pad2(month)}/{year}</span>
        </div>
        <table className="w-full text-xs table-fixed" style={{ minWidth: 840 }}>
          <thead>
            <tr className="bg-gray-50">
              {WEEKDAYS.map((wd, idx) => (
                <th key={wd} className={"border px-2 py-2 font-semibold " + (idx === 6 ? "text-red-500" : "text-gray-600")}>{wd}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {Array.from({ length: totalCells / 7 }).map((_, row) => (
              <tr key={row}>
                {Array.from({ length: 7 }).map((__, col) => {
                  const idx = row * 7 + col - startOffset;
                  if (idx < 0 || idx >= lastDay) {
                    return <td key={col} className="border bg-gray-100" style={{ height: 120 }} />;
                  }
                  const { day, dateObj, rec, info } = dayInfos[idx];
                  const isToday = dateObj.getTime() === today.getTime();
                  const inT = firstIn(rec);
                  const outT = lastOut(rec);
                  const plannedIn = rec.plannedIn;
                  const plannedOut = rec.plannedOut;
                  let timeText = "";
                  if (inT || outT) timeText = `${hm(inT) || "_:_"} - ${hm(outT) || "_:_"}`;
                  else if (plannedIn || plannedOut) timeText = `${hm(plannedIn)} - ${hm(plannedOut)}`;
                  const showShift = !isFactory && rec.shiftId && info.kind !== "off";
                  const clickable = !!onDayClick;
                  return (
                    <td
                      key={col}
                      className={
                        "border align-top px-3 py-2 " +
                        (isToday ? "bg-blue-100 " : info.kind === "holiday" ? "bg-green-50 " : "bg-white ") +
                        (clickable ? "cursor-pointer hover:bg-blue-50" : "")
                      }
                      style={{ height: 120 }}
                      onClick={clickable ? () => onDayClick(rec, idx) : undefined}
                    >
                      <div className="text-gray-600">{day === 1 ? `${pad2(day)}/${pad2(month)}` : pad2(day)}</div>
                      <div className="flex justify-center mt-2">
                        <span className={"text-lg font-semibold px-3 pb-1 border-b-2 " + LABEL_STYLE[info.kind]}>
                          {info.label}
                        </span>
                      </div>
                      {timeText && info.kind !== "off" && (
                        <div className="text-center text-gray-600 mt-3">
                          <span className={rec.late_minutes > 0 ? "text-red-500 font-semibold" : ""}>{timeText.split(" - ")[0]}</span>
                          {" - "}
                          <span className={rec.early_minutes > 0 ? "text-red-500 font-semibold" : ""}>{timeText.split(" - ")[1]}</span>
                        </div>
                      )}
                      {showShift && <div className="text-center text-gray-500 mt-1">{rec.shiftId}</div>}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className={(sideBySide ? "w-[320px]" : "xl:w-[360px]") + " shrink-0 bg-white border rounded p-4 self-start"}>
        <div className="grid grid-cols-2 gap-3 mb-4">
          <div className="border rounded p-3">
            <div className="text-xs text-gray-500">Công thực tế</div>
            <div className="text-xl font-semibold">
              {fmtNum(worked)}<span className="text-gray-400 text-base">/{fmtNum(standard)}</span>
            </div>
          </div>
          <div className="border rounded p-3">
            <div className="text-xs text-gray-500">Giờ làm thực tế</div>
            <div className="text-xl font-semibold">
              {fmtNum(worked * HOURS_PER_DAY)}<span className="text-gray-400 text-base">/{fmtNum(standard * HOURS_PER_DAY)}</span>
            </div>
          </div>
        </div>
        <div className="divide-y text-sm">
          {stats.map(([label, value]) => (
            <div key={label} className="flex justify-between py-2">
              <span className="text-gray-600">{label}</span>
              <span className="font-medium">{value}</span>
            </div>
          ))}
        </div>
        <div className="mt-4 text-xs text-gray-500 space-y-1">
          <div><b className="text-green-500">1</b>: đủ giờ vào/ra · <b className="text-orange-400">0</b>: thiếu giờ vào/ra · <b className="text-orange-400">×</b>: không có dữ liệu</div>
          <div><b className="text-green-600">N</b>: ngày nghỉ · <b className="text-green-600">L</b>: nghỉ lễ · <b className="text-gray-400">0</b>: chưa đến ngày</div>
        </div>
      </div>
    </div>
  );
}
