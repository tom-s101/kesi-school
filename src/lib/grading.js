// Grading engine modeled on DepEd Order No. 015, s. 2026
// "Revised Guidelines on Classroom Assessment, Grading System and
// Awards and Recognition for the K to 12 Basic Education Program"
//
// This is a *demonstration* implementation for the KESI Portal draft.
// It mirrors the SY 2026-2027 transition rules: Key Stage 1 (K-3) is
// moving to descriptive grading grade-by-grade, while Key Stages 2-4
// (Grades 4-12) keep numerical grading with new component weights and
// an adjusted transmutation table for this transition year.

// ---- Component weights by learning-area cluster (Grades 4-10) ----
export const WEIGHTS = {
  clusterA: { label: "English / Filipino / Math / Science / AP / GMRC", ww: 0.2, pt: 0.5, ex: 0.3 },
  clusterB: { label: "EPP-TLE / MAPEH", ww: 0.2, pt: 0.6, ex: 0.2 },
};

// Distribution of the Examinations component itself
export const EXAM_DISTRIBUTION = { st1: 0.3, st2: 0.3, te: 0.4 };

// ---- Adjusted Transmutation Table, SY 2026-2027 ----
// Each row: [minInitialGrade, maxInitialGrade, transmutedGrade]
const TRANSMUTATION_TABLE = [
  [99.5, 100, 100], [98.32, 99.49, 99], [97.14, 98.31, 98], [95.96, 97.13, 97],
  [94.78, 95.95, 96], [93.6, 94.77, 95], [92.42, 93.59, 94], [91.24, 92.41, 93],
  [90.06, 91.23, 92], [88.88, 90.05, 91], [87.7, 88.87, 90], [86.52, 87.69, 89],
  [85.34, 86.51, 88], [84.16, 85.33, 87], [82.98, 84.15, 86], [81.8, 82.97, 85],
  [80.62, 81.79, 84], [79.44, 80.61, 83], [78.26, 79.43, 82], [77.08, 78.25, 81],
  [75.9, 77.07, 80], [74.72, 75.89, 79], [73.54, 74.71, 78], [72.36, 73.53, 77],
  [71.18, 72.35, 76], [70.0, 71.17, 75], [65.34, 69.99, 74], [60.67, 65.33, 73],
  [56.01, 60.66, 72], [51.34, 56.0, 71], [46.67, 51.33, 70], [42.01, 46.66, 69],
  [37.34, 42.0, 68], [32.68, 37.33, 67], [28.01, 32.67, 66], [23.35, 28.0, 65],
  [18.68, 23.34, 64], [14.01, 18.67, 63], [9.35, 14.0, 62], [4.68, 9.34, 61],
  [0, 4.67, 60],
];

export function pct(raw, hps) {
  if (!hps || hps <= 0) return 0;
  const v = (Number(raw || 0) / Number(hps)) * 100;
  return Math.max(0, Math.min(100, v));
}

// Combines Summative Test 1, Summative Test 2, and the Term Exam into one
// Examinations percentage. Weights are 30/30/40 when all three have been
// recorded (hps > 0) — DepEd's standard split. If only some have been
// recorded so far (e.g. a WhatsApp-submitted single exam score, or a
// quarter that's still in progress), the remaining weight redistributes
// proportionally across whatever *is* present rather than treating a
// not-yet-given assessment as a zero.
export function examPercentage(ex) {
  const parts = [
    { pct: pct(ex?.st1?.raw, ex?.st1?.hps), weight: EXAM_DISTRIBUTION.st1, present: (ex?.st1?.hps || 0) > 0 },
    { pct: pct(ex?.st2?.raw, ex?.st2?.hps), weight: EXAM_DISTRIBUTION.st2, present: (ex?.st2?.hps || 0) > 0 },
    { pct: pct(ex?.te?.raw, ex?.te?.hps), weight: EXAM_DISTRIBUTION.te, present: (ex?.te?.hps || 0) > 0 },
  ];
  const present = parts.filter((p) => p.present);
  if (present.length === 0) return 0;
  const totalWeight = present.reduce((s, p) => s + p.weight, 0);
  return present.reduce((s, p) => s + p.pct * (p.weight / totalWeight), 0);
}

export function transmute(initialGrade) {
  const g = Math.max(0, Math.min(100, initialGrade));
  const row = TRANSMUTATION_TABLE.find(([min, max]) => g >= min && g <= max);
  return row ? row[2] : 60;
}

export function descriptor(numericGrade) {
  if (numericGrade >= 90) return { label: "Advancing", tag: "Namumukod-tangi", tone: "moss" };
  if (numericGrade >= 80) return { label: "Benchmarking", tag: "Napamamalas", tone: "moss" };
  if (numericGrade >= 75) return { label: "Connecting", tag: "Natutungo", tone: "brass" };
  if (numericGrade >= 65) return { label: "Developing", tag: "Napauunlad", tone: "brass" };
  return { label: "Emerging", tag: "Nagsisimula", tone: "rose" };
}

// scores shape:
// { ww: {raw, hps}, pt: {raw, hps}, ex: { st1:{raw,hps}, st2:{raw,hps}, te:{raw,hps} } }
export function computeGrade(scores, clusterKey = "clusterA") {
  const w = WEIGHTS[clusterKey];

  const wwPS = pct(scores.ww?.raw, scores.ww?.hps);
  const ptPS = pct(scores.pt?.raw, scores.pt?.hps);
  const exPS = examPercentage(scores.ex);

  const wwWS = wwPS * w.ww;
  const ptWS = ptPS * w.pt;
  const exWS = exPS * w.ex;

  const initialGrade = wwWS + ptWS + exWS;
  const termGrade = transmute(initialGrade);

  return {
    wwPS, ptPS, exPS,
    wwWS, ptWS, exWS,
    initialGrade,
    termGrade,
    descriptor: descriptor(termGrade),
  };
}

// Key Stage 1 descriptive scale (Grades 1-3)
export const DESCRIPTIVE_SCALE_G1_3 = [
  { code: "A", label: "Advancing", tag: "Namumukod-tangi", tone: "moss" },
  { code: "B", label: "Benchmarking", tag: "Napamamalas", tone: "moss" },
  { code: "C", label: "Connecting", tag: "Natutungo", tone: "brass" },
  { code: "D", label: "Developing", tag: "Napauunlad", tone: "brass" },
  { code: "E", label: "Emerging", tag: "Nagsisimula", tone: "rose" },
];

export const DESCRIPTIVE_SCALE_K = [
  { code: "CO", label: "Consistent", tag: "Palagiang Naipapakita", tone: "moss" },
  { code: "DV", label: "Developing", tag: "Pauunlad", tone: "brass" },
  { code: "BG", label: "Beginning", tag: "Nagsisimula", tone: "rose" },
];

// SY 2026-2027 rollout: which grading mode applies to which grade level right now
export function gradingModeFor(gradeLevel) {
  if (gradeLevel === "K") return "descriptive-k";
  if (gradeLevel === "1") return "descriptive";
  if (gradeLevel === "2" || gradeLevel === "3") return "numerical-transition";
  return "numerical";
}
