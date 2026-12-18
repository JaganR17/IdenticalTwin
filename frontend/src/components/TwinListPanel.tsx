"use client";

import { motion, AnimatePresence, useReducedMotion } from "motion/react";
import { ArrowUpRight, Crosshair } from "lucide-react";
import { PlayerNode } from "@/types/galaxy";

interface TwinListPanelProps {
  selectedPlayer: PlayerNode | null;
  playersById: Map<string, PlayerNode>;
  activeTwinId: string | null;
  onSelectTwin: (twinId: string) => void;
  onFocusPlayer: (player: PlayerNode) => void;
}

export function TwinListPanel({
  selectedPlayer,
  playersById,
  activeTwinId,
  onSelectTwin,
  onFocusPlayer,
}: TwinListPanelProps) {
  const reducedMotion = useReducedMotion();
  const ease = [0.22, 1, 0.36, 1] as const;

  if (!selectedPlayer) {
    return (
      <div className="flex h-full flex-col justify-center bg-[#191919] p-6">
        <span className="text-xs font-normal text-[#a9a9a9]">
          Methodology
        </span>
        <h3 className="mt-2 text-2xl font-normal leading-[1.15] tracking-[-0.015em] text-[#eee9de]">
          Style shape meets output.
        </h3>
        <p className="mt-3 text-sm leading-[1.6] text-[#a9a9a9]">
          Every profile blends up to three seasons with equal 33/33/33
          weighting, combining 50% tactical cosine similarity and 50% per-90
          production distance within the player&apos;s positional peer group.
        </p>
      </div>
    );
  }

  const twins = selectedPlayer.twins;

  return (
    <div className="flex h-full flex-col overflow-hidden bg-[#191919] p-4">
      {/* Target Header (Colorimetric raised surface + crimson indicator) */}
      <div className="rounded-[8px] border border-[#484848] bg-[#242424] p-4 shadow-[inset_0_1px_0_rgba(238,233,222,0.06)]">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-2 truncate text-xs text-[#a9a9a9]">
              <span className="h-2 w-2 shrink-0 rounded-full bg-[#f23636]" />
              <span className="truncate">
                {selectedPlayer.squad} · {selectedPlayer.league}
              </span>
            </div>
            <h2 className="mt-1 truncate text-xl font-medium leading-[1.15] tracking-[-0.01em] text-[#eee9de]">
              {selectedPlayer.name}
            </h2>
          </div>
          <span className="shrink-0 rounded-[4px] bg-[#f23636] px-2 py-0.5 text-xs font-medium text-[#111111]">
            {selectedPlayer.position}
          </span>
        </div>
        <div className="mt-2 flex items-center justify-between text-xs text-[#a9a9a9]">
          <span>
            {selectedPlayer.roleProfileTitle} · {selectedPlayer.seasonsCount}/3
            seasons
          </span>
          <span className="text-[#eee9de]">
            Age {selectedPlayer.age} · {selectedPlayer.minutes.toLocaleString()}{" "}
            min
          </span>
        </div>
      </div>

      {/* Semantic List of Ranked Twins */}
      <ul
        aria-label="Ranked statistical twins"
        className="mask-fade-y mt-3 flex-1 divide-y divide-[rgb(238_233_222/0.08)] overflow-y-auto pr-1"
      >
        <AnimatePresence mode="popLayout">
          {twins.map((twin, idx) => {
            const peer = playersById.get(twin.id);
            if (!peer) return null;
            const isSelected = activeTwinId === peer.id;

            return (
              <motion.li
                key={peer.id}
                layout={!reducedMotion}
                initial={reducedMotion ? { opacity: 1 } : { opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={reducedMotion ? { opacity: 0 } : { opacity: 0 }}
                transition={{ duration: 0.25, ease }}
                className={`relative flex items-start gap-2 rounded-[8px] px-2 py-2.5 transition-colors ${
                  isSelected
                    ? "bg-[#242424] shadow-[inset_0_1px_0_rgba(238,233,222,0.08)]"
                    : "hover:bg-[#242424]/60"
                }`}
              >
                <span
                  aria-hidden="true"
                  className={`mt-1 h-7 w-[3px] shrink-0 rounded-full ${
                    isSelected ? "bg-[#457ba1]" : "bg-transparent"
                  }`}
                />

                <button
                  type="button"
                  onClick={() => onSelectTwin(peer.id)}
                  className="ui-control min-w-0 flex-1 rounded-[6px] text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#457ba1]"
                >
                  <div className="flex items-baseline justify-between gap-2">
                    <div className="flex min-w-0 items-baseline gap-2">
                      <span className="w-5 shrink-0 text-xs text-[#a9a9a9]">
                        {idx + 1}.
                      </span>
                      <span className="truncate text-sm font-medium text-[#eee9de]">
                        {peer.name}
                      </span>
                    </div>
                    <div className="flex shrink-0 items-center gap-1.5">
                      <span
                        className={`rounded-[4px] px-1.5 py-0.5 text-xs font-medium ${
                          isSelected
                            ? "bg-[#457ba1] text-[#eee9de]"
                            : "text-[#eee9de]"
                        }`}
                      >
                        {twin.similarity}%
                      </span>
                      <ArrowUpRight
                        size={16}
                        strokeWidth={1.5}
                        aria-hidden="true"
                        className={
                          isSelected ? "text-[#7cb0d6]" : "text-[#a9a9a9]"
                        }
                      />
                    </div>
                  </div>

                  <div className="mt-1 flex items-center justify-between gap-2 pl-7 text-xs text-[#a9a9a9]">
                    <span className="truncate">
                      {peer.squad} · {peer.league}
                    </span>
                    <span className="shrink-0">
                      Style {twin.playstyleSimilarity}% · Out{" "}
                      {twin.outputSimilarity}%
                    </span>
                  </div>

                  <div className="mt-1.5 truncate pl-7 text-xs text-[#a9a9a9]">
                    {twin.drivers.join(" · ")}
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => onFocusPlayer(peer)}
                  aria-label={`Center orbit on ${peer.name}`}
                  title={`Center orbit on ${peer.name}`}
                  className="ui-control mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-[6px] text-[#a9a9a9] hover:bg-[#191919] hover:text-[#eee9de] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#457ba1]"
                >
                  <Crosshair size={16} strokeWidth={1.5} aria-hidden="true" />
                </button>
              </motion.li>
            );
          })}
        </AnimatePresence>
      </ul>
    </div>
  );
}
