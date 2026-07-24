// Static reference data for the public marketing page only (Landing.jsx).
// Everyone else in the app reads real data from Supabase via src/lib/api.js —
// the schools table itself requires sign-in to query, so the pre-login
// overview page shows this illustrative copy instead.

export const ORG = {
  name: "Katutubo Excel Schools, Inc.",
  short: "KESI",
  region: "Occidental Mindoro",
  schoolYear: "SY 2026–2027",
  quarter: "1st Quarter",
};

export const SCHOOLS = [
  { id: "agbalite", name: "Katutubo Excel School – Agbalite", town: "San Jose", level: "Elementary", learners: 341, teachers: 14 },
  { id: "mamburao", name: "Katutubo Excel School – Mamburao", town: "Mamburao", level: "Elementary", learners: 288, teachers: 12 },
  { id: "sablayan", name: "Katutubo Excel School – Sablayan", town: "Sablayan", level: "Elementary", learners: 265, teachers: 11 },
  { id: "rizal", name: "Katutubo Excel School – Rizal", town: "Rizal", level: "Elementary", learners: 197, teachers: 9 },
  { id: "magsaysay", name: "Katutubo Excel School – Magsaysay", town: "Magsaysay", level: "Elementary", learners: 176, teachers: 8 },
  { id: "highschool", name: "Katutubo Excel High School", town: "San Jose", level: "Junior & Senior High", learners: 512, teachers: 26 },
];
