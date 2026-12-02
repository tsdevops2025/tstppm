/** Shared schedule record shape used by Gantt + Calendar lenses. */

export const SCHEDULE_EVENT_TYPES = [
  "wbs",
  "milestone",
  "meeting",
  "risk",
  "issue_log",
  "procurement",
  "task",
] as const;

export type ScheduleEventType = (typeof SCHEDULE_EVENT_TYPES)[number];

export const DEPENDENCY_TYPES = ["FS", "SS", "FF", "SF"] as const;
export type DependencyType = (typeof DEPENDENCY_TYPES)[number];

export const SCHEDULE_MODES = ["AUTO", "MANUAL"] as const;
export type ScheduleModeValue = (typeof SCHEDULE_MODES)[number];

export type ScheduleDependency = {
  id: string;
  predecessorId: string;
  successorId: string;
  type: DependencyType;
  lagDays: number;
  /** Which entity graph this link belongs to */
  graph: "wbs" | "milestone";
};

export type ScheduleConflict = {
  code:
    | "AUTO_MANUAL_MISMATCH"
    | "DEP_VIOLATION"
    | "MISSING_DATES"
    | "CIRCULAR_DEP"
    | "BASELINE_SLIP";
  severity: "warning" | "error";
  message: string;
  eventId: string;
  relatedIds?: string[];
};

export type ScheduleEvent = {
  id: string;
  /** Stable key across lenses: `${type}:${id}` */
  key: string;
  projectId: string;
  projectKey: string;
  projectName: string;
  type: ScheduleEventType;
  title: string;
  code?: string | null;
  description?: string | null;
  start: string | null;
  end: string | null;
  /** Point-in-time marker (milestones, dues) */
  allDay: boolean;
  isMilestone: boolean;
  scheduleMode?: ScheduleModeValue;
  percentComplete?: number;
  parentId?: string | null;
  wbsCode?: string | null;
  dictionaryDef?: string | null;
  acceptanceCriteria?: string | null;
  responsibleRole?: string | null;
  assigneeName?: string | null;
  teamId?: string | null;
  teamName?: string | null;
  pmbokArea?: string | null;
  status?: string | null;
  /** From latest locked SCHEDULE baseline snapshot when available */
  baselineStart?: string | null;
  baselineEnd?: string | null;
  /** Computed */
  isCritical?: boolean;
  suggestedStart?: string | null;
  suggestedEnd?: string | null;
  conflicts?: ScheduleConflict[];
  /** Summary/parent roll-up bar (has children) */
  isSummary?: boolean;
  depth?: number;
  hasChildren?: boolean;
};

export type ScheduleFilterState = {
  projectIds?: string[];
  types?: ScheduleEventType[];
  person?: string | null;
  teamId?: string | null;
  pmbokArea?: string | null;
  showCriticalOnly?: boolean;
  showConflictsOnly?: boolean;
  query?: string;
};

export type ScheduleBundle = {
  events: ScheduleEvent[];
  dependencies: ScheduleDependency[];
  conflicts: ScheduleConflict[];
  criticalPathIds: string[];
  teams: { id: string; name: string; projectId: string }[];
  people: string[];
  holidays: { date: string; name: string }[];
  weekendDays: number[];
  savedViews: {
    id: string;
    name: string;
    lens: string;
    projectId: string | null;
    filters: unknown;
  }[];
  projects: { id: string; key: string; name: string }[];
};
