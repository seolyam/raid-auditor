"use client";

import { useState } from "react";
import { fetchUpcomingEvents } from "../actions";

interface EventInputProps {
  onSubmit: (rawInput: string) => void;
  isLoading: boolean;
}

export default function EventInput({ onSubmit, isLoading }: EventInputProps) {
  const [manualInput, setManualInput] = useState("");
  const [serverId, setServerId] = useState(process.env.NEXT_PUBLIC_RH_SERVER_ID || "");
  const [isManualExpanded, setIsManualExpanded] = useState(false);
  const [fetchError, setFetchError] = useState("");

  async function handleAutoFetch(e: React.FormEvent) {
    e.preventDefault();
    if (!serverId.trim() || isLoading) return;
    
    setFetchError("");
    const { eventIds, error } = await fetchUpcomingEvents(serverId);
    
    if (error) {
      setFetchError(error);
      return;
    }
    
    if (!eventIds || eventIds.length === 0) {
      setFetchError("No upcoming events found on this server.");
      return;
    }
    
    onSubmit(eventIds.join(", "));
  }

  function handleManualSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (manualInput.trim() && !isLoading) {
      onSubmit(manualInput);
    }
  }

  return (
    <div className="space-y-4">
      {/* Auto Fetch Form */}
      <form onSubmit={handleAutoFetch} className="glass-card p-6 w-full animate-fade-in border-accent/20">
        <label
          htmlFor="server-id-input"
          className="block text-sm font-semibold text-accent mb-2 uppercase tracking-wider flex items-center gap-2"
        >
          <span>📡</span> Auto-Fetch Upcoming Events
        </label>
        <p className="text-xs text-muted/70 mb-4">
          Load all upcoming events directly from your Discord Server.
        </p>
        <div className="flex flex-col sm:flex-row gap-3">
          <input
            id="server-id-input"
            type="text"
            value={serverId}
            onChange={(e) => setServerId(e.target.value)}
            placeholder="Discord Server ID"
            disabled={isLoading}
            className="flex-1 px-4 py-3 rounded-lg bg-background border border-border
                       text-foreground placeholder:text-muted/40
                       focus:outline-none focus:border-accent focus:ring-1 focus:ring-accent/30
                       transition-all duration-200 text-sm font-mono
                       disabled:opacity-50 disabled:cursor-not-allowed"
          />
          <button
            id="auto-fetch-btn"
            type="submit"
            disabled={isLoading || !serverId.trim()}
            className="px-6 py-3 rounded-lg font-semibold text-sm
                       bg-accent/15 text-accent border border-accent/30
                       hover:bg-accent/25 hover:border-accent/50
                       active:scale-[0.97]
                       disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:bg-accent/15
                       transition-all duration-200 whitespace-nowrap
                       flex items-center justify-center gap-2"
          >
            {isLoading ? (
              <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24" fill="none">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
              </svg>
            ) : (
              "Load Events"
            )}
          </button>
        </div>
        
        {fetchError && (
          <p className="mt-3 text-sm text-danger animate-fade-in flex items-center gap-1.5">
            <span>⚠</span> {fetchError}
          </p>
        )}
      </form>

      {/* Manual Fallback Toggle */}
      <div className="flex items-center gap-2">
        <div className="h-px bg-border flex-1"></div>
        <button 
          onClick={() => setIsManualExpanded(!isManualExpanded)}
          className="text-xs text-muted/60 hover:text-muted transition-colors px-3 py-1 rounded-full border border-transparent hover:border-border/50"
        >
          {isManualExpanded ? "Hide Manual Entry" : "Show Manual Entry"}
        </button>
        <div className="h-px bg-border flex-1"></div>
      </div>

      {/* Manual Form */}
      {isManualExpanded && (
        <form onSubmit={handleManualSubmit} className="glass-card p-6 w-full animate-slide-down border-border/50">
          <label
            htmlFor="event-ids-input"
            className="block text-sm font-semibold text-muted mb-2 uppercase tracking-wider"
          >
            Manual Event IDs
          </label>
          <p className="text-xs text-muted/70 mb-4">
            Paste comma-separated Event IDs (e.g. &quot;123456789, 987654321&quot;)
          </p>
          <div className="flex flex-col sm:flex-row gap-3">
            <input
              id="event-ids-input"
              type="text"
              value={manualInput}
              onChange={(e) => setManualInput(e.target.value)}
              placeholder="123456789, 987654321"
              disabled={isLoading}
              className="flex-1 px-4 py-3 rounded-lg bg-background border border-border
                         text-foreground placeholder:text-muted/40
                         focus:outline-none focus:border-muted/50 focus:ring-1 focus:ring-muted/30
                         transition-all duration-200 text-sm font-mono
                         disabled:opacity-50 disabled:cursor-not-allowed"
            />
            <button
              id="audit-submit-btn"
              type="submit"
              disabled={isLoading || !manualInput.trim()}
              className="px-6 py-3 rounded-lg font-semibold text-sm
                         bg-surface text-foreground border border-border
                         hover:bg-surface-hover hover:border-muted/30
                         active:scale-[0.97]
                         disabled:opacity-40 disabled:cursor-not-allowed
                         transition-all duration-200 whitespace-nowrap
                         flex items-center justify-center gap-2"
            >
              Audit Roster
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
