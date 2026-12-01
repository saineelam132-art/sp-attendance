import { DEFAULT_SESSIONS, DEFAULT_TEAM_NAMES } from "./defaults";
import type { AppSettings, Branch, ClassSection, ClubEvent, Team } from "./types";

/**
 * SAMPLE DATA — used only in DEMO MODE.
 *
 * If the Supabase keys are not set in .env.local, the public pages show
 * these made-up events so you can still run and look at the website.
 * Once the database is connected, the real events are shown instead.
 * (supabase/seed.sql loads the same events into the database.)
 */

/** Helper: builds the three default teams with the given volunteer counts. */
function defaultTeams(prefix: string, counts: [number, number, number]): Team[] {
  return DEFAULT_TEAM_NAMES.map((name, i) => ({
    id: `${prefix}-team-${i + 1}`,
    name,
    coordinatorName: "",
    coordinatorTitle: "",
    coordinatorSignaturePath: null,
    volunteerCount: counts[i],
  }));
}

export const SAMPLE_EVENTS: ClubEvent[] = [
  {
    id: "evt-1",
    slug: "iot-in-modern-ac-2026",
    name: "IoT in Modern Air Conditioning Systems",
    shortDescription:
      "One-day hands-on workshop on smart sensors, connected controls and remote monitoring for AC systems.",
    description:
      "A one-day hands-on workshop where participants wired up temperature and humidity sensors, connected them to a microcontroller, and built a live dashboard to monitor and control an air-conditioning unit.\n\nThe event was run end-to-end by student volunteers across registration, technical setup, hospitality and digital media.",
    venue: "Seminar Hall, Mechanical Engineering Block, GVPCE",
    bannerUrl: null,
    startDate: "2026-10-31",
    endDate: "2026-10-31",
    workPeriodStart: "2026-10-20",
    workPeriodEnd: "2026-10-31",
    status: "completed",
    submissionOpensAt: "2026-10-31T09:00:00+05:30",
    submissionClosesAt: "2026-12-05T23:59:00+05:30",
    teams: defaultTeams("evt-1", [9, 8, 11]),
    sessions: DEFAULT_SESSIONS,
    showVolunteerWall: true,
  },
  {
    id: "evt-2",
    slug: "energy-conservation-week-2026",
    name: "Energy Conservation Week — Poster Contest",
    shortDescription:
      "Three days of posters, quizzes and stalls on saving energy in buildings and cooling systems.",
    description:
      "Students from all branches present posters on energy-efficient cooling, green buildings and smart controls. Includes a quiz round and an exhibition of refrigeration lab models.",
    venue: "Central Library Foyer, GVPCE",
    bannerUrl: null,
    startDate: "2026-11-30",
    endDate: "2026-12-02",
    workPeriodStart: "2026-11-25",
    workPeriodEnd: "2026-12-02",
    status: "ongoing",
    submissionOpensAt: "2026-11-30T09:00:00+05:30",
    submissionClosesAt: "2026-12-06T23:59:00+05:30",
    teams: defaultTeams("evt-2", [0, 0, 0]),
    sessions: DEFAULT_SESSIONS,
    showVolunteerWall: false,
  },
  {
    id: "evt-3",
    slug: "hvac-load-calculation-2027",
    name: "HVAC Load Calculation Workshop",
    shortDescription:
      "Two-day workshop on calculating cooling loads for real buildings, using industry tools.",
    description:
      "Learn how engineers decide how big an air-conditioning system should be. Day 1 covers heat gain basics; Day 2 is a hands-on session with load calculation software.",
    venue: "CAD Lab, Mechanical Engineering Block, GVPCE",
    bannerUrl: null,
    startDate: "2027-01-09",
    endDate: "2027-01-10",
    workPeriodStart: "2027-01-02",
    workPeriodEnd: "2027-01-10",
    status: "upcoming",
    submissionOpensAt: "2027-01-09T09:00:00+05:30",
    submissionClosesAt: "2027-01-13T23:59:00+05:30",
    teams: defaultTeams("evt-3", [0, 0, 0]),
    sessions: DEFAULT_SESSIONS,
    showVolunteerWall: false,
  },
  {
    id: "evt-4",
    slug: "cold-storage-industrial-visit-2027",
    name: "Industrial Visit — Cold Storage Plant",
    shortDescription:
      "See large-scale refrigeration in action at a food cold-storage facility near Visakhapatnam.",
    description:
      "A guided visit to a working cold-storage plant: compressors, condensers, ammonia refrigeration and temperature monitoring in a real industrial setting.",
    venue: "Cold storage facility, Visakhapatnam (bus from GVPCE main gate)",
    bannerUrl: null,
    startDate: "2027-02-06",
    endDate: "2027-02-06",
    workPeriodStart: "2027-02-01",
    workPeriodEnd: "2027-02-06",
    status: "upcoming",
    submissionOpensAt: "2027-02-06T09:00:00+05:30",
    submissionClosesAt: "2027-02-09T23:59:00+05:30",
    teams: defaultTeams("evt-4", [0, 0, 0]),
    sessions: DEFAULT_SESSIONS,
    showVolunteerWall: false,
  },
  {
    id: "evt-5",
    slug: "chiller-plant-expert-talk-2026",
    name: "Expert Talk: Chiller Plant Optimisation",
    shortDescription:
      "An industry expert on how large buildings cut cooling energy bills with smarter chiller plants.",
    description:
      "An evening talk by an HVAC industry professional on chiller sequencing, variable-speed pumping and how data is used to run large cooling plants efficiently.",
    venue: "Auditorium, GVPCE",
    bannerUrl: null,
    startDate: "2026-08-22",
    endDate: "2026-08-22",
    workPeriodStart: "2026-08-18",
    workPeriodEnd: "2026-08-22",
    status: "closed",
    submissionOpensAt: "2026-08-22T09:00:00+05:30",
    submissionClosesAt: "2026-08-25T23:59:00+05:30",
    teams: defaultTeams("evt-5", [6, 5, 4]),
    sessions: DEFAULT_SESSIONS,
    showVolunteerWall: false,
  },
];

