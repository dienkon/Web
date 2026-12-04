import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  Check,
  ChevronUp,
  Clock,
  Gauge,
  Maximize2,
  Minimize2,
  Pause,
  Play,
  RotateCcw,
  RotateCw,
  ShieldCheck,
  SlidersHorizontal,
  Volume2,
  VolumeX,
} from "lucide-react";
import {
  buildCloudinaryQualityUrl,
  CLOUDINARY_QUALITY_OPTIONS,
  DEFAULT_YOUTUBE_QUALITY_OPTIONS,
  formatDurationClock,
  formatQualityLabel,
  getAuthorizedLessonStreamUrl,
  isCloudinaryVideoUrl,
  parseVideoSource,
  VIDEO_SPEED_OPTIONS,
  type VideoQualityOption,
  type VideoQualityValue,
} from "../../services/courseService";
import type { CourseVideoType } from "../../types";
import { safeExitFullscreen, safeRequestFullscreen } from "../../utils/mobileCompat";
import {
  computeFittedVideoBox,
  VIRTUAL_IFRAME_STAGE_HEIGHT,
  VIRTUAL_IFRAME_STAGE_WIDTH,
  VIRTUAL_IFRAME_THRESHOLD_WIDTH,
} from "../../utils/videoSourceHelper";
import { formatPreviewCountdown } from "../../services/coursePreviewService";

interface DkCourseVideoPlayerProps {
  courseId?: string;
  lessonId: string;
  title: string;
  videoUrl: string;
  videoType?: CourseVideoType;
  initialSeconds?: number;
  knownDurationSeconds?: number;
  autoPlay?: boolean;
  onDetectedDuration?: (durationSeconds: number) => void;
  onWatchProgress?: (currentSeconds: number, totalSeconds: number, completed: boolean) => void;
  /** Paid Video Preview mode: total allowed active viewing seconds (e.g. 180 = 3 min) */
  previewLimitSeconds?: number;
  /** Already consumed active preview viewing seconds for this user + lesson */
  previewInitialConsumedSeconds?: number;
  onPreviewTick?: (consumedSeconds: number, remainingSeconds: number) => void;
  onPreviewLimitReached?: (consumedSeconds: number) => void;
}

declare global {
  interface Window {
    YT?: any;
    onYouTubeIframeAPIReady?: () => void;
  }
}

let ytApiPromise: Promise<any> | null = null;
function loadYouTubeIframeApi(): Promise<any> {
  if (typeof window === "undefined") return Promise.reject(new Error("no_window"));
  if (window.YT && window.YT.Player) return Promise.resolve(window.YT);
  if (ytApiPromise) return ytApiPromise;

  ytApiPromise = new Promise((resolve, reject) => {
    const existing = document.querySelector('script[src*="youtube.com/iframe_api"]');
    const prevReady = window.onYouTubeIframeAPIReady;
    const timeout = setTimeout(() => reject(new Error("yt_api_timeout")), 8000);

    window.onYouTubeIframeAPIReady = () => {
      clearTimeout(timeout);
      if (typeof prevReady === "function") {
        try {
          prevReady();
        } catch {}
      }
      resolve(window.YT);
    };

    if (!existing) {
      const tag = document.createElement("script");
      tag.src = "https://www.youtube.com/iframe_api";
      tag.async = true;
      tag.onerror = () => {
        clearTimeout(timeout);
        reject(new Error("yt_script_error"));
      };
      document.head.appendChild(tag);
    }
  });
  return ytApiPromise;
}

