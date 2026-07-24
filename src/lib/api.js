import { supabase } from "./supabaseClient";

function friendlyMessage(error) {
  const msg = error.message || "";
  if (msg.includes("students_lrn_unique") || (error.code === "23505" && msg.includes("lrn"))) {
    return "That LRN is already used by another learner. Double-check the number, or search for the existing record.";
  }
  if (msg.includes("profiles_phone_number_key")) {
    return "That WhatsApp number is already registered to a different account.";
  }
  if (error.code === "23505") {
    return "That already exists — please check for a duplicate entry.";
  }
  if (msg.includes("row-level security") || error.code === "42501") {
    return "You don't have permission to do that.";
  }
  if (error.code === "23503") {
    return "Couldn't complete that — something it depends on may have been removed. Try refreshing the page.";
  }
  return msg || "Something went wrong. Please try again.";
}

function check(error) {
  if (error) throw new Error(friendlyMessage(error));
}

// ============================== REFERENCE DATA ==============================

export async function getSchools() {
  const { data, error } = await supabase.from("schools").select("*").order("name");
  check(error);
  return data;
}

export async function getSubjects() {
  const { data, error } = await supabase.from("subjects").select("*").order("name");
  check(error);
  return data;
}

// ============================== SECTIONS ==============================

// RLS quietly scopes this: a teacher gets only sections they advise, an
// org admin gets every section, a school admin gets their own campus.
export async function getSections({ schoolId } = {}) {
  let q = supabase.from("sections").select("*, schools ( name, town, level )").order("grade_level");
  if (schoolId) q = q.eq("school_id", schoolId);
  const { data, error } = await q;
  check(error);
  return data;
}

export async function createSection({ schoolId, gradeLevel, name, adviserProfileId, schoolYear = "2026-2027" }) {
  const { data, error } = await supabase
    .from("sections")
    .insert({ school_id: schoolId, grade_level: gradeLevel, name, adviser_profile_id: adviserProfileId || null, school_year: schoolYear })
    .select()
    .single();
  check(error);
  return data;
}

export async function updateSection(id, fields) {
  const { error } = await supabase.from("sections").update(fields).eq("id", id);
  check(error);
}

// ============================== STUDENTS / ENROLLMENTS ==============================

export async function getStudentsForSection(sectionId, { includeInactive = false } = {}) {
  let q = supabase
    .from("enrollments")
    .select("id, student_id, school_year, status, students ( id, lrn, full_name, birthdate, guardian_name, gender )")
    .eq("section_id", sectionId)
    .order("created_at");
  if (!includeInactive) q = q.eq("status", "active");
  const { data, error } = await q;
  check(error);
  return (data || []).map((e) => ({
    enrollmentId: e.id,
    id: e.student_id,
    status: e.status,
    ...e.students,
  }));
}

export async function addStudentToSection({ schoolId, sectionId, lrn, fullName, birthdate, guardianName, gender, schoolYear = "2026-2027" }) {
  const { data: student, error: sErr } = await supabase
    .from("students")
    .insert({ school_id: schoolId, lrn, full_name: fullName, birthdate: birthdate || null, guardian_name: guardianName || null, gender: gender || null })
    .select()
    .single();
  check(sErr);

  const { error: eErr } = await supabase
    .from("enrollments")
    .insert({ student_id: student.id, section_id: sectionId, school_year: schoolYear });
  check(eErr);

  return student;
}

export async function updateEnrollmentStatus(enrollmentId, status) {
  const { error } = await supabase.from("enrollments").update({ status }).eq("id", enrollmentId);
  check(error);
}

// ============================== ATTENDANCE ==============================

export async function getAttendanceForSection(sectionId, date) {
  const { data, error } = await supabase
    .from("attendance")
    .select("id, enrollment_id, status, date, enrollments!inner(section_id)")
    .eq("enrollments.section_id", sectionId)
    .eq("date", date);
  check(error);
  return Object.fromEntries((data || []).map((r) => [r.enrollment_id, r.status]));
}

export async function setAttendance({ enrollmentId, date, status, markedBy }) {
  const { error } = await supabase
    .from("attendance")
    .upsert(
      { enrollment_id: enrollmentId, date, status, marked_by: markedBy, updated_at: new Date().toISOString() },
      { onConflict: "enrollment_id,date" }
    );
  check(error);
}

// ============================== SCORES (numeric) ==============================

const SCORE_COLUMNS = "id, enrollment_id, subject_id, quarter, ww_raw, ww_hps, pt_raw, pt_hps, ex_st1_raw, ex_st1_hps, ex_st2_raw, ex_st2_hps, ex_te_raw, ex_te_hps";

export async function getScoresForSection(sectionId, subjectId, quarter) {
  const { data, error } = await supabase
    .from("scores")
    .select(`${SCORE_COLUMNS}, enrollments!inner(section_id)`)
    .eq("enrollments.section_id", sectionId)
    .eq("subject_id", subjectId)
    .eq("quarter", quarter);
  check(error);
  return Object.fromEntries((data || []).map((r) => [r.enrollment_id, r]));
}

export async function setScore({ enrollmentId, subjectId, quarter, fields, updatedBy }) {
  const { error } = await supabase.from("scores").upsert(
    {
      enrollment_id: enrollmentId,
      subject_id: subjectId,
      quarter,
      ...fields,
      updated_by: updatedBy,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "enrollment_id,subject_id,quarter" }
  );
  check(error);
}

// ============================== RATINGS (descriptive) ==============================

