import { useLayoutEffect, useRef, useState } from "react";
import { allElements, categories } from "../../js/core.js";
import {
  getGroupLabel,
  elementMetaMap,
  elementMnemonicsMap,
  getHeatmapRange,
  interpolateHeatmapColor,
  formatHeatValue,
  interlinkElement,
  HEATMAP_CONFIG,
  speakElementIUPAC,
  getCurrentElementFromUrl,
} from "../../js/periodic.js";
import { runTableEntranceAnimation } from "./entrance";

const series = {
  lanthanide: ["57-71", "La-Lu"],
  actinide: ["89-103", "Ac-Lr"],
};
export function Grid({ mode, zoom, hover, filtered, cards, rippling }) {
  const [axis, setAxis] = useState(null);
  const [expanded, setExpanded] = useState({});
  const table = useRef(null);
  const drag = useRef(null);
  useLayoutEffect(() => {
    if (!getCurrentElementFromUrl())
      return runTableEntranceAnimation(table.current);
  }, []);
  const { min, max } = getHeatmapRange(mode);
  const heat = mode !== "category";
  const visible = new Set(filtered);
  function labels(col) {
    return Array.from({ length: col ? 18 : 7 }, (_, i) => (
      <div
        key={i}
        className={"grid-label " + (col ? "col" : "row") + "-label-" + (i + 1)}
        style={{ gridColumn: col ? i + 2 : 1, gridRow: col ? 1 : i + 2 }}
        onMouseEnter={() =>
          setAxis({ key: col ? "xpos" : "ypos", value: i + 2 })
        }
        onMouseLeave={() => setAxis(null)}
      >
        {col ? (
          <div className="flex flex-col items-center">
            <span className="text-[11px] leading-tight">
              {getGroupLabel(i + 1)}
            </span>
            <span className="text-[10px] text-slate-500 leading-tight">
              {i + 1}
            </span>
          </div>
        ) : (
          i + 1
        )}
      </div>
    ));
  }
  return (
    <div
      id="dragContainer"
      className={
        "periodic-table-wrapper flex-1 items-start overflow-auto " +
        (cards ? "hidden" : "flex")
      }
      onMouseDown={(e) => {
        drag.current = {
          x: e.pageX + e.currentTarget.scrollLeft,
          y: e.pageY + e.currentTarget.scrollTop,
        };
      }}
      onMouseUp={() => (drag.current = null)}
      onMouseLeave={() => {
        drag.current = null;
        setAxis(null);
      }}
      onMouseMove={(e) => {
        if (drag.current) {
          e.preventDefault();
          e.currentTarget.scrollLeft = drag.current.x - e.pageX;
          e.currentTarget.scrollTop = drag.current.y - e.pageY;
        }
      }}
    >
      <div
        ref={table}
        id="periodic-table"
        className={"periodic-table relative mx-auto" + (rippling ? " heatmap-rippling" : "")}
        style={{
          transform: zoom === 100 ? "" : "scale(" + zoom / 100 + ")",
          transformOrigin: "top left",
        }}
      >
        {labels(true)}
        {labels(false)}
        {Object.entries(series).map(([cat, [range, label]], i) => (
          <button
            key={cat}
            className={
              "element el-cell cat-placeholder series-placeholder text-xs cat-" +
              cat +
              (expanded[cat] ? " series-expanded" : "")
            }
            aria-expanded={!!expanded[cat]}
            style={{
              gridRow: 7 + i,
              gridColumn: 4,
              "--color": categories[cat].color,
            }}
            onClick={() => setExpanded({ ...expanded, [cat]: !expanded[cat] })}
          >
            <span>
              {range}
              <br />
              {label}{" "}
              <i
                className={
                  "fa-solid fa-chevron-" + (expanded[cat] ? "up" : "down")
                }
              />
            </span>
          </button>
        ))}
        {allElements.map((el) => {
          const meta = elementMetaMap.get(el.symbol) || {};
          const val = meta[mode];
          const active = axis
            ? el[axis.key] === axis.value
            : hover
              ? el.category === hover
              : visible.has(el);
          const classes = ["element el-cell", "cat-" + el.category];
          if (!active) classes.push("dimmed");
          else if (axis || hover) classes.push("highlight-active");
          if (!el.hasData) classes.push("no-data");
          if (series[el.category])
            classes.push(
              "el-" + el.category,
              expanded[el.category] ? "series-assembling" : "hidden-series",
            );
          if (heat)
            classes.push(
              "heatmap-cell",
              Number.isFinite(val) ? "" : "heatmap-missing",
            );
          return (
            <button
              key={el.symbol}
              className={classes.join(" ")}
              aria-label={[el.number, el.nameVi, el.symbol].join(", ")}
              data-symbol={el.symbol}
              data-col={el.xpos}
              data-row={el.ypos}
              data-cat={el.category}
              data-block={meta.block?.toLowerCase()}
              data-period={meta.period}
              style={{
                gridColumn: el.xpos,
                gridRow: el.ypos,
                "--col-idx": Math.max(0, (el.xpos || 2) - 2),
                "--color": categories[el.category]?.color,
                "--heat-bg":
                  heat && Number.isFinite(val)
                    ? interpolateHeatmapColor(
                        (val - min) / (max - min || 1),
                        mode,
                      )
                    : undefined,
              }}
              onClick={() => interlinkElement(el.symbol)}
            >
              <div className="flex items-center justify-between w-full">
                <div className="el-number">{el.number}</div>
                <div className="el-heat-val">
                  {heat && formatHeatValue(val, mode)}
                </div>
              </div>
              <div className="el-symbol">{el.symbol}</div>
              <div className="el-name" title={el.nameVi}>
                {el.nameVi}
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}

export function Cards({ filtered, mode }) {
  const cfg = HEATMAP_CONFIG[mode];
  return (
    <div
      id="periodic-cards-view"
      className="periodic-cards-view flex-1 overflow-y-auto p-3 sm:p-5"
    >
      <p className="mb-3 text-xs text-slate-400">
        {filtered.length
          ? "Hiển thị " +
            filtered.length +
            " / " +
            allElements.length +
            " nguyên tố"
          : "Không tìm thấy nguyên tố phù hợp với bộ lọc hiện tại."}
      </p>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
        {filtered.map((el, idx) => {
          const meta = elementMetaMap.get(el.symbol) || {};
          const info = elementMnemonicsMap[el.symbol] || {};
          const name = info.iupac || meta.name_en || el.nameVi;
          const color = categories[el.category]?.color;
          return (
            <article
              key={el.symbol}
              className="pt-mobile-card rounded-2xl border border-slate-700/80 bg-slate-900/80 p-3.5 flex flex-col gap-2.5 hover:border-sky-400/70"
              style={{
                borderTop: "3px solid " + color,
                "--card-cat": color,
                "--card-idx": Math.min(idx, 15),
              }}
            >
              <div className="flex items-start justify-between gap-2">
                <button
                  onClick={() => interlinkElement(el.symbol)}
                  className="flex items-center gap-3 text-left flex-1 min-w-0"
                >
                  <span
                    data-card-symbol={el.symbol}
                    className="pt-card-symbol w-12 h-12 rounded-xl flex flex-col items-center justify-center font-mono font-bold shrink-0 bg-slate-800/90 border"
                    style={{ borderColor: color, color }}
                  >
                    <small className="pt-card-num">{el.number}</small>
                    <span className="pt-card-sym">{el.symbol}</span>
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex flex-wrap items-center gap-1.5">
                      <strong className="pt-card-name truncate">{name}</strong>
                      {info.tier === "gdpt2018" && (
                        <span className="pt-card-gdpt">GDPT</span>
                      )}
                    </span>
                    <small className="pt-card-ipa block truncate">
                      {info.ipa} {info.viRef}
                    </small>
                  </span>
                </button>
                <button
                  onClick={() => speakElementIUPAC(name, el.symbol)}
                  aria-label={"Nghe phát âm " + name}
                  className="pt-card-speak w-9 h-9 rounded-full bg-slate-800 text-sky-300 shrink-0 flex items-center justify-center"
                >
                  <i className="fa-solid fa-volume-high" />
                </button>
              </div>
              <div className="pt-card-meta flex flex-wrap items-center gap-1.5 text-[11px] font-mono text-slate-300">
                <span className="pt-card-pill">M ≈ {meta.mass ?? el.mass}</span>
                <span className="pt-card-pill">
                  CK {meta.period} · Họ {meta.block}
                </span>
                {mode === "category" ? (
                  meta.electronConfig && (
                    <span className="pt-card-pill pt-card-config">
                      {meta.electronConfig}
                    </span>
                  )
                ) : (
                  <span className="pt-card-heat">
                    {cfg.label}: {formatHeatValue(meta[mode], mode)} {cfg.unit}
                  </span>
                )}
              </div>
              {info.everyday && (
                <p className="pt-card-desc text-xs text-slate-300 line-clamp-2">
                  {info.everyday}
                </p>
              )}
            </article>
          );
        })}
      </div>
    </div>
  );
}
