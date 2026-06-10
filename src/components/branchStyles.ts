export const BRANCH_STYLES = [
  {
    border: "border-emerald-500/40",
    text: "text-emerald-400",
    bg: "bg-emerald-500",
    bgSoft: "bg-emerald-500/10",
    ring: "ring-emerald-500/30",
  },
  {
    border: "border-sky-500/40",
    text: "text-sky-400",
    bg: "bg-sky-500",
    bgSoft: "bg-sky-500/10",
    ring: "ring-sky-500/30",
  },
  {
    border: "border-violet-500/40",
    text: "text-violet-400",
    bg: "bg-violet-500",
    bgSoft: "bg-violet-500/10",
    ring: "ring-violet-500/30",
  },
  {
    border: "border-amber-500/40",
    text: "text-amber-400",
    bg: "bg-amber-500",
    bgSoft: "bg-amber-500/10",
    ring: "ring-amber-500/30",
  },
] as const;

export function branchStyle(i: number) {
  return BRANCH_STYLES[i % BRANCH_STYLES.length];
}