export default function DkCourseVideoPlayer({
  courseId,
  lessonId,
  title,
  videoUrl,
  videoType,
  initialSeconds = 0,
  knownDurationSeconds = 0,
  autoPlay = false,
  onDetectedDuration,
  onWatchProgress,
  previewLimitSeconds,
  previewInitialConsumedSeconds = 0,
  onPreviewTick,
  onPreviewLimitReached,
}: DkCourseVideoPlayerProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const controlsMenuAreaRef = useRef<HTMLDivElement | null>(null);
  const htmlVideoRef = useRef<HTMLVideoElement | null>(null);
  const ytHostRef = useRef<HTMLDivElement | null>(null);
  const ytPlayerRef = useRef<any>(null);

  const parsed = useMemo(() => parseVideoSource(videoUrl, videoType), [videoUrl, videoType]);

  // Direct Drive stream state: upgrades public Drive MP4/WebM to DkTEST's native <video> player,
  // with seamless automatic fallback to the 16:9 scaled Drive <iframe> when needed.
  const [driveStreamUrl, setDriveStreamUrl] = useState<string | null>(null);
  const [driveStreamResolving, setDriveStreamResolving] = useState(false);
  const [driveStreamFailed, setDriveStreamFailed] = useState(false);

  const usingDriveNativeVideo = Boolean(parsed.isDrive && driveStreamUrl && !driveStreamFailed);
  const effectiveKind: "video" | "youtube" | "iframe" = usingDriveNativeVideo ? "video" : parsed.kind;
  const effectiveVideoUrl = usingDriveNativeVideo ? driveStreamUrl! : parsed.embedUrl;

  const isCloudinary = useMemo(
    () => effectiveKind === "video" && isCloudinaryVideoUrl(effectiveVideoUrl),
    [effectiveKind, effectiveVideoUrl]
  );

  const [containerWidth, setContainerWidth] = useState<number>(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentSec, setCurrentSec] = useState(0);
  const [durationSec, setDurationSec] = useState(knownDurationSeconds || 0);
  const [playbackRate, setPlaybackRate] = useState<number>(1);
  const [selectedQuality, setSelectedQuality] = useState<VideoQualityValue>("auto");
  const [availableYtQualities, setAvailableYtQualities] = useState<VideoQualityOption[]>(
    DEFAULT_YOUTUBE_QUALITY_OPTIONS
  );
  const [actualYtQuality, setActualYtQuality] = useState<string>("");
  const [nativeVideoHeight, setNativeVideoHeight] = useState<number>(0);
  const [openMenu, setOpenMenu] = useState<"none" | "quality" | "speed">("none");
  const [muted, setMuted] = useState(false);
  const [volume] = useState(100);
  const [isNativeFullscreen, setIsNativeFullscreen] = useState(false);
  const [isFallbackFullscreen, setIsFallbackFullscreen] = useState(false);
  const [isRotatedLandscape, setIsRotatedLandscape] = useState(false);
  const [viewportSize, setViewportSize] = useState<{ width: number; height: number }>(() =>
    typeof window !== "undefined"
      ? { width: window.innerWidth, height: window.innerHeight }
      : { width: 1024, height: 768 }
  );
  const [ytApiFallback, setYtApiFallback] = useState(false);
  const [showCenterIcon, setShowCenterIcon] = useState(true);
  const [isVideoBuffering, setIsVideoBuffering] = useState(false);

  const isFullscreen = isNativeFullscreen || isFallbackFullscreen;

  const durationNotifiedRef = useRef(false);
  const driveTimerRef = useRef(0);
  const pendingHtmlResumeRef = useRef<{ time: number; playing: boolean; rate: number } | null>(null);
  const driveVideoLoadedRef = useRef(false);
  const autoPlayAppliedRef = useRef(false);
  const playbackRateRef = useRef(playbackRate);
  playbackRateRef.current = playbackRate;
  const autoPlayRef = useRef(autoPlay);
  autoPlayRef.current = autoPlay;
  const initialSecondsRef = useRef(initialSeconds);
  initialSecondsRef.current = initialSeconds;
  const knownDurationSecondsRef = useRef(knownDurationSeconds);
  knownDurationSecondsRef.current = knownDurationSeconds;
  const onDetectedDurationRef = useRef(onDetectedDuration);
  onDetectedDurationRef.current = onDetectedDuration;
  const onWatchProgressRef = useRef(onWatchProgress);
  onWatchProgressRef.current = onWatchProgress;
  const onPreviewTickRef = useRef(onPreviewTick);
  onPreviewTickRef.current = onPreviewTick;
  const onPreviewLimitReachedRef = useRef(onPreviewLimitReached);
  onPreviewLimitReachedRef.current = onPreviewLimitReached;
  const isPlayingRef = useRef(isPlaying);
  isPlayingRef.current = isPlaying;
  const isVideoBufferingRef = useRef(isVideoBuffering);
  isVideoBufferingRef.current = isVideoBuffering;

  const activePreviewLimit =
    previewLimitSeconds && previewLimitSeconds > 0 ? Math.floor(previewLimitSeconds) : 0;
  const previewConsumedRef = useRef<number>(Math.max(0, Math.floor(previewInitialConsumedSeconds || 0)));
  const previewExpiredFiredRef = useRef(false);
  const [previewRemainingSec, setPreviewRemainingSec] = useState<number>(() =>
    activePreviewLimit > 0
      ? Math.max(0, activePreviewLimit - Math.max(0, Math.floor(previewInitialConsumedSeconds || 0)))
      : 0
  );

  // Sync preview budget when switching lesson or preview limit changes
  useEffect(() => {
    const startConsumed = Math.max(0, Math.floor(previewInitialConsumedSeconds || 0));
    previewConsumedRef.current = startConsumed;
    previewExpiredFiredRef.current = false;
    if (activePreviewLimit > 0) {
      const rem = Math.max(0, activePreviewLimit - startConsumed);
      setPreviewRemainingSec(rem);
      if (rem <= 0) {
        previewExpiredFiredRef.current = true;
        onPreviewLimitReachedRef.current?.(activePreviewLimit);
      }
    } else {
      setPreviewRemainingSec(0);
    }
  }, [lessonId, videoUrl, activePreviewLimit, previewInitialConsumedSeconds]);

  // Enforce timed Paid Video Preview based on real active viewing seconds by this user
  useEffect(() => {
    if (activePreviewLimit <= 0) return;
    const iv = window.setInterval(() => {
      if (previewExpiredFiredRef.current) return;
      if (typeof document !== "undefined" && document.visibilityState !== "visible") return;
      const isDirectPlayable =
        effectiveKind === "video" || (effectiveKind === "youtube" && !ytApiFallback);
      // For native <video> and YouTube players, count ONLY while actively playing (pausing pauses preview timer!)
      if (isDirectPlayable && (!isPlayingRef.current || isVideoBufferingRef.current)) {
        return;
      }
      previewConsumedRef.current += 1;
      const rem = Math.max(0, activePreviewLimit - previewConsumedRef.current);
      setPreviewRemainingSec(rem);
      onPreviewTickRef.current?.(previewConsumedRef.current, rem);
      if (rem <= 0) {
        previewExpiredFiredRef.current = true;
        try {
          htmlVideoRef.current?.pause();
        } catch {}
        try {
          ytPlayerRef.current?.pauseVideo?.();
        } catch {}
        setIsPlaying(false);
        onPreviewLimitReachedRef.current?.(previewConsumedRef.current);
      }
    }, 1000);
    return () => window.clearInterval(iv);
  }, [activePreviewLimit, effectiveKind, ytApiFallback, lessonId, videoUrl]);

  useEffect(() => {
    durationNotifiedRef.current = false;
    pendingHtmlResumeRef.current = null;
    driveVideoLoadedRef.current = false;
    autoPlayAppliedRef.current = false;
    const startSec = initialSecondsRef.current > 0 ? initialSecondsRef.current : 0;
    setCurrentSec(startSec);
    setDurationSec(knownDurationSecondsRef.current || 0);
    setIsPlaying(false);
    setYtApiFallback(false);
    setShowCenterIcon(true);
    setSelectedQuality("auto");
    setAvailableYtQualities(DEFAULT_YOUTUBE_QUALITY_OPTIONS);
    setActualYtQuality("");
    setNativeVideoHeight(0);
    setOpenMenu("none");
    setIsVideoBuffering(false);
    driveTimerRef.current = startSec;
  }, [lessonId, videoUrl]);

  useEffect(() => {
    if (knownDurationSeconds > 0) {
      setDurationSec((prev) => (prev > 0 ? prev : knownDurationSeconds));
    }
  }, [knownDurationSeconds]);

  // Unified Drive direct-stream resolution (resets & resolves cleanly on lesson source change only;
  // NEVER tied to initialSeconds/knownDurationSeconds so watch progress updates cannot re-spin it).
  useEffect(() => {
    setDriveStreamUrl(null);
    setDriveStreamFailed(false);
    if (!parsed.isDrive || !courseId || !lessonId) {
      setDriveStreamResolving(false);
      return;
    }
    let cancelled = false;
    setDriveStreamResolving(true);
    const guardTimer = window.setTimeout(() => {
      if (cancelled) return;
      cancelled = true;
      setDriveStreamFailed(true);
      setDriveStreamResolving(false);
    }, 2400);
    void getAuthorizedLessonStreamUrl(courseId, lessonId)
      .then((url) => {
        if (cancelled) return;
        window.clearTimeout(guardTimer);
        if (url) {
          setDriveStreamUrl(url);
        } else {
          setDriveStreamFailed(true);
        }
      })
      .catch(() => {
        if (cancelled) return;
        window.clearTimeout(guardTimer);
        setDriveStreamFailed(true);
      })
      .finally(() => {
        if (!cancelled) setDriveStreamResolving(false);
      });
    return () => {
      cancelled = true;
      window.clearTimeout(guardTimer);
    };
  }, [parsed.isDrive, courseId, lessonId, videoUrl]);

  // Safety timeout: if Drive direct <video> stream stalls before loading metadata, fall back to scaled Drive iframe
  useEffect(() => {
    if (!usingDriveNativeVideo) return;
    driveVideoLoadedRef.current = false;
    const timer = window.setTimeout(() => {
      if (!driveVideoLoadedRef.current) {
        setIsVideoBuffering(false);
        setDriveStreamFailed(true);
      }
    }, 3500);
    return () => window.clearTimeout(timer);
  }, [usingDriveNativeVideo, driveStreamUrl]);

  // Safety guard so video buffering indicator never sticks indefinitely
  useEffect(() => {
    if (!isVideoBuffering) return;
    const timer = window.setTimeout(() => setIsVideoBuffering(false), 10000);
    return () => window.clearTimeout(timer);
  }, [isVideoBuffering]);

  // Track container width & viewport size so narrow screens scale Drive/external iframes cleanly
  useEffect(() => {
    const el = containerRef.current;
    if (typeof window === "undefined") return;
    const updateSizes = () => {
      setViewportSize({ width: window.innerWidth, height: window.innerHeight });
      if (el) {
        const rect = el.getBoundingClientRect();
        if (rect.width > 0) setContainerWidth(rect.width);
      }
    };
    updateSizes();
    window.addEventListener("resize", updateSizes);
    window.addEventListener("orientationchange", updateSizes);
    if (el && typeof window.ResizeObserver === "function") {
      const observer = new window.ResizeObserver(() => updateSizes());
      observer.observe(el);
      return () => {
        observer.disconnect();
        window.removeEventListener("resize", updateSizes);
        window.removeEventListener("orientationchange", updateSizes);
      };
    }
    return () => {
      window.removeEventListener("resize", updateSizes);
      window.removeEventListener("orientationchange", updateSizes);
    };
  }, [effectiveKind, isFullscreen]);

  // Listen to native fullscreen state changes cleanly & clear CSS rotation on exit
  useEffect(() => {
    const onFs = () => {
      const active = Boolean(document.fullscreenElement);
      setIsNativeFullscreen(active);
      if (!active) {
        setIsRotatedLandscape(false);
        try {
          (screen.orientation as any)?.unlock?.();
        } catch {}
      }
    };
    document.addEventListener("fullscreenchange", onFs);
    return () => document.removeEventListener("fullscreenchange", onFs);
  }, []);

  useEffect(() => {
    if (!isFallbackFullscreen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setIsFallbackFullscreen(false);
        setIsRotatedLandscape(false);
        try {
          (screen.orientation as any)?.unlock?.();
        } catch {}
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isFallbackFullscreen]);

  // Close open speed/quality dropdown when clicking outside menu controls
  useEffect(() => {
    if (openMenu === "none") return;
    const handlePointerDown = (e: MouseEvent | TouchEvent) => {
      const target = e.target as Node | null;
      if (controlsMenuAreaRef.current && target && controlsMenuAreaRef.current.contains(target)) {
        return;
      }
      setOpenMenu("none");
    };
    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("touchstart", handlePointerDown);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("touchstart", handlePointerDown);
    };
  }, [openMenu]);

  // YouTube IFrame API custom DkTEST controller (controls=0 + strict-origin-when-cross-origin avoids Error 153)
  useEffect(() => {
    if (effectiveKind !== "youtube" || !parsed.youtubeId) return;
    let active = true;
    let pollTimer: any = null;

    const syncYtMetadata = (player: any) => {
      if (!active || !player) return;
      try {
        const levels: string[] = player.getAvailableQualityLevels?.() || [];
        if (Array.isArray(levels) && levels.length > 0) {
          const mapped: VideoQualityOption[] = [{ value: "auto", label: "Tự động", shortLabel: "Auto" }];
          const seen = new Set<string>(["auto"]);
          for (const rawLevel of levels) {
            const info = formatQualityLabel(rawLevel);
            if (!seen.has(info.value)) {
              seen.add(info.value);
              mapped.push(info);
            }
          }
          setAvailableYtQualities(mapped);
        }
        const currentQ = player.getPlaybackQuality?.();
        if (currentQ && currentQ !== "unknown") {
          setActualYtQuality(currentQ);
        }
      } catch {}
    };

    loadYouTubeIframeApi()
      .then((YT) => {
        if (!active || !ytHostRef.current || !YT?.Player) return;
        ytHostRef.current.innerHTML = "";
        const mountNode = document.createElement("div");
        ytHostRef.current.appendChild(mountNode);

        const origin =
          typeof window !== "undefined" && window.location?.origin ? window.location.origin : undefined;

        const player = new YT.Player(mountNode, {
          videoId: parsed.youtubeId,
          host: "https://www.youtube.com",
          width: "100%",
          height: "100%",
          playerVars: {
            autoplay: autoPlayRef.current ? 1 : 0,
            controls: 0,
            rel: 0,
            modestbranding: 1,
            iv_load_policy: 3,
            playsinline: 1,
            disablekb: 1,
            enablejsapi: 1,
            ...(origin ? { origin } : {}),
          },
          events: {
            onReady: (e: any) => {
              if (!active) return;
              try {
                const iframe = e.target?.getIframe?.();
                if (iframe) iframe.referrerPolicy = "strict-origin-when-cross-origin";
                const d = Math.round(Number(e.target?.getDuration?.() || 0));
                if (d > 0) {
                  setDurationSec(d);
                  if (!durationNotifiedRef.current) {
                    durationNotifiedRef.current = true;
                    onDetectedDurationRef.current?.(d);
                  }
                }
                if (playbackRateRef.current !== 1) {
                  e.target.setPlaybackRate?.(playbackRateRef.current);
                }
                const initSec = initialSecondsRef.current;
                if (initSec > 5 && d > 0 && initSec < d - 5) {
                  e.target.seekTo(initSec, true);
                }
                if (autoPlayRef.current) {
                  autoPlayAppliedRef.current = true;
                  e.target.playVideo?.();
                }
                syncYtMetadata(e.target);
              } catch {}
            },
            onPlaybackQualityChange: (e: any) => {
              if (!active) return;
              if (e?.data && e.data !== "unknown") {
                setActualYtQuality(String(e.data));
              }
              syncYtMetadata(e.target);
            },
            onStateChange: (e: any) => {
              if (!active) return;
              const state = e.data;
              if (state === 1) {
                setIsPlaying(true);
                setShowCenterIcon(false);
                syncYtMetadata(e.target);
              } else if (state === 2) {
                setIsPlaying(false);
              } else if (state === 0) {
                setIsPlaying(false);
                const d = Math.round(Number(e.target?.getDuration?.() || durationSec));
                onWatchProgressRef.current?.(d, d, true);
              }
            },
            onError: () => {
              if (active) setYtApiFallback(true);
            },
          },
        });
        ytPlayerRef.current = player;

        pollTimer = setInterval(() => {
          if (!active || !ytPlayerRef.current) return;
          try {
            const cur = Math.floor(Number(ytPlayerRef.current.getCurrentTime?.() || 0));
            const dur = Math.round(Number(ytPlayerRef.current.getDuration?.() || 0));
            if (dur > 0) {
              setDurationSec(dur);
              if (!durationNotifiedRef.current) {
                durationNotifiedRef.current = true;
                onDetectedDurationRef.current?.(dur);
              }
            }
            setCurrentSec(cur);
            if (cur > 0) {
              onWatchProgressRef.current?.(cur, dur, dur > 0 && cur >= dur * 0.9);
            }
          } catch {}
        }, 1000);
      })
      .catch(() => {
        if (active) setYtApiFallback(true);
      });

    return () => {
      active = false;
      if (pollTimer) clearInterval(pollTimer);
      try {
        ytPlayerRef.current?.destroy?.();
      } catch {}
      ytPlayerRef.current = null;
    };
  }, [effectiveKind, parsed.youtubeId]);

  // Active viewing tracker for Drive / External Iframe embeds
  // IMPORTANT: Always report watch progress even when knownDurationSeconds === 0 (e.g. Drive videos whose
  // raw download metadata is blocked) so study time, streak, heatmap & resume tracking work on 100% of videos!
  useEffect(() => {
    if (effectiveKind !== "iframe" && !(effectiveKind === "youtube" && ytApiFallback)) return;
    const iv = setInterval(() => {
      if (typeof document !== "undefined" && document.visibilityState !== "visible") return;
      driveTimerRef.current += 1;
      setCurrentSec(driveTimerRef.current);
      const total = knownDurationSecondsRef.current > 0 ? knownDurationSecondsRef.current : 0;
      onWatchProgressRef.current?.(
        driveTimerRef.current,
        total,
        total > 0 && driveTimerRef.current >= total * 0.9
      );
    }, 1000);
    return () => clearInterval(iv);
  }, [effectiveKind, ytApiFallback, lessonId, videoUrl]);

  const activeHtmlVideoSrc = useMemo(() => {
    if (effectiveKind !== "video") return "";
    if (isCloudinary) {
      return buildCloudinaryQualityUrl(effectiveVideoUrl, selectedQuality);
    }
    return effectiveVideoUrl;
  }, [effectiveKind, effectiveVideoUrl, isCloudinary, selectedQuality]);

  const qualityOptions: VideoQualityOption[] = useMemo(() => {
    if (effectiveKind === "youtube") return availableYtQualities;
    if (isCloudinary) return CLOUDINARY_QUALITY_OPTIONS;
    const nativeBadge = nativeVideoHeight >= 720 ? "HD" : undefined;
    return [
      {
        value: "auto",
        label: nativeVideoHeight > 0 ? `Bản gốc (${nativeVideoHeight}p)` : "Tự động (Gốc)",
        shortLabel: nativeVideoHeight > 0 ? `${nativeVideoHeight}p` : "Gốc",
        badge: nativeBadge,
      },
    ];
  }, [effectiveKind, availableYtQualities, isCloudinary, nativeVideoHeight]);

  const activeQualityLabel = useMemo(() => {
    if (selectedQuality === "auto") {
      if (effectiveKind === "youtube" && actualYtQuality) {
        return formatQualityLabel(actualYtQuality).shortLabel;
      }
      if (!isCloudinary && effectiveKind === "video" && nativeVideoHeight > 0) {
        return `${nativeVideoHeight}p`;
      }
      return "Auto";
    }
    return formatQualityLabel(selectedQuality).shortLabel;
  }, [selectedQuality, effectiveKind, actualYtQuality, isCloudinary, nativeVideoHeight]);

  const handleTogglePlay = () => {
    if (openMenu !== "none") {
      setOpenMenu("none");
      return;
    }
    if (effectiveKind === "video" && htmlVideoRef.current) {
      if (htmlVideoRef.current.paused) {
        void htmlVideoRef.current.play();
      } else {
        htmlVideoRef.current.pause();
      }
      return;
    }
    if (effectiveKind === "youtube" && ytPlayerRef.current) {
      if (isPlaying) {
        ytPlayerRef.current.pauseVideo?.();
      } else {
        ytPlayerRef.current.playVideo?.();
      }
    }
  };

  const handleSeek = (nextSec: number) => {
    const clamped = Math.max(0, Math.min(durationSec || 0, nextSec));
    setCurrentSec(clamped);
    if (effectiveKind === "video" && htmlVideoRef.current) {
      htmlVideoRef.current.currentTime = clamped;
    } else if (effectiveKind === "youtube" && ytPlayerRef.current) {
      ytPlayerRef.current.seekTo?.(clamped, true);
    }
  };

  const handleSpeedSelect = (nextRate: number) => {
    setPlaybackRate(nextRate);
    setOpenMenu("none");
    if (effectiveKind === "video" && htmlVideoRef.current) {
      htmlVideoRef.current.playbackRate = nextRate;
    } else if (effectiveKind === "youtube" && ytPlayerRef.current) {
      ytPlayerRef.current.setPlaybackRate?.(nextRate);
    }
  };

  const handleQualitySelect = (nextQuality: VideoQualityValue) => {
    setOpenMenu("none");
    if (nextQuality === selectedQuality) return;

    if (effectiveKind === "video" && isCloudinary && htmlVideoRef.current) {
      pendingHtmlResumeRef.current = {
        time: htmlVideoRef.current.currentTime || currentSec,
        playing: !htmlVideoRef.current.paused,
        rate: playbackRate,
      };
      setSelectedQuality(nextQuality);
      return;
    }

    setSelectedQuality(nextQuality);
    if (effectiveKind === "youtube" && ytPlayerRef.current) {
      const targetQ = nextQuality === "auto" ? "default" : nextQuality;
      try {
        ytPlayerRef.current.setPlaybackQuality?.(targetQ);
        ytPlayerRef.current.setPlaybackQualityRange?.(targetQ, targetQ);
        if (nextQuality !== "auto" && typeof ytPlayerRef.current.loadVideoById === "function" && parsed.youtubeId) {
          const cur = Number(ytPlayerRef.current.getCurrentTime?.() || currentSec || 0);
          const wasPlaying = isPlaying;
          ytPlayerRef.current.loadVideoById({
            videoId: parsed.youtubeId,
            startSeconds: cur,
            suggestedQuality: targetQ,
          });
          if (!wasPlaying) {
            setTimeout(() => {
              ytPlayerRef.current?.pauseVideo?.();
            }, 350);
          }
          if (playbackRate !== 1) {
            setTimeout(() => {
              ytPlayerRef.current?.setPlaybackRate?.(playbackRate);
            }, 250);
          }
        }
      } catch {}
    }
  };

  const handleToggleMute = () => {
    const nextMute = !muted;
    setMuted(nextMute);
    if (effectiveKind === "video" && htmlVideoRef.current) {
      htmlVideoRef.current.muted = nextMute;
    } else if (effectiveKind === "youtube" && ytPlayerRef.current) {
      if (nextMute) ytPlayerRef.current.mute?.();
      else ytPlayerRef.current.unMute?.();
    }
  };

  const handleToggleFullscreen = async () => {
    if (isFallbackFullscreen) {
      setIsFallbackFullscreen(false);
      setIsRotatedLandscape(false);
      try {
        (screen.orientation as any)?.unlock?.();
      } catch {}
      return;
    }
    if (isNativeFullscreen) {
      await safeExitFullscreen();
      setIsRotatedLandscape(false);
      try {
        (screen.orientation as any)?.unlock?.();
      } catch {}
      return;
    }
    if (containerRef.current) {
      const ok = await safeRequestFullscreen(containerRef.current);
      if (!ok) {
        setIsFallbackFullscreen(true);
      }
      try {
        await (screen.orientation as any)?.lock?.("landscape");
      } catch {}
    }
  };

  // Trigger playback when parent enables autoPlay on an already-mounted video (e.g. post-unlock),
  // applying once per autoPlay/lesson transition so manual pause is respected.
  useEffect(() => {
    if (!autoPlay) {
      autoPlayAppliedRef.current = false;
      return;
    }
    if (autoPlayAppliedRef.current) return;
    if (effectiveKind === "video" && htmlVideoRef.current) {
      autoPlayAppliedRef.current = true;
      setShowCenterIcon(false);
      if (htmlVideoRef.current.paused) {
        void htmlVideoRef.current.play().catch(() => {});
      }
    } else if (effectiveKind === "youtube" && ytPlayerRef.current) {
      autoPlayAppliedRef.current = true;
      setShowCenterIcon(false);
      try {
        ytPlayerRef.current.playVideo?.();
      } catch {}
    }
  }, [autoPlay, lessonId, effectiveKind]);

  // Waiting briefly for Drive direct stream probe before falling back or upgrading to native player
  if (parsed.isDrive && driveStreamResolving && !driveStreamUrl && !driveStreamFailed) {
    return (
      <div
        ref={containerRef}
        className="relative w-full aspect-video bg-black overflow-hidden select-none flex flex-col items-center justify-center text-white/80 gap-2.5"
      >
        <div className="w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full animate-spin" />
        <span className="text-xs font-bold">Đang chuẩn bị trình phát DkTEST...</span>
      </div>
    );
  }

  // Drive or fallback external iframe:
  // Always uses a 1024x576 (16:9) desktop virtual stage when narrower than 1024px so Google Drive
  // keeps its clean single-row bottom scrub bar instead of breaking into 2-row compact controls.
  // Corner [↗] blocker stays transparent until hovered, and Fullscreen icon sits cleanly at bottom-right.
  if (effectiveKind === "iframe" || (effectiveKind === "youtube" && ytApiFallback)) {
    const driveSrc =
      autoPlay && parsed.embedUrl && !/[?&]autoplay=/i.test(parsed.embedUrl)
        ? `${parsed.embedUrl}${parsed.embedUrl.includes("?") ? "&" : "?"}autoplay=1`
        : parsed.embedUrl;
    const blockPointerEvent = (e: React.SyntheticEvent) => {
      e.preventDefault();
      e.stopPropagation();
    };

    const isPortraitViewport = viewportSize.width < viewportSize.height;
    const activeRotate = isFullscreen && isRotatedLandscape && isPortraitViewport;
    const fsAvailW = Math.max(240, viewportSize.width);
    const fsAvailH = Math.max(180, viewportSize.height);
    const fittedFsBox = isFullscreen
      ? activeRotate
        ? computeFittedVideoBox(fsAvailH, fsAvailW)
        : computeFittedVideoBox(fsAvailW, fsAvailH)
      : null;

    const targetBoxWidth = fittedFsBox ? fittedFsBox.width : containerWidth;
    const useVirtualDesktopStage =
      targetBoxWidth > 0 && targetBoxWidth < VIRTUAL_IFRAME_THRESHOLD_WIDTH;
    const iframeScale = useVirtualDesktopStage ? targetBoxWidth / VIRTUAL_IFRAME_STAGE_WIDTH : 1;
    const hasWideSideMargins = Boolean(
      isFullscreen && fittedFsBox && !activeRotate && fsAvailW - fittedFsBox.width >= 88
    );

    return (
      <div
        ref={containerRef}
        className={`relative w-full max-w-full bg-black overflow-hidden select-none flex items-center justify-center ${
          isFallbackFullscreen
            ? "fixed inset-0 z-[9995]"
            : isNativeFullscreen
            ? "h-full"
            : "aspect-video"
        }`}
        onContextMenu={(e) => e.preventDefault()}
      >
        <div
          className={`relative bg-black overflow-hidden shrink-0 ${
            isFullscreen ? "" : "w-full h-full"
          }`}
          style={
            fittedFsBox
              ? {
                  width: `${fittedFsBox.width}px`,
                  height: `${fittedFsBox.height}px`,
                  ...(activeRotate
                    ? { transform: "rotate(90deg)", transformOrigin: "center center" }
                    : {}),
                }
              : undefined
          }
        >
          <div
            className={
              useVirtualDesktopStage
                ? "absolute top-0 left-0 origin-top-left overflow-hidden"
                : "relative w-full h-full overflow-hidden"
            }
            style={
              useVirtualDesktopStage
                ? {
                    width: `${VIRTUAL_IFRAME_STAGE_WIDTH}px`,
                    height: `${VIRTUAL_IFRAME_STAGE_HEIGHT}px`,
                    transform: `scale(${iframeScale})`,
                  }
                : undefined
            }
          >
            <iframe
              key={driveSrc}
              src={driveSrc}
              title={title}
              referrerPolicy="strict-origin-when-cross-origin"
              sandbox={
                parsed.isDrive || parsed.kind === "iframe"
                  ? "allow-scripts allow-same-origin allow-forms allow-presentation"
                  : undefined
              }
              className="block w-full h-full border-0"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            />
            {/* Hover-only corner shield covering Drive [↗] without leaving a permanent box on screen */}
            <div
              role="presentation"
              aria-label="Vùng được DkTEST bảo vệ"
              onClick={blockPointerEvent}
              onMouseDown={blockPointerEvent}
              onPointerDown={blockPointerEvent}
              onTouchStart={blockPointerEvent}
              onDoubleClick={blockPointerEvent}
              onContextMenu={blockPointerEvent}
              className={`absolute top-0 right-0 z-20 rounded-bl-2xl bg-transparent hover:bg-slate-950/90 text-transparent hover:text-blue-200 flex items-center justify-center transition-colors duration-150 cursor-default select-none pointer-events-auto ${
                useVirtualDesktopStage ? "w-[86px] h-[72px]" : "w-[78px] h-[60px]"
              }`}
            >
              <ShieldCheck
                className={
                  useVirtualDesktopStage
                    ? "w-5 h-5 pointer-events-none"
                    : "w-4 h-4 pointer-events-none"
                }
              />
            </div>
          </div>
        </div>

        {/* Live Paid-Video Preview Countdown Pill (iframe mode) */}
        {activePreviewLimit > 0 && (
          <div
            className={`absolute top-2.5 left-2.5 z-30 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-black backdrop-blur-md border shadow-lg pointer-events-none tabular-nums ${
              previewRemainingSec <= 30
                ? "bg-rose-600/90 text-white border-rose-300/50 animate-pulse"
                : "bg-slate-950/80 text-amber-300 border-amber-400/40"
            }`}
          >
            <Clock className="w-3.5 h-3.5 shrink-0" />
            <span>Xem thử miễn phí • Còn {formatPreviewCountdown(previewRemainingSec)}</span>
          </div>
        )}

        {/* Bottom-right compact Fullscreen (+ portrait Rotate) icons matching YouTube placement */}
        <div
          className={`absolute z-30 flex items-center gap-1.5 ${
            hasWideSideMargins
              ? "bottom-3 right-3"
              : "bottom-8 right-2 sm:bottom-[68px] sm:right-3"
          }`}
        >
          {isFullscreen && isPortraitViewport && (
            <button
              type="button"
              onClick={() => setIsRotatedLandscape((r) => !r)}
              aria-label={activeRotate ? "Quay về màn hình dọc" : "Xoay ngang toàn màn hình"}
              title={activeRotate ? "Quay về màn hình dọc" : "Xoay ngang toàn màn hình"}
              className="w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-slate-950/70 hover:bg-blue-600 text-white/95 border border-white/15 backdrop-blur-xs flex items-center justify-center shadow-lg transition-colors cursor-pointer"
            >
              <RotateCw className="w-4 h-4" />
            </button>
          )}

          <button
            type="button"
            onClick={() => void handleToggleFullscreen()}
            aria-label={isFullscreen ? "Thu nhỏ trình phát" : "Mở toàn màn hình"}
            title={isFullscreen ? "Thu nhỏ trình phát" : "Mở toàn màn hình"}
            className="w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-slate-950/70 hover:bg-blue-600 text-white/95 border border-white/15 backdrop-blur-xs flex items-center justify-center shadow-lg transition-colors cursor-pointer"
          >
            {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
          </button>
        </div>
      </div>
    );
  }

  // Custom DkTEST Video Player (supports MP4/Cloudinary, direct Drive stream AND YouTube YT.Player seamlessly)
  const progressPct = durationSec > 0 ? Math.min(100, (currentSec / durationSec) * 100) : 0;

  return (
    <div
      ref={containerRef}
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.code === "Escape") {
          if (openMenu !== "none") {
            e.preventDefault();
            setOpenMenu("none");
            return;
          }
          if (isFallbackFullscreen) {
            e.preventDefault();
            setIsFallbackFullscreen(false);
            return;
          }
        }
        if (e.code === "Space") {
          e.preventDefault();
          handleTogglePlay();
        } else if (e.code === "ArrowLeft") {
          e.preventDefault();
          handleSeek(currentSec - 10);
        } else if (e.code === "ArrowRight") {
          e.preventDefault();
          handleSeek(currentSec + 10);
        }
      }}
      onContextMenu={(e) => e.preventDefault()}
      className={`group relative w-full max-w-full bg-black overflow-hidden select-none focus:outline-none ${
        isFallbackFullscreen
          ? "fixed inset-0 z-[9995] flex items-center justify-center"
          : isNativeFullscreen
          ? "h-full"
          : "aspect-video"
      }`}
    >
      {effectiveKind === "video" ? (
        <video
          ref={htmlVideoRef}
          key={activeHtmlVideoSrc}
          src={activeHtmlVideoSrc}
          playsInline
          preload="metadata"
          controls={false}
          controlsList="nodownload noplaybackrate"
          disablePictureInPicture
          onClick={handleTogglePlay}
          onLoadedMetadata={(e) => {
            driveVideoLoadedRef.current = true;
            setIsVideoBuffering(false);
            const v = e.currentTarget;
            if (v.videoHeight > 0 && selectedQuality === "auto") {
              setNativeVideoHeight(v.videoHeight);
            }
            const d = Math.round(Number(v.duration) || 0);
            if (d > 0) {
              setDurationSec(d);
              if (!durationNotifiedRef.current) {
                durationNotifiedRef.current = true;
                onDetectedDurationRef.current?.(d);
              }
            }
            const resume = pendingHtmlResumeRef.current;
            if (resume) {
              pendingHtmlResumeRef.current = null;
              v.playbackRate = resume.rate;
              if (resume.time > 0 && d > 0) {
                v.currentTime = Math.min(resume.time, Math.max(0, d - 0.5));
              }
              if (resume.playing) {
                void v.play().catch(() => {});
              }
            } else {
              v.playbackRate = playbackRateRef.current;
              const initSec = initialSecondsRef.current;
              if (initSec > 5 && d > 0 && initSec < d - 5) {
                v.currentTime = initSec;
              }
              if (autoPlayRef.current) {
                autoPlayAppliedRef.current = true;
                setShowCenterIcon(false);
                void v.play().catch(() => {});
              }
            }
          }}
          onLoadedData={() => {
            driveVideoLoadedRef.current = true;
            setIsVideoBuffering(false);
          }}
          onCanPlay={() => {
            driveVideoLoadedRef.current = true;
            setIsVideoBuffering(false);
          }}
          onWaiting={() => {
            if (!htmlVideoRef.current?.paused) {
              setIsVideoBuffering(true);
            }
          }}
          onPlaying={() => {
            setIsVideoBuffering(false);
          }}
          onError={() => {
            setIsVideoBuffering(false);
            if (usingDriveNativeVideo) {
              setDriveStreamFailed(true);
              return;
            }
            // Gracefully fall back to original URL if dynamic quality transform fails
            if (selectedQuality !== "auto") {
              setSelectedQuality("auto");
            }
          }}
          onTimeUpdate={(e) => {
            const v = e.currentTarget;
            const cur = Math.floor(v.currentTime || 0);
            const rawDur = Number(v.duration);
            const dur = Number.isFinite(rawDur) && rawDur > 0 ? Math.round(rawDur) : durationSec || 0;
            setCurrentSec(cur);
            if (cur > 0) {
              onWatchProgressRef.current?.(cur, dur, dur > 0 && cur >= dur * 0.9);
            }
          }}
          onPlay={() => {
            setIsPlaying(true);
            setShowCenterIcon(false);
          }}
          onPause={() => {
            setIsPlaying(false);
            setIsVideoBuffering(false);
          }}
          onEnded={() => {
            setIsPlaying(false);
            setIsVideoBuffering(false);
            onWatchProgressRef.current?.(durationSec, durationSec, true);
          }}
          className="w-full h-full object-contain cursor-pointer"
        />
      ) : (
        <>
          <div
            ref={ytHostRef}
            className="w-full h-full pointer-events-none flex items-center justify-center [&>div]:!w-full [&>div]:!h-full [&>iframe]:!w-full [&>iframe]:!h-full [&>iframe]:!max-w-full [&>iframe]:block"
          />
          {/* Transparent tap layer so clicking anywhere toggles DkTEST play/pause or closes open popover */}
          <div
            onClick={handleTogglePlay}
            onDoubleClick={() => {
              if (openMenu === "none") void handleToggleFullscreen();
            }}
            className="absolute inset-0 bottom-12 sm:bottom-14 z-10 cursor-pointer"
          />
        </>
      )}

      {/* Live Paid-Video Preview Countdown Pill (native video / YouTube mode) */}
      {activePreviewLimit > 0 && (
        <div
          className={`absolute top-2.5 left-2.5 z-30 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-black backdrop-blur-md border shadow-lg pointer-events-none tabular-nums ${
            previewRemainingSec <= 30
              ? "bg-rose-600/90 text-white border-rose-300/50 animate-pulse"
              : "bg-slate-950/80 text-amber-300 border-amber-400/40"
          }`}
        >
          <Clock className="w-3.5 h-3.5 shrink-0" />
          <span>
            {isPlaying
              ? `Xem thử miễn phí • Còn ${formatPreviewCountdown(previewRemainingSec)}`
              : `Xem thử tạm dừng • Còn ${formatPreviewCountdown(previewRemainingSec)}`}
          </span>
        </div>
      )}

      {/* Non-blocking buffering indicator when actively streaming */}
      {effectiveKind === "video" && isVideoBuffering && isPlaying && (
        <div className="pointer-events-none absolute inset-0 bottom-12 sm:bottom-14 z-10 flex items-center justify-center">
          <div className="w-9 h-9 rounded-full bg-slate-950/70 flex items-center justify-center">
            <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
          </div>
        </div>
      )}

      {/* Center Quick-Seek (-10s / Play / +10s) Overlay when idle/paused */}
      {(!isPlaying || showCenterIcon) && openMenu === "none" && (
        <div
          onClick={handleTogglePlay}
          className="absolute inset-0 bottom-12 sm:bottom-14 z-10 flex items-center justify-center gap-4 sm:gap-7 bg-black/25 hover:bg-black/30 transition-colors cursor-pointer"
        >
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              handleSeek(currentSec - 10);
            }}
            aria-label="Lùi 10 giây"
            title="Lùi 10 giây"
            className="w-10 h-10 sm:w-12 sm:h-12 rounded-full bg-slate-950/70 hover:bg-slate-950/90 border border-white/25 text-white flex flex-col items-center justify-center transition-transform active:scale-95 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            <span className="text-[9px] font-black leading-none mt-0.5">10</span>
          </button>

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              handleTogglePlay();
            }}
            aria-label="Phát video"
            className="w-12 h-12 sm:w-16 sm:h-16 rounded-full bg-blue-600/95 hover:bg-blue-500 text-white shadow-xl flex items-center justify-center transition-transform active:scale-95 cursor-pointer"
          >
            <Play className="w-6 h-6 sm:w-7 sm:h-7 fill-current ml-0.5" />
          </button>

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              handleSeek(currentSec + 10);
            }}
            aria-label="Tua tới 10 giây"
            title="Tua tới 10 giây"
            className="w-10 h-10 sm:w-12 sm:h-12 rounded-full bg-slate-950/70 hover:bg-slate-950/90 border border-white/25 text-white flex flex-col items-center justify-center transition-transform active:scale-95 cursor-pointer"
          >
            <RotateCw className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            <span className="text-[9px] font-black leading-none mt-0.5">10</span>
          </button>
        </div>
      )}

      {/* Custom DkTEST Blue Control Bar */}
      <div className="absolute inset-x-0 bottom-0 z-20 bg-gradient-to-t from-slate-950/95 via-slate-950/85 to-transparent pt-5 pb-2 px-2 sm:px-4 space-y-1.5 sm:space-y-2 transition-opacity">
        {/* Progress / Seek Slider */}
        <div className="relative flex items-center group/seek py-0.5">
          <div className="w-full h-1.5 group-hover/seek:h-2 rounded-full bg-white/25 overflow-hidden transition-all">
            <div
              className="h-full bg-blue-500 transition-all duration-150"
              style={{ width: `${progressPct}%` }}
            />
          </div>
          <input
            type="range"
            min={0}
            max={Math.max(1, durationSec)}
            value={Math.min(currentSec, Math.max(1, durationSec))}
            onChange={(e) => handleSeek(Number(e.target.value))}
            aria-label="Tua video"
            className="absolute -top-2 inset-x-0 w-full h-6 opacity-0 cursor-pointer"
          />
        </div>

        {/* Transport Controls Row */}
        <div className="flex items-center justify-between gap-1 sm:gap-2 text-white text-xs">
          <div className="flex items-center gap-0.5 sm:gap-1.5 min-w-0">
            <button
              type="button"
              onClick={handleTogglePlay}
              className="p-1 sm:p-1.5 rounded-lg hover:bg-white/15 transition-colors cursor-pointer shrink-0"
              title={isPlaying ? "Tạm dừng" : "Phát"}
            >
              {isPlaying ? <Pause className="w-4 h-4 fill-current" /> : <Play className="w-4 h-4 fill-current" />}
            </button>

            <button
              type="button"
              onClick={() => handleSeek(currentSec - 10)}
              className="p-1 sm:p-1.5 rounded-lg hover:bg-white/15 transition-colors cursor-pointer flex items-center gap-0.5 shrink-0"
              title="Lùi 10 giây"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span className="text-[9px] sm:text-[10px] font-bold">10s</span>
            </button>

            <button
              type="button"
              onClick={() => handleSeek(currentSec + 10)}
              className="p-1 sm:p-1.5 rounded-lg hover:bg-white/15 transition-colors cursor-pointer flex items-center gap-0.5 shrink-0"
              title="Tua tới 10 giây"
            >
              <RotateCw className="w-3.5 h-3.5" />
              <span className="text-[9px] sm:text-[10px] font-bold">10s</span>
            </button>

            <button
              type="button"
              onClick={handleToggleMute}
              className="p-1 sm:p-1.5 rounded-lg hover:bg-white/15 transition-colors cursor-pointer shrink-0"
              title={muted ? "Bật tiếng" : "Tắt tiếng"}
            >
              {muted || volume === 0 ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            </button>

            <span className="font-mono text-[10px] sm:text-[11px] font-bold text-slate-200 tabular-nums whitespace-nowrap pl-0.5">
              {formatDurationClock(currentSec)} / {formatDurationClock(durationSec)}
            </span>
          </div>

          <div ref={controlsMenuAreaRef} className="relative flex items-center gap-1 sm:gap-1.5 shrink-0">
            {/* Resolution / Quality List Dropdown */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setOpenMenu((m) => (m === "quality" ? "none" : "quality"))}
                className={`px-1.5 sm:px-2 py-1 rounded-lg text-[10px] sm:text-[11px] font-bold flex items-center gap-0.5 sm:gap-1 transition-colors cursor-pointer ${
                  openMenu === "quality"
                    ? "bg-blue-600 text-white"
                    : "bg-white/15 hover:bg-blue-600/80 text-white"
                }`}
                title="Chọn độ phân giải video"
                aria-expanded={openMenu === "quality"}
              >
                <SlidersHorizontal className="w-3 h-3 shrink-0 hidden sm:inline" />
                <span>{activeQualityLabel}</span>
                <ChevronUp
                  className={`w-3 h-3 transition-transform ${openMenu === "quality" ? "rotate-180" : ""}`}
                />
              </button>

              {openMenu === "quality" && (
                <div
                  role="menu"
                  aria-label="Danh sách độ phân giải"
                  className="absolute bottom-full right-0 mb-2 w-44 sm:w-52 max-h-[116px] sm:max-h-64 overflow-y-auto rounded-2xl bg-slate-900/95 backdrop-blur-md border border-white/15 shadow-2xl p-1.5 space-y-0.5 z-30"
                >
                  <div className="px-2.5 py-1 text-[10px] font-black uppercase tracking-wider text-slate-400 border-b border-white/10">
                    Độ phân giải
                  </div>
                  {qualityOptions.map((opt) => {
                    const isActive = selectedQuality === opt.value;
                    const actualNote =
                      opt.value === "auto" && effectiveKind === "youtube" && actualYtQuality
                        ? ` (${formatQualityLabel(actualYtQuality).shortLabel})`
                        : "";
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        role="menuitemradio"
                        aria-checked={isActive}
                        onClick={() => handleQualitySelect(opt.value)}
                        className={`w-full px-2.5 py-1.5 rounded-xl text-left text-xs font-bold flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                          isActive
                            ? "bg-blue-600 text-white"
                            : "text-slate-200 hover:bg-white/10"
                        }`}
                      >
                        <span className="truncate">
                          {opt.label}
                          {actualNote}
                        </span>
                        <span className="flex items-center gap-1 shrink-0">
                          {opt.badge && (
                            <span
                              className={`px-1.5 py-0.2 rounded text-[9px] font-black ${
                                isActive ? "bg-white/25 text-white" : "bg-blue-500/30 text-blue-200"
                              }`}
                            >
                              {opt.badge}
                            </span>
                          )}
                          {isActive && <Check className="w-3.5 h-3.5" />}
                        </span>
                      </button>
                    );
                  })}
                  {effectiveKind === "video" && !isCloudinary && (
                    <div className="px-2.5 pt-1 pb-0.5 text-[10px] text-slate-400 leading-snug">
                      Video phát trực tiếp đúng độ phân giải gốc.
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Playback Speed List Dropdown */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setOpenMenu((m) => (m === "speed" ? "none" : "speed"))}
                className={`px-1.5 sm:px-2 py-1 rounded-lg text-[10px] sm:text-[11px] font-black flex items-center gap-0.5 sm:gap-1 transition-colors cursor-pointer ${
                  openMenu === "speed"
                    ? "bg-blue-600 text-white"
                    : "bg-white/15 hover:bg-blue-600/80 text-white"
                }`}
                title="Chọn tốc độ phát"
                aria-expanded={openMenu === "speed"}
              >
                <Gauge className="w-3 h-3 shrink-0 hidden sm:inline" />
                <span>{playbackRate}x</span>
                <ChevronUp
                  className={`w-3 h-3 transition-transform ${openMenu === "speed" ? "rotate-180" : ""}`}
                />
              </button>

              {openMenu === "speed" && (
                <div
                  role="menu"
                  aria-label="Danh sách tốc độ phát"
                  className="absolute bottom-full right-0 mb-2 w-40 sm:w-44 max-h-[116px] sm:max-h-64 overflow-y-auto rounded-2xl bg-slate-900/95 backdrop-blur-md border border-white/15 shadow-2xl p-1.5 space-y-0.5 z-30"
                >
                  <div className="px-2.5 py-1 text-[10px] font-black uppercase tracking-wider text-slate-400 border-b border-white/10">
                    Tốc độ phát
                  </div>
                  {VIDEO_SPEED_OPTIONS.map((rate) => {
                    const isActive = playbackRate === rate;
                    return (
                      <button
                        key={rate}
                        type="button"
                        role="menuitemradio"
                        aria-checked={isActive}
                        onClick={() => handleSpeedSelect(rate)}
                        className={`w-full px-2.5 py-1.5 rounded-xl text-left text-xs font-bold flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                          isActive
                            ? "bg-blue-600 text-white"
                            : "text-slate-200 hover:bg-white/10"
                        }`}
                      >
                        <span>{rate === 1 ? "1x (Chuẩn)" : `${rate}x`}</span>
                        {isActive && <Check className="w-3.5 h-3.5 shrink-0" />}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            <span
              className="hidden md:inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-blue-600/30 border border-blue-400/30 text-[10px] font-bold text-blue-200"
              title="DkTEST Video Player"
            >
              <ShieldCheck className="w-3 h-3" />
              <span>DkTEST</span>
            </span>

            <button
              type="button"
              onClick={() => void handleToggleFullscreen()}
              className="p-1 sm:p-1.5 rounded-lg hover:bg-white/15 transition-colors cursor-pointer shrink-0"
              title={isFullscreen ? "Thoát toàn màn hình" : "Toàn màn hình"}
            >
              {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
