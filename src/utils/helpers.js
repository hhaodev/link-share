// ─── Time ─────────────────────────────────────────────────────────────────────

import { Spin } from "antd";
import { useGlobal } from "../contexts/GlobalContext";
import React from "react";

export function timeAgo(input) {
  if (!input) return "";
  let date;
  if (input instanceof Date) {
    date = input;
  } else if (typeof input === "number") {
    // unix seconds (SPX) hoặc unix ms
    date = new Date(input > 1e10 ? input : input * 1000);
  } else {
    date = new Date(input);
  }
  if (isNaN(date)) return "";
  const seconds = Math.floor((Date.now() - date.getTime()) / 1000);
  if (seconds < 60) return "vừa xong";
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes} phút trước`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} giờ trước`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days} ngày trước`;
  // fallback sang ngày cụ thể nếu quá 7 ngày
  return date.toLocaleDateString("vi-VN", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
}

/**
 * Format a raw timestamp (number = unix seconds, string = ISO) to vi-VN locale.
 * @param {number|string} raw
 * @param {boolean} includeYear
 */
export function formatTime(raw, includeYear = true) {
  if (!raw) return "";
  const d = new Date(typeof raw === "number" ? raw * 1000 : raw);
  if (isNaN(d)) return String(raw);
  return d.toLocaleString("vi-VN", {
    day: "2-digit",
    month: "2-digit",
    ...(includeYear ? { year: "numeric" } : {}),
    hour: "2-digit",
    minute: "2-digit",
  });
}

/** Format a date as dd/mm/yyyy, matching the date picker display. */
export function formatDate(raw) {
  if (!raw) return "";
  const date = raw instanceof Date ? raw : new Date(raw);
  if (isNaN(date)) return "";
  const day = String(date.getDate()).padStart(2, "0");
  const month = String(date.getMonth() + 1).padStart(2, "0");
  return `${day}/${month}/${date.getFullYear()}`;
}

// ─── URL ──────────────────────────────────────────────────────────────────────

export function isValidUrl(str) {
  try {
    const url = new URL(str);
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}

const DOMAIN_MAP = {
  "s.shopee.vn": "shopee.vn",
  "shp.ee": "shopee.vn",
  "s.lazada.vn": "lazada.vn",
  "s.tiki.vn": "tiki.vn",
  "vt.tiktok.com": "tiktok.com",
  "bit.ly": null,
  "t.co": null,
};

export function getDomain(url) {
  try {
    const hostname = new URL(url).hostname.replace("www.", "");
    return DOMAIN_MAP[hostname] ?? hostname;
  } catch {
    return url;
  }
}

export const toVND = (value) => {
  const { currencyUnitGlobal = 1, loadingCurrency } = useGlobal();
  if (loadingCurrency) {
    return React.createElement(Spin, { size: "small" });
  }
  if (typeof value !== "number") return value;
  return new Intl.NumberFormat("vi-VN", {
    style: "currency",
    currency: "VND",
  }).format(value * currencyUnitGlobal);
};
