import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { isChunkLoadError } from "../src/utils/lazyWithRetry";

describe("Module script MIME error prevention & recovery (v2.1.12)", () => {
  it("recognizes strict MIME text/html module script failures in isChunkLoadError", () => {
    expect(
      isChunkLoadError(
        new Error(
          'Failed to load module script: Expected a JavaScript-or-Wasm module script but the server responded with a MIME type of "text/html". Strict MIME type checking is enforced for module scripts per HTML spec.'
        )
      )
    ).toBe(true);
    expect(isChunkLoadError(new Error("Unable to preload CSS for /assets/index.css"))).toBe(true);
    expect(isChunkLoadError(new Error("vite:preloadError"))).toBe(true);
    expect(isChunkLoadError(new Error("Normal validation error"))).toBe(false);
  });

  it("excludes /assets/* and static .js/.mjs/.css files from vercel.json SPA index.html rewrite", () => {
    const vercelConfig = JSON.parse(
      fs.readFileSync(path.resolve(process.cwd(), "vercel.json"), "utf8")
    );
    const spaFallback = vercelConfig.rewrites.find((r: any) => r.destination === "/index.html");
    expect(spaFallback).toBeDefined();

    const regex = new RegExp(`^${spaFallback.source}$`);
    // SPA routes MUST match index.html fallback
    expect(regex.test("/admin/courses")).toBe(true);
    expect(regex.test("/student/courses/course_dgnl_vact_empire_2k9")).toBe(true);
    expect(regex.test("/login")).toBe(true);

    // Missing JS/CSS/WASM/asset files MUST NOT rewrite to index.html (must 404 cleanly instead of text/html!)
    expect(regex.test("/assets/CourseEditor-OLDHASH.js")).toBe(false);
    expect(regex.test("/assets/index-OLDHASH.css")).toBe(false);
    expect(regex.test("/assets/pdf.worker.mjs")).toBe(false);
    expect(regex.test("/sw-notifications.js")).toBe(false);
    expect(regex.test("/api/wallet/summary")).toBe(false);
  });
});