/* ---------- Demo-mode lists for the volunteer form ---------- */


export const SAMPLE_BRANCHES: Branch[] = [
  ["MECH", "Mechanical Engineering", "Dr. B. Govinda Rao"],
  ["MRB", "Mechanical Engineering (Robotics)", ""],
  ["CSE", "Computer Science and Engineering", ""],
  ["ECE", "Electronics and Communication Engineering", ""],
  ["EEE", "Electrical and Electronics Engineering", ""],
  ["CIVIL", "Civil Engineering", ""],
].map(([code, name, hodName], i) => ({ id: `b-${code}`, code, name, hodName, sortOrder: i + 1, isActive: true }));

export const SAMPLE_SECTIONS: ClassSection[] = SAMPLE_BRANCHES.flatMap((b) =>
  [1, 2, 3, 4].flatMap((year) =>
    ["1", "2"].map((section) => ({ id: `${b.id}-${year}-${section}`, branchId: b.id, year, section, facultyAdvisorName: "" })),
  ),
);

export const SAMPLE_SETTINGS: AppSettings = {
  chapterFacultyAdvisorName: "Dr. A. Shanmukh Sudhir",
  chapterFacultyAdvisorTitle: "Faculty Advisor, ISHRAE Student Chapter",
  teamLetterCcBranchId: "b-MECH",
  rollNoPattern: "^[A-Z0-9]{10,12}$",
  rollNoHint: "10–12 letters/digits, e.g. 323103210001",
  presidentName: "",
  presidentTitle: "President, ISHRAE Student Chapter",
  presidentSignaturePath: null,
  facultySignaturePath: null,
};
