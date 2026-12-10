import React from "react";

// Mẫu Quyết định chấm dứt hợp đồng lao động (Spec HRM_09.12 — image27)
const COMPANY = "Công ty Cổ phần Đầu tư và Phát triển Nhựa gỗ Châu Âu";
const DEFAULT_DIRECTOR = "Đào Tiến Thịnh";

export function honorific(gender) {
  const g = String(gender || "").trim().toLowerCase();
  if (["nữ", "nu", "f", "female", "2"].includes(g)) return "Bà";
  if (["nam", "m", "male", "1"].includes(g)) return "Ông";
  return "Ông/Bà";
}

const parts = (iso) => {
  const s = String(iso || "").slice(0, 10);
  const [y, m, d] = s.split("-");
  return { d: d || "...", m: m || "...", y: y || "..." };
};
const dmy = (iso) => {
  const p = parts(iso);
  return `${p.d}/${p.m}/${p.y}`;
};

/**
 * props: decisionNo, issueDate, lastWorkingDate, effectiveDate, fullName, gender, positionName, directorName
 */
export default function DecisionPreview({ decisionNo, issueDate, lastWorkingDate, effectiveDate, fullName, gender, positionName, directorName }) {
  const who = `${honorific(gender)} ${fullName || ""}`.trim();
  const issue = parts(issueDate);
  return (
    <div
      className="bg-white mx-auto text-[15px] leading-7"
      style={{ fontFamily: "'Times New Roman', Times, serif", maxWidth: 760, padding: "24px 36px", color: "#111" }}
    >
      <div className="grid grid-cols-2 gap-4 text-center">
        <div>
          <div className="font-bold uppercase leading-6">Công ty cổ phần đầu tư và<br />phát triển nhựa gỗ Châu Âu</div>
          <div className="mx-auto my-1" style={{ width: 120, borderTop: "1px solid #111" }} />
          <div>Số: {decisionNo || "..."}/QĐ-EUPW</div>
        </div>
        <div>
          <div className="font-bold uppercase leading-6">Cộng hoà xã hội chủ nghĩa Việt Nam</div>
          <div className="font-bold">Độc lập - Tự do - Hạnh phúc</div>
          <div>-------o0o-------</div>
          <div className="italic">
            Hà Nội, ngày {issue.d} tháng {issue.m} năm {issue.y}
          </div>
        </div>
      </div>

      <div className="text-center mt-6">
        <div className="font-bold uppercase">Quyết định</div>
        <div className="font-bold italic">Về việc chấm dứt hợp đồng lao động</div>
        <div className="mx-auto my-1" style={{ width: 200, borderTop: "1px solid #111" }} />
      </div>

      <div className="text-center font-bold uppercase mt-3">Giám đốc {COMPANY}</div>
      <div className="italic pl-4">
        <div>- Căn cứ vào Điều lệ hoạt động của {COMPANY};</div>
        <div>- Căn cứ vào chức năng, quyền hạn của Giám đốc {COMPANY};</div>
        <div>- Căn cứ vào nguyện vọng của {who},</div>
      </div>

      <div className="text-center font-bold uppercase text-lg mt-4 mb-2">Quyết định</div>
      <p className="text-justify my-2">
        <b className="underline">Điều 1</b>: Chấm dứt hợp đồng lao động đối với {who}
        {positionName ? ` – ${positionName}` : ""} tại {COMPANY} kể từ ngày {dmy(lastWorkingDate)}.
      </p>
      <p className="text-justify my-2">
        <b className="underline">Điều 2</b>: {who} có trách nhiệm bàn giao toàn bộ công việc cùng tài sản, giấy tờ liên quan, giải
        quyết và thanh toán dứt điểm công nợ (nếu có) trước khi nghỉ việc tại Công ty.
      </p>
      <p className="text-justify my-2">
        <b className="underline">Điều 3</b>: Tiền lương và các chế độ phúc lợi khác của {who} được giải quyết theo chế độ hiện hành
        của Công ty.
      </p>
      <p className="text-justify my-2">
        <b className="underline">Điều 4</b>: Các ông (bà) Trưởng các Bộ phận, Phòng ban và {who} căn cứ phạm vi trách nhiệm thi hành
        Quyết định.
      </p>
      <p className="my-2">Quyết định có hiệu lực kể từ ngày {dmy(effectiveDate)}.</p>

      <div className="grid grid-cols-2 gap-4 mt-6">
        <div className="text-sm">
          <div className="font-bold italic underline">Nơi nhận:</div>
          <div className="italic">- Như điều 4;</div>
          <div className="italic">- Ban giám đốc (để b/c);</div>
          <div className="italic">- Lưu HCNS.</div>
        </div>
        <div className="text-center">
          <div className="font-bold uppercase">Giám đốc</div>
          <div style={{ height: 80 }} />
          <div className="font-bold">{directorName || DEFAULT_DIRECTOR}</div>
        </div>
      </div>
    </div>
  );
}
