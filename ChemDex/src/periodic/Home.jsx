import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { categories, allElements } from "../../js/core.js";
import {
  getSearchMatches,
  interlinkElement,
  getCurrentElementFromUrl,
  matchesElementFilter,
  HEATMAP_CONFIG,
} from "../../js/periodic.js";
import { mountChatbotWidget } from "../../js/chatbot.js";
import Filters from "./Filters";
import Article from "./Article";
import { Grid, Cards } from "./Table";

const modes = {
  category: "Phân nhóm",
  electronegativity: "Độ âm điện",
  atomicRadius: "Bán kính",
  ionizationEnergy: "Năng lượng ion hóa",
  meltingPoint: "Nóng chảy (°C)",
};
const legend = [
  "phi-kim",
  "khi-hiem",
  "kiem",
  "kiem-tho",
  "chuyen-tiep",
  "kim-loai-sau-chuyen-tiep",
  "a-kim",
  "halogen",
  "lanthanide",
  "actinide",
];

function Search({ query, setQuery, matches, filter, setFilter }) {
  const [panel, open] = useState(null);
  const box = useRef(null);
  useLayoutEffect(() => {
    const close = (e) => {
      if (!box.current.contains(e.target)) open(null);
    };
    document.addEventListener("pointerdown", close);
    return () => document.removeEventListener("pointerdown", close);
  }, []);
  function choose(symbol) {
    open(null);
    setQuery("");
    if (symbol) interlinkElement(symbol);
  }
  return (
    <header className="h-16 glass border-b border-slate-700/50 flex items-center justify-between px-4 md:px-6 z-20 shrink-0">
      <div
        ref={box}
        className="relative w-full max-w-md flex items-center"
        onKeyDown={(e) => {
          if (e.key === "Escape") choose();
          if (
            e.key === "Enter" &&
            e.target.id === "searchInput" &&
            matches.length
          )
            choose(matches[0].symbol);
        }}
      >
        <i className="fa-solid fa-search absolute left-4 text-slate-400" />
        <input
          id="searchInput"
          autoComplete="off"
          aria-label="Tìm kiếm nguyên tố"
          placeholder="Tìm kiếm nguyên tố..."
          value={query}
          onFocus={() => open("search")}
          onChange={(e) => {
            setQuery(e.target.value);
            open("search");
          }}
          className="w-full bg-slate-800/80 border border-slate-600 text-slate-200 text-sm rounded-l-full focus:ring-2 focus:ring-blue-500 block pl-10 p-2"
        />
        {query && (
          <button
            id="clearSearchBtn"
            aria-label="Xóa tìm kiếm"
            className="absolute right-14 text-slate-400 hover:text-white"
            onClick={() => choose()}
          >
            <i className="fa-solid fa-times" />
          </button>
        )}
        <button
          title="Lọc dữ liệu"
          aria-expanded={panel === "filter"}
          onClick={() => open(panel === "filter" ? null : "filter")}
          className="bg-slate-700 hover:bg-slate-600 border border-l-0 border-slate-600 rounded-r-full px-4 py-2 text-slate-300"
        >
          <i className="fa-solid fa-filter" />
        </button>
        <div
          id="filter-menu"
          className={
            "absolute top-full right-0 mt-2 w-64 glass rounded-xl shadow-2xl z-50 p-4 border border-slate-700 " +
            (panel === "filter" ? "" : "hidden")
          }
        >
          <div className="flex justify-between mb-3">
            <label htmlFor="filter-select">Lọc nhanh</label>
            <button aria-label="Đóng bộ lọc" onClick={() => open(null)}>
              ×
            </button>
          </div>
          <select
            id="filter-select"
            value={filter}
            onChange={(e) => {
              setFilter(e.target.value);
              open(null);
            }}
            className="w-full bg-slate-900 border border-slate-700 rounded p-2 text-sm"
          >
            <Filters />
          </select>
        </div>
        {panel === "search" && query.trim() && (
          <div
            id="search-results"
            className="absolute top-full left-0 w-full mt-2 glass rounded-xl shadow-2xl z-50 flex flex-col max-h-64 overflow-y-auto border border-slate-700"
          >
            {matches.length === 0 && <p className="p-4">Không tìm thấy.</p>}
            {matches.map((el) => (
              <button
                key={el.symbol}
                onClick={() => choose(el.symbol)}
                className="p-3 hover:bg-slate-700/50 flex items-center gap-4 border-b border-slate-700/50 text-left"
              >
                <span
                  className="w-12 h-12 rounded-xl flex items-center justify-center font-bold border"
                  style={{ color: categories[el.category]?.color }}
                >
                  {el.symbol}
                </span>
                <span>
                  <strong>{el.nameVi}</strong>
                  <br />
                  <small>
                    Số hiệu {el.number} · {el.symbol}
                  </small>
                </span>
              </button>
            ))}
          </div>
        )}
      </div>
    </header>
  );
}

