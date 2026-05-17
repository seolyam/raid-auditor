import type { NormalizedPlayer } from "../types";
import { CLASS_COLORS } from "../types";

interface PlayerRowProps {
  player: NormalizedPlayer;
}

export default function PlayerRow({ player }: PlayerRowProps) {
  const classColor = CLASS_COLORS[player.className] ?? "#8b949e";
  const { draftStatus } = player;

  // Row styling based on draft status
  const rowClasses = (() => {
    switch (draftStatus) {
      case "drafted":
        return "drafted-row";
      case "collision":
        return "collision-row";
      case "signed":
        return "duplicate-row";
      default:
        return "hover:bg-surface-hover/50";
    }
  })();

  return (
    <div
      className={`flex items-center justify-between gap-2 px-3 py-2 rounded-lg
                  transition-all duration-200 group ${rowClasses}`}
    >
      {/* Player info */}
      <div className="flex items-center gap-2.5 min-w-0">
        {/* Class color dot */}
        <span
          className="w-2.5 h-2.5 rounded-full shrink-0"
          style={{
            backgroundColor: classColor,
            boxShadow: `0 0 6px ${classColor}44`,
          }}
        />

        {/* Name */}
        <span
          className="font-medium text-sm truncate"
          style={{ color: classColor }}
        >
          {player.name}
        </span>

        {/* Spec badge */}
        {player.specName && (
          <span className="text-xs text-muted/60 bg-surface px-1.5 py-0.5 rounded hidden sm:inline-block">
            {player.specName}
          </span>
        )}
      </div>

      {/* Status badges */}
      <div className="shrink-0 flex items-center gap-1.5">
        {/* DRAFTED — green badge with group info */}
        {draftStatus === "drafted" && player.draftInfo && (
          <span className="text-[11px] px-2 py-0.5 rounded-md bg-success/15 text-success font-semibold border border-success/25 whitespace-nowrap">
            ROSTERED · {player.draftInfo.groupName}
          </span>
        )}

        {/* COLLISION — red badge with other event name */}
        {draftStatus === "collision" && player.draftedElsewhere && (
          <div className="tooltip-container shrink-0">
            <span className="text-[11px] px-2 py-0.5 rounded-md bg-danger/15 text-danger font-semibold border border-danger/30 whitespace-nowrap flex items-center gap-1 animate-collision-pulse">
              <span>⚠️</span>
              <span className="hidden sm:inline">DRAFTED IN {player.draftedElsewhere.eventTitle}</span>
              <span className="sm:hidden">CONFLICT</span>
            </span>
            <div className="tooltip-content">
              <div className="text-danger font-semibold mb-1">
                ⚠ Draft Collision
              </div>
              <div className="text-muted text-[11px]">
                This player is <strong className="text-success">ROSTERED</strong> in:
              </div>
              <div className="text-foreground mt-0.5">
                → {player.draftedElsewhere.eventTitle} ({player.draftedElsewhere.groupName})
              </div>
              <div className="text-muted text-[11px] mt-1.5">
                But is still signed up here. Remove or bench this signup.
              </div>
            </div>
          </div>
        )}

        {/* DUPLICATE SIGNUP — yellow subtle badge */}
        {draftStatus === "signed" && player.collisions.length > 0 && (
          <div className="tooltip-container shrink-0">
            <span className="text-[11px] px-2 py-0.5 rounded-md bg-warning/10 text-warning/80 font-medium border border-warning/20 whitespace-nowrap">
              Duplicate
            </span>
            <div className="tooltip-content">
              <div className="text-warning font-semibold mb-1">
                Multi-Event Signup
              </div>
              <div className="text-muted text-[11px]">
                Also signed up in:
              </div>
              {player.collisions.map((c) => (
                <div key={c.eventId} className="text-foreground mt-0.5">
                  → {c.eventTitle}
                </div>
              ))}
              <div className="text-muted text-[11px] mt-1.5">
                Not flagged — not drafted in any event.
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
