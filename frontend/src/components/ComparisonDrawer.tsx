"use client";

import { useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Check, Copy, X } from "lucide-react";
import { PlayerNode, TwinReference } from "@/types/galaxy";
import { generateScoutReport } from "@/lib/scoutReport";
import { RadarChart } from "./RadarChart";

interface ComparisonDrawerProps {
  target: PlayerNode;
  twin: PlayerNode;
  twinRef: TwinReference;
  onClose: () => void;
}

export function ComparisonDrawer({
  target,
  twin,
  twinRef,
  onClose,
}: ComparisonDrawerProps) {
  const [copied, setCopied] = useState(false);
  const reducedMotion = useReducedMotion();

  const metricKeys = Object.keys(target.metrics);
  const scoutReport = generateScoutReport(target, twin, twinRef);
  const ease = [0.22, 1, 0.36, 1] as const;

  const handleCopyReport = async () => {
    const text = `${scoutReport.headline}\n${scoutReport.body} ${scoutReport.separationNote}`;
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard blocked in restricted context
    }
  };

  return (
    <motion.section
      aria-label={`Statistical comparison between ${target.name} and ${twin.name}`}
      initial={reducedMotion ? { opacity: 1 } : { opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={reducedMotion ? { opacity: 0 } : { opacity: 0, y: 10 }}
      transition={{ duration: 0.32, ease }}
      className="mx-auto mb-12 w-full max-w-[1440px] px-4 sm:px-6"
    >
      <div className="rounded-[16px] border border-[#484848] bg-[#191919] p-6 shadow-[inset_0_1px_0_rgba(238,233,222,0.06)]">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[rgb(238_233_222/0.1)] pb-5">
          <div>
            <div className="flex flex-wrap items-center gap-3 text-xs">
              <span className="rounded-[4px] bg-[#f23636] px-2 py-0.5 font-medium text-[#111111]">
                {twinRef.similarity}% match
              </span>
              <span className="text-[#a9a9a9]">
                Style {twinRef.playstyleSimilarity}% · Output{" "}
                {twinRef.outputSimilarity}%
              </span>
            </div>

            <h3 className="mt-3 text-balance text-2xl font-normal leading-[1.15] tracking-[-0.015em] text-[#eee9de] sm:text-3xl">
              {target.name}{" "}
              <span className="text-[#a9a9a9]">
                ({target.squad}) vs {twin.name} ({twin.squad})
              </span>
            </h3>

            <p className="mt-2 text-xs text-[#a9a9a9]">
              Top drivers: {twinRef.drivers.join(" · ")}
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="ui-control flex h-8 w-8 items-center justify-center rounded-[6px] border border-[#484848] bg-[#242424] text-[#a9a9a9] hover:border-[#457ba1] hover:text-[#eee9de] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#457ba1]"
            aria-label="Close comparison"
          >
            <X size={16} strokeWidth={1.5} aria-hidden="true" />
          </button>
        </div>

        {/* Scout Summary */}
        <div className="mt-5 rounded-[8px] border border-[#484848] bg-[#242424] p-4 shadow-[inset_0_1px_0_rgba(238,233,222,0.05)]">
          <div className="mb-2 flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-[#eee9de]">
              Scout summary
            </span>
            <button
              type="button"
              onClick={handleCopyReport}
              className="ui-control flex h-7 items-center gap-1.5 rounded-[6px] border border-[#484848] bg-[#191919] px-2.5 text-xs font-medium text-[#eee9de] hover:border-[#457ba1] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#457ba1]"
            >
              <AnimatePresence mode="wait" initial={false}>
                {copied ? (
                  <motion.span
                    key="copied"
                    initial={reducedMotion ? { opacity: 1 } : { opacity: 0, filter: "blur(4px)" }}
                    animate={{ opacity: 1, filter: "blur(0px)" }}
                    exit={reducedMotion ? { opacity: 0 } : { opacity: 0, filter: "blur(4px)" }}
                    transition={{ duration: 0.16 }}
                    className="flex items-center gap-1.5 text-[#7cb0d6]"
                  >
                    <Check size={16} strokeWidth={1.5} aria-hidden="true" />
                    Copied
                  </motion.span>
                ) : (
                  <motion.span
                    key="copy"
                    initial={reducedMotion ? { opacity: 1 } : { opacity: 0, filter: "blur(4px)" }}
                    animate={{ opacity: 1, filter: "blur(0px)" }}
                    exit={reducedMotion ? { opacity: 0 } : { opacity: 0, filter: "blur(4px)" }}
                    transition={{ duration: 0.16 }}
                    className="flex items-center gap-1.5 text-[#eee9de]"
                  >
                    <Copy size={16} strokeWidth={1.5} aria-hidden="true" className="text-[#a9a9a9]" />
                    Copy brief
                  </motion.span>
                )}
              </AnimatePresence>
            </button>
          </div>
          <p className="text-sm font-medium leading-[1.5] text-[#eee9de]">
            {scoutReport.headline}
          </p>
          <p className="mt-1 text-sm leading-[1.6] text-[#a9a9a9]">
            {scoutReport.body}{" "}
            <span className="text-[#eee9de]">{scoutReport.separationNote}</span>
          </p>
          <span className="sr-only" aria-live="polite">
            {copied ? "Scout summary copied to clipboard" : ""}
          </span>
        </div>

        {/* Radar & Dual-Signal Metric Comparison (#F23636 target vs #457ba1 twin) */}
        <div className="mt-6 grid grid-cols-1 gap-8 lg:grid-cols-12">
          <div className="flex items-center justify-center rounded-[8px] border border-[#484848] bg-[#111111] p-4 lg:col-span-5">
            <RadarChart
              targetName={target.name}
              targetRadar={target.radar}
              twinName={twin.name}
              twinRadar={twin.radar}
            />
          </div>

          <div className="lg:col-span-7">
            <div className="grid grid-cols-12 border-b border-[#484848] px-2 pb-2 text-xs font-medium text-[#a9a9a9]">
              <span className="col-span-4">{target.roleProfileTitle}</span>
              <span className="col-span-4 text-right text-[#f23636]">
                {target.name.split(" ").slice(-1)[0]}
              </span>
              <span className="col-span-4 text-right text-[#7cb0d6]">
                {twin.name.split(" ").slice(-1)[0]}
              </span>
            </div>

            <div className="mask-fade-y max-h-[296px] divide-y divide-[rgb(238_233_222/0.08)] overflow-y-auto overscroll-contain py-1 pr-1">
              {metricKeys.map((key) => {
                const mA = target.metrics[key];
                const mB = twin.metrics[key];
                return (
                  <div
                    key={key}
                    className="grid grid-cols-12 items-center gap-3 px-2 py-2.5 text-xs"
                  >
                    <span className="col-span-4 truncate font-normal text-[#eee9de]">
                      {mA.label}
                    </span>

                    <div className="col-span-4 flex items-center gap-2">
                      <div className="h-1.5 flex-1 overflow-hidden rounded-[2px] bg-[#242424]">
                        <div
                          className="h-full bg-[#f23636]"
                          style={{ width: `${Math.max(4, mA.percentile)}%` }}
                        />
                      </div>
                      <span className="w-11 text-right font-medium text-[#eee9de]">
                        {mA.value}
                      </span>
                    </div>

                    <div className="col-span-4 flex items-center gap-2">
                      <div className="h-1.5 flex-1 overflow-hidden rounded-[2px] bg-[#242424]">
                        <div
                          className="h-full bg-[#457ba1]"
                          style={{ width: `${Math.max(4, mB.percentile)}%` }}
                        />
                      </div>
                      <span className="w-11 text-right font-normal text-[#a9a9a9]">
                        {mB.value}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </motion.section>
  );
}
