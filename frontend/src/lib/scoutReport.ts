import { PlayerNode, TwinReference } from "@/types/galaxy";

export interface ScoutReport {
  headline: string;
  body: string;
  separationNote: string;
}

export function generateScoutReport(
  target: PlayerNode,
  twin: PlayerNode,
  twinRef: TwinReference
): ScoutReport {
  const keys = Object.keys(target.metrics);

  const aligned = keys
    .map((key) => {
      const mA = target.metrics[key];
      const mB = twin.metrics[key];
      const zDiff = Math.abs(mA.z - mB.z);
      const avgPct = 0.5 * (mA.percentile + mB.percentile);
      return { key, mA, mB, zDiff, avgPct };
    })
    .sort((a, b) => a.zDiff - b.zDiff);

  const diverged = [...aligned].sort((a, b) => b.zDiff - a.zDiff);

  const top1 = aligned[0];
  const top2 = aligned[1];
  const gap = diverged[0];

  const fitVerdict =
    twinRef.similarity >= 85
      ? "near-identical tactical and production mirror"
      : twinRef.similarity >= 75
      ? "strong dual-axis role twin"
      : "stylistic match with differing output volume";

  const headline = `${twin.name} (${twin.squad}) is a ${fitVerdict} for ${target.name} in the ${target.roleProfileTitle.toLowerCase()}.`;

  const tierWord = (pct: number) =>
    pct >= 80 ? "elite" : pct >= 55 ? "above-average" : pct <= 25 ? "low-volume" : "balanced";

  const body =
    top1 && top2
      ? `Across ${target.positionLabel.toLowerCase()} benchmarks, ${twin.name} posts a ${twinRef.playstyleSimilarity}% playstyle shape match and ${twinRef.outputSimilarity}% output parity (${twinRef.similarity}% composite). Both operate in an ${tierWord(top1.avgPct)} band for ${top1.mA.label} (${top1.mA.value} vs ${top1.mB.value}) and align closely on ${top2.mA.label} (${top2.mA.value} vs ${top2.mB.value}).`
      : `Across ${target.positionLabel.toLowerCase()} metrics, ${twin.name} registers ${twinRef.similarity}% composite similarity.`;

  let separationNote = "";
  if (gap && gap.zDiff >= 0.45) {
    const leader = gap.mA.percentile >= gap.mB.percentile ? target.name : twin.name;
    const laggard = leader === target.name ? twin.name : target.name;
    const leadVal = leader === target.name ? gap.mA.value : gap.mB.value;
    const lagVal = leader === target.name ? gap.mB.value : gap.mA.value;
    separationNote = `Key separation: ${leader} holds a clear edge in ${gap.mA.label} (${leadVal} vs ${lagVal} for ${laggard}).`;
  } else {
    separationNote = `Minimal statistical separation across all ${keys.length} tracked ${target.roleProfileTitle.toLowerCase()} dimensions.`;
  }

  return { headline, body, separationNote };
}