export default function Home() {
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("all");
  const [mode, setMode] = useState("category");
  const [rippling, setRippling] = useState(false);
  const [cards, setCards] = useState(false);
  const [zoom, setZoom] = useState(100);
  const [hover, setHover] = useState(null);
  const rippleTimer = useRef(0);
  const matches = getSearchMatches(query);
  const symbols = new Set(matches.map((el) => el.symbol));
  const filtered = allElements.filter((el) =>
    matchesElementFilter(el, filter, symbols, Boolean(query.trim())),
  );
  const cfg = HEATMAP_CONFIG[mode];
  useLayoutEffect(() => {
    mountChatbotWidget();
    const symbol = getCurrentElementFromUrl();
    if (symbol) interlinkElement(symbol, { immediate: true });
  }, []);
  useEffect(() => () => clearTimeout(rippleTimer.current), []);

  function switchHeatmapMode(nextMode) {
    if (nextMode === mode) return;
    clearTimeout(rippleTimer.current);
    setRippling(true);
    setMode(nextMode);
    rippleTimer.current = setTimeout(() => setRippling(false), 720);
  }

  function switchCardsView(nextCards) {
    if (nextCards === cards) return;
    if (typeof window.__cdTransition === "function") {
      window.__cdTransition("view-switch", () => {
        flushSync(() => setCards(nextCards));
      });
    } else {
      setCards(nextCards);
    }
  }
  return (
    <main className="flex-1 min-w-0 flex flex-col h-full overflow-hidden relative w-full">
      <Search {...{ query, setQuery, matches, filter, setFilter }} />
      <div id="content-container" className="flex-1 overflow-y-auto relative">
        <div id="view-periodic" className="h-full flex flex-col relative">
          <div className="pt-toolbar px-3 md:px-4 py-2.5 bg-slate-900/90 border-b border-slate-700/60 flex flex-wrap items-center justify-between gap-2 z-10">
            <div
              id="heatmap-controls"
              role="group"
              aria-label="Chế độ bản đồ nhiệt"
              className="flex flex-wrap items-center gap-1.5"
            >
              <span className="text-[11px] font-semibold text-slate-400 mr-1 hidden sm:inline">
                <i className="fa-solid fa-fire text-amber-400 mr-1" />
                Bản đồ nhiệt
              </span>
              {Object.entries(modes).map(([id, title]) => (
                <button
                  key={id}
                  data-heatmap={id}
                  aria-pressed={mode === id}
                  onClick={() => switchHeatmapMode(id)}
                  className={"pt-chip " + (mode === id ? "is-active" : "")}
                >
                  {title}
                </button>
              ))}
            </div>
            <div className="flex items-center gap-2 ml-auto">
              <div
                className="pt-segmented"
                role="group"
                aria-label="Kiểu hiển thị"
              >
                <button
                  id="btn-view-grid"
                  aria-pressed={!cards}
                  title="Xem dạng bảng 18 cột"
                  onClick={() => switchCardsView(false)}
                  className={"pt-seg-btn " + (!cards ? "is-active" : "")}
                >
                  <i className="fa-solid fa-table-cells" />{" "}
                  <span className="hidden sm:inline">Bảng 18 cột</span>
                </button>
                <button
                  id="btn-view-cards"
                  aria-pressed={cards}
                  onClick={() => switchCardsView(true)}
                  className={"pt-seg-btn " + (cards ? "is-active" : "")}
                >
                  <i className="fa-solid fa-grip" /> Thẻ di động
                </button>
              </div>
              {!cards && (
                <div
                  id="pt-zoom-controls"
                  className="hidden sm:flex items-center gap-1 bg-slate-800/80 border border-slate-700 rounded-lg px-1.5 py-1 text-xs"
                >
                  <button
                    className="w-6 h-6"
                    aria-label="Thu nhỏ bảng"
                    onClick={() => setZoom(Math.max(65, zoom - 10))}
                  >
                    −
                  </button>
                  <span
                    id="pt-zoom-label"
                    className="min-w-[38px] text-center font-mono"
                  >
                    {zoom}%
                  </span>
                  <button
                    className="w-6 h-6"
                    aria-label="Phóng to bảng"
                    onClick={() => setZoom(Math.min(125, zoom + 10))}
                  >
                    +
                  </button>
                </div>
              )}
            </div>
          </div>
          {mode !== "category" && (
            <div
              key={mode}
              id="heatmap-legend"
              className="heatmap-legend-enter px-4 py-2 bg-slate-900/75 text-xs flex flex-wrap items-center justify-between gap-3"
            >
              <div className="flex items-center gap-2">
                <span id="heatmap-min">{cfg.minText}</span>
                <span
                  id="heatmap-gradient"
                  style={{ background: cfg.gradient }}
                  className="w-32 h-2.5 rounded-full"
                />
                <span id="heatmap-max">{cfg.maxText}</span>
              </div>
              <p id="heatmap-trend-note">{cfg.trend}</p>
            </div>
          )}
          <div
            id="category-legend-bar"
            className="px-3 md:px-4 pt-2.5 pb-2 flex flex-nowrap gap-2 overflow-x-auto lg:overflow-visible lg:flex-wrap lg:justify-center text-xs sticky top-0 bg-slate-900/80 border-b border-slate-700/50 scrollbar-hide"
          >
            {legend.map((cat) => {
              const active = filter === "cat-" + cat;
              return (
                <button
                  key={cat}
                  data-legend-cat={cat}
                  aria-pressed={active}
                  onMouseEnter={() => setHover(cat)}
                  onMouseLeave={() => setHover(null)}
                  onClick={() => {
                    setHover(null);
                    setFilter(active ? "all" : "cat-" + cat);
                  }}
                  className={
                    "pt-legend-chip flex-shrink-0 flex items-center gap-1.5 px-2 py-1 rounded-full border border-transparent hover:text-white " +
                    (active ? "is-selected" : "")
                  }
                >
                  <span
                    className="w-3 h-3 rounded-sm"
                    style={{ background: categories[cat].color }}
                  />
                  {categories[cat].name}
                </button>
              );
            })}
          </div>
          <Grid {...{ mode, zoom, hover, filtered, cards, rippling }} />
          {cards && <Cards {...{ mode, filtered }} />}
        </div>
        <Article />
      </div>
    </main>
  );
}
