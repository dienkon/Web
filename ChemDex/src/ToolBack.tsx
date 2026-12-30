import React from "react";
import "./tool-heading.css";

interface ToolBackProps {
  label?: string;
  to?: string;
}

export function resolveToolParentHref(to = "/tien-ich/") {
  const parent = new URL(to, location.origin);
  try {
    if (document.referrer) {
      const previous = new URL(document.referrer);
      if (
        previous.origin === parent.origin &&
        previous.pathname === parent.pathname &&
        previous.search
      ) {
        parent.search = previous.search;
        return parent.pathname + parent.search;
      }
    }
    if (parent.pathname === "/tien-ich/") {
      const savedSearch = sessionStorage.getItem("cd-tools-search");
      if (savedSearch && savedSearch.startsWith("?")) {
        parent.search = savedSearch;
      }
    }
  } catch {
    // Direct URL entry or restricted storage always falls back to a valid parent route.
  }
  return parent.pathname + parent.search;
}

export default function ToolBack({ label = "Tiện ích", to = "/tien-ich/" }: ToolBackProps) {
  const href = resolveToolParentHref(to);
  return (
    <a
      className="cd-tool-back"
      href={href}
      aria-label={label === "Tools" ? "Back to tools" : "Quay lại tiện ích"}
    >
      <svg
        aria-hidden="true"
        width="18"
        height="18"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.1"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M19 12H5m6-6-6 6 6 6" />
      </svg>
      <span>{label}</span>
    </a>
  );
}
