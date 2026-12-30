import ToolBack from "../../../../src/ToolBack";
import {lazy as lazyBank, Suspense as BankLoading, useState as useBankState} from "react";
const ChainBank=lazyBank(()=>import("./ChainBank"));
function Bank({choose}:{choose:(s:string)=>void}){
 const [open,setOpen]=useBankState(false);
 return <details className="rounded-2xl border p-4" onToggle={e=>setOpen(e.currentTarget.open)}>
 <summary className="cursor-pointer font-bold">Kho chuỗi phản ứng</summary>
 {open&&<BankLoading fallback={<p>Đang mở kho…</p>}><ChainBank choose={choose}/></BankLoading>}</details>
}
import React, { useState, useEffect, useCallback, FormEvent } from "react";
import { motion } from "motion/react";
import {
  Atom,
  ArrowRight,
  ArrowLeftRight,
  History,
  Sparkles,
  Copy,
  Download,
  Sun,
  Moon,
  RefreshCw,
  AlertTriangle,
  Check,
  GraduationCap,
  FlaskConical,
  ChevronRight,
  Info,
  Shuffle,
  RotateCcw,
} from "lucide-react";

import { ReactionStep, HistoryItem, Theme } from "./types";
import EquationRenderer from "./components/EquationRenderer";
import ResultCard from "./components/ResultCard";
import LoadingState from "./components/LoadingState";
import HistoryDrawer from "./components/HistoryDrawer";
import Toast, { ToastMessage } from "./components/Toast";
import { loadLocalCatalog, requestCatalogChain } from "./localCatalog";

const TAB_1_EXAMPLES = [
  "Fe -> FeCl2 -> Fe(OH)2 -> Fe(OH)3 -> Fe2O3",
  "Na -> NaOH -> NaCl -> AgCl",
  "C -> CO2 -> CaCO3 -> CaO -> CaCl2",
  "Al -> Al2O3 -> AlCl3 -> Al(OH)3 -> NaAlO2",
];

const TAB_2_EXAMPLES = [
  {
    start: "H2O",
    end: "NaOH",
    minSteps: 1,
    label: "Nước sang Natri hiđroxit (1 bước)",
  },
  {
    start: "S",
    end: "H2SO4",
    minSteps: 3,
    label: "Lưu huỳnh sang Axit Sunfuric (3 bước)",
  },
  {
    start: "CH4",
    end: "CH3COOC2H5",
    minSteps: 5,
    label: "Metan sang Etyl axetat (ít nhất 5 bước)",
  },
  {
    start: "Cu",
    end: "Cu(OH)2",
    minSteps: 2,
    label: "Đồng sang Đồng(II) Hiđroxit (2 bước)",
  },
  {
    start: "Fe",
    end: "Fe2O3",
    minSteps: 3,
    label: "Sắt sang Sắt(III) Oxit (3 bước)",
  },
];

const normalizeSubscripts = (value: string): string =>
  String(value ?? "")
    .replace(/[₀-₉]/g, (c) => String("₀₁₂₃₄₅₆₇₈₉".indexOf(c)))
    .replace(/\s+/g, "");

const renderFormulaPretty = (formula: string) =>
  String(formula ?? "")
    .split(/(\d+)/)
    .map((part, idx) =>
      idx % 2 === 1 ? <sub key={idx}>{part}</sub> : <React.Fragment key={idx}>{part}</React.Fragment>,
    );

const readGlobalTheme = (): Theme => {
  const dt = document.documentElement.dataset.theme;
  if (dt === "dark" || dt === "light") return dt;
  try {
    for (const key of ["chemdex:theme", "chem_theme", "chemdex_doc_theme"]) {
      const raw = localStorage.getItem(key);
      if (raw === "dark" || raw === '"dark"') return "dark";
      if (raw === "light" || raw === '"light"') return "light";
    }
  } catch {}
  return document.documentElement.classList.contains("dark") ? "dark" : "light";
};

const cleanFormula = (raw: string): string => {
  let s = String(raw ?? "").trim();

  s = s.replace(/^\d+\s*/, "");

  s = s.replace(/\s*\((r|dd|k|l|g|s|aq|固体|液体|気体|水溶液)\)/gi, "");

  s = s.replace(/\\(downarrow|uparrow|text|ce|solid|gas|aq)/gi, "");
  s = s.replace(/[↓↑\{\}]/g, "");

  const match = s.match(/^[0-9]*\s*([A-Za-z0-9\(\)_\[\]]+)/);

  if (match) {
    return match[1].trim();
  }

  return s.trim();
};

const normalizeFormula = (value: string): string => {
  return String(value ?? "")
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");
};

const getReactionChain = (
  steps: ReactionStep[],
  start: string,
  end: string,
): string[] => {
  if (!steps || steps.length === 0) {
    return [start, end].filter(Boolean);
  }
  if (steps.every(step => step.from && step.to)) {
    return [steps[0].from!, ...steps.map(step => step.to!)];
  }

  const chain: string[] = [start.trim()];

  for (let i = 0; i < steps.length; i++) {
    const step = steps[i];

    if (!step?.equation) {
      continue;
    }

    const parts = step.equation.split(
      /->|→|\\rightarrow|\\xrightarrow|\\xrightleftharpoons|=/,
    );

    if (parts.length < 2) {
      continue;
    }

    const rhs = parts[1].split("+").map(cleanFormula).filter(Boolean);

    if (i < steps.length - 1) {
      const nextStep = steps[i + 1];

      if (!nextStep?.equation) {
        if (rhs.length > 0) {
          chain.push(rhs[0]);
        }
        continue;
      }

      const nextParts = nextStep.equation.split(
        /->|→|\\rightarrow|\\xrightarrow|\\xrightleftharpoons|=/,
      );

      const nextLhs =
        nextParts.length > 0
          ? nextParts[0].split("+").map(cleanFormula).filter(Boolean)
          : [];

      const nextSubstance = rhs.find((product) =>
        nextLhs.some(
          (reactant) =>
            normalizeFormula(product) === normalizeFormula(reactant),
        ),
      );

      if (nextSubstance) {
        chain.push(nextSubstance);
      } else if (rhs.length > 0) {
        chain.push(rhs[0]);
      }
    } else {
      const normalizedEnd = normalizeFormula(end);

      const lastSubstance =
        rhs.find((product) => normalizeFormula(product) === normalizedEnd) ||
        rhs[0];

      if (lastSubstance) {
        chain.push(lastSubstance);
      }
    }
  }

  const finalEnd = end.trim();

  const uniqueChain = chain.filter(
    (value, index, self) => self.indexOf(value) === index,
  );

  if (uniqueChain.length === 0) {
    return [start.trim(), finalEnd];
  }

  const lastElem = uniqueChain[uniqueChain.length - 1];

  if (normalizeFormula(lastElem) !== normalizeFormula(finalEnd)) {
    uniqueChain.push(finalEnd);
  } else {
    uniqueChain[uniqueChain.length - 1] = finalEnd;
  }

  return uniqueChain;
};

