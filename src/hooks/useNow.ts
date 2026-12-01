"use client";

import { useEffect, useState } from "react";

/** The current time, refreshed every minute, so "upcoming" and "starting soon" stay right on an open page. */
export function useNow(intervalMs = 60_000) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), intervalMs);
    return () => clearInterval(id);
  }, [intervalMs]);
  return now;
}
