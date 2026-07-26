// Grading engine for KESI Portal
// Component weights: Quizzes & Vocabulary 12%, Homework & Participation 3%, Exams 85%

export const WEIGHTS = {
  clusterA: { label: "Quizzes & Vocab / Homework & Participation / Exams", ww: 0.12, pt: 0.03, ex: 0.85 },
  clusterB: { label: "Quizzes & Vocab / Homework & Participation / Exams", ww: 0.12, pt: 0.03, ex: 0.85 },
};

// Single exam score — all 85% goes to the term exam (te).
// st1 and st2 are kept in the DB schema for compatibility but unused in the UI.
export const EXAM_DISTRIBUTION = { st1: 0, st2: 0, te: 1.0 };

// ---- Adjusted Transmutation Table, SY 2026-2027 ----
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

// Exam percentage — uses only te (term exam) at 100% weight.
// st1/st2 are preserved in the DB but not used in calculation.
export function examPercentage(ex) {
  const teHps = ex?.te?.hps || 0;
  if (teHps <= 0) return 0;
  return pct(ex?.te?.raw, teHps);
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

// scores shape: { ww:{raw,hps}, pt:{raw,hps}, ex:{te:{raw,hps}} }
export function computeGrade(scores, clusterKey = "clusterA") {
  const w = WEIGHTS[clusterKey] || WEIGHTS.clusterA;
  const wwPS = pct(scores.ww?.raw, scores.ww?.hps);
  const ptPS = pct(scores.pt?.raw, scores.pt?.hps);
  const exPS = examPercentage(scores.ex);
  const initialGrade = wwPS * w.ww + ptPS * w.pt + exPS * w.ex;
  const termGrade = transmute(initialGrade);
  return {
    wwPS, ptPS, exPS,
    wwWS: wwPS * w.ww, ptWS: ptPS * w.pt, exWS: exPS * w.ex,
    initialGrade, termGrade,
    descriptor: descriptor(termGrade),
  };
}

export const DESCRIPTIVE_SCALE_G1_3 = [
  { code: "A", label: "Advancing",    tag: "Namumukod-tangi", tone: "moss" },
  { code: "B", label: "Benchmarking", tag: "Napamamalas",     tone: "moss" },
  { code: "C", label: "Connecting",   tag: "Natutungo",       tone: "brass" },
  { code: "D", label: "Developing",   tag: "Napauunlad",      tone: "brass" },
  { code: "E", label: "Emerging",     tag: "Nagsisimula",     tone: "rose" },
];

export const DESCRIPTIVE_SCALE_K = [
  { code: "CO", label: "Consistent", tag: "Palagiang Naipapakita", tone: "moss" },
  { code: "DV", label: "Developing", tag: "Pauunlad",              tone: "brass" },
  { code: "BG", label: "Beginning",  tag: "Nagsisimula",           tone: "rose" },
];

export function gradingModeFor(gradeLevel) {
  if (gradeLevel === "K") return "descriptive-k";
  if (gradeLevel === "1") return "descriptive";
  if (gradeLevel === "2" || gradeLevel === "3") return "numerical-transition";
  return "numerical";
}