export async function getRatingsForSection(sectionId, subjectId, quarter) {
  const { data, error } = await supabase
    .from("ratings")
    .select("id, enrollment_id, subject_id, quarter, code, enrollments!inner(section_id)")
    .eq("enrollments.section_id", sectionId)
    .eq("subject_id", subjectId)
    .eq("quarter", quarter);
  check(error);
  return Object.fromEntries((data || []).map((r) => [r.enrollment_id, r.code]));
}

export async function setRating({ enrollmentId, subjectId, quarter, code, updatedBy }) {
  const { error } = await supabase.from("ratings").upsert(
    { enrollment_id: enrollmentId, subject_id: subjectId, quarter, code, updated_by: updatedBy, updated_at: new Date().toISOString() },
    { onConflict: "enrollment_id,subject_id,quarter" }
  );
  check(error);
}

// ============================== SINGLE-LEARNER REPORT CARD ==============================

export async function getReportCardData(studentId) {
  const { data: enrollment, error: eErr } = await supabase
    .from("enrollments")
    .select("id, section_id, school_year, students ( id, lrn, full_name, guardian_name ), sections ( id, name, grade_level, adviser_profile_id, school_id, schools ( name ) )")
    .eq("student_id", studentId)
    .order("created_at", { ascending: false })
    .limit(1)
    .single();
  check(eErr);

  const [{ data: scores, error: sErr }, { data: ratings, error: rErr }, { data: attendance, error: aErr }] = await Promise.all([
    supabase.from("scores").select(SCORE_COLUMNS).eq("enrollment_id", enrollment.id),
    supabase.from("ratings").select("subject_id, quarter, code").eq("enrollment_id", enrollment.id),
    supabase.from("attendance").select("status").eq("enrollment_id", enrollment.id),
  ]);
  check(sErr); check(rErr); check(aErr);

  return { enrollment, scores: scores || [], ratings: ratings || [], attendance: attendance || [] };
}

// ============================== BULK EXPORT (backup) ==============================
// Every query below is scoped automatically by RLS — an org admin gets
// everything, a school admin gets their campus, a teacher gets their own
// sections. No extra filtering needed here.

export async function getExportData() {
  const [schools, sections, students, enrollments, attendance, scores, ratings, subjects] = await Promise.all([
    supabase.from("schools").select("*").order("name"),
    supabase.from("sections").select("*, schools ( name )").order("grade_level"),
    supabase.from("students").select("*, schools ( name )").order("full_name"),
    supabase.from("enrollments").select("*, students ( full_name, lrn ), sections ( name, grade_level )"),
    supabase.from("attendance").select("*, enrollments ( students ( full_name, lrn ), sections ( name ) )").order("date"),
    supabase.from("scores").select("*, enrollments ( students ( full_name, lrn ), sections ( name ) ), subjects ( name )"),
    supabase.from("ratings").select("*, enrollments ( students ( full_name, lrn ), sections ( name ) ), subjects ( name )"),
    supabase.from("subjects").select("*"),
  ]);
  for (const r of [schools, sections, students, enrollments, attendance, scores, ratings, subjects]) check(r.error);
  return {
    schools: schools.data, sections: sections.data, students: students.data,
    enrollments: enrollments.data, attendance: attendance.data, scores: scores.data,
    ratings: ratings.data, subjects: subjects.data,
  };
}

// ============================== ADMIN: STAFF ==============================

export async function getAllProfiles() {
  const { data, error } = await supabase
    .from("profiles")
    .select("id, full_name, email, role, school_id, schools ( name )")
    .order("full_name");
  check(error);
  return data;
}

export async function updateStaffAssignment(profileId, { role, schoolId, phoneNumber }) {
  const fields = { role, school_id: schoolId };
  if (phoneNumber !== undefined) fields.phone_number = phoneNumber;
  const { error } = await supabase.from("profiles").update(fields).eq("id", profileId);
  check(error);
}

// ============================== ANALYTICS (aggregate views only) ==============================

export async function getSchoolAnalytics() {
  const { data, error } = await supabase.from("analytics_school_summary").select("*").order("school_name");
  check(error);
  return data;
}

export async function getOrgAnalytics() {
  const { data, error } = await supabase.from("analytics_org_summary").select("*").single();
  check(error);
  return data;
}

// ============================== ADMIN: EMAIL WHITELIST ==============================

export async function getWhitelist() {
  const { data, error } = await supabase.from("teacher_whitelist").select("*").order("created_at", { ascending: false });
  check(error);
  return data;
}

export async function addToWhitelist(email, note, addedBy) {
  const { error } = await supabase.from("teacher_whitelist").insert({ email: email.toLowerCase().trim(), note, added_by: addedBy });
  check(error);
}

export async function removeFromWhitelist(email) {
  const { error } = await supabase.from("teacher_whitelist").delete().eq("email", email);
  check(error);
}

// ============================== ADMIN: ORG STATS ==============================

export async function getOrgCounts() {
  const [{ data: students }, { data: teacherProfiles }] = await Promise.all([
    supabase.from("students").select("school_id"),
    supabase.from("profiles").select("school_id").eq("role", "teacher"),
  ]);
  const learnersBySchool = {};
  for (const s of students || []) learnersBySchool[s.school_id] = (learnersBySchool[s.school_id] || 0) + 1;
  const teachersBySchool = {};
  for (const t of teacherProfiles || []) if (t.school_id) teachersBySchool[t.school_id] = (teachersBySchool[t.school_id] || 0) + 1;
  return { learnersBySchool, teachersBySchool };
}