export default function App() {
  // =========================================================
  // TAB
  // =========================================================

  const initialParams = React.useMemo(() => new URLSearchParams(window.location.search), []);
  const [activeTab, setActiveTab] = useState<"analyze" | "generate">(
    initialParams.has("start") || initialParams.has("end") ? "generate" : "analyze",
  );

  // =========================================================
  // INPUT STATES
  // =========================================================

  const [chainInput, setChainInput] = useState(() => (initialParams.get("q") ?? "").slice(0, 300));
  const [startInput, setStartInput] = useState(() => (initialParams.get("start") ?? "").slice(0, 100));
  const [endInput, setEndInput] = useState(() => (initialParams.get("end") ?? "").slice(0, 100));
  const [intermediateInput, setIntermediateInput] = useState(() => (initialParams.get("mid") ?? "").slice(0, 100));
  const [showIntermediate, setShowIntermediate] = useState(() => Boolean(initialParams.get("mid")));
  const [minStepsInput, setMinStepsInput] = useState(() =>
    /^[1-6]$/.test(initialParams.get("min") || "") ? Number(initialParams.get("min")) : 1,
  );

  // =========================================================
  // RESULT STATES
  // =========================================================

  const [loading, setLoading] = useState(false);
  const [steps, setSteps] = useState<ReactionStep[]>([]);
  const [apiError, setApiError] = useState<string | null>(null);
  const [shorterSteps, setShorterSteps] = useState<number | null>(null);
  const [hitLimit, setHitLimit] = useState(false);
  const [fieldHints, setFieldHints] = useState<Record<string, string[]>>({});

  // =========================================================
  // UI STATES
  // =========================================================

  const [theme, setTheme] = useState<Theme>(() => readGlobalTheme());
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [jsonCopied, setJsonCopied] = useState(false);

  // =========================================================
  // LOAD THEME + HISTORY
  // =========================================================

  useEffect(() => {
    const syncTheme = () => setTheme(readGlobalTheme());
    syncTheme();
    const observer = new MutationObserver(syncTheme);
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-theme", "class"],
    });
    window.addEventListener("chemdex:theme-change", syncTheme);
    window.addEventListener("storage", syncTheme);

    const savedHistory = localStorage.getItem("chem-history");

    if (savedHistory) {
      try {
        const parsed = JSON.parse(savedHistory);

        if (Array.isArray(parsed)) {
          setHistory(parsed);
        }
      } catch (error) {
        console.error("Failed to parse history:", error);

        localStorage.removeItem("chem-history");
      }
    }
    return () => {
      observer.disconnect();
      window.removeEventListener("chemdex:theme-change", syncTheme);
      window.removeEventListener("storage", syncTheme);
    };
  }, []);

  // =========================================================
  // TOAST (DEDUPLICATED, MAX 2, STABLE ID)
  // =========================================================

  const addToast = useCallback(
    (
      type: "success" | "error" | "info",
      text: string,
      action?: ToastMessage["action"],
    ) => {
      const cleanText = text.trim();
      if (!cleanText) return;
      const now = Date.now();
      setToasts((prev) => {
        const existingIndex = prev.findIndex(
          (t) => t.type === type && t.text === cleanText,
        );
        if (existingIndex !== -1) {
          const next = [...prev];
          next[existingIndex] = { ...next[existingIndex], updatedAt: now, action };
          return next;
        }
        const nextToast: ToastMessage = {
          id: `${type}-${now}-${Math.random().toString(36).slice(2, 6)}`,
          type,
          text: cleanText,
          updatedAt: now,
          action,
        };
        return [...prev, nextToast].slice(-2);
      });
    },
    [],
  );

  const removeToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((toast) => toast.id !== id));
  }, []);

  // =========================================================
  // THEME
  // =========================================================

  const toggleTheme = () => {
    const newTheme: Theme = theme === "light" ? "dark" : "light";
    setTheme(newTheme);
    try {
      localStorage.setItem("chemdex:theme", JSON.stringify(newTheme));
      localStorage.setItem("chem_theme", newTheme);
      localStorage.setItem("chemdex_doc_theme", newTheme);
    } catch {}
    const root = document.documentElement;
    root.dataset.theme = newTheme;
    root.classList.toggle("dark", newTheme === "dark");
    root.classList.toggle("cd-light-mode", newTheme === "light");
    root.classList.toggle("light-mode", newTheme === "light");
    window.dispatchEvent(new CustomEvent("chemdex:theme-change", { detail: { theme: newTheme } }));

    addToast(
      "info",
      `Đã chuyển sang chế độ ${newTheme === "light" ? "sáng" : "tối"}`,
    );
  };

  // =========================================================
  // HISTORY
  // =========================================================

  const saveToHistory = (
    type: "analyze" | "generate",
    input: string,
    resultSteps: ReactionStep[],
    extra?: {
      start?: string;
      end?: string;
      minSteps?: number;
    },
  ) => {
    /*
     * Chỉ lưu dữ liệu JSON thuần.
     *
     * Tuyệt đối không lưu:
     * - Event
     * - DOM element
     * - React state setter
     * - ref
     * - component
     *
     * để tránh:
     * "Converting circular structure to JSON"
     */

    const safeSteps = Array.isArray(resultSteps)
      ? resultSteps.map((step) => ({
          equation: String(step.equation ?? ""),
          latex: String(step.latex ?? ""),
          latexWithCondition: String(step.latexWithCondition ?? ""),
          condition: String(step.condition ?? ""),
          explanation: String(step.explanation ?? ""),
          ...(step.reactionId ? { reactionId: step.reactionId, from: step.from, to: step.to,
            carrier: step.carrier, workup: step.workup, reagents: step.reagents,
            evidence: step.evidence, sourceReferences: step.sourceReferences } : {}),
        }))
      : [];

    const newItem: HistoryItem = {
      id: Math.random().toString(36).substring(2, 9),

      type,

      input: String(input),

      start: extra?.start !== undefined ? String(extra.start) : undefined,

      end: extra?.end !== undefined ? String(extra.end) : undefined,

      minSteps:
        extra?.minSteps !== undefined ? Number(extra.minSteps) : undefined,

      steps: safeSteps,

      timestamp: Date.now(),
    };

    const updatedHistory = [
      newItem,
      ...history.filter((item) => item.input !== input),
    ].slice(0, 10);

    setHistory(updatedHistory);

    try {
      localStorage.setItem("chem-history", JSON.stringify(updatedHistory));
    } catch (error) {
      console.error("Failed to save history:", error);
    }
  };

  const deleteHistoryItem = (id: string) => {
    const updated = history.filter((item) => item.id !== id);

    setHistory(updated);

    localStorage.setItem("chem-history", JSON.stringify(updated));

    addToast("success", "Đã xóa một mục khỏi lịch sử");
  };

  const clearAllHistory = () => {
    setHistory([]);

    localStorage.removeItem("chem-history");

    addToast("success", "Đã xóa toàn bộ lịch sử tra cứu");
  };

  const loadHistoryItem = (item: HistoryItem) => {
    clear();setActiveTab(item.type);
    setSteps(Array.isArray(item.steps) ? item.steps : []);
    setApiError(null);

    if (item.type === "analyze") {
      setChainInput(item.input || "");
    } else {
      setStartInput(item.start || "");
      setEndInput(item.end || "");
      setMinStepsInput(Number(item.minSteps) || 3);
    }

    addToast(
      "success",
      `Đã khôi phục kết quả: ${
        item.type === "analyze" ? "Phân tích" : "Tạo chuỗi"
      }`,
    );
  };

  // =========================================================
  // REQUESTS USE THE SOURCED LOCAL CATALOG
  // =========================================================

  // =========================================================
  // TAB 1 — ANALYZE
  // =========================================================

  const request = React.useRef(0);
  const flight = React.useRef("");
  const [retry, setRetry] = useState(false);
  const [variant, setVariant] = useState(0);
  const [last, setLast] = useState(false);
  const [options, setOptions] = useState<string[]>([]);
  const [invalid, mark] = useState<Record<string, string>>({});
  const clear = () => {
    request.current++;
    flight.current = "";
    setLoading(false);
    setRetry(false);
    setShorterSteps(null);
    setHitLimit(false);
    setFieldHints({});
    setSteps([]);
    setApiError(null);
    mark({});
    setVariant(0);
    setLast(false);
  };
  useEffect(() => {
    const url = new URL(location.href);
    for (const k of ["q", "start", "end", "min", "mid"]) url.searchParams.delete(k);
    if (activeTab === "generate") {
      if (startInput.trim()) url.searchParams.set("start", startInput.trim());
      if (endInput.trim()) url.searchParams.set("end", endInput.trim());
      if (startInput.trim() || endInput.trim()) {
        url.searchParams.set("min", String(minStepsInput));
      }
      if (intermediateInput.trim()) {
        url.searchParams.set("mid", intermediateInput.trim());
      }
    } else if (chainInput.trim()) {
      url.searchParams.set("q", chainInput.trim());
    }
    window.history.replaceState(null, "", url);
  }, [activeTab, chainInput, startInput, endInput, minStepsInput, intermediateInput]);

  useEffect(() => {
    const onPopState = () => {
      const p = new URLSearchParams(window.location.search);
      if (p.has("start") || p.has("end")) {
        setActiveTab("generate");
        setStartInput((p.get("start") ?? "").slice(0, 100));
        setEndInput((p.get("end") ?? "").slice(0, 100));
        setIntermediateInput((p.get("mid") ?? "").slice(0, 100));
        if (/^[1-6]$/.test(p.get("min") || "")) setMinStepsInput(Number(p.get("min")));
      } else {
        setActiveTab("analyze");
        setChainInput((p.get("q") ?? "").slice(0, 300));
      }
    };
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, []);

  function suggest(value: string) {
    const key = normalizeSubscripts(value).toLowerCase();
    void loadLocalCatalog()
      .then((index) => {
        const list = index.catalog.species
          .map((x) => x.formula)
          .filter((x) => (!key ? true : x.toLowerCase().startsWith(key) || (key.length >= 2 && x.toLowerCase().includes(key))))
          .sort((a, b) => {
            const aStarts = a.toLowerCase().startsWith(key) ? 0 : 1;
            const bStarts = b.toLowerCase().startsWith(key) ? 0 : 1;
            return aStarts - bStarts || a.length - b.length || a.localeCompare(b);
          })
          .slice(0, 15);
        setOptions(list);
      })
      .catch(() => {});
  }
  async function run(body: Parameters<typeof requestCatalogChain>[0]) {
    const key = JSON.stringify(body);
    if (flight.current === key) return;
    const ticket = ++request.current;
    flight.current = key;
    setLoading(true);
    setApiError(null);
    setShorterSteps(null);
    setHitLimit(false);
    setFieldHints({});
    mark({});
    setRetry(false);
    if (!body.skip) {
      setSteps([]);
      setVariant(0);
      setLast(false);
    }
    try {
      const index = await loadLocalCatalog();
      if (ticket !== request.current) return;
      const errors: Record<string, string> = {};
      const hints: Record<string, string[]> = {};
      const findNearest = (raw: string | undefined) => {
        const cleaned = normalizeSubscripts(raw || "").toLowerCase();
        if (!cleaned) return [];
        const prefix = cleaned.slice(0, Math.min(2, cleaned.length));
        return index.catalog.species
          .map((x) => x.formula)
          .filter((f) => f.toLowerCase().startsWith(cleaned) || f.toLowerCase().startsWith(prefix))
          .sort((a, b) => a.length - b.length || a.localeCompare(b))
          .slice(0, 4);
      };
      if (body.action === "generate") {
        for (const [name, raw] of [
          ["start", body.start],
          ["end", body.end],
        ] as const) {
          if (index.resolve(raw)) continue;
          const nearest = findNearest(raw);
          if (nearest.length) hints[name] = nearest;
          errors[name] = !raw?.trim()
            ? "Nhập công thức chất."
            : `Chưa có "${raw.trim()}" trong kho phản ứng.` +
              (nearest.length ? " Chọn gợi ý gần nhất bên dưới." : " Kiểm tra ký hiệu nguyên tố (ví dụ: Fe, H₂O, NaOH).");
        }
        if (body.intermediate?.trim() && !index.resolve(body.intermediate)) {
          const nearest = findNearest(body.intermediate);
          if (nearest.length) hints.mid = nearest;
          errors.mid = `Chưa nhận diện chất trung gian "${body.intermediate.trim()}".`;
        }
      } else {
        const parts = String(body.chain ?? "")
          .trim()
          .split(/\s*(?:->|=>|→|⇒|⟶)\s*/)
          .filter(Boolean);
        if (parts.length < 2) {
          errors.chain = "Nhập ít nhất hai chất, nối bằng -> hoặc → (ví dụ: Fe -> FeCl2 -> Fe(OH)2).";
        } else {
          const bad = parts.filter((p) => !index.resolve(p));
          if (bad.length) {
            const nearest = findNearest(bad[0]);
            if (nearest.length) hints.chain = nearest;
            errors.chain = `Công thức chưa có trong kho hoặc cần kiểm tra lại: ${bad.join(", ")}.`;
          }
        }
      }
      if (Object.keys(errors).length) {
        mark(errors);
        setFieldHints(hints);
        return;
      }
      const data = await requestCatalogChain(body);
      if (ticket !== request.current) return;
      if (data.status !== "found") {
        if (body.skip) {
          setLast(true);
          addToast("info", "Đã hiển thị tất cả phương án phù hợp trong kho.");
          return;
        }
        let message = data.error || "Chưa tìm thấy chuỗi phù hợp trong kho dữ liệu hiện tại.";
        if (data.status === "limit") {
          setHitLimit(true);
        }
        if (body.action === "generate" && Number(body.minSteps) > 1 && (data.status === "not-found" || data.status === "limit")) {
          const short = await requestCatalogChain({ ...body, minSteps: 1, skip: 0 });
          if (ticket !== request.current) return;
          if (short.status === "found" && short.steps.length < Number(body.minSteps)) {
            setShorterSteps(short.steps.length);
            message = `Chưa có chuỗi dài tối thiểu ${body.minSteps} bước trong giới hạn tìm kiếm, nhưng kho có chuỗi hợp lệ ${short.steps.length} bước.`;
          }
        }
        setApiError(message);
        return;
      }
      setSteps(data.steps);
      setVariant(body.skip || 0);
      setLast((body.skip || 0) >= 9);
      saveToHistory(
        body.action,
        body.chain || data.substances?.join(" → ") || "",
        data.steps,
        { start: body.start, end: body.end, minSteps: body.minSteps },
      );
    } catch {
      if (ticket === request.current) {
        setApiError("Không tải được kho phản ứng. Kiểm tra kết nối rồi bấm Thử lại.");
        setRetry(true);
      }
    } finally {
      if (ticket === request.current) {
        flight.current = "";
        setLoading(false);
      }
    }
  }
  function handleAnalyzeSubmit(e?: FormEvent, custom?: string) {
    e?.preventDefault();
    return run({ action: "analyze", chain: (custom ?? chainInput).trim() });
  }
  function handleGenerateSubmit(
    e?: FormEvent,
    custom?: { start?: string; end?: string; minSteps?: number; intermediate?: string },
    skip = 0,
  ) {
    e?.preventDefault();
    return run({
      action: "generate",
      start: (custom?.start ?? startInput).trim(),
      end: (custom?.end ?? endInput).trim(),
      minSteps: custom?.minSteps ?? minStepsInput,
      intermediate: (custom?.intermediate ?? intermediateInput).trim(),
      skip,
    });
  }

  // Auto-run when opened via URL params (?q=... or ?start=...&end=...)
  const didAutoRun = React.useRef(false);
  useEffect(() => {
    if (didAutoRun.current) return;
    didAutoRun.current = true;
    const p = new URLSearchParams(window.location.search);
    if ((p.get("start") || "").trim() && (p.get("end") || "").trim()) {
      void handleGenerateSubmit(undefined, {
        start: p.get("start") || "",
        end: p.get("end") || "",
        minSteps: /^[1-6]$/.test(p.get("min") || "") ? Number(p.get("min")) : 1,
        intermediate: p.get("mid") || "",
      });
    } else if ((p.get("q") || "").trim()) {
      void handleAnalyzeSubmit(undefined, p.get("q") || "");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSelectExampleTab1 = (example: string) => {
    setChainInput(example);

    handleAnalyzeSubmit(undefined, example);
  };

  const handleSelectExampleTab2 = (ex: (typeof TAB_2_EXAMPLES)[0]) => {
    setStartInput(ex.start);
    setEndInput(ex.end);
    setMinStepsInput(ex.minSteps);

    handleGenerateSubmit(undefined, ex);
  };

  // =========================================================
  // COPY JSON
  // =========================================================

  const copyFullJson = async () => {
    if (steps.length === 0) {
      return;
    }

    try {
      const safeSteps = steps.map((step) => ({
        equation: String(step.equation ?? ""),
        latex: String(step.latex ?? ""),
        latexWithCondition: String(step.latexWithCondition ?? ""),
        condition: String(step.condition ?? ""),
        explanation: String(step.explanation ?? ""),
      }));

      const fullJsonString = JSON.stringify({ steps: safeSteps }, null, 2);

      await navigator.clipboard.writeText(fullJsonString);

      setJsonCopied(true);

      addToast(
        "success",
        "Đã sao chép toàn bộ dữ liệu phản ứng dưới dạng JSON!",
      );

      setTimeout(() => setJsonCopied(false), 2000);
    } catch (error) {
      console.error("Copy JSON error:", error);

      addToast("error", "Không thể sao chép dữ liệu.");
    }
  };

  // =========================================================
  // EXPORT JSON
  // =========================================================

  const exportJsonFile = () => {
    if (steps.length === 0) {
      return;
    }

    try {
      const safeSteps = steps.map((step) => ({
        equation: String(step.equation ?? ""),
        latex: String(step.latex ?? ""),
        latexWithCondition: String(step.latexWithCondition ?? ""),
        condition: String(step.condition ?? ""),
        explanation: String(step.explanation ?? ""),
      }));

      const fullJsonString = JSON.stringify({ steps: safeSteps }, null, 2);

      const blob = new Blob([fullJsonString], {
        type: "application/json",
      });

      const url = URL.createObjectURL(blob);

      const link = document.createElement("a");

      link.href = url;

      link.download = `chuoi_phan_ung_${
        activeTab === "analyze" ? "phan_tich" : "tu_tao"
      }_${Date.now()}.json`;

      document.body.appendChild(link);

      link.click();

      document.body.removeChild(link);

      URL.revokeObjectURL(url);

      addToast("success", "Đã tải xuống file JSON thành công!");
    } catch (error) {
      console.error("Export JSON error:", error);

      addToast("error", "Không thể xuất file JSON.");
    }
  };

  // =========================================================
  // RENDER
  // =========================================================

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-100 font-sans transition-colors duration-200 flex flex-col justify-between">
      <div>
        {/* ===================================================
            HEADER
        =================================================== */}

        <header className="border-b border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 sticky top-0 z-30 transition-colors shadow-xs">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <ToolBack/>

              <div className="w-10 h-10 rounded-xl bg-indigo-600/10 dark:bg-indigo-400/10 flex items-center justify-center text-indigo-600 dark:text-indigo-400 border border-indigo-100 dark:border-indigo-900/60 shadow-inner">
                <FlaskConical className="w-5.5 h-5.5" />
              </div>

              <div>
                <h1 className="text-lg font-extrabold tracking-tight text-slate-900 dark:text-white flex items-center gap-1.5">
                  Chuỗi phản ứng
                </h1>
                <p className="text-[10px] text-slate-500 dark:text-slate-400">Kho phản ứng có nguồn · tìm chuỗi cục bộ</p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={() => setHistoryOpen(true)}
                className="flex items-center gap-2 px-3.5 py-1.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 hover:bg-slate-100 dark:bg-slate-900 dark:hover:bg-slate-800 text-xs font-bold text-slate-600 dark:text-slate-300 transition-colors relative cursor-pointer"
                title="Lịch sử tra cứu"
              >
                <History className="w-4 h-4" />

                {history.length > 0 && (
                  <span className="w-4 h-4 bg-indigo-600 text-white rounded-full text-[9px] font-bold flex items-center justify-center">
                    {history.length}
                  </span>
                )}
              </button>

              <button
                onClick={toggleTheme}
                className="p-2 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 transition-colors cursor-pointer"
                title="Chuyển đổi giao diện"
              >
                {theme === "light" ? (
                  <Moon className="w-4 h-4" />
                ) : (
                  <Sun className="w-4 h-4" />
                )}
              </button>
            </div>
          </div>
        </header>

        {/* ===================================================
            MAIN
        =================================================== */}

        <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-8 grid grid-cols-1 lg:grid-cols-12 gap-8 pb-12">
          {/* =================================================
              LEFT PANEL
          ================================================= */}

          <section className="lg:col-span-5 space-y-6">
            <div className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/60 dark:border-slate-850 shadow-sm space-y-6 transition-colors">
              {/* TAB SELECTOR */}

              <div className="flex p-1 bg-slate-100 dark:bg-slate-950 rounded-2xl border border-slate-150 dark:border-slate-850">
                <button
                  onClick={() => {
                    clear();setActiveTab("analyze");
                    setApiError(null);
                    setSteps([]);
                  }}
                  className={`flex-1 py-3 text-sm font-bold rounded-xl transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                    activeTab === "analyze"
                      ? "bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-sm"
                      : "text-slate-500 dark:text-slate-450 hover:text-slate-800 dark:hover:text-slate-200"
                  }`}
                >
                  <FlaskConical className="w-4 h-4" />
                  Phân tích chuỗi
                </button>

                <button
                  onClick={() => {
                    clear();setActiveTab("generate");
                    setApiError(null);
                    setSteps([]);
                  }}
                  className={`flex-1 py-3 text-sm font-bold rounded-xl transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                    activeTab === "generate"
                      ? "bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-sm"
                      : "text-slate-500 dark:text-slate-450 hover:text-slate-800 dark:hover:text-slate-200"
                  }`}
                >
                  <Sparkles className="w-4 h-4" />
                  Tạo chuỗi mới
                </button>
              </div>

              {/* DESCRIPTION */}

              <div className="p-4 rounded-2xl bg-indigo-50/50 dark:bg-indigo-950/20 border border-indigo-100/50 dark:border-indigo-950 text-xs text-indigo-950 dark:text-indigo-300 flex items-start gap-2.5">
                <Info className="w-4 h-4 text-indigo-600 dark:text-indigo-400 shrink-0 mt-0.5" />

                <div className="space-y-1 font-medium">
                  <p>
                    {activeTab === "analyze"
                      ? "Nhập các chất hóa học nối nhau bằng dấu mũi tên. Hệ thống sẽ tự động phân tích chi tiết từng giai đoạn chuyển hóa với đầy đủ điều kiện lý thuyết."
                      : "Nhập chất đầu, chất cuối và số phản ứng tối thiểu. Hệ thống tìm chuỗi có trong kho với điều kiện của từng bước."}
                  </p>

                  <p className="text-slate-450 text-[10px]">
                    Nguồn đối chiếu theo họ phản ứng; cần xét điều kiện và việc tách mẫu giữa các bước.
                  </p>
                </div>
              </div>

              {/* =================================================
                  ANALYZE FORM
              ================================================= */}

              {activeTab === "analyze" && (
                <form onSubmit={handleAnalyzeSubmit} className="space-y-4">
                  <div className="space-y-1.5">
                    <label
                      htmlFor="chain"
                      className="text-xs font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500"
                    >
                      Chuỗi phản ứng cần phân tích
                    </label>

                    <textarea
                      id="chain"
                      value={chainInput}
                      onChange={(e) => {clear();setChainInput(e.target.value);}}
                      placeholder="Ví dụ: Fe -> FeCl2 -> Fe(OH)2 -> FeO hoặc H₂O -> NaOH"
                      rows={3}
                      className="w-full px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-950 focus:bg-white dark:focus:bg-slate-900 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 text-lg font-medium transition-all duration-200 resize-none outline-none text-slate-900 dark:text-white"
                    />
                    {invalid.chain && (
                      <div role="alert" className="text-xs font-semibold text-rose-700 dark:text-rose-300 space-y-1.5">
                        <p>{invalid.chain}</p>
                        {!!fieldHints.chain?.length && (
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="text-slate-600 dark:text-slate-400">Gợi ý gần nhất:</span>
                            {fieldHints.chain.map((f) => (
                              <span key={f} className="px-2 py-0.5 rounded-md bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-200 font-mono">
                                {f}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>
                    )}
                  </div>

                  <div className="flex gap-2.5">
                    <button
                      type="submit"
                      disabled={loading || !chainInput.trim()}
                      className="flex-1 py-3.5 px-4 rounded-xl font-bold text-white bg-indigo-600 hover:bg-indigo-700 dark:bg-indigo-500 dark:hover:bg-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed transition-all shadow-lg shadow-indigo-100 dark:shadow-none flex items-center justify-center gap-2 cursor-pointer text-sm"
                    >
                      {loading ? (
                        <>
                          <RefreshCw className="w-4 h-4 animate-spin" />
                          <span>Đang giải mã...</span>
                        </>
                      ) : (
                        <>
                          <FlaskConical className="w-4 h-4" />
                          <span>Phân tích ngay</span>
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        clear();setChainInput("");
                        setSteps([]);
                        setApiError(null);
                      }}
                      className="px-4 py-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 font-bold hover:bg-slate-50 dark:hover:bg-slate-800 transition-all text-slate-500 dark:text-slate-400 cursor-pointer text-sm"
                    >
                      Xóa
                    </button>
                  </div>
                </form>
              )}

              {/* =================================================
                  GENERATE FORM
              ================================================= */}

              {activeTab === "generate" && (
                <form onSubmit={handleGenerateSubmit} className="space-y-4">
                  <datalist id="chemical-options">{options.map(x=><option key={x} value={x}/>)}</datalist>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <button
                      type="button"
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-200 border border-indigo-200/70 dark:border-indigo-800 hover:bg-indigo-100 dark:hover:bg-indigo-900/60 transition-colors cursor-pointer"
                      onClick={() => {
                        clear();
                        setStartInput(endInput);
                        setEndInput(startInput);
                      }}
                    >
                      <ArrowLeftRight className="w-3.5 h-3.5" />
                      Đảo chất đầu ↔ chất cuối
                    </button>
                    <button
                      type="button"
                      className="text-xs font-semibold text-slate-600 dark:text-slate-300 hover:text-indigo-600 dark:hover:text-indigo-300 underline cursor-pointer"
                      onClick={() => setShowIntermediate((v) => !v)}
                    >
                      {showIntermediate ? "Ẩn chất trung gian" : "+ Thêm chất trung gian"}
                    </button>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <label
                        htmlFor="start"
                        className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400"
                      >
                        Chất đầu
                      </label>

                      <input
                        id="start"
                        type="text"
                        list="chemical-options"
                        value={startInput}
                        onChange={(e) => {clear();setStartInput(e.target.value);suggest(e.target.value);}}
                        placeholder="Ví dụ: H₂O hoặc Fe"
                        className="w-full px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-950 focus:bg-white dark:focus:bg-slate-900 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 text-sm font-semibold text-slate-900 dark:text-white transition-all outline-none"
                      />
                      {invalid.start && (
                        <div role="alert" className="text-xs font-semibold text-rose-700 dark:text-rose-300 space-y-1">
                          <p>{invalid.start}</p>
                          {!!fieldHints.start?.length && (
                            <div className="flex flex-wrap gap-1">
                              {fieldHints.start.map((f) => (
                                <button
                                  key={f}
                                  type="button"
                                  onClick={() => { clear(); setStartInput(f); }}
                                  className="px-2 py-0.5 rounded-md bg-indigo-50 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-200 border border-indigo-200 dark:border-indigo-800 font-mono cursor-pointer"
                                >
                                  {f}
                                </button>
                              ))}
                            </div>
                          )}
                        </div>
                      )}
                    </div>

                    <div className="space-y-1.5">
                      <label
                        htmlFor="end"
                        className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400"
                      >
                        Chất cuối
                      </label>

                      <input
                        id="end"
                        type="text"
                        list="chemical-options"
                        value={endInput}
                        onChange={(e) => {clear();setEndInput(e.target.value);suggest(e.target.value);}}
                        placeholder="Ví dụ: NaOH hoặc Fe₂O₃"
                        className="w-full px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-950 focus:bg-white dark:focus:bg-slate-900 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 text-sm font-semibold text-slate-900 dark:text-white transition-all outline-none"
                      />
                      {invalid.end && (
                        <div role="alert" className="text-xs font-semibold text-rose-700 dark:text-rose-300 space-y-1">
                          <p>{invalid.end}</p>
                          {!!fieldHints.end?.length && (
                            <div className="flex flex-wrap gap-1">
                              {fieldHints.end.map((f) => (
                                <button
                                  key={f}
                                  type="button"
                                  onClick={() => { clear(); setEndInput(f); }}
                                  className="px-2 py-0.5 rounded-md bg-indigo-50 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-200 border border-indigo-200 dark:border-indigo-800 font-mono cursor-pointer"
                                >
                                  {f}
                                </button>
                              ))}
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  </div>

                  {showIntermediate && (
                    <div className="space-y-1.5">
                      <label
                        htmlFor="intermediate"
                        className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400"
                      >
                        Chất trung gian (tùy chọn)
                      </label>
                      <input
                        id="intermediate"
                        type="text"
                        list="chemical-options"
                        value={intermediateInput}
                        onChange={(e) => {clear();setIntermediateInput(e.target.value);suggest(e.target.value);}}
                        placeholder="Ví dụ: FeCl3 hoặc SO2"
                        className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-950 focus:bg-white dark:focus:bg-slate-900 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 text-sm font-semibold text-slate-900 dark:text-white transition-all outline-none"
                      />
                      {invalid.mid && (
                        <div role="alert" className="text-xs font-semibold text-rose-700 dark:text-rose-300 space-y-1">
                          <p>{invalid.mid}</p>
                          {!!fieldHints.mid?.length && (
                            <div className="flex flex-wrap gap-1">
                              {fieldHints.mid.map((f) => (
                                <button
                                  key={f}
                                  type="button"
                                  onClick={() => { clear(); setIntermediateInput(f); }}
                                  className="px-2 py-0.5 rounded-md bg-indigo-50 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-200 border border-indigo-200 dark:border-indigo-800 font-mono cursor-pointer"
                                >
                                  {f}
                                </button>
                              ))}
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  )}

                  <div className="space-y-1.5">
                    <div className="flex justify-between items-center">
                      <label
                        htmlFor="minSteps"
                        className="text-xs font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500"
                      >
                        Số phản ứng tối thiểu
                      </label>

                      <span className="text-xs font-bold text-indigo-600 dark:text-indigo-400">
                        {minStepsInput} bước
                      </span>
                    </div>

                    <div className="px-1">
                      <input
                        id="minSteps"
                        type="range"
                        min="1"
                        max="6"
                        value={minStepsInput}
                        onChange={(e) =>
                          (clear(),setMinStepsInput(parseInt(e.target.value, 10)))
                        }
                        className="w-full h-2 bg-slate-100 dark:bg-slate-800 rounded-lg appearance-none cursor-pointer accent-indigo-600 outline-none"
                      />
                    </div>

                    <div className="relative w-full h-6 mt-1">
                      {[1, 2, 3, 4, 5, 6].map((num) => {
                        const leftPct = ((num - 1) / 5) * 100;

                        return (
                          <span
                            key={num}
                            style={{
                              left: `${leftPct}%`,
                              transform: "translateX(-50%)",
                            }}
                            className={`absolute text-[10px] font-bold transition-all duration-200 whitespace-nowrap cursor-pointer ${
                              minStepsInput === num
                                ? "text-indigo-600 dark:text-indigo-400 scale-105 font-extrabold"
                                : "text-slate-400 dark:text-slate-500"
                            }`}
                            onClick={() => {clear();setMinStepsInput(num)}}
                          >
                            {num === 1
                              ? "1 bước"
                              : num === 3
                                ? "3 bước"
                                : num === 6
                                  ? "6 bước"
                                  : num}
                          </span>
                        );
                      })}
                    </div>
                  </div>

                  <div className="flex gap-2.5">
                    <button
                      type="submit"
                      disabled={
                        loading || !startInput.trim() || !endInput.trim()
                      }
                      className="flex-1 py-3.5 px-4 rounded-xl font-bold text-white bg-indigo-600 hover:bg-indigo-700 dark:bg-indigo-500 dark:hover:bg-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed transition-all shadow-lg shadow-indigo-100 dark:shadow-none flex items-center justify-center gap-2 cursor-pointer text-sm"
                    >
                      {loading ? (
                        <>
                          <RefreshCw className="w-4 h-4 animate-spin" />

                          <span>Đang cấu trúc...</span>
                        </>
                      ) : (
                        <>
                          <Sparkles className="w-4 h-4" />

                          <span>Tự động tạo chuỗi</span>
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        clear();setStartInput("");
                        setEndInput("");
                        setSteps([]);
                        setApiError(null);
                      }}
                      className="px-4 py-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 font-bold hover:bg-slate-50 dark:hover:bg-slate-800 transition-all text-slate-500 dark:text-slate-400 cursor-pointer text-sm"
                    >
                      Xóa
                    </button>
                  </div>
                </form>
              )}
            </div>

            <Bank choose={(s:string)=>{setActiveTab("analyze");handleSelectExampleTab1(s)}}/>
            {/* =================================================
                EXAMPLES
            ================================================= */}

            <div className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/60 dark:border-slate-850 shadow-sm space-y-4 transition-colors">
              <div className="flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-widest text-slate-400 dark:text-slate-500">
                <GraduationCap className="w-4 h-4 text-indigo-500" />

                <span>Gợi ý mẫu thực hành</span>
              </div>

              {activeTab === "analyze" ? (
                <div className="space-y-2">
                  {TAB_1_EXAMPLES.map((example) => (
                    <button
                      key={example}
                      onClick={() => handleSelectExampleTab1(example)}
                      disabled={loading}
                      className="w-full p-2.5 rounded-xl border border-slate-100 hover:border-indigo-150 dark:border-slate-850 dark:hover:border-indigo-900 bg-slate-50/50 dark:bg-slate-950/20 text-left font-mono text-xs hover:bg-indigo-50/30 dark:hover:bg-indigo-950/20 text-slate-700 dark:text-slate-300 transition-all flex items-center justify-between group cursor-pointer"
                    >
                      <span className="truncate">{example}</span>

                      <ChevronRight className="w-3.5 h-3.5 text-slate-400 group-hover:text-indigo-500 group-hover:translate-x-0.5 transition-all shrink-0" />
                    </button>
                  ))}
                </div>
              ) : (
                <div className="space-y-2">
                  {TAB_2_EXAMPLES.map((ex, idx) => (
                    <button
                      key={idx}
                      onClick={() => handleSelectExampleTab2(ex)}
                      disabled={loading}
                      className="w-full p-2.5 rounded-xl border border-slate-100 hover:border-indigo-150 dark:border-slate-850 dark:hover:border-indigo-900 bg-slate-50/50 dark:bg-slate-950/20 text-left text-xs font-semibold hover:bg-indigo-50/30 dark:hover:bg-indigo-950/20 text-slate-700 dark:text-slate-300 transition-all flex items-center justify-between group cursor-pointer"
                    >
                      <div className="flex items-center gap-1.5 truncate">
                        <span className="text-emerald-600 dark:text-emerald-400 font-bold font-mono">
                          {ex.start}
                        </span>

                        <ArrowRight className="w-3 h-3 text-slate-400" />

                        <span className="text-indigo-600 dark:text-indigo-400 font-bold font-mono">
                          {ex.end}
                        </span>

                        <span className="text-[10px] text-slate-400 dark:text-slate-500 font-normal">
                          ({ex.minSteps} bước)
                        </span>
                      </div>

                      <ChevronRight className="w-3.5 h-3.5 text-slate-400 group-hover:text-indigo-500 group-hover:translate-x-0.5 transition-all shrink-0" />
                    </button>
                  ))}
                </div>
              )}
            </div>
          </section>

          {/* =================================================
              RIGHT OUTPUT
          ================================================= */}

          <section className="lg:col-span-7 flex flex-col h-full min-h-[450px]">
            <div className="flex-1 p-6 sm:p-8 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/60 dark:border-slate-850 shadow-sm flex flex-col transition-colors">
              <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800/80 pb-4 mb-6">
                <div>
                  <h3 className="text-sm font-bold uppercase tracking-wider text-slate-500 dark:text-slate-450">
                    Kết quả phân tích
                  </h3>
                </div>

                {steps.length > 0 && (
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={copyFullJson}
                      className="p-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 hover:text-indigo-600 transition-colors"
                      title="Sao chép JSON"
                    >
                      {jsonCopied ? (
                        <Check className="w-4 h-4" />
                      ) : (
                        <Copy className="w-4 h-4" />
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={exportJsonFile}
                      className="p-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 hover:text-indigo-600 transition-colors"
                      title="Tải JSON"
                    >
                      <Download className="w-4 h-4" />
                    </button>
                  </div>
                )}
              </div>

              <div className="flex-1 flex flex-col justify-center">
                {loading ? (
                  <LoadingState />
                ) : apiError ? (
                  <motion.div
                    initial={{
                      opacity: 0,
                      scale: 0.98,
                    }}
                    animate={{
                      opacity: 1,
                      scale: 1,
                    }}
                    className="p-6 rounded-2xl bg-rose-50/50 dark:bg-rose-950/20 border border-rose-200/70 dark:border-rose-950 max-w-lg mx-auto text-center space-y-4"
                  >
                    <div className="w-12 h-12 rounded-full bg-rose-100 dark:bg-rose-900/60 flex items-center justify-center text-rose-600 dark:text-rose-400 mx-auto">
                      <AlertTriangle className="w-6 h-6" />
                    </div>

                    <div className="space-y-1.5">
                      <h4 className="font-extrabold text-rose-900 dark:text-rose-300 text-sm md:text-base">
                        Không thể hoàn thành chuỗi phản ứng
                      </h4>

                      <p className="text-xs md:text-sm text-rose-700/95 dark:text-rose-450 leading-relaxed font-medium">
                        {apiError}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                      {retry && (
                        <button
                          type="button"
                          onClick={() => (activeTab === "generate" ? handleGenerateSubmit() : handleAnalyzeSubmit())}
                          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold cursor-pointer transition-colors"
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                          Thử lại
                        </button>
                      )}
                      {shorterSteps !== null && activeTab === "generate" && (
                        <button
                          type="button"
                          onClick={() => {
                            setMinStepsInput(shorterSteps);
                            void handleGenerateSubmit(undefined, { minSteps: shorterSteps }, 0);
                          }}
                          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold cursor-pointer transition-colors"
                        >
                          <Sparkles className="w-3.5 h-3.5" />
                          Tìm lại với {shorterSteps} bước
                        </button>
                      )}
                      {hitLimit && activeTab === "generate" && (
                        <button
                          type="button"
                          onClick={() => {
                            setShowIntermediate(true);
                            setTimeout(() => document.getElementById("intermediate")?.focus(), 50);
                          }}
                          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold cursor-pointer transition-colors"
                        >
                          Thêm chất trung gian
                        </button>
                      )}
                    </div>
                  </motion.div>
                ) : steps.length > 0 ? (
                  <div className="space-y-6">
                    <div className="p-4 rounded-2xl bg-emerald-50/40 dark:bg-emerald-950/20 border border-emerald-200/70 dark:border-emerald-800/50 flex flex-wrap items-center justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <span className="flex items-center justify-center w-8 h-8 rounded-full bg-emerald-100 dark:bg-emerald-900/60 text-emerald-700 dark:text-emerald-300 shrink-0">
                          <Check className="w-4.5 h-4.5" />
                        </span>

                        <div>
                          <p className="text-xs font-extrabold text-slate-800 dark:text-slate-100">
                            Tìm thấy {steps.length} phản ứng hóa học liên tiếp
                            {variant > 0 ? ` (Phương án #${variant + 1})` : ""}!
                          </p>

                          <p className="text-[11px] text-slate-600 dark:text-slate-400">
                            Tất cả phương trình đã được đối chiếu bảo toàn nguyên tố và điện tích trong kho.
                          </p>
                        </div>
                      </div>

                      {activeTab === "generate" && (
                        <div className="flex items-center gap-2">
                          {variant > 0 && (
                            <button
                              type="button"
                              disabled={loading}
                              onClick={() => void handleGenerateSubmit(undefined, undefined, 0)}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors cursor-pointer"
                            >
                              <RotateCcw className="w-3.5 h-3.5" />
                              Phương án #1
                            </button>
                          )}
                          <button
                            type="button"
                            disabled={loading || last}
                            onClick={() => void handleGenerateSubmit(undefined, undefined, variant + 1)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white text-xs font-bold transition-colors cursor-pointer"
                          >
                            <Shuffle className="w-3.5 h-3.5" />
                            {last ? "Hết phương án" : "Xem phương án khác"}
                          </button>
                        </div>
                      )}
                    </div>

                    <div className="space-y-5">
                      {steps.map((step, index) => (
                        <ResultCard
                          key={index}
                          step={step}
                          index={index}
                          totalSteps={steps.length}
                        />
                      ))}
                    </div>

                    {steps.length > 0 && (
                      <motion.div
                        initial={{
                          opacity: 0,
                          y: 15,
                        }}
                        animate={{
                          opacity: 1,
                          y: 0,
                        }}
                        transition={{
                          duration: 0.35,
                          ease: "easeOut",
                        }}
                        className="mt-8 p-5 rounded-2xl bg-indigo-50/50 dark:bg-indigo-950/25 border border-indigo-200/60 dark:border-indigo-900/50 space-y-3"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="text-xs font-extrabold uppercase tracking-widest text-indigo-700 dark:text-indigo-300">
                            Chuỗi chuyển hóa &amp; chất trung gian
                          </div>
                          {getReactionChain(steps, startInput, endInput).length > 2 && (
                            <span className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                              {getReactionChain(steps, startInput, endInput).length - 2} chất trung gian
                            </span>
                          )}
                        </div>

                        <div className="flex flex-wrap items-center gap-y-3 gap-x-2 text-sm font-bold font-mono text-slate-800 dark:text-white bg-white dark:bg-slate-900 p-4 rounded-xl border border-indigo-100 dark:border-indigo-950 shadow-inner">
                          {getReactionChain(steps, startInput, endInput).map(
                            (substance, idx, arr) => (
                              <React.Fragment key={`${substance}-${idx}`}>
                                <span
                                  className={`px-3 py-1 rounded-lg border font-extrabold shadow-2xs ${
                                    idx === 0 || idx === arr.length - 1
                                      ? "bg-indigo-100/80 dark:bg-indigo-900/60 text-indigo-800 dark:text-indigo-200 border-indigo-300/70 dark:border-indigo-700"
                                      : "bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-100 border-slate-200 dark:border-slate-700"
                                  }`}
                                >
                                  {renderFormulaPretty(substance)}
                                </span>

                                {idx < arr.length - 1 && (
                                  <ArrowRight className="w-4 h-4 text-indigo-500 shrink-0 mx-1" />
                                )}
                              </React.Fragment>
                            ),
                          )}
                        </div>
                      </motion.div>
                    )}
                  </div>
                ) : (
                  <div className="flex flex-col items-center justify-center py-16 text-center max-w-sm mx-auto space-y-4 text-slate-400 dark:text-slate-500">
                    <div className="w-16 h-16 rounded-3xl bg-slate-50 dark:bg-slate-950/80 flex items-center justify-center text-slate-350 dark:text-slate-700 border border-slate-100 dark:border-slate-850 shadow-inner">
                      <Atom className="w-8 h-8 animate-pulse text-indigo-500/80" />
                    </div>

                    <div className="space-y-1.5">
                      <h4 className="text-slate-800 dark:text-slate-200 font-bold text-sm md:text-base">
                        Sẵn sàng phân tích và tạo chuỗi
                      </h4>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </section>
        </main>
      </div>

      {/* =====================================================
          FOOTER
      ===================================================== */}

      <footer className="px-8 py-4 bg-white dark:bg-slate-900 border-t border-slate-200/80 dark:border-slate-800 flex justify-between items-center text-xs text-slate-500 transition-colors mt-auto"></footer>

      {/* =====================================================
          HISTORY DRAWER
      ===================================================== */}

      <HistoryDrawer
        isOpen={historyOpen}
        onClose={() => setHistoryOpen(false)}
        history={history}
        onSelect={loadHistoryItem}
        onDelete={deleteHistoryItem}
        onClearAll={clearAllHistory}
      />

      {/* =====================================================
          TOAST
      ===================================================== */}

      <Toast toasts={toasts} onClose={removeToast} />
    </div>
  );
}
