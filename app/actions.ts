"use server";

import type {
  RaidHelperEventResponse,
  RaidHelperSignUp,
  CompResponse,
  CompSlot,
  ProcessedEvent,
  NormalizedPlayer,
  AuditResult,
  DraftInfo,
} from "./types";
import { EXCLUDED_CLASS_NAMES } from "./types";

// ─── Raid-Helper API v4 base URL ────────────────────────────────────────────

const API_BASE = "https://raid-helper.xyz/api/v4";

// ─── Fetch a single event from the Raid-Helper API v4 ───────────────────────

async function fetchSingleEvent(
  eventId: string
): Promise<RaidHelperEventResponse> {
  const res = await fetch(`${API_BASE}/events/${eventId}`, {
    headers: {
      "Content-Type": "application/json",
    },
    cache: "no-store",
  });

  if (!res.ok) {
    throw new Error(
      `Failed to fetch event ${eventId}: ${res.status} ${res.statusText}`
    );
  }

  return res.json();
}

// ─── Fetch comp data for an event (graceful — returns null on 404) ──────────

async function fetchCompData(eventId: string): Promise<CompResponse | null> {
  try {
    const res = await fetch(`${API_BASE}/comps/${eventId}`, {
      headers: { "Content-Type": "application/json" },
      cache: "no-store",
    });

    if (!res.ok) {
      // 404 = comp tool not opened for this event, which is expected
      return null;
    }

    return res.json();
  } catch {
    // Network errors — silently degrade
    return null;
  }
}

// ─── Check if a signup is an active roster member (not Absence/Bench/Late) ──

function isActiveSignUp(signup: RaidHelperSignUp): boolean {
  return !EXCLUDED_CLASS_NAMES.some(
    (excluded) => excluded.toLowerCase() === signup.className.toLowerCase()
  );
}

// ─── Resolve the actual WoW class from Raid-Helper's className ──────────────

function resolveWowClass(signup: RaidHelperSignUp): string {
  const cls = signup.className;

  // "Tank" is a meta-class — try to infer real class from specName
  if (cls === "Tank") {
    const spec = (signup.specName || signup.cSpecName || "").toLowerCase();
    if (spec.includes("blood") || spec.includes("frost_tank") || spec.includes("unholy_tank")) return "DK";
    if (spec.includes("protection1")) return "Paladin";
    if (spec.includes("protection")) return "Warrior";
    if (spec.includes("guardian") || spec.includes("feral")) return "Druid";
    return "Tank"; // fallback
  }

  return cls;
}

// ─── Resolve WoW class from a Comp Tool slot (same meta-class logic) ────────

function resolveWowClassFromComp(slot: CompSlot): string {
  const cls = slot.className;

  if (cls === "Tank") {
    const spec = (slot.specName || "").toLowerCase();
    if (spec.includes("blood") || spec.includes("frost_tank") || spec.includes("unholy_tank")) return "DK";
    if (spec.includes("protection1")) return "Paladin";
    if (spec.includes("protection")) return "Warrior";
    if (spec.includes("guardian") || spec.includes("feral")) return "Druid";
    return "Tank";
  }

  return cls;
}

// ─── Fetch Upcoming Events from a Server ───────────────────────────────────

export async function fetchUpcomingEvents(
  serverId: string
): Promise<{ eventIds: string[]; error?: string }> {
  try {
    const apiKey = process.env.RH_API_KEY || process.env.RH_SERVER_API_KEY;
    if (!apiKey) {
      return { eventIds: [], error: "Server API Key is missing in environment variables." };
    }

    const res = await fetch(`${API_BASE}/servers/${serverId}/events`, {
      headers: {
        Authorization: apiKey,
        "Content-Type": "application/json",
      },
      cache: "no-store",
    });

    if (!res.ok) {
      return {
        eventIds: [],
        error: `Failed to fetch server events: ${res.status} ${res.statusText}`,
      };
    }

    const data = await res.json();
    const eventsList = Array.isArray(data) ? data : data.postedEvents ?? [];

    // Filter for upcoming events (startTime > now)
    const now = Math.floor(Date.now() / 1000);
    const upcomingEvents = eventsList.filter((event: any) => event.startTime > now);

    // Limit to 10 events to prevent massive queries
    const eventIds = upcomingEvents.map((event: any) => String(event.id)).slice(0, 10);

    return { eventIds };
  } catch (err: any) {
    return { eventIds: [], error: err.message ?? "Unknown error occurred while fetching server events." };
  }
}

// ─── Main Server Action: Dual-Fetch + Smart Draft Detection ────────────────

