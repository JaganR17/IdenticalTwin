export interface ClubTheme {
  primary: string;
  glow: string;
  soft: string;
}

// High-contrast OKLCH club accents tuned for warm alabaster paper (#F6F5F0)
const CLUB_PALETTE: Array<[RegExp, ClubTheme]> = [
  [/liverpool/i, { primary: "oklch(0.55 0.22 25)", glow: "oklch(0.55 0.22 25 / 0.28)", soft: "oklch(0.55 0.22 25 / 0.10)" }],
  [/arsenal/i, { primary: "oklch(0.56 0.21 18)", glow: "oklch(0.56 0.21 18 / 0.28)", soft: "oklch(0.56 0.21 18 / 0.10)" }],
  [/manchester city|man city/i, { primary: "oklch(0.60 0.14 230)", glow: "oklch(0.60 0.14 230 / 0.28)", soft: "oklch(0.60 0.14 230 / 0.10)" }],
  [/manchester utd|man utd/i, { primary: "oklch(0.53 0.23 27)", glow: "oklch(0.53 0.23 27 / 0.28)", soft: "oklch(0.53 0.23 27 / 0.10)" }],
  [/chelsea/i, { primary: "oklch(0.52 0.21 260)", glow: "oklch(0.52 0.21 260 / 0.28)", soft: "oklch(0.52 0.21 260 / 0.10)" }],
  [/tottenham/i, { primary: "oklch(0.32 0.04 255)", glow: "oklch(0.32 0.04 255 / 0.22)", soft: "oklch(0.32 0.04 255 / 0.08)" }],
  [/newcastle/i, { primary: "oklch(0.24 0.01 250)", glow: "oklch(0.24 0.01 250 / 0.22)", soft: "oklch(0.24 0.01 250 / 0.08)" }],
  [/aston villa/i, { primary: "oklch(0.50 0.18 345)", glow: "oklch(0.50 0.18 345 / 0.28)", soft: "oklch(0.50 0.18 345 / 0.10)" }],
  [/barcelona/i, { primary: "oklch(0.50 0.21 260)", glow: "oklch(0.50 0.21 260 / 0.28)", soft: "oklch(0.50 0.21 260 / 0.10)" }],
  [/real madrid/i, { primary: "oklch(0.66 0.16 82)", glow: "oklch(0.66 0.16 82 / 0.28)", soft: "oklch(0.66 0.16 82 / 0.12)" }],
  [/atlético|atletico/i, { primary: "oklch(0.56 0.21 24)", glow: "oklch(0.56 0.21 24 / 0.28)", soft: "oklch(0.56 0.21 24 / 0.10)" }],
  [/athletic club/i, { primary: "oklch(0.55 0.22 25)", glow: "oklch(0.55 0.22 25 / 0.28)", soft: "oklch(0.55 0.22 25 / 0.10)" }],
  [/bayern/i, { primary: "oklch(0.54 0.22 24)", glow: "oklch(0.54 0.22 24 / 0.28)", soft: "oklch(0.54 0.22 24 / 0.10)" }],
  [/dortmund/i, { primary: "oklch(0.72 0.18 88)", glow: "oklch(0.72 0.18 88 / 0.30)", soft: "oklch(0.72 0.18 88 / 0.14)" }],
  [/leverkusen/i, { primary: "oklch(0.55 0.22 20)", glow: "oklch(0.55 0.22 20 / 0.28)", soft: "oklch(0.55 0.22 20 / 0.10)" }],
  [/rb leipzig|leipzig/i, { primary: "oklch(0.57 0.21 16)", glow: "oklch(0.57 0.21 16 / 0.28)", soft: "oklch(0.57 0.21 16 / 0.10)" }],
  [/paris s-g|psg/i, { primary: "oklch(0.48 0.18 258)", glow: "oklch(0.48 0.18 258 / 0.28)", soft: "oklch(0.48 0.18 258 / 0.10)" }],
  [/inter/i, { primary: "oklch(0.52 0.19 250)", glow: "oklch(0.52 0.19 250 / 0.28)", soft: "oklch(0.52 0.19 250 / 0.10)" }],
  [/milan/i, { primary: "oklch(0.54 0.22 25)", glow: "oklch(0.54 0.22 25 / 0.28)", soft: "oklch(0.54 0.22 25 / 0.10)" }],
  [/juventus/i, { primary: "oklch(0.24 0.01 250)", glow: "oklch(0.24 0.01 250 / 0.22)", soft: "oklch(0.24 0.01 250 / 0.08)" }],
  [/napoli/i, { primary: "oklch(0.58 0.16 230)", glow: "oklch(0.58 0.16 230 / 0.28)", soft: "oklch(0.58 0.16 230 / 0.10)" }],
  [/atalanta/i, { primary: "oklch(0.50 0.20 258)", glow: "oklch(0.50 0.20 258 / 0.28)", soft: "oklch(0.50 0.20 258 / 0.10)" }],
  [/roma/i, { primary: "oklch(0.58 0.18 52)", glow: "oklch(0.58 0.18 52 / 0.28)", soft: "oklch(0.58 0.18 52 / 0.10)" }],
  [/marseille/i, { primary: "oklch(0.60 0.15 225)", glow: "oklch(0.60 0.15 225 / 0.28)", soft: "oklch(0.60 0.15 225 / 0.10)" }],
  [/monaco/i, { primary: "oklch(0.56 0.22 20)", glow: "oklch(0.56 0.22 20 / 0.28)", soft: "oklch(0.56 0.22 20 / 0.10)" }],
  [/lyon/i, { primary: "oklch(0.53 0.19 258)", glow: "oklch(0.53 0.19 258 / 0.28)", soft: "oklch(0.53 0.19 258 / 0.10)" }],
  [/lille/i, { primary: "oklch(0.56 0.21 18)", glow: "oklch(0.56 0.21 18 / 0.28)", soft: "oklch(0.56 0.21 18 / 0.10)" }],
  [/brighton/i, { primary: "oklch(0.55 0.18 245)", glow: "oklch(0.55 0.18 245 / 0.28)", soft: "oklch(0.55 0.18 245 / 0.10)" }],
  [/brentford/i, { primary: "oklch(0.56 0.21 24)", glow: "oklch(0.56 0.21 24 / 0.28)", soft: "oklch(0.56 0.21 24 / 0.10)" }],
  [/betis/i, { primary: "oklch(0.54 0.16 155)", glow: "oklch(0.54 0.16 155 / 0.28)", soft: "oklch(0.54 0.16 155 / 0.10)" }],
  [/stuttgart/i, { primary: "oklch(0.56 0.21 20)", glow: "oklch(0.56 0.21 20 / 0.28)", soft: "oklch(0.56 0.21 20 / 0.10)" }],
];

const FALLBACK_THEMES: ClubTheme[] = [
  { primary: "oklch(0.52 0.21 260)", glow: "oklch(0.52 0.21 260 / 0.28)", soft: "oklch(0.52 0.21 260 / 0.10)" },
  { primary: "oklch(0.64 0.20 42)", glow: "oklch(0.64 0.20 42 / 0.28)", soft: "oklch(0.64 0.20 42 / 0.10)" },
  { primary: "oklch(0.54 0.16 155)", glow: "oklch(0.54 0.16 155 / 0.28)", soft: "oklch(0.54 0.16 155 / 0.10)" },
  { primary: "oklch(0.56 0.21 18)", glow: "oklch(0.56 0.21 18 / 0.28)", soft: "oklch(0.56 0.21 18 / 0.10)" },
];

export function getClubTheme(squad: string): ClubTheme {
  for (const [pattern, theme] of CLUB_PALETTE) {
    if (pattern.test(squad)) {
      return theme;
    }
  }
  let hash = 0;
  for (let i = 0; i < squad.length; i++) {
    hash = (hash * 31 + squad.charCodeAt(i)) >>> 0;
  }
  return FALLBACK_THEMES[hash % FALLBACK_THEMES.length];
}
