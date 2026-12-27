"use client";

import { useEffect } from "react";

// Counts one visit per browser per day. No cookies; nothing about the visitor is sent or stored.
export function VisitBeacon() {
  useEffect(() => {
    if (navigator.webdriver) return; // Playwright and other automated browsers
    const today = new Date().toISOString().slice(0, 10);
    try {
      if (localStorage.getItem("visit-counted") === today) return;
      localStorage.setItem("visit-counted", today);
    } catch {
      // Storage blocked: count the visit anyway.
    }
    fetch("/api/visit", { method: "POST", keepalive: true }).catch(() => {});
  }, []);
  return null;
}
