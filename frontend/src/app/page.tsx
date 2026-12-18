"use client";

import { useEffect, useMemo, useState } from "react";
import { AnimatePresence } from "motion/react";
import { GalaxyBundle, PlayerNode } from "@/types/galaxy";
import { PlayerSearch } from "@/components/PlayerSearch";
import { GalaxyCanvas } from "@/components/GalaxyCanvas";
import { TwinListPanel } from "@/components/TwinListPanel";
import { ComparisonDrawer } from "@/components/ComparisonDrawer";

export default function Home() {
  const [bundle, setBundle] = useState<GalaxyBundle | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [selectedPlayer, setSelectedPlayer] = useState<PlayerNode | null>(null);
  const [activeTwinId, setActiveTwinId] = useState<string | null>(null);

  useEffect(() => {
    const apiBase = process.env.NEXT_PUBLIC_API_URL;
    const url = apiBase ? `${apiBase}/api/galaxy` : "/data/players_galaxy.json";
    fetch(url)
      .then((res) => {
        if (!res.ok) throw new Error(`Failed to load dataset (${res.status})`);
        return res.json();
      })
      .then((data: GalaxyBundle) => {
        setBundle(data);
        const params = new URLSearchParams(window.location.search);
        const playerId = params.get("player");
        const twinId = params.get("twin");
        if (playerId) {
          const found = data.players.find((p) => p.id === playerId) ?? null;
          if (found) {
            setSelectedPlayer(found);
            const validTwin =
              twinId && found.twins.some((t) => t.id === twinId)
                ? twinId
                : found.twins[0]?.id ?? null;
            setActiveTwinId(validTwin);
          }
        }
      })
      .catch((err: Error) => {
        setError(err.message);
      });
  }, []);

  const syncUrl = (playerId: string | null, twinId: string | null) => {
    const url = new URL(window.location.href);
    if (playerId) {
      url.searchParams.set("player", playerId);
      if (twinId) url.searchParams.set("twin", twinId);
      else url.searchParams.delete("twin");
    } else {
      url.searchParams.delete("player");
      url.searchParams.delete("twin");
    }
    window.history.replaceState({}, "", url.toString());
  };

  const playersById = useMemo(() => {
    if (!bundle) return new Map<string, PlayerNode>();
    return new Map(bundle.players.map((p) => [p.id, p]));
  }, [bundle]);

  const handleSelectPlayer = (player: PlayerNode) => {
    const firstTwin = player.twins[0]?.id ?? null;
    setSelectedPlayer(player);
    setActiveTwinId(firstTwin);
    syncUrl(player.id, firstTwin);
  };

  const handleSelectTwin = (twinId: string) => {
    setActiveTwinId(twinId);
    if (selectedPlayer) {
      syncUrl(selectedPlayer.id, twinId);
    }
  };

  const handleReset = () => {
    setSelectedPlayer(null);
    setActiveTwinId(null);
    syncUrl(null, null);
  };

  const activeTwinNode = activeTwinId ? playersById.get(activeTwinId) ?? null : null;
  const activeTwinRef = useMemo(() => {
    if (!selectedPlayer || !activeTwinId) return null;
    return selectedPlayer.twins.find((t) => t.id === activeTwinId) ?? null;
  }, [selectedPlayer, activeTwinId]);

  return (
    <div className="flex min-h-dvh flex-col bg-[#111111] text-[#eee9de]">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[200] focus:rounded-[6px] focus:bg-[#f23636] focus:px-3 focus:py-2 focus:text-xs focus:font-medium focus:text-[#111111]"
      >
        Skip to main content
      </a>

      {/* Sanity/Retool-inspired Nocturnal Header */}
      <header className="relative z-50 border-b border-[#484848]/70 bg-[#111111] px-4 py-3 sm:px-6">
        <div className="mx-auto flex max-w-[1440px] flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <span
              aria-hidden="true"
              className="h-2.5 w-2.5 rounded-full bg-[#f23636]"
            />
            <div className="flex items-baseline gap-3">
              <h1 className="text-base font-medium tracking-[-0.01em] text-[#eee9de] sm:text-lg">
                Identical Twin
              </h1>
              {bundle && (
                <span className="text-xs text-[#a9a9a9]">
                  {bundle.meta.playerCount.toLocaleString()} players · 2024–27
                </span>
              )}
            </div>
          </div>

          <div className="flex flex-1 items-center justify-end gap-4">
            {bundle && (
              <PlayerSearch
                players={bundle.players}
                selectedPlayer={selectedPlayer}
                onSelect={handleSelectPlayer}
              />
            )}
          </div>
        </div>
      </header>

      <main id="main-content" className="flex-1">
        {error ? (
          <div className="mx-auto my-6 max-w-[1440px] px-4 sm:px-6">
            <div className="rounded-[12px] border border-[#f23636] bg-[#191919] p-6 text-sm text-[#eee9de]">
              {error} — run the ingestion pipeline or refresh the page
            </div>
          </div>
        ) : !bundle ? (
          <div className="flex h-[540px] items-center justify-center text-sm text-[#a9a9a9]">
            Loading Big 5 player profiles…
          </div>
        ) : (
          <>
            {/* Unified Dark Drafting Stage + Ranked List */}
            <section className="mx-auto w-full max-w-[1440px] px-4 py-6 sm:px-6">
              <div className="grid grid-cols-1 overflow-hidden rounded-[16px] border border-[#484848] bg-[#191919] lg:grid-cols-12 lg:divide-x lg:divide-[#484848]">
                <div className="h-[480px] lg:col-span-8 lg:h-[580px]">
                  <GalaxyCanvas
                    players={bundle.players}
                    selectedPlayer={selectedPlayer}
                    activeTwinId={activeTwinId}
                    onSelectPlayer={handleSelectPlayer}
                    onSelectTwin={handleSelectTwin}
                    onResetView={handleReset}
                  />
                </div>

                <div className="h-[480px] border-t border-[#484848] lg:col-span-4 lg:h-[580px] lg:border-t-0">
                  <TwinListPanel
                    selectedPlayer={selectedPlayer}
                    playersById={playersById}
                    activeTwinId={activeTwinId}
                    onSelectTwin={handleSelectTwin}
                    onFocusPlayer={handleSelectPlayer}
                  />
                </div>
              </div>
            </section>

            {/* Head-to-Head Dossier */}
            <AnimatePresence>
              {selectedPlayer && activeTwinNode && activeTwinRef && (
                <ComparisonDrawer
                  key={`${selectedPlayer.id}-${activeTwinNode.id}`}
                  target={selectedPlayer}
                  twin={activeTwinNode}
                  twinRef={activeTwinRef}
                  onClose={() => {
                    setActiveTwinId(null);
                    if (selectedPlayer) syncUrl(selectedPlayer.id, null);
                  }}
                />
              )}
            </AnimatePresence>
          </>
        )}
      </main>
    </div>
  );
}
