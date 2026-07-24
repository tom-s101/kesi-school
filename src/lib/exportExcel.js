import { getExportData } from "./api";
import { computeGrade, gradingModeFor, DESCRIPTIVE_SCALE_G1_3 } from "./grading";

function sheet(XLSX, rows, headerOrder) {
  return XLSX.utils.json_to_sheet(rows, { header: headerOrder });
}

function autoWidth(rows) {
  if (!rows.length) return [];
  return Object.keys(rows[0]).map((key) => ({
    wch: Math.min(40, Math.max(10, key.length, ...rows.map((r) => String(r[key] ?? "").length))),
  }));
}

function addSheet(XLSX, wb, name, rows, headerOrder) {
  const ws = sheet(XLSX, rows.length ? rows : [{}], headerOrder);
  ws["!cols"] = autoWidth(rows);
  XLSX.utils.book_append_sheet(wb, ws, name.slice(0, 31)); // Excel sheet name limit
}

export async function exportToExcel({ scope = "everything" } = {}) {
  // Loaded on demand — this library is large, and most visits to the app
  // never trigger an export, so there's no reason to make every teacher's
  // page load wait on it over a slow connection.
  const XLSX = await import("xlsx");
  const data = await getExportData();

  const wb = XLSX.utils.book_new();

  addSheet(XLSX, wb, "Schools", data.schools.map((s) => ({
    "School ID": s.id, "Name": s.name, "Town": s.town, "Level": s.level,
  })));

  addSheet(XLSX, wb, "Sections", data.sections.map((s) => ({
    "School": s.schools?.name || s.school_id, "Grade Level": s.grade_level, "Section": s.name,
    "School Year": s.school_year, "Section ID": s.id,
  })));

  addSheet(XLSX, wb, "Students", data.students.map((s) => ({
    "School": s.schools?.name || s.school_id, "LRN": s.lrn, "Full Name": s.full_name,
    "Gender": s.gender || "", "Birthdate": s.birthdate || "", "Guardian": s.guardian_name || "",
    "Student ID": s.id,
  })));

  addSheet(XLSX, wb, "Enrollments", data.enrollments.map((e) => ({
    "Student": e.students?.full_name, "LRN": e.students?.lrn, "Section": e.sections?.name,
    "Grade Level": e.sections?.grade_level, "School Year": e.school_year, "Status": e.status,
  })));

  addSheet(XLSX, wb, "Attendance", data.attendance.map((a) => ({
    "Student": a.enrollments?.students?.full_name, "LRN": a.enrollments?.students?.lrn,
    "Section": a.enrollments?.sections?.name, "Date": a.date, "Status": a.status,
  })));

  const scoreRows = data.scores.map((r) => {
    const cluster = r.subjects?.cluster || "clusterA";
    const grade = computeGrade({
      ww: { raw: r.ww_raw, hps: r.ww_hps },
      pt: { raw: r.pt_raw, hps: r.pt_hps },
      ex: {
        st1: { raw: r.ex_st1_raw, hps: r.ex_st1_hps },
        st2: { raw: r.ex_st2_raw, hps: r.ex_st2_hps },
        te: { raw: r.ex_te_raw, hps: r.ex_te_hps },
      },
    }, cluster);
    return {
      "Student": r.enrollments?.students?.full_name, "LRN": r.enrollments?.students?.lrn,
      "Section": r.enrollments?.sections?.name, "Subject": r.subjects?.name, "Quarter": r.quarter,
      "Written Work (raw)": r.ww_raw, "Written Work (hps)": r.ww_hps,
      "Performance Task (raw)": r.pt_raw, "Performance Task (hps)": r.pt_hps,
      "Summative Test 1 (raw)": r.ex_st1_raw, "Summative Test 1 (hps)": r.ex_st1_hps,
      "Summative Test 2 (raw)": r.ex_st2_raw, "Summative Test 2 (hps)": r.ex_st2_hps,
      "Exam (raw)": r.ex_te_raw, "Exam (hps)": r.ex_te_hps,
      "Initial Grade": Math.round(grade.initialGrade * 100) / 100,
      "Term Grade": grade.termGrade, "Descriptor": grade.descriptor.label,
    };
  });
  addSheet(XLSX, wb, "Scores", scoreRows);

  addSheet(XLSX, wb, "Descriptive Ratings (K-1)", data.ratings.map((r) => {
    const found = DESCRIPTIVE_SCALE_G1_3.find((d) => d.code === r.code);
    return {
      "Student": r.enrollments?.students?.full_name, "LRN": r.enrollments?.students?.lrn,
      "Section": r.enrollments?.sections?.name, "Subject": r.subjects?.name, "Quarter": r.quarter,
      "Rating": found ? found.label : r.code,
    };
  }));

  const stamp = new Date().toISOString().slice(0, 10);
  XLSX.writeFile(wb, `KESI-Portal-Backup-${scope}-${stamp}.xlsx`);
}
