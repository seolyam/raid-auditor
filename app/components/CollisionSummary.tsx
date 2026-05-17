"use client";

import { useState } from "react";
import type { ProcessedEvent, NormalizedPlayer } from "../types";
import { CLASS_COLORS } from "../types";

interface CollisionSummaryProps {
  events: ProcessedEvent[];
  collisionCount: number;
  duplicateCount: number;
}

interface CollisionDetail {
  userId: string;
  name: string;
  className: string;
  draftedIn: string;       // Event name where they're drafted
  draftedGroup: string;    // Group name
  alsoSignedIn: string[];  // Other events they're signed up in
}

interface DuplicateDetail {
  userId: string;
  name: string;
  className: string;
  inEvents: string[];
}

export default function CollisionSummary({
  events,
  collisionCount,
  duplicateCount,
}: CollisionSummaryProps) {
  const [isExpanded, setIsExpanded] = useState(true);
  const [showDuplicates, setShowDuplicates] = useState(false);

  // Build collision details (drafted in one event, signed in another)
  const collisionMap = new Map<string, CollisionDetail>();
  // Build duplicate details (signed in multiple, drafted in none)
  const duplicateMap = new Map<string, DuplicateDetail>();

  for (const event of events) {
    for (const players of Object.values(event.playersByClass)) {
      for (const player of players) {
        const key = player.userId;

        if (player.draftStatus === "collision" && player.draftedElsewhere) {
          if (!collisionMap.has(key)) {
            collisionMap.set(key, {
              userId: player.userId,
              name: player.name,
              className: player.className,
              draftedIn: player.draftedElsewhere.eventTitle,
              draftedGroup: player.draftedElsewhere.groupName,
              alsoSignedIn: [event.title],
            });
          } else {
            const existing = collisionMap.get(key)!;
            if (!existing.alsoSignedIn.includes(event.title)) {
              existing.alsoSignedIn.push(event.title);
            }
          }
        }

        if (player.draftStatus === "signed" && player.collisions.length > 0) {
          if (!duplicateMap.has(key)) {
            duplicateMap.set(key, {
              userId: player.userId,
              name: player.name,
              className: player.className,
              inEvents: [
                event.title,
                ...player.collisions.map((c) => c.eventTitle),
              ],
            });
          }
        }
      }
    }
  }

  const uniqueCollisions = Array.from(collisionMap.values());
  const uniqueDuplicates = Array.from(duplicateMap.values());

  // No collisions AND no duplicates
  if (collisionCount === 0 && duplicateCount === 0) {
    return (
      <div className="glass-card p-5 animate-fade-in border-success/30">
        <div className="flex items-center gap-3">
          <span className="text-2xl">✅</span>
          <div>
            <h3 className="font-bold text-success">All Clear — No Conflicts</h3>
            <p className="text-sm text-muted mt-0.5">
              All {events.length} events have unique rosters. You&apos;re good
              to go!
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-3 animate-fade-in">
      {/* Draft Collisions (Critical) */}
      {collisionCount > 0 && (
        <div className="glass-card overflow-hidden border-danger/30">
          <button
            id="collision-summary-toggle"
            onClick={() => setIsExpanded(!isExpanded)}
            className="w-full px-5 py-4 flex items-center justify-between
                       hover:bg-surface-hover/30 transition-colors duration-200"
          >
            <div className="flex items-center gap-3">
              <span className="text-2xl">🚨</span>
              <div className="text-left">
                <h3 className="font-bold text-danger">
                  {uniqueCollisions.length} Draft Collision
                  {uniqueCollisions.length !== 1 ? "s" : ""} Detected
                </h3>
                <p className="text-sm text-muted mt-0.5">
                  Players rostered in one event but still signed up in another
                </p>
              </div>
            </div>
            <span
              className={`text-muted transition-transform duration-200 text-lg ${
                isExpanded ? "rotate-180" : ""
              }`}
            >
              ▼
            </span>
          </button>

          {isExpanded && (
            <div className="border-t border-border px-5 py-3 space-y-2 animate-slide-down">
              {uniqueCollisions.map((c) => {
                const classColor = CLASS_COLORS[c.className] ?? "#8b949e";
                return (
                  <div
                    key={c.userId}
                    className="flex items-start gap-3 py-2 px-3 rounded-lg bg-danger/5 border border-danger/10"
                  >
                    <span
                      className="w-2 h-2 rounded-full mt-1.5 shrink-0"
                      style={{
                        backgroundColor: classColor,
                        boxShadow: `0 0 6px ${classColor}44`,
                      }}
                    />
                    <div className="min-w-0">
                      <span className="font-semibold text-sm" style={{ color: classColor }}>
                        {c.name}
                      </span>
                      <span className="text-muted text-xs ml-2">({c.className})</span>
                      <div className="text-xs mt-0.5">
                        <span className="text-success font-medium">✓ Rostered in:</span>{" "}
                        <span className="text-foreground">{c.draftedIn}</span>
                        <span className="text-muted/60 ml-1">({c.draftedGroup})</span>
                      </div>
                      <div className="text-xs text-danger/80 mt-0.5">
                        ⚠ Also signed in: {[...new Set(c.alsoSignedIn)].join(", ")}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Duplicate Signups (Informational) */}
      {duplicateCount > 0 && (
        <div className="glass-card overflow-hidden border-warning/20">
          <button
            id="duplicate-summary-toggle"
            onClick={() => setShowDuplicates(!showDuplicates)}
            className="w-full px-5 py-4 flex items-center justify-between
                       hover:bg-surface-hover/30 transition-colors duration-200"
          >
            <div className="flex items-center gap-3">
              <span className="text-2xl">📋</span>
              <div className="text-left">
                <h3 className="font-bold text-warning/80">
                  {uniqueDuplicates.length} Duplicate Signup
                  {uniqueDuplicates.length !== 1 ? "s" : ""}
                </h3>
                <p className="text-sm text-muted mt-0.5">
                  Signed in multiple events but not drafted in any — no action needed
                </p>
              </div>
            </div>
            <span
              className={`text-muted transition-transform duration-200 text-lg ${
                showDuplicates ? "rotate-180" : ""
              }`}
            >
              ▼
            </span>
          </button>

          {showDuplicates && (
            <div className="border-t border-border px-5 py-3 space-y-2 animate-slide-down">
              {uniqueDuplicates.map((d) => {
                const classColor = CLASS_COLORS[d.className] ?? "#8b949e";
                return (
                  <div
                    key={d.userId}
                    className="flex items-start gap-3 py-2 px-3 rounded-lg bg-warning/5 border border-warning/10"
                  >
                    <span
                      className="w-2 h-2 rounded-full mt-1.5 shrink-0"
                      style={{
                        backgroundColor: classColor,
                        boxShadow: `0 0 6px ${classColor}44`,
                      }}
                    />
                    <div className="min-w-0">
                      <span className="font-semibold text-sm" style={{ color: classColor }}>
                        {d.name}
                      </span>
                      <span className="text-muted text-xs ml-2">({d.className})</span>
                      <div className="text-xs text-muted/80 mt-0.5">
                        Signed in: {[...new Set(d.inEvents)].join(" → ")}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* No collisions, only duplicates */}
      {collisionCount === 0 && duplicateCount > 0 && (
        <div className="glass-card p-5 border-success/30">
          <div className="flex items-center gap-3">
            <span className="text-2xl">✅</span>
            <div>
              <h3 className="font-bold text-success">No Draft Collisions</h3>
              <p className="text-sm text-muted mt-0.5">
                {duplicateCount} duplicate signup{duplicateCount !== 1 ? "s" : ""} found but
                no players are double-rostered. Safe to proceed!
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
