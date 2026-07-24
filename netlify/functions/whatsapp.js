// KESI Portal — WhatsApp score intake bot
// ============================================================================
// Lets a teacher text her scores in instead of using the web form — built
// for staff who are comfortable with WhatsApp but not with web apps.
//
// Works with Twilio's WhatsApp API (the free Sandbox is enough for a pilot).
// See README.md for the full setup walkthrough. Summary of what's needed:
//   1. A Twilio account with WhatsApp enabled (Sandbox is fine to start).
//   2. Point Twilio's "when a message comes in" webhook at:
//        https://<your-site>.netlify.app/.netlify/functions/whatsapp?token=<WHATSAPP_WEBHOOK_TOKEN>
//   3. Set these Netlify environment variables (Site settings → Environment
//      variables) — note these are NOT the VITE_-prefixed ones from the
//      frontend .env; these stay server-side only and must never be shipped
//      to the browser:
//        SUPABASE_URL                 (same value as VITE_SUPABASE_URL)
//        SUPABASE_SERVICE_ROLE_KEY    (Project Settings -> API -> service_role)
//        WHATSAPP_WEBHOOK_TOKEN       (any random string you make up)
//   4. In Manage Staff, add each teacher's WhatsApp number (with country
//      code, e.g. +639171234567) so the bot knows whose scores it's taking.
//
// Conversation shape (all a teacher ever types is a number, a name choice,
// or SKIP/CANCEL):
//   "hi"        -> bot lists her sections
//   "2"         -> bot lists subjects for that section
//   "1"         -> bot starts asking Written Work / Performance Task / Exam
//                  total for each learner in the roster, one question at a
//                  time, looping until the section is done.
// ============================================================================

import { createClient } from "@supabase/supabase-js";

const STANDARD_SUBJECTS_NOTE = "out of 50 / 30 / 100 (adjust exact points later on the web app if yours differ)";

function admin() {
  return createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY, {
    auth: { persistSession: false },
  });
}

function twiml(message) {
  const escaped = String(message)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
  return {
    statusCode: 200,
    headers: { "Content-Type": "text/xml" },
    body: `<?xml version="1.0" encoding="UTF-8"?><Response><Message>${escaped}</Message></Response>`,
  };
}

function parseFormBody(body, isBase64) {
  const raw = isBase64 ? Buffer.from(body, "base64").toString("utf8") : body;
  return Object.fromEntries(new URLSearchParams(raw));
}

function normalizePhone(from) {
  return (from || "").replace(/^whatsapp:/i, "").trim();
}

async function getSession(db, phone) {
  const { data } = await db.from("whatsapp_sessions").select("*").eq("phone_number", phone).maybeSingle();
  return data || { phone_number: phone, state: "idle", context: {} };
}

async function saveSession(db, phone, profileId, state, context) {
  await db.from("whatsapp_sessions").upsert(
    { phone_number: phone, profile_id: profileId, state, context, updated_at: new Date().toISOString() },
    { onConflict: "phone_number" }
  );
}

async function resetSession(db, phone, profileId) {
  await saveSession(db, phone, profileId, "idle", {});
}

const RESTART_WORDS = ["hi", "hello", "menu", "start", "grades"];
const CANCEL_WORDS = ["cancel", "stop", "quit"];

