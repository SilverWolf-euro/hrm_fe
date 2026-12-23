// Ô nhập ngày hiển thị dd/mm/yyyy (giá trị vẫn là chuỗi ISO "YYYY-MM-DD") và ô nhập tháng mm/yyyy ("YYYY-MM").
// Spec HRM_21.12: mọi ngày trên màn hình hiển thị dạng dd/mm/yyyy.
import React from "react";
import { DatePicker } from "antd";
import dayjs from "dayjs";
import customParseFormat from "dayjs/plugin/customParseFormat";

dayjs.extend(customParseFormat);

const DATE_FORMATS = ["DD/MM/YYYY", "D/M/YYYY", "DDMMYYYY"];
const MONTH_FORMATS = ["MM/YYYY", "M/YYYY", "MMYYYY"];

const toDay = (v, fmt) => {
  if (!v) return null;
  const d = dayjs(String(v).slice(0, fmt.length), fmt, true);
  return d.isValid() ? d : null;
};

export function DateInput({ value, onChange, min, max, disabled, placeholder = "dd/mm/yyyy", invalid, className = "", style, name }) {
  const minD = toDay(min, "YYYY-MM-DD");
  const maxD = toDay(max, "YYYY-MM-DD");
  return (
    <DatePicker
      name={name}
      className={`hrm-date-input ${className}`}
      style={{ width: "100%", ...style }}
      value={toDay(value, "YYYY-MM-DD")}
      format={DATE_FORMATS}
      placeholder={placeholder}
      disabled={disabled}
      status={invalid ? "error" : undefined}
      disabledDate={(d) => (minD && d.isBefore(minD, "day")) || (maxD && d.isAfter(maxD, "day"))}
      onChange={(d) => onChange && onChange(d ? d.format("YYYY-MM-DD") : "")}
    />
  );
}

export function MonthInput({ value, onChange, min, max, disabled, placeholder = "mm/yyyy", invalid, className = "", style, name }) {
  const minD = toDay(min, "YYYY-MM");
  const maxD = toDay(max, "YYYY-MM");
  return (
    <DatePicker
      picker="month"
      name={name}
      className={`hrm-date-input ${className}`}
      style={{ width: "100%", ...style }}
      value={toDay(value, "YYYY-MM")}
      format={MONTH_FORMATS}
      placeholder={placeholder}
      disabled={disabled}
      status={invalid ? "error" : undefined}
      disabledDate={(d) => (minD && d.isBefore(minD, "month")) || (maxD && d.isAfter(maxD, "month"))}
      onChange={(d) => onChange && onChange(d ? d.format("YYYY-MM") : "")}
    />
  );
}

export default DateInput;
