"use client";

import { useState } from "react";
import type { AuditResult } from "./types";
import { auditRaidEvents } from "./actions";
import EventInput from "./components/EventInput";
import EventCard from "./components/EventCard";
import CollisionSummary from "./components/CollisionSummary";

export default function Home() {
  const [result, setResult] = useState<AuditResult | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  async function handleAudit(rawInput: string) {
    setIsLoading(true);
    try {
      const data = await auditRaidEvents(rawInput);
      setResult(data);
    } catch {
      setResult({
        events: [],
        errors: [
          {
            eventId: "unknown",
            message: "An unexpected error occurred. Please try again.",
          },
        ],
        collisionCount: 0,
        duplicateCount: 0,
      });
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <div className="min-h-screen flex flex-col">
      {/* ─── Header ─────────────────────────────────────────────────────────── */}
      <header className="border-b border-border bg-surface/30 backdrop-blur-sm sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center gap-3">
            <span className="text-2xl sm:text-3xl">⚔️</span>
            <div>
              <h1 className="text-lg sm:text-xl font-bold text-foreground tracking-tight">
                Roster Collision Auditor
              </h1>
              <p className="text-xs text-muted hidden sm:block">
                WotLK 3.3.5a · Raid-Helper Integration
              </p>
            </div>
          </div>
        </div>
      </header>

      {/* ─── Main Content ───────────────────────────────────────────────────── */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
        {/* Input form */}
        <EventInput onSubmit={handleAudit} isLoading={isLoading} />

        {/* Loading skeletons */}
        {isLoading && (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {[1, 2, 3].map((i) => (
              <div key={i} className="glass-card overflow-hidden">
                <div className="px-5 py-4 border-b border-border">
                  <div className="h-5 w-48 animate-shimmer rounded" />
                  <div className="h-3 w-24 animate-shimmer rounded mt-2" />
                </div>
                <div className="p-4 space-y-3">
                  {[1, 2, 3, 4].map((j) => (
                    <div key={j} className="flex items-center gap-2">
                      <div className="w-2.5 h-2.5 rounded-full animate-shimmer" />
                      <div
                        className="h-4 animate-shimmer rounded"
                        style={{ width: `${60 + j * 15}px` }}
                      />
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Errors */}
        {result && result.errors.length > 0 && (
          <div className="space-y-2 animate-fade-in">
            {result.errors.map((err) => (
              <div
                key={err.eventId}
                className="glass-card p-4 border-danger/30 flex items-start gap-3"
              >
                <span className="text-danger text-lg">✕</span>
                <div>
                  <p className="text-sm text-danger font-semibold">
                    Error fetching Event{" "}
                    <span className="font-mono">{err.eventId}</span>
                  </p>
                  <p className="text-xs text-muted mt-1">{err.message}</p>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Collision summary */}
        {result && result.events.length > 0 && (
          <CollisionSummary
            events={result.events}
            collisionCount={result.collisionCount}
            duplicateCount={result.duplicateCount}
          />
        )}

        {/* Event grid */}
        {result && result.events.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 stagger-children">
            {result.events.map((event, index) => (
              <EventCard key={event.id} event={event} index={index} />
            ))}
          </div>
        )}

        {/* Empty state (before any search) */}
        {!result && !isLoading && (
          <div className="flex flex-col items-center justify-center py-20 text-center animate-fade-in">
            <div className="text-6xl mb-4 opacity-30">🛡️</div>
            <h2 className="text-lg font-semibold text-muted mb-2">
              Ready to Audit
            </h2>
            <p className="text-sm text-muted/60 max-w-md">
              Load your upcoming server events to automatically cross-reference sign-ups
              and detect roster collisions across your split raids.
            </p>
            <div className="mt-6 grid grid-cols-3 gap-3 text-xs text-muted/40">
              <div className="glass-card px-3 py-2 text-center">
                <div className="text-lg mb-1">📡</div>
                Auto-Fetch
              </div>
              <div className="glass-card px-3 py-2 text-center">
                <div className="text-lg mb-1">🔍</div>
                Detect Dupes
              </div>
              <div className="glass-card px-3 py-2 text-center">
                <div className="text-lg mb-1">⚠️</div>
                Flag Collisions
              </div>
            </div>
          </div>
        )}
      </main>

      {/* ─── Footer ─────────────────────────────────────────────────────────── */}
      <footer className="border-t border-border py-4 mt-auto">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <p className="text-xs text-muted/50 text-center">
            Roster Collision Auditor · Powered by{" "}
            <a
              href="https://raid-helper.dev"
              target="_blank"
              rel="noopener noreferrer"
              className="text-accent/60 hover:text-accent transition-colors"
            >
              Raid-Helper API
            </a>
          </p>
        </div>
      </footer>
    </div>
  );
}
