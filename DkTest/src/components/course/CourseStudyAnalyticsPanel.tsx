import React, { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  BarChart3,
  BookOpen,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Flame,
  Plus,
  Search,
  Sparkles,
  X,
} from "lucide-react";
import {
  formatStudyDurationVi,
  pinTrackedCourse,
  unpinTrackedCourse,
  type CourseStudyAnalyticsSnapshot,
  type CourseStudyRadarAxis,
  type TrackedCourseCardViewModel,
} from "../../services/courseAnalyticsService";

interface HexRadarChartProps {
  axes: CourseStudyRadarAxis[];
}

function StudyHexRadarChart({ axes }: HexRadarChartProps) {
  const size = 270;
  const cx = size / 2;
  const cy = size / 2;
  const maxR = 82;
  const rings = [0.25, 0.5, 0.75, 1];

  const getPoint = (idx: number, radiusRatio: number) => {
    // idx 0 at top (-90 deg), clockwise every 60 deg
    const angle = -Math.PI / 2 + (idx * (Math.PI * 2)) / 6;
    return {
      x: cx + Math.cos(angle) * maxR * radiusRatio,
      y: cy + Math.sin(angle) * maxR * radiusRatio,
    };
  };

  const ringPolygons = rings.map((r) =>
    Array.from({ length: 6 }, (_, i) => {
      const pt = getPoint(i, r);
      return `${pt.x.toFixed(1)},${pt.y.toFixed(1)}`;
    }).join(" ")
  );

  const valuePoints = axes.slice(0, 6).map((ax, i) => {
    const normalized = Math.max(0.04, Math.min(1, (ax.score || 0) / 100));
    return getPoint(i, normalized);
  });

  const valuePolygon = valuePoints.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" ");

  return (
    <svg
      viewBox={`0 0 ${size} ${size}`}
      className="w-full max-w-[270px] h-auto mx-auto select-none"
      role="img"
      aria-label="Biểu đồ radar hồ sơ học tập"
    >
      {/* Concentric hexagon rings */}
      {ringPolygons.map((pts, idx) => (
        <polygon
          key={idx}
          points={pts}
          fill="none"
          stroke="currentColor"
          className="text-slate-200 dark:text-slate-700/80"
          strokeWidth={1}
        />
      ))}

      {/* 6 radial spokes */}
      {Array.from({ length: 6 }, (_, i) => {
        const end = getPoint(i, 1);
        return (
          <line
            key={i}
            x1={cx}
            y1={cy}
            x2={end.x}
            y2={end.y}
            stroke="currentColor"
            className="text-slate-200 dark:text-slate-700/80"
            strokeWidth={1}
          />
        );
      })}

      {/* Data polygon */}
      <polygon
        points={valuePolygon}
        fill="rgba(217, 119, 6, 0.20)"
        stroke="#d97706"
        strokeWidth={2}
        strokeLinejoin="round"
      />

      {/* Vertex dots */}
      {valuePoints.map((pt, i) => (
        <circle
          key={i}
          cx={pt.x}
          cy={pt.y}
          r={3.5}
          fill="#d97706"
          stroke="#ffffff"
          strokeWidth={1.5}
        />
      ))}

      {/* Axis labels */}
      {axes.slice(0, 6).map((ax, i) => {
        const labelPt = getPoint(i, 1.25);
        const anchor =
          i === 0 || i === 3 ? "middle" : i === 1 || i === 2 ? "start" : "end";
        const dy = i === 0 ? -2 : i === 3 ? 8 : 3;
        return (
          <text
            key={ax.key}
            x={labelPt.x}
            y={labelPt.y + dy}
            textAnchor={anchor}
            className="fill-slate-700 dark:fill-slate-200 text-[10px] font-extrabold"
          >
            {ax.label}
          </text>
        );
      })}
    </svg>
  );
}

interface TrackedCourseCardItemProps {
  card: TrackedCourseCardViewModel;
  onUnpin: (key: string) => void;
}

