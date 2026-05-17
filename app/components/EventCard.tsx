import type { ProcessedEvent } from "../types";
import { CLASS_COLORS, CLASS_ORDER } from "../types";
import PlayerRow from "./PlayerRow";

interface EventCardProps {
  event: ProcessedEvent;
  index: number;
}

export default function EventCard({ event, index }: EventCardProps) {
  // Sort classes in the defined order, with unknown classes at the end
  const sortedClasses = Object.keys(event.playersByClass).sort((a, b) => {
    const ia = CLASS_ORDER.indexOf(a);
    const ib = CLASS_ORDER.indexOf(b);
    return (ia === -1 ? 999 : ia) - (ib === -1 ? 999 : ib);
  });

  // Count collisions (drafted elsewhere) in this event
  const collisionCount = Object.values(event.playersByClass)
    .flat()
    .filter((p) => p.draftStatus === "collision").length;

  // Count duplicate signups (signed in multiple, drafted in none)
  const duplicateCount = Object.values(event.playersByClass)
    .flat()
    .filter((p) => p.draftStatus === "signed").length;

  // Format event time
  const eventTime = event.startTime
    ? new Date(event.startTime * 1000).toLocaleString("en-US", {
        weekday: "short",
        month: "short",
        day: "numeric",
        hour: "numeric",
        minute: "2-digit",
      })
    : null;

  return (
    <div
      className="glass-card overflow-hidden transition-all duration-300 hover:scale-[1.01]"
      style={{ animationDelay: `${index * 80}ms` }}
    >
      {/* Header */}
      <div className="px-5 py-4 border-b border-border bg-surface/50">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h3 className="font-bold text-base text-foreground truncate">
              {event.title}
            </h3>
            <div className="flex items-center gap-3 mt-1.5">
              <span className="text-xs text-muted font-mono">
                ID: {event.id}
              </span>
              {eventTime && (
                <span className="text-xs text-muted">📅 {eventTime}</span>
              )}
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0 flex-wrap justify-end">
            {/* Player count badge */}
            <span className="text-xs px-2 py-1 rounded-md bg-accent/10 text-accent font-semibold">
              {event.totalSignUps} signed
            </span>
            {/* Drafted count badge */}
            {event.hasCompData && (
              <span className="text-xs px-2 py-1 rounded-md bg-success/10 text-success font-semibold">
                {event.draftedCount} rostered
              </span>
            )}
            {/* No comp data indicator */}
            {!event.hasCompData && (
              <span className="text-xs px-2 py-1 rounded-md bg-muted/10 text-muted/50 font-medium" title="Comp Tool not configured for this event">
                No comp
              </span>
            )}
            {/* Collision badge */}
            {collisionCount > 0 && (
              <span className="text-xs px-2 py-1 rounded-md bg-danger/10 text-danger font-semibold animate-collision-pulse">
                {collisionCount} ⚠️
              </span>
            )}
            {/* Duplicate badge */}
            {duplicateCount > 0 && collisionCount === 0 && (
              <span className="text-xs px-2 py-1 rounded-md bg-warning/10 text-warning/70 font-medium">
                {duplicateCount} dupes
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Class groups */}
      <div className="p-4 space-y-4">
        {sortedClasses.length === 0 ? (
          <p className="text-muted text-sm text-center py-4">
            No active sign-ups
          </p>
        ) : (
          sortedClasses.map((className) => {
            const players = event.playersByClass[className];
            const classColor = CLASS_COLORS[className] ?? "#8b949e";

            return (
              <div key={className}>
                {/* Class header */}
                <div className="flex items-center gap-2 mb-2">
                  <div
                    className="w-1 h-4 rounded-full"
                    style={{ backgroundColor: classColor }}
                  />
                  <span
                    className="text-xs font-bold uppercase tracking-wider"
                    style={{ color: classColor }}
                  >
                    {className}
                  </span>
                  <span className="text-xs text-muted/50 font-mono">
                    ({players.length})
                  </span>
                </div>

                {/* Player list */}
                <div className="space-y-1 ml-3">
                  {players.map((player) => (
                    <PlayerRow
                      key={`${player.userId}-${player.className}`}
                      player={player}
                    />
                  ))}
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