export async function auditRaidEvents(
  rawInput: string
): Promise<AuditResult> {
  // Parse comma-separated event IDs
  const eventIds = rawInput
    .split(",")
    .map((id) => id.trim())
    .filter((id) => id.length > 0);

  if (eventIds.length === 0) {
    return { events: [], errors: [], collisionCount: 0, duplicateCount: 0 };
  }

  if (eventIds.length > 10) {
    return {
      events: [],
      errors: [
        {
          eventId: "input",
          message: "Maximum 10 event IDs allowed per audit.",
        },
      ],
      collisionCount: 0,
      duplicateCount: 0,
    };
  }

  // ─── Dual Fetch: Event Data + Comp Data (in parallel) ───────────────────
  const results = await Promise.allSettled(
    eventIds.map(async (id) => {
      const [event, comp] = await Promise.all([
        fetchSingleEvent(id),
        fetchCompData(id),
      ]);
      return { event, comp };
    })
  );

  const fetchedData: { event: RaidHelperEventResponse; comp: CompResponse | null }[] = [];
  const errors: { eventId: string; message: string }[] = [];

  results.forEach((result, index) => {
    if (result.status === "fulfilled") {
      fetchedData.push(result.value);
    } else {
      errors.push({
        eventId: eventIds[index],
        message:
          result.reason instanceof Error
            ? result.reason.message
            : "Unknown error fetching event.",
      });
    }
  });

  // ─── Build Draft Map from Comp Data ─────────────────────────────────────
  // draftMap: userId → DraftInfo (which event they're drafted in, which group)
  const draftMap = new Map<string, DraftInfo>();

  for (const { event, comp } of fetchedData) {
    if (!comp || !comp.slots) continue;

    const eventTitle = event.title ?? event.displayTitle ?? `Event ${event.id}`;

    // Build group name lookup
    const groupNames = new Map<number, string>();
    if (comp.groups) {
      for (const g of comp.groups) {
        groupNames.set(g.position, g.name);
      }
    }

    for (const slot of comp.slots) {
      if (!slot.id) continue; // Empty slots have no id

      // A player in ANY group slot in the comp tool = DRAFTED
      draftMap.set(slot.id, {
        eventId: String(event.id),
        eventTitle,
        groupNumber: slot.groupNumber,
        groupName: groupNames.get(slot.groupNumber) ?? `Group ${slot.groupNumber}`,
      });
    }
  }

  // ─── Build SignUp Presence Map ──────────────────────────────────────────
  // signUpPresence: userId → list of { eventId, eventTitle } where they signed up
  const signUpPresence = new Map<string, { eventId: string; eventTitle: string }[]>();

  for (const { event } of fetchedData) {
    const signUps = event.signUps ?? [];
    const eventTitle = event.title ?? event.displayTitle ?? `Event ${event.id}`;

    for (const signup of signUps) {
      if (!isActiveSignUp(signup)) continue;

      const existing = signUpPresence.get(signup.userId) ?? [];
      existing.push({ eventId: String(event.id), eventTitle });
      signUpPresence.set(signup.userId, existing);
    }
  }

  // ─── Build Processed Events with Smart Draft Detection ──────────────────

  let totalCollisions = 0;
  let totalDuplicates = 0;

  const processedEvents: ProcessedEvent[] = fetchedData.map(({ event, comp }) => {
    const signUps = event.signUps ?? [];
    const activeSignUps = signUps.filter(isActiveSignUp);
    const playersByClass: Record<string, NormalizedPlayer[]> = {};
    const currentEventId = String(event.id);
    const currentEventTitle = event.title ?? event.displayTitle ?? `Event ${event.id}`;
    const hasCompData = comp !== null && comp.slots !== undefined;

    // Build a set of drafted userIds for THIS event (from comp data)
    const draftedInThisEvent = new Set<string>();
    if (comp?.slots) {
      for (const slot of comp.slots) {
        if (slot.id) draftedInThisEvent.add(slot.id);
      }
    }

    // Build group name lookup for THIS event
    const groupNames = new Map<number, string>();
    if (comp?.groups) {
      for (const g of comp.groups) {
        groupNames.set(g.position, g.name);
      }
    }

    let eventDraftedCount = 0;

    for (const signup of activeSignUps) {
      const resolvedClass = resolveWowClass(signup);
      const userId = signup.userId;

      // Determine draft status
      const isDraftedHere = draftedInThisEvent.has(userId);
      const draftEntry = draftMap.get(userId);
      const isDraftedElsewhere = draftEntry && draftEntry.eventId !== currentEventId;

      // Get signup slot info if drafted in THIS event
      let draftInfoHere: DraftInfo | undefined;
      if (isDraftedHere && comp?.slots) {
        const slot = comp.slots.find((s) => s.id === userId);
        if (slot) {
          draftInfoHere = {
            eventId: currentEventId,
            eventTitle: currentEventTitle,
            groupNumber: slot.groupNumber,
            groupName: groupNames.get(slot.groupNumber) ?? `Group ${slot.groupNumber}`,
          };
          eventDraftedCount++;
        }
      }

      // Get other events this user is signed up in (for collision display)
      const otherSignUps = (signUpPresence.get(userId) ?? []).filter(
        (s) => s.eventId !== currentEventId
      );

      // Determine the player's draft status
      let draftStatus: NormalizedPlayer["draftStatus"] = "clean";

      if (isDraftedHere) {
        draftStatus = "drafted";
      } else if (isDraftedElsewhere) {
        // This is a TRUE COLLISION: drafted in another event but signed here
        draftStatus = "collision";
        totalCollisions++;
      } else if (otherSignUps.length > 0) {
        // Signed in multiple events but drafted in none = just a duplicate signup
        draftStatus = "signed";
        totalDuplicates++;
      }

      const player: NormalizedPlayer = {
        userId,
        name: signup.name,
        className: resolvedClass,
        displayClass: signup.className,
        specName: signup.specName ?? "",
        roleName: signup.roleName ?? signup.cRoleName ?? "",
        status: signup.status,
        draftStatus,
        draftInfo: draftInfoHere,
        draftedElsewhere: isDraftedElsewhere ? draftEntry : undefined,
        collisions: otherSignUps,
      };

      const cls = resolvedClass || "Unknown";
      if (!playersByClass[cls]) {
        playersByClass[cls] = [];
      }
      playersByClass[cls].push(player);
    }

    return {
      id: currentEventId,
      title: currentEventTitle,
      startTime: event.startTime ?? 0,
      playersByClass,
      totalSignUps: activeSignUps.length,
      draftedCount: eventDraftedCount,
      hasCompData,
    };
  });

  return {
    events: processedEvents,
    errors,
    collisionCount: totalCollisions,
    duplicateCount: totalDuplicates,
  };
}