function TrackedCourseCardItem({ card, onUnpin }: TrackedCourseCardItemProps) {
  const navigate = useNavigate();
  // Default collapsed on mobile/open so the screen stays compact and fast to scan!
  const [chaptersExpanded, setChaptersExpanded] = useState(false);

  const handleResume = () => {
    if (card.resumeLessonId) {
      navigate(`/student/courses/${card.courseId}?lesson=${encodeURIComponent(card.resumeLessonId)}&watch=1`);
    } else {
      navigate(`/student/courses/${card.courseId}`);
    }
  };

  return (
    <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3.5 sm:p-4 shadow-2xs transition-all">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        {/* Left: Title & Instructor */}
        <div className="min-w-0 md:max-w-[38%] flex items-start justify-between gap-2">
          <div className="min-w-0">
            <button
              type="button"
              onClick={() => navigate(`/student/courses/${card.courseId}`)}
              className="text-left text-sm sm:text-[15px] font-extrabold text-slate-900 dark:text-white hover:text-amber-700 dark:hover:text-amber-400 line-clamp-2 leading-snug transition-colors cursor-pointer"
            >
              {card.displayTitle}
            </button>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 truncate">
              {card.subtitle}
            </p>
          </div>
          <button
            type="button"
            onClick={() => onUnpin(card.key)}
            title="Gỡ khoá này khỏi danh sách theo học"
            aria-label="Gỡ khoá theo học"
            className="md:hidden p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 shrink-0 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Middle: Segmented / Smooth Progress Bar + Counts */}
        <div className="flex-1 min-w-0 md:px-3 space-y-1.5">
          <div className="w-full h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-r from-amber-500 to-orange-500 transition-all duration-300"
              style={{ width: `${card.progressPct}%` }}
            />
          </div>
          <div className="text-[11px] sm:text-xs text-slate-600 dark:text-slate-400 font-medium flex items-center flex-wrap gap-x-1.5">
            <strong className="font-extrabold text-slate-900 dark:text-white">
              {card.progressPct}%
            </strong>
            <span>·</span>
            <span>
              {card.completedLessons}/{card.totalLessons} bài
            </span>
            <span>·</span>
            <span>
              {card.completedChapters}/{card.totalChapters} chương xong
            </span>
          </div>
        </div>

        {/* Right: "Học tiếp Bài N" CTA + Unpin × */}
        <div className="flex items-center justify-between md:justify-end gap-2 shrink-0">
          <button
            type="button"
            onClick={handleResume}
            title={card.resumeLessonTitle}
            className="w-full md:w-auto px-4 py-2 rounded-full bg-amber-600 hover:bg-amber-700 active:scale-[0.98] text-white text-xs sm:text-[13px] font-extrabold shadow-xs transition-all flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <span>Học tiếp Bài {card.resumeLessonNumber}</span>
          </button>

          <button
            type="button"
            onClick={() => onUnpin(card.key)}
            title="Gỡ khoá này khỏi danh sách theo học"
            aria-label="Gỡ khoá theo học"
            className="hidden md:inline-flex p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Collapsible Chapter Progress Accordion */}
      {card.chapters.length > 0 && (
        <div className="mt-3 pt-2.5 border-t border-slate-100 dark:border-slate-800/80">
          <button
            type="button"
            onClick={() => setChaptersExpanded((v) => !v)}
            className="inline-flex items-center gap-1.5 text-xs font-extrabold text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white cursor-pointer py-0.5"
          >
            {chaptersExpanded ? (
              <ChevronUp className="w-3.5 h-3.5 text-slate-500" />
            ) : (
              <ChevronDown className="w-3.5 h-3.5 text-slate-500" />
            )}
            <span>Tiến độ {card.chapters.length} chương</span>
          </button>

          {chaptersExpanded && (
            <div className="mt-2 space-y-1.5">
              {card.chapters.map((ch) => (
                <button
                  key={ch.chapterId}
                  type="button"
                  onClick={() => {
                    if (ch.nextLessonId) {
                      navigate(
                        `/student/courses/${card.courseId}?lesson=${encodeURIComponent(ch.nextLessonId)}&watch=1`
                      );
                    } else {
                      navigate(`/student/courses/${card.courseId}`);
                    }
                  }}
                  className={`w-full px-3 py-2 rounded-xl flex items-center justify-between gap-3 text-left transition-colors cursor-pointer ${
                    ch.isCurrent
                      ? "bg-amber-50/90 dark:bg-amber-950/30 border border-amber-200/80 dark:border-amber-800/60"
                      : "hover:bg-slate-50 dark:hover:bg-slate-800/60 border border-transparent"
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0 flex-1">
                    {ch.isCompleted ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                    ) : ch.isCurrent ? (
                      <span className="w-4 h-4 rounded-full border-2 border-amber-600 flex items-center justify-center shrink-0">
                        <span className="w-1.5 h-1.5 rounded-full bg-amber-600" />
                      </span>
                    ) : (
                      <span className="w-4 h-4 rounded-full border border-slate-300 dark:border-slate-600 shrink-0" />
                    )}
                    <span
                      className={`text-xs sm:text-[13px] truncate ${
                        ch.isCurrent
                          ? "font-extrabold text-slate-900 dark:text-white"
                          : "font-medium text-slate-700 dark:text-slate-300"
                      }`}
                    >
                      {ch.title}
                    </span>
                  </div>

                  <div className="flex items-center gap-2.5 shrink-0">
                    <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 tabular-nums">
                      {ch.completedLessons}/{ch.totalLessons}
                    </span>
                    <div className="w-16 sm:w-24 h-1.5 rounded-full bg-slate-200/80 dark:bg-slate-700 overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all ${
                          ch.isCompleted ? "bg-emerald-500" : "bg-amber-500"
                        }`}
                        style={{ width: `${ch.progressPct}%` }}
                      />
                    </div>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export interface CourseStudyTrackerAndStatsProps {
  uid?: string | null;
  analytics: CourseStudyAnalyticsSnapshot;
  defaultShowStats?: boolean;
}

export function CourseStudyTrackerAndStats({
  uid,
  analytics,
  defaultShowStats = false,
}: CourseStudyTrackerAndStatsProps) {
  const navigate = useNavigate();
  const [showPickerModal, setShowPickerModal] = useState(false);
  const [showDetailedStats, setShowDetailedStats] = useState(defaultShowStats);
  const [pickerSearch, setPickerSearch] = useState("");

  const filteredPickerOptions = useMemo(() => {
    const q = pickerSearch.trim().toLowerCase();
    if (!q) return analytics.availablePickerOptions;
    return analytics.availablePickerOptions.filter(
      (o) =>
        o.displayTitle.toLowerCase().includes(q) || o.subtitle.toLowerCase().includes(q)
    );
  }, [analytics.availablePickerOptions, pickerSearch]);

  const maxWeeklySeconds = useMemo(
    () => Math.max(1800, ...analytics.weeklyBars.map((b) => b.seconds)),
    [analytics.weeklyBars]
  );

  const heatmapCellColor = (level: 0 | 1 | 2 | 3 | 4, isFuture: boolean) => {
    if (isFuture) return "bg-transparent";
    switch (level) {
      case 0:
        return "bg-slate-100 dark:bg-slate-800/90";
      case 1:
        return "bg-amber-200 dark:bg-amber-900/60";
      case 2:
        return "bg-amber-400 dark:bg-amber-600";
      case 3:
        return "bg-amber-600 dark:bg-amber-500";
      case 4:
        return "bg-amber-800 dark:bg-amber-400";
    }
  };

  return (
    <section className="space-y-4">
      {/* Header Row matching Screenshot 1 + Detailed Analytics Toggle */}
      <div className="rounded-3xl border border-amber-200/70 dark:border-slate-800 bg-gradient-to-br from-amber-50/50 via-white to-orange-50/30 dark:from-slate-900 dark:via-slate-900 dark:to-slate-900/95 p-4 sm:p-5 shadow-2xs space-y-3.5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-lg sm:text-xl font-black text-slate-900 dark:text-white tracking-tight">
                Khoá học đang theo học
              </h2>
              {analytics.currentStreakDays > 0 && (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 text-[11px] font-extrabold">
                  <Flame className="w-3.5 h-3.5 text-amber-600 fill-amber-500" />
                  <span>{analytics.currentStreakDays} ngày liên tiếp</span>
                </span>
              )}
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Khoá tự vào đây khi bạn xem video bài giảng. Bấm × để gỡ khoá không cần theo dõi.
            </p>
          </div>

          <div className="flex items-center gap-2 flex-wrap shrink-0">
            <button
              type="button"
              onClick={() => setShowDetailedStats((v) => !v)}
              className={`px-3.5 py-2 rounded-full border text-xs font-extrabold flex items-center gap-1.5 transition-all cursor-pointer ${
                showDetailedStats
                  ? "bg-slate-900 dark:bg-amber-600 text-white border-slate-900 dark:border-amber-600 shadow-xs"
                  : "bg-white dark:bg-slate-800 hover:bg-amber-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700"
              }`}
            >
              <BarChart3 className="w-3.5 h-3.5 text-amber-600 dark:text-amber-300" />
              <span>{showDetailedStats ? "Ẩn thống kê chi tiết" : "Thống kê chi tiết"}</span>
            </button>

            <button
              type="button"
              onClick={() => setShowPickerModal(true)}
              className="px-3.5 py-2 rounded-full bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 text-xs font-extrabold text-slate-800 dark:text-slate-100 flex items-center gap-1.5 shadow-2xs transition-colors cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Thêm khoá theo học</span>
            </button>
          </div>
        </div>

        {/* Tracked Courses Cards */}
        {analytics.trackedCards.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-200 dark:border-slate-800 bg-white/80 dark:bg-slate-900/60 px-4 py-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-amber-100/80 dark:bg-amber-950/50 text-amber-700 dark:text-amber-300 flex items-center justify-center shrink-0">
                <Sparkles className="w-5 h-5" />
              </div>
              <div>
                <div className="text-xs sm:text-sm font-bold text-slate-800 dark:text-slate-100">
                  Chưa ghim khoá học nào để học tiếp nhanh
                </div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                  Mở xem bất kỳ bài giảng nào hoặc bấm &ldquo;+ Thêm khoá theo học&rdquo; để theo dõi tiến độ từng chương.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setShowPickerModal(true)}
              className="px-3.5 py-2 rounded-full bg-amber-600 hover:bg-amber-700 text-white text-xs font-extrabold shrink-0 cursor-pointer"
            >
              + Chọn khoá học
            </button>
          </div>
        ) : (
          <div className="space-y-2.5">
            {analytics.trackedCards.map((card) => (
              <TrackedCourseCardItem
                key={card.key}
                card={card}
                onUnpin={(key) => unpinTrackedCourse(uid, key)}
              />
            ))}
          </div>
        )}
      </div>

      {/* Detailed Study Analytics Panel matching Screenshot 2 */}
      {showDetailedStats && (
        <div className="space-y-4 animate-in fade-in duration-200">
          {/* Row 1: 3-Column KPI Strip */}
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xs grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-slate-200 dark:divide-slate-800">
            <div className="p-4 sm:p-5">
              <div className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white tracking-tight">
                {analytics.currentStreakDays} ngày
              </div>
              <div className="text-xs font-extrabold text-slate-800 dark:text-slate-200 mt-0.5">
                Chuỗi ngày học
              </div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                Kỷ lục {analytics.bestStreakDays} ngày · {analytics.shieldCount} khiên
              </div>
            </div>

            <div className="p-4 sm:p-5">
              <div className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white tracking-tight">
                {formatStudyDurationVi(analytics.thisWeekSeconds, true)}
              </div>
              <div className="text-xs font-extrabold text-slate-800 dark:text-slate-200 mt-0.5">
                Thời gian học tuần này
              </div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                Hôm nay {formatStudyDurationVi(analytics.todaySeconds)} · Tổng{" "}
                {formatStudyDurationVi(analytics.totalSeconds, true)}
              </div>
            </div>

            <div className="p-4 sm:p-5">
              <div className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white tracking-tight">
                {analytics.totalCompletedLessons} bài
              </div>
              <div className="text-xs font-extrabold text-slate-800 dark:text-slate-200 mt-0.5">
                Bài giảng hoàn thành
              </div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                {analytics.totalOpenedMaterials} tài liệu đã mở · {analytics.totalCompletedChapters}{" "}
                chương xong
              </div>
            </div>
          </div>

          {/* Row 2: Hồ sơ học tập (6-Axis Hexagonal Radar + 6 Score Rows) */}
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-6 shadow-2xs space-y-4">
            <h3 className="text-sm sm:text-base font-black text-slate-900 dark:text-white">
              Hồ sơ học tập
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
              <div className="md:col-span-5 flex items-center justify-center">
                <StudyHexRadarChart axes={analytics.radarAxes} />
              </div>

              <div className="md:col-span-7 space-y-3">
                {analytics.radarAxes.map((ax) => (
                  <div key={ax.key} className="flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <div className="text-xs sm:text-sm font-extrabold text-slate-900 dark:text-white">
                        {ax.label}
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400">
                        {ax.sublabel}
                      </div>
                    </div>
                    <span className="text-sm sm:text-base font-black text-slate-900 dark:text-white tabular-nums shrink-0">
                      {ax.score}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Row 3: Lịch hoạt động · 17 tuần */}
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-6 shadow-2xs space-y-3">
            <div>
              <h3 className="text-sm sm:text-base font-black text-slate-900 dark:text-white">
                Lịch hoạt động · 17 tuần
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                {analytics.activeDays17Weeks} ngày có học trong 17 tuần qua
              </p>
            </div>

            <div className="overflow-x-auto pb-1">
              <div className="inline-block min-w-[340px]">
                {/* Month Headers */}
                <div className="flex items-center pl-7 mb-1.5">
                  {analytics.heatmapWeeks.map((wk) => (
                    <div
                      key={wk.weekIndex}
                      className="w-4 sm:w-[18px] mr-1 text-[10px] font-bold text-slate-500 dark:text-slate-400 whitespace-nowrap"
                    >
                      {wk.monthLabel || ""}
                    </div>
                  ))}
                </div>

                {/* 7 Day Rows (T2..CN) */}
                <div className="flex items-start">
                  <div className="w-7 pr-1.5 flex flex-col gap-1 text-[10px] font-semibold text-slate-500 dark:text-slate-400">
                    {["T2", "", "T4", "", "T6", "", "CN"].map((lbl, idx) => (
                      <div key={idx} className="h-3.5 sm:h-4 flex items-center">
                        {lbl}
                      </div>
                    ))}
                  </div>

                  <div className="flex items-start">
                    {analytics.heatmapWeeks.map((wk) => (
                      <div key={wk.weekIndex} className="flex flex-col gap-1 mr-1">
                        {wk.days.map((cell) => (
                          <div
                            key={cell.dateKey}
                            title={
                              cell.isFuture
                                ? cell.dateKey
                                : `${cell.dateKey}: ${formatStudyDurationVi(cell.seconds)}`
                            }
                            className={`w-3.5 h-3.5 sm:w-4 sm:h-4 rounded-[4px] transition-colors ${heatmapCellColor(
                              cell.level,
                              cell.isFuture
                            )} ${cell.isToday ? "ring-1 ring-amber-600" : ""}`}
                          />
                        ))}
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* Heatmap Legend */}
            <div className="flex items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400 pt-1">
              <span>Ít</span>
              <span className="w-3 h-3 rounded-[3px] bg-slate-100 dark:bg-slate-800 inline-block" />
              <span className="w-3 h-3 rounded-[3px] bg-amber-200 dark:bg-amber-900/60 inline-block" />
              <span className="w-3 h-3 rounded-[3px] bg-amber-400 dark:bg-amber-600 inline-block" />
              <span className="w-3 h-3 rounded-[3px] bg-amber-600 dark:bg-amber-500 inline-block" />
              <span className="w-3 h-3 rounded-[3px] bg-amber-800 dark:bg-amber-400 inline-block" />
              <span>Nhiều</span>
            </div>
          </div>

          {/* Row 4: Thời gian học · 8 tuần + Chi tiết tiến độ từng phần */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-6 shadow-2xs space-y-4">
              <h3 className="text-sm sm:text-base font-black text-slate-900 dark:text-white">
                Thời gian học · 8 tuần
              </h3>

              <div className="h-40 flex items-end justify-between gap-2 pt-6 px-1">
                {analytics.weeklyBars.map((bar) => {
                  const pct =
                    bar.seconds > 0
                      ? Math.max(10, Math.round((bar.seconds / maxWeeklySeconds) * 100))
                      : 4;
                  return (
                    <div
                      key={bar.weekKey}
                      className="flex-1 flex flex-col items-center justify-end h-full gap-1.5 min-w-0"
                    >
                      <span className="text-[10px] font-extrabold text-slate-700 dark:text-slate-200 h-4 whitespace-nowrap">
                        {bar.formattedDuration}
                      </span>
                      <div className="w-full max-w-[30px] flex-1 flex items-end">
                        <div
                          style={{ height: `${pct}%` }}
                          className={`w-full rounded-t-md transition-all ${
                            bar.seconds > 0
                              ? bar.isCurrentWeek
                                ? "bg-amber-600"
                                : "bg-amber-400/90"
                              : "bg-slate-100 dark:bg-slate-800"
                          }`}
                        />
                      </div>
                      <span
                        className={`text-[10px] truncate max-w-full ${
                          bar.isCurrentWeek
                            ? "font-extrabold text-amber-700 dark:text-amber-400"
                            : "font-medium text-slate-400"
                        }`}
                      >
                        {bar.label}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-6 shadow-2xs space-y-3">
              <h3 className="text-sm sm:text-base font-black text-slate-900 dark:text-white">
                Tiến độ chi tiết các khoá đang học
              </h3>

              {analytics.trackedCards.length === 0 ? (
                <div className="h-36 flex flex-col items-center justify-center text-center text-xs text-slate-400 gap-2">
                  <BookOpen className="w-6 h-6 text-slate-300" />
                  <span>Chưa có dữ liệu tiến độ khoá học đang theo dõi</span>
                </div>
              ) : (
                <div className="space-y-2.5 max-h-44 overflow-y-auto pr-1">
                  {analytics.trackedCards.map((c) => (
                    <div
                      key={c.key}
                      className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-800 flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="text-xs font-extrabold text-slate-900 dark:text-white truncate">
                          {c.displayTitle}
                        </div>
                        <div className="text-[11px] text-slate-500 mt-0.5">
                          {c.completedLessons}/{c.totalLessons} bài ({c.progressPct}%) ·{" "}
                          {c.completedChapters}/{c.totalChapters} chương xong
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          navigate(
                            c.resumeLessonId
                              ? `/student/courses/${c.courseId}?lesson=${encodeURIComponent(c.resumeLessonId)}&watch=1`
                              : `/student/courses/${c.courseId}`
                          )
                        }
                        className="px-3 py-1.5 rounded-full bg-amber-600 hover:bg-amber-700 text-white text-[11px] font-extrabold shrink-0 cursor-pointer"
                      >
                        Bài {c.resumeLessonNumber} →
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* "+ Thêm khoá theo học" Picker Modal */}
      {showPickerModal && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/55 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5"
          onClick={() => setShowPickerModal(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Thêm khoá theo học"
            className="w-full max-w-lg max-h-[85vh] rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl flex flex-col overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
              <div>
                <h3 className="text-base font-black text-slate-900 dark:text-white">
                  Thêm khoá học vào danh sách theo dõi
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Chọn khoá hoặc chuyên đề con để mở nhanh &ldquo;Học tiếp Bài...&rdquo; ngay đầu trang
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowPickerModal(false)}
                className="p-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-500 hover:text-slate-800 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-3.5 border-b border-slate-100 dark:border-slate-800">
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={pickerSearch}
                  onChange={(e) => setPickerSearch(e.target.value)}
                  placeholder="Tìm tên sách, khoá học, giáo viên (VD: BOOK 2, Đỗ Văn Đức, Hương Sen)..."
                  className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-amber-500"
                />
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-3.5 space-y-2">
              {filteredPickerOptions.length === 0 ? (
                <div className="py-8 text-center text-xs text-slate-400 font-semibold">
                  Không tìm thấy khoá học phù hợp.
                </div>
              ) : (
                filteredPickerOptions.map((opt) => (
                  <div
                    key={opt.key}
                    className="p-3 rounded-2xl border border-slate-200 dark:border-slate-800 hover:border-amber-300 bg-white dark:bg-slate-900 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="text-xs sm:text-sm font-extrabold text-slate-900 dark:text-white line-clamp-2">
                        {opt.displayTitle}
                      </div>
                      <div className="text-[11px] text-slate-500 mt-0.5 truncate">
                        {opt.subtitle} · {opt.chapterCount} chương · {opt.lessonCount} bài
                      </div>
                    </div>

                    {opt.isTracked ? (
                      <button
                        type="button"
                        onClick={() => unpinTrackedCourse(uid, opt.key)}
                        className="px-3 py-1.5 rounded-full bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 text-xs font-extrabold flex items-center gap-1 shrink-0 cursor-pointer"
                      >
                        <Check className="w-3.5 h-3.5" />
                        <span>Đang theo học</span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() =>
                          pinTrackedCourse({
                            uid,
                            courseId: opt.courseId,
                            groupTitle: opt.groupTitle,
                          })
                        }
                        className="px-3 py-1.5 rounded-full bg-amber-600 hover:bg-amber-700 text-white text-xs font-extrabold flex items-center gap-1 shrink-0 cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Theo học</span>
                      </button>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
