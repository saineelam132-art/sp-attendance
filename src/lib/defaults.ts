import type { SessionPreset } from "./types";

/**
 * DEFAULTS used when an admin creates a new event.
 * Admins can rename / add / remove these per event (from Phase 2).
 */

export const DEFAULT_TEAM_NAMES = [
  "Registration & Help Desk Team",
  "Technical & Hospitality Team",
  "Social Media / Digital Media Team",
];

export const DEFAULT_SESSIONS: SessionPreset[] = [
  { id: "morning", label: "Morning", startTime: "09:00", endTime: "12:00", dayValue: 0.5 },
  { id: "afternoon", label: "Afternoon", startTime: "12:00", endTime: "15:30", dayValue: 0.5 },
  { id: "full-day", label: "Full Day", startTime: "09:00", endTime: "15:30", dayValue: 1 },
  // Custom: the volunteer enters start and end time.
  // Days are auto-calculated: under 4 hours = 0.5, 4 hours or more = 1.
  // A coordinator can change the value by hand while verifying.
  { id: "custom", label: "Custom", startTime: null, endTime: null, dayValue: null },
];
