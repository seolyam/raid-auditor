// ─── Raid-Helper API v4 Response Types ──────────────────────────────────────

export interface RaidHelperSignUp {
  userId: string;
  name: string;
  className: string;
  cClassName: string;
  specName: string;
  cSpecName?: string;
  roleName?: string;
  cRoleName?: string;
  status: string;
  entryTime: number;
  position: number;
  id: number;
}

export interface ServerEvent {
  id: string;
  title: string;
  startTime: number;
  endTime: number;
  channelName: string;
}

export interface ServerEventsResponse {
  pages: number;
  currentPage: number;
  eventCountOverall: number;
  eventCountTransmitted: number;
  postedEvents: ServerEvent[];
}

export interface RaidHelperEventResponse {
  id: string;
  title: string;
  displayTitle?: string;
  description: string;
  startTime: number;
  endTime: number;
  date: string;
  signUps: RaidHelperSignUp[];
  channelName?: string;
  serverId?: string;
}

// ─── Comp Tool API Response ─────────────────────────────────────────────────

export interface CompSlot {
  id: string;           // Discord userId of the player in this slot
  name: string;
  className: string;
  specName: string;
  color: string;
  groupNumber: number;
  slotNumber: number;
  isConfirmed: string;  // "unconfirmed" | "confirmed"
  classEmoteId?: string;
  specEmoteId?: string;
}

export interface CompGroup {
  name: string;
  position: number;
}

export interface CompResponse {
  id: string;
  title: string;
  slots: CompSlot[];
  groups: CompGroup[];
  groupCount: number;
  slotCount: number;
  editPermissions: string;
  classes?: unknown;
  dividers?: unknown;
  showRoles?: boolean;
  showClasses?: boolean;
}

// ─── Normalized / Processed Types ───────────────────────────────────────────

export interface DraftInfo {
  eventId: string;
  eventTitle: string;
  groupNumber: number;
  groupName: string;
}

export interface CollisionInfo {
  eventId: string;
  eventTitle: string;
}

export type DraftStatus = "drafted" | "collision" | "signed" | "clean";

export interface NormalizedPlayer {
  userId: string;
  name: string;
  className: string;      // The actual WoW class (resolved from Tank meta-class)
  displayClass: string;   // What Raid-Helper shows as className
  specName: string;
  roleName: string;
  status: string;
  draftStatus: DraftStatus;
  draftInfo?: DraftInfo;           // If this player IS drafted in THIS event
  draftedElsewhere?: DraftInfo;    // If this player is drafted in ANOTHER event
  collisions: CollisionInfo[];     // Legacy: other events where this userId appears
}

export interface ProcessedEvent {
  id: string;
  title: string;
  startTime: number;
  playersByClass: Record<string, NormalizedPlayer[]>;
  totalSignUps: number;
  draftedCount: number;
  hasCompData: boolean;
}

export interface AuditResult {
  events: ProcessedEvent[];
  errors: { eventId: string; message: string }[];
  collisionCount: number;     // Total draft collisions (drafted in A, signed in B)
  duplicateCount: number;     // Signed in multiple events but drafted in none
}

// ─── WoW WotLK Class Colors ────────────────────────────────────────────────

export const CLASS_COLORS: Record<string, string> = {
  "Death Knight": "#C41E3A",
  DK: "#C41E3A",
  Druid: "#FF7C0A",
  Hunter: "#A9D271",
  Mage: "#3FC7EB",
  Paladin: "#F48CBA",
  Priest: "#FFFFFF",
  Rogue: "#FFF468",
  Shaman: "#0070DE",
  Warlock: "#8788EE",
  Warrior: "#C79C6E",
  // Raid-Helper meta-classes (use neutral colors)
  Tank: "#8b949e",
  Bench: "#484f58",
  Absence: "#484f58",
  Late: "#484f58",
  Tentative: "#484f58",
};

// Class display order (tank → healer → dps feel)
export const CLASS_ORDER: string[] = [
  "DK",
  "Death Knight",
  "Warrior",
  "Paladin",
  "Druid",
  "Shaman",
  "Priest",
  "Mage",
  "Warlock",
  "Hunter",
  "Rogue",
  "Tank",
];

// Statuses/class names excluded from collision detection
// In v4, Bench/Absence/Late appear as className values, not status values
export const EXCLUDED_CLASS_NAMES: string[] = [
  "Absence",
  "Late",
  "Bench",
  "Tentative",
];
