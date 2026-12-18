"use client";

import { useId, useMemo, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Search, X } from "lucide-react";
import { PlayerNode } from "@/types/galaxy";

interface PlayerSearchProps {
  players: PlayerNode[];
  selectedPlayer: PlayerNode | null;
  onSelect: (player: PlayerNode) => void;
}

const QUICK_PICKS = [
  "Mohamed Salah",
  "Pedri",
  "Virgil van Dijk",
  "Alisson",
  "Lamine Yamal",
];

export function PlayerSearch({
  players,
  selectedPlayer,
  onSelect,
}: PlayerSearchProps) {
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const inputId = useId();
  const listboxId = useId();
  const reducedMotion = useReducedMotion();

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    return players
      .filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.squad.toLowerCase().includes(q) ||
          p.league.toLowerCase().includes(q) ||
          p.nation.toLowerCase().includes(q) ||
          p.positionLabel.toLowerCase().includes(q)
      )
      .slice(0, 8);
  }, [players, query]);

  const quickPlayers = useMemo(() => {
    const map = new Map(players.map((p) => [p.name.toLowerCase(), p]));
    return QUICK_PICKS.map((name) => map.get(name.toLowerCase())).filter(
      (p): p is PlayerNode => Boolean(p)
    );
  }, [players]);

  const handlePick = (player: PlayerNode) => {
    onSelect(player);
    setQuery("");
    setOpen(false);
    setActiveIndex(0);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!open && (e.key === "ArrowDown" || e.key === "Enter")) {
      setOpen(true);
      return;
    }
    if (e.key === "Escape") {
      setOpen(false);
      return;
    }
    if (results.length === 0) return;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveIndex((prev) => (prev + 1) % results.length);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIndex((prev) => (prev - 1 + results.length) % results.length);
    } else if (e.key === "Enter") {
      e.preventDefault();
      const target = results[activeIndex] ?? results[0];
      if (target) handlePick(target);
    }
  };

  return (
    <div className="relative z-[100] w-full max-w-sm">
      <label htmlFor={inputId} className="sr-only">
        Search footballer or club
      </label>
      <div className="relative flex items-center">
        <Search
          size={16}
          strokeWidth={1.5}
          aria-hidden="true"
          className="pointer-events-none absolute left-3 text-[#a9a9a9]"
        />
        <input
          id={inputId}
          name="player-search"
          type="search"
          role="combobox"
          aria-expanded={open}
          aria-controls={listboxId}
          aria-autocomplete="list"
          autoComplete="off"
          spellCheck={false}
          value={query}
          onFocus={() => setOpen(true)}
          onBlur={() => setTimeout(() => setOpen(false), 160)}
          onKeyDown={handleKeyDown}
          onChange={(e) => {
            setQuery(e.target.value);
            setActiveIndex(0);
            setOpen(true);
          }}
          placeholder={
            selectedPlayer
              ? `${selectedPlayer.name} — search another…`
              : "Search player or club…"
          }
          className="ui-control h-9 w-full rounded-[8px] border border-[#484848] bg-[#191919] pl-9 pr-8 text-sm font-normal text-[#eee9de] placeholder-[#a9a9a9] hover:border-[#457ba1] focus-visible:border-[#457ba1] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#457ba1]"
        />
        <AnimatePresence>
          {query && (
            <motion.button
              type="button"
              initial={reducedMotion ? { opacity: 1 } : { opacity: 0, filter: "blur(4px)" }}
              animate={{ opacity: 1, filter: "blur(0px)" }}
              exit={reducedMotion ? { opacity: 0 } : { opacity: 0, filter: "blur(4px)" }}
              transition={{ duration: 0.14 }}
              onClick={() => setQuery("")}
              className="ui-control absolute right-2 flex h-6 w-6 items-center justify-center rounded-[4px] text-[#a9a9a9] hover:text-[#eee9de] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#457ba1]"
              aria-label="Clear search"
            >
              <X size={16} strokeWidth={1.5} aria-hidden="true" />
            </motion.button>
          )}
        </AnimatePresence>
      </div>

      {open && (query.trim().length > 0 || quickPlayers.length > 0) && (
        <div
          id={listboxId}
          role="listbox"
          className="absolute left-0 right-0 top-full z-[100] mt-2 max-h-80 overflow-y-auto overscroll-contain rounded-[12px] border border-[#484848] bg-[#191919] p-2 shadow-[inset_0_1px_0_rgba(238,233,222,0.06)]"
        >
          {query.trim().length === 0 ? (
            <div className="p-1">
              <div className="mb-2 px-2 text-xs font-normal text-[#a9a9a9]">
                Quick profiles
              </div>
              <div className="flex flex-wrap gap-1.5 px-1 pb-1">
                {quickPlayers.map((player) => (
                  <button
                    key={player.id}
                    type="button"
                    onMouseDown={(e) => {
                      e.preventDefault();
                      handlePick(player);
                    }}
                    className="ui-control flex items-center gap-2 rounded-[6px] border border-[#484848] bg-[#242424] px-2.5 py-1.5 text-xs font-medium text-[#eee9de] hover:border-[#457ba1] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#457ba1]"
                  >
                    <span>{player.name}</span>
                    <span className="text-[#a9a9a9]">{player.position}</span>
                  </button>
                ))}
              </div>
            </div>
          ) : results.length === 0 ? (
            <div className="px-3 py-2.5 text-xs text-[#a9a9a9]">
              No matching players found
            </div>
          ) : (
            <ul className="mask-fade-y divide-y divide-[rgb(238_233_222/0.08)]">
              {results.map((player, idx) => {
                const isFocused = idx === activeIndex;
                return (
                  <li key={player.id} role="option" aria-selected={isFocused}>
                    <button
                      type="button"
                      onMouseEnter={() => setActiveIndex(idx)}
                      onMouseDown={(e) => {
                        e.preventDefault();
                        handlePick(player);
                      }}
                      className={`ui-control flex w-full items-center justify-between rounded-[6px] px-3 py-2 text-left ${
                        isFocused ? "bg-[#242424]" : "hover:bg-[#242424]"
                      } focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#457ba1]`}
                    >
                      <div className="min-w-0 pr-3">
                        <div className="truncate text-sm font-medium text-[#eee9de]">
                          {player.name}
                        </div>
                        <div className="truncate text-xs text-[#a9a9a9]">
                          {player.squad} · {player.league} ·{" "}
                          {player.positionLabel}
                        </div>
                      </div>
                      <span className="shrink-0 rounded-[4px] border border-[#484848] bg-[#111111] px-2 py-0.5 text-xs font-medium text-[#eee9de]">
                        {player.position}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
