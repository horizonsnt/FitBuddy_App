import { useEffect } from "react";
import { useCurrentUser } from "@/hooks/use-current-user";
import { useApp } from "@/contexts/app-context";

const FIRED_KEY = "fitbuddy-reminders-fired";

type FiredMap = Record<string, string>;

function readFired(): FiredMap {
  try {
    const raw = localStorage.getItem(FIRED_KEY);
    return raw ? (JSON.parse(raw) as FiredMap) : {};
  } catch {
    return {};
  }
}

function writeFired(map: FiredMap) {
  try {
    localStorage.setItem(FIRED_KEY, JSON.stringify(map));
  } catch {
    /* ignore */
  }
}

function todayStr(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function nowHm(): string {
  const d = new Date();
  return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
}

function fireNotification(title: string, body: string) {
  if (typeof window === "undefined") return;
  if (!("Notification" in window)) return;
  if (Notification.permission !== "granted") return;
  try {
    new Notification(title, { body, icon: `${import.meta.env.BASE_URL}logo.svg` });
  } catch {
    /* ignore */
  }
}

/**
 * Polls every 30s and triggers browser notifications for the user's enabled
 * reminders. Each slot fires at most once per day (tracked in localStorage).
 */
export function useReminderScheduler() {
  const { data: user } = useCurrentUser();
  const { t } = useApp();

  useEffect(() => {
    if (!user) return;
    if (!user.remindersEnabled) return;
    if (typeof window === "undefined" || !("Notification" in window)) return;
    if (Notification.permission !== "granted") return;

    const tick = () => {
      const now = nowHm();
      const day = todayStr();
      const weekday = new Date().getDay();
      const fired = readFired();
      let changed = false;

      const tryFire = (key: string, title: string, body: string) => {
        const slotKey = `${day}:${key}`;
        if (fired[key] === slotKey) return;
        fireNotification(title, body);
        fired[key] = slotKey;
        changed = true;
      };

      if (user.reminderBreakfast === now) {
        tryFire("breakfast", t.reminders.notifyTitle, t.reminders.notifyBreakfast);
      }
      if (user.reminderLunch === now) {
        tryFire("lunch", t.reminders.notifyTitle, t.reminders.notifyLunch);
      }
      if (user.reminderDinner === now) {
        tryFire("dinner", t.reminders.notifyTitle, t.reminders.notifyDinner);
      }
      if (user.reminderDailyLog && now === "20:00") {
        tryFire("dailyLog", t.reminders.notifyTitle, t.reminders.notifyDailyLog);
      }
      if (
        user.reminderWeeklyWeighIn &&
        typeof user.weighInDay === "number" &&
        weekday === user.weighInDay &&
        user.weighInTime === now
      ) {
        tryFire("weighIn", t.reminders.notifyTitle, t.reminders.notifyWeighIn);
      }

      if (changed) writeFired(fired);
    };

    // Run immediately, then every 30 seconds
    tick();
    const id = window.setInterval(tick, 30_000);
    return () => window.clearInterval(id);
  }, [user, t]);
}
