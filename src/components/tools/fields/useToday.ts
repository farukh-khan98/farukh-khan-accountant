"use client";

import { useSyncExternalStore } from "react";
import { todayInIndia } from "@/lib/tools/today";

/** Pages are built ahead of time, so the first paint uses this fixed date; the real one replaces it straight away. */
const FIRST_PAINT_DATE = "2026-12-24";
const subscribe = () => () => {};

/** Today's date in India (YYYY-MM-DD). */
export const useToday = (): string => useSyncExternalStore(subscribe, () => todayInIndia(), () => FIRST_PAINT_DATE);
