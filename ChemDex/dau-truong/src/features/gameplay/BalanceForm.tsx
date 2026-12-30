import { useEffect, useMemo, useState } from "react";
import { ChemText } from "../../components/common/ChemText";

interface BalanceSlot {
  formula: string;
  connector: string;
}

function parseBalanceEquation(raw: string): { prefix: string; slots: BalanceSlot[] } {
  const normalized = String(raw ?? "")
    .trim()
    .replace(/-\(([^)]+)\)->/g, " ->[$1] ")
    .replace(/-\(([^)]+)\)<=>/g, " <=>[$1] ");

  // Ensure every substance has a __ slot even for legacy equations without placeholders.
  let slotted = normalized;
  if (!/_{2,}/.test(slotted)) {
    const arrowMatch = slotted.match(/\s*(?:-->|->|<=>|<->|→|⇌)(?:\s*\[[^\]]*\])?\s*/);
    if (arrowMatch && arrowMatch.index !== undefined) {
      const left = slotted.slice(0, arrowMatch.index);
      const arrow = arrowMatch[0].trim();
      const right = slotted.slice(arrowMatch.index + arrowMatch[0].length);
      const mark = (side: string) =>
        side
          .split(/\s+\+\s+/)
          .map((t) => t.trim())
          .filter(Boolean)
          .map((t) => `__ ${t.replace(/^\d+\s+/, "")}`)
          .join(" + ");
      slotted = `${mark(left)} ${arrow} ${mark(right)}`;
    }
  }

  const parts = slotted.split(/_{2,}/);
  const prefix = (parts[0] || "").trim();
  const connectorRe = /(\s+(?:\+|(?:-->|->|<=>|<->|→|⇌)(?:\s*\[[^\]]*\])?)\s*)$/;
  const slots: BalanceSlot[] = parts.slice(1).map((segment) => {
    const m = segment.match(connectorRe);
    if (m && m.index !== undefined) {
      return {
        formula: segment.slice(0, m.index).trim(),
        connector: m[1].trim(),
      };
    }
    return { formula: segment.trim(), connector: "" };
  });

  return { prefix, slots };
}

export function BalanceForm({
  equation,
  locked,
  submit,
}: {
  equation: string;
  locked: boolean;
  submit: (value: string) => void;
}) {
  const { prefix, slots } = useMemo(() => parseBalanceEquation(equation), [equation]);
  const [fields, setFields] = useState<string[]>(() => slots.map(() => ""));

  useEffect(() => {
    setFields(slots.map(() => ""));
  }, [equation, slots.length]);

  const invalidIndices = fields.map((x) => Boolean(x) && !/^[1-9][0-9]*$/.test(x));
  const hasInvalid = invalidIndices.some(Boolean);
  const valid = slots.length > 0 && !hasInvalid;

  return (
    <form
      className="balance-form"
      onSubmit={(e) => {
        e.preventDefault();
        if (!locked && valid) {
          submit(fields.map((n) => n || "1").join(" "));
        }
      }}
    >
      <div className="equation-track" role="group" aria-label="Phương trình cần cân bằng">
        <div className="equation-line">
          {prefix && (
            <span className="formula-cell">
              <ChemText singleLine text={prefix} />
            </span>
          )}
          {slots.map((slot, i) => (
            <span className="formula-cell" key={i}>
              <input
                type="text"
                inputMode="numeric"
                pattern="[0-9]*"
                autoComplete="off"
                maxLength={7}
                aria-label={`Hệ số ${i + 1} cho ${slot.formula}`}
                placeholder="1"
                value={fields[i] ?? ""}
                disabled={locked}
                aria-invalid={invalidIndices[i]}
                onFocus={(e) =>
                  e.currentTarget.scrollIntoView({
                    block: "nearest",
                    inline: "center",
                    behavior: "smooth",
                  })
                }
                style={{
                  width: `${Math.max(2.35, (fields[i]?.length || 0) * 0.72 + 1.1)}em`,
                }}
                onChange={(e) => {
                  const val = e.target.value.replace(/\s+/g, "");
                  setFields((prev) => prev.map((x, n) => (n === i ? val : x)));
                }}
              />
              {slot.formula && <ChemText singleLine text={slot.formula} />}
              {slot.connector && (
                <span className="equation-connector">
                  <ChemText singleLine text={slot.connector} />
                </span>
              )}
            </span>
          ))}
        </div>
      </div>

      <p
        role={hasInvalid ? "alert" : undefined}
        className={hasInvalid ? "text-rose-700 dark:text-rose-300 font-semibold" : "text-slate-600 dark:text-slate-300"}
      >
        {hasInvalid
          ? "Hệ số phải là số nguyên dương lớn hơn 0 (không nhập 0, số âm hoặc ký tự chữ)."
          : "Nhập hệ số nguyên tối giản. Khi bấm xác nhận, ô để trống được tính là 1."}
      </p>

      <button type="submit" className="arena-confirm" disabled={locked || !valid}>
        {locked ? "Đã ghi nhận đáp án" : "Xác nhận đáp án"}
      </button>
    </form>
  );
}