export const handler = async (event) => {
  if (event.httpMethod !== "POST") {
    return { statusCode: 405, body: "Method not allowed" };
  }
  if ((event.queryStringParameters || {}).token !== process.env.WHATSAPP_WEBHOOK_TOKEN) {
    return { statusCode: 401, body: "Unauthorized" };
  }
  if (!process.env.SUPABASE_URL || !process.env.SUPABASE_SERVICE_ROLE_KEY) {
    return twiml("The score-texting bot isn't fully set up yet — the server is missing its database keys.");
  }

  const { From, Body } = parseFormBody(event.body, event.isBase64Encoded);
  const phone = normalizePhone(From);
  const text = (Body || "").trim();
  const lower = text.toLowerCase();

  const db = admin();

  const { data: profile } = await db
    .from("profiles")
    .select("id, full_name, school_id")
    .eq("phone_number", phone)
    .maybeSingle();

  if (!profile) {
    return twiml(
      "This WhatsApp number isn't registered to a KESI Portal account. Ask your admin to add it under Manage Staff, then text HI to start."
    );
  }

  const session = await getSession(db, phone);

  if (CANCEL_WORDS.includes(lower)) {
    await resetSession(db, phone, profile.id);
    return twiml("Cancelled. Text HI whenever you're ready to record scores again.");
  }

  if (session.state === "idle" || RESTART_WORDS.includes(lower)) {
    const { data: sections } = await db
      .from("sections")
      .select("id, name, grade_level")
      .eq("adviser_profile_id", profile.id)
      .order("grade_level");

    if (!sections || sections.length === 0) {
      return twiml("You don't have any sections assigned yet. Ask your admin to set that up first.");
    }

    const list = sections.map((s, i) => `${i + 1}. ${s.name}`).join("\n");
    await saveSession(db, phone, profile.id, "choose_section", { sections });
    return twiml(`Hi ${profile.full_name || "there"}! Which section?\n\n${list}\n\nReply with a number.`);
  }

  if (session.state === "choose_section") {
    const idx = parseInt(text, 10) - 1;
    const sections = session.context.sections || [];
    if (isNaN(idx) || !sections[idx]) {
      return twiml(`Please reply with a number from 1 to ${sections.length}, or CANCEL.`);
    }
    const section = sections[idx];
    const { data: subjects } = await db.from("subjects").select("id, name").order("name");
    const list = subjects.map((s, i) => `${i + 1}. ${s.name}`).join("\n");
    await saveSession(db, phone, profile.id, "choose_subject", { ...session.context, sectionId: section.id, sectionName: section.name, subjects });
    return twiml(`${section.name} — which subject?\n\n${list}\n\nReply with a number.`);
  }

  if (session.state === "choose_subject") {
    const idx = parseInt(text, 10) - 1;
    const subjects = session.context.subjects || [];
    if (isNaN(idx) || !subjects[idx]) {
      return twiml(`Please reply with a number from 1 to ${subjects.length}, or CANCEL.`);
    }
    const subject = subjects[idx];

    const { data: roster } = await db
      .from("enrollments")
      .select("id, students ( full_name )")
      .eq("section_id", session.context.sectionId)
      .eq("status", "active");

    if (!roster || roster.length === 0) {
      await resetSession(db, phone, profile.id);
      return twiml("No learners are enrolled in that section yet. Text HI to start over.");
    }

    const names = roster.map((r) => ({ enrollmentId: r.id, name: r.students.full_name }));
    await saveSession(db, phone, profile.id, "collect_ww", {
      ...session.context, subjectId: subject.id, subjectName: subject.name,
      roster: names, studentIndex: 0, quarter: "Q1",
    });
    const first = names[0];
    return twiml(
      `Recording ${subject.name} scores for ${session.context.sectionName} (Q1), ${names.length} learners. ` +
      `Scores are ${STANDARD_SUBJECTS_NOTE}.\n\nReply with just a number each time, or SKIP.\n\n${first.name} — Written Work?`
    );
  }

  if (["collect_ww", "collect_pt", "collect_ex"].includes(session.state)) {
    const ctx = session.context;
    const student = ctx.roster[ctx.studentIndex];
    if (!student) {
      await resetSession(db, phone, profile.id);
      return twiml("Something went out of sync — text HI to start again.");
    }

    let value = null;
    if (lower !== "skip") {
      value = Number(text.replace(",", "."));
      if (isNaN(value) || value < 0) {
        return twiml(`Please reply with just a number (or SKIP). ${student.name} — ${fieldLabel(session.state)}?`);
      }
    }

    const pending = { ...(ctx.pending || {}) };
    if (session.state === "collect_ww") pending.ww = value;
    if (session.state === "collect_pt") pending.pt = value;
    if (session.state === "collect_ex") pending.ex = value;

    if (session.state === "collect_ww") {
      await saveSession(db, phone, profile.id, "collect_pt", { ...ctx, pending });
      return twiml(`${student.name} — Performance Task?`);
    }

    if (session.state === "collect_pt") {
      await saveSession(db, phone, profile.id, "collect_ex", { ...ctx, pending });
      return twiml(`${student.name} — Exam total?`);
    }

    // collect_ex: we now have ww, pt, ex (any may be null if skipped) — save the row.
    const fields = {};
    if (pending.ww != null) { fields.ww_raw = pending.ww; fields.ww_hps = 50; }
    if (pending.pt != null) { fields.pt_raw = pending.pt; fields.pt_hps = 30; }
    if (pending.ex != null) { fields.ex_te_raw = pending.ex; fields.ex_te_hps = 100; }

    if (Object.keys(fields).length > 0) {
      const { error } = await db.from("scores").upsert(
        { enrollment_id: student.enrollmentId, subject_id: ctx.subjectId, quarter: ctx.quarter, ...fields, updated_by: profile.id, updated_at: new Date().toISOString() },
        { onConflict: "enrollment_id,subject_id,quarter" }
      );
      if (error) {
        await resetSession(db, phone, profile.id);
        return twiml(`Sorry, something went wrong saving that (${error.message}). Text HI to try again.`);
      }
    }

    const nextIndex = ctx.studentIndex + 1;
    if (nextIndex >= ctx.roster.length) {
      await resetSession(db, phone, profile.id);
      return twiml(`All done! Recorded scores for ${ctx.roster.length} learner(s) in ${ctx.subjectName}, ${ctx.sectionName}. Text HI to record another subject.`);
    }

    const next = ctx.roster[nextIndex];
    await saveSession(db, phone, profile.id, "collect_ww", { ...ctx, studentIndex: nextIndex, pending: {} });
    return twiml(`${next.name} — Written Work?`);
  }

  await resetSession(db, phone, profile.id);
  return twiml("Let's start over — text HI to record scores.");
};

function fieldLabel(state) {
  if (state === "collect_ww") return "Written Work";
  if (state === "collect_pt") return "Performance Task";
  return "Exam total";
}
