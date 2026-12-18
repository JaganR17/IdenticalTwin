"use client";

import { useMemo, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { RotateCcw } from "lucide-react";
import { PlayerNode, TwinReference } from "@/types/galaxy";

interface GalaxyCanvasProps {
  players: PlayerNode[];
  selectedPlayer: PlayerNode | null;
  activeTwinId: string | null;
  onSelectPlayer: (player: PlayerNode) => void;
  onSelectTwin: (twinId: string) => void;
  onResetView: () => void;
}

interface OrbitPlanet {
  node: PlayerNode;
  ref: TwinReference;
  rank: number;
  orbitRadius: number;
  orbitThickness: number;
  x: number;
  y: number;
}

const EMPTY_SAMPLE_NAMES = [
  "Mohamed Salah",
  "Pedri",
  "Virgil van Dijk",
  "Alisson",
];

const TWIN_ANGLES_DEG = [-32, 148, -112, 22, 198, -68, 68, 118];

export function GalaxyCanvas({
  players,
  selectedPlayer,
  activeTwinId,
  onSelectPlayer,
  onSelectTwin,
  onResetView,
}: GalaxyCanvasProps) {
  const [hoveredPlanet, setHoveredPlanet] = useState<OrbitPlanet | null>(null);
  const reducedMotion = useReducedMotion();

  const playersById = useMemo(
    () => new Map(players.map((p) => [p.id, p])),
    [players]
  );

  const sampleStars = useMemo(() => {
    const byName = new Map(players.map((p) => [p.name.toLowerCase(), p]));
    return EMPTY_SAMPLE_NAMES.map((n) => byName.get(n.toLowerCase())).filter(
      (p): p is PlayerNode => Boolean(p)
    );
  }, [players]);

  const planets = useMemo<OrbitPlanet[]>(() => {
    if (!selectedPlayer) return [];
    const topTwins = selectedPlayer.twins.slice(0, 8);
    const maxSim = topTwins[0]?.similarity ?? 90;
    const minSim = topTwins[topTwins.length - 1]?.similarity ?? 60;
    const simSpan = Math.max(maxSim - minSim, 5);

    return topTwins
      .map((ref, idx) => {
        const node = playersById.get(ref.id);
        if (!node) return null;
        const rank = idx + 1;
        const norm = (maxSim - ref.similarity) / simSpan;
        const orbitRadius = 46 + norm * 88;
        const simRatio = Math.max(0.25, Math.min(1, (ref.similarity - 45) / 50));
        const orbitThickness = Number((0.6 + simRatio * 1.4).toFixed(2));

        const angleDeg = TWIN_ANGLES_DEG[idx] ?? idx * 45;
        const rad = (angleDeg * Math.PI) / 180;

        return {
          node,
          ref,
          rank,
          orbitRadius,
          orbitThickness,
          x: Math.cos(rad) * orbitRadius,
          y: Math.sin(rad) * orbitRadius,
        };
      })
      .filter((item): item is OrbitPlanet => Boolean(item));
  }, [selectedPlayer, playersById]);

  const ease = [0.22, 1, 0.36, 1] as const;

  return (
    <div className="relative flex h-full w-full items-center justify-center overflow-hidden bg-[#111111] p-6">
      <AnimatePresence mode="wait">
        {!selectedPlayer ? (
          <motion.div
            key="empty-orbit"
            initial={reducedMotion ? { opacity: 1 } : { opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reducedMotion ? { opacity: 0 } : { opacity: 0, y: -6 }}
            transition={{ duration: 0.28, ease }}
            className="relative z-10 flex max-w-xl flex-col items-start text-left"
          >
            {/* Quiet flat concentric diagram using #484848, #F23636, and #457ba1 */}
            <svg
              width="72"
              height="72"
              viewBox="0 0 72 72"
              aria-hidden="true"
              className="mb-6"
            >
              <circle
                cx="36"
                cy="36"
                r="34"
                fill="none"
                stroke="#484848"
                strokeWidth="1"
              />
              <circle
                cx="36"
                cy="36"
                r="22"
                fill="none"
                stroke="#457ba1"
                strokeWidth="1.2"
                strokeDasharray="3 3"
              />
              <circle cx="36" cy="36" r="5" fill="#f23636" />
              <circle
                cx="58"
                cy="36"
                r="4"
                fill="#457ba1"
                stroke="#eee9de"
                strokeWidth="1.2"
              />
            </svg>

            <h2 className="text-balance text-3xl font-normal leading-[1.08] tracking-[-0.02em] text-[#eee9de] sm:text-5xl">
              Find any player&apos;s twin.{" "}
              <span className="text-[#a9a9a9]">
                Across three Big 5 seasons.
              </span>
            </h2>
            <p className="mt-4 max-w-md text-sm leading-[1.6] text-[#a9a9a9]">
              Search a footballer to center their profile and inspect
              same-position statistical matches weighted equally across
              2024–25, 2025–26, and 2026–27.
            </p>

            {sampleStars.length > 0 && (
              <div className="mt-6 flex flex-wrap items-center gap-2">
                {sampleStars.map((star, idx) => (
                  <button
                    key={star.id}
                    type="button"
                    onClick={() => onSelectPlayer(star)}
                    className={`ui-control flex h-9 items-center gap-2 rounded-[6px] px-4 text-sm font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#457ba1] ${
                      idx === 0
                        ? "bg-[#f23636] text-[#111111] hover:bg-[#457ba1] hover:text-[#eee9de]"
                        : "border border-[#484848] bg-[#191919] text-[#eee9de] hover:border-[#457ba1]"
                    }`}
                  >
                    <span>{star.name}</span>
                    <span
                      className={`text-xs ${
                        idx === 0 ? "text-[#111111]/75" : "text-[#a9a9a9]"
                      }`}
                    >
                      {star.squad}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </motion.div>
        ) : (
          <motion.div
            key={`orbit-${selectedPlayer.id}`}
            initial={reducedMotion ? { opacity: 1 } : { opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.22, ease }}
            className="relative h-full w-full"
          >
            <div className="pointer-events-none absolute left-0 top-0 z-20 flex flex-wrap items-baseline gap-3">
              <span className="text-xs font-medium text-[#eee9de]">
                {selectedPlayer.roleProfileTitle}
              </span>
              <span className="text-xs text-[#a9a9a9]">
                Tighter ring indicates higher composite similarity
              </span>
            </div>

            <button
              type="button"
              onClick={onResetView}
              className="ui-control absolute bottom-0 left-0 z-20 flex h-8 items-center gap-2 rounded-[6px] border border-[#484848] bg-[#191919] px-3 text-xs font-medium text-[#eee9de] hover:border-[#457ba1] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#457ba1]"
            >
              <RotateCcw size={16} strokeWidth={1.5} aria-hidden="true" className="text-[#a9a9a9]" />
              Reset view
            </button>

            {hoveredPlanet && (
              <div
                aria-live="polite"
                className="pointer-events-none absolute right-0 top-0 z-20 max-w-[240px] rounded-[12px] border border-[#484848] bg-[#191919] p-4 shadow-[inset_0_1px_0_rgba(238,233,222,0.06)]"
              >
                <div className="flex items-baseline justify-between gap-2">
                  <span className="truncate text-sm font-medium text-[#eee9de]">
                    {hoveredPlanet.node.name}
                  </span>
                  <span className="shrink-0 rounded-[4px] bg-[#457ba1] px-1.5 py-0.5 text-xs font-medium text-[#eee9de]">
                    {hoveredPlanet.ref.similarity}%
                  </span>
                </div>
                <div className="mt-1 text-xs text-[#a9a9a9]">
                  #{hoveredPlanet.rank} · {hoveredPlanet.node.squad} ·{" "}
                  {hoveredPlanet.node.league}
                </div>
                <div className="mt-2 flex items-center gap-3 text-xs text-[#a9a9a9]">
                  <span>Style {hoveredPlanet.ref.playstyleSimilarity}%</span>
                  <span>Output {hoveredPlanet.ref.outputSimilarity}%</span>
                </div>
              </div>
            )}

            <svg
              viewBox="-200 -168 400 336"
              className="h-full w-full select-none"
              preserveAspectRatio="xMidYMid meet"
              role="img"
              aria-label={`Orbital similarity map centered on ${selectedPlayer.name}`}
            >
              {/* Subtle drafting crosshair */}
              <line
                x1={-185}
                y1={0}
                x2={185}
                y2={0}
                stroke="rgb(72 72 72 / 0.35)"
                strokeWidth={0.7}
              />
              <line
                x1={0}
                y1={-155}
                x2={0}
                y2={155}
                stroke="rgb(72 72 72 / 0.35)"
                strokeWidth={0.7}
              />

              {/* Concentric Orbit Rings (#484848 base, #457ba1 active twin orbit) */}
              {planets.map((planet) => {
                const isActive = planet.node.id === activeTwinId;
                return (
                  <motion.circle
                    key={`ring-${planet.node.id}`}
                    className="svg-node"
                    cx={0}
                    cy={0}
                    r={planet.orbitRadius}
                    fill="none"
                    stroke={isActive ? "#457ba1" : "rgb(72 72 72 / 0.65)"}
                    strokeWidth={isActive ? planet.orbitThickness + 0.5 : planet.orbitThickness}
                    initial={reducedMotion ? { opacity: 1 } : { scale: 0.96, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    transition={{ duration: 0.35, ease, delay: planet.rank * 0.03 }}
                  />
                );
              })}

              {/* Radial Connectors */}
              {planets.map((planet) => {
                const isActive = planet.node.id === activeTwinId;
                return (
                  <motion.line
                    key={`link-${selectedPlayer.id}-${planet.node.id}`}
                    x1={0}
                    y1={0}
                    x2={planet.x}
                    y2={planet.y}
                    initial={reducedMotion ? { opacity: isActive ? 0.95 : 0.3 } : { pathLength: 0, opacity: 0 }}
                    animate={{
                      pathLength: 1,
                      opacity: isActive ? 0.95 : 0.28,
                    }}
                    transition={{ duration: 0.35, ease, delay: planet.rank * 0.03 }}
                    stroke={isActive ? "#457ba1" : "#484848"}
                    strokeWidth={isActive ? 1.5 : 0.8}
                    strokeDasharray={isActive ? undefined : "2.5 2.5"}
                  />
                );
              })}

              {/* Center Target Player (#F23636 Crimson anchor) */}
              <motion.g
                className="svg-node"
                initial={reducedMotion ? { opacity: 1 } : { scale: 0.96, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ duration: 0.3, ease }}
              >
                <circle
                  cx={0}
                  cy={0}
                  r={12}
                  fill="#191919"
                  stroke="#f23636"
                  strokeWidth={2}
                />
                <circle cx={0} cy={0} r={4.5} fill="#f23636" />
                <text
                  x={0}
                  y={24}
                  textAnchor="middle"
                  fontSize="9"
                  paintOrder="stroke"
                  stroke="#111111"
                  strokeWidth={3.2}
                  strokeLinejoin="round"
                  className="fill-[#eee9de] font-medium"
                >
                  {selectedPlayer.name}
                </text>
                <text
                  x={0}
                  y={33}
                  textAnchor="middle"
                  fontSize="6.5"
                  paintOrder="stroke"
                  stroke="#111111"
                  strokeWidth={2.6}
                  strokeLinejoin="round"
                  className="fill-[#a9a9a9] font-normal"
                >
                  {`${selectedPlayer.position} · ${selectedPlayer.squad}`}
                </text>
              </motion.g>

              {/* Orbiting Twin Nodes (#457ba1 active, #484848/#EEE9DE resting) */}
              {planets.map((planet) => {
                const isActive = planet.node.id === activeTwinId;
                const lastName = planet.node.name.split(" ").slice(-1)[0];

                return (
                  <motion.g
                    key={`planet-${planet.node.id}`}
                    role="button"
                    tabIndex={0}
                    aria-label={`Compare ${selectedPlayer.name} with ${planet.node.name}, ${planet.ref.similarity}% match`}
                    initial={reducedMotion ? { x: planet.x, y: planet.y, opacity: 1 } : { x: 0, y: 0, scale: 0.95, opacity: 0 }}
                    animate={{ x: planet.x, y: planet.y, scale: 1, opacity: 1 }}
                    transition={{ duration: 0.38, ease, delay: planet.rank * 0.03 }}
                    className="svg-node cursor-pointer focus-visible:outline-none"
                    onMouseEnter={() => setHoveredPlanet(planet)}
                    onMouseLeave={() => setHoveredPlanet(null)}
                    onClick={() => onSelectTwin(planet.node.id)}
                    onDoubleClick={() => onSelectPlayer(planet.node)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        onSelectTwin(planet.node.id);
                      }
                    }}
                  >
                    <circle
                      cx={0}
                      cy={0}
                      r={isActive ? 9.5 : 7.5}
                      fill={isActive ? "#457ba1" : "#191919"}
                      stroke={isActive ? "#eee9de" : "#484848"}
                      strokeWidth={isActive ? 1.8 : 1.3}
                    />
                    <circle
                      cx={0}
                      cy={0}
                      r={2.5}
                      fill={isActive ? "#eee9de" : "#a9a9a9"}
                    />

                    <text
                      x={0}
                      y={-12}
                      textAnchor="middle"
                      fontSize="6.5"
                      paintOrder="stroke"
                      stroke="#111111"
                      strokeWidth={2.8}
                      strokeLinejoin="round"
                      className={
                        isActive
                          ? "fill-[#eee9de] font-medium"
                          : "fill-[#a9a9a9] font-normal"
                      }
                    >
                      #{planet.rank} · {planet.ref.similarity}%
                    </text>

                    <text
                      x={0}
                      y={17}
                      textAnchor="middle"
                      fontSize="7.2"
                      paintOrder="stroke"
                      stroke="#111111"
                      strokeWidth={3}
                      strokeLinejoin="round"
                      className={
                        isActive
                          ? "fill-[#eee9de] font-medium"
                          : "fill-[#eee9de] font-normal"
                      }
                    >
                      {planet.node.name.length > 18 ? lastName : planet.node.name}
                    </text>
                  </motion.g>
                );
              })}
            </svg>

            <div className="pointer-events-none absolute bottom-0 right-0 text-xs text-[#a9a9a9]">
              Click to compare · Double-click to center
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
