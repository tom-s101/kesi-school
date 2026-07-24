import { Link } from "react-router-dom";
import {
  ArrowRight, FileCheck2, ClipboardList, GraduationCap, Users2,
  ShieldCheck, School, ChevronRight, ClipboardCheck, CalendarDays, BookCopy, HeartPulse,
} from "lucide-react";
import Logo from "../components/Logo";
import Button from "../components/Button";
import Badge from "../components/Badge";
import GradeCalculatorDemo from "../components/GradeCalculatorDemo";
import { SCHOOLS, ORG } from "../data/mockData";

const FORMS = [
  { icon: GraduationCap, name: "SF9 — Progress Report Card", note: "Auto-filled every quarter" },
  { icon: FileCheck2, name: "SF10 — Permanent Academic Record", note: "Builds itself across school years" },
  { icon: CalendarDays, name: "SF2 — Daily Attendance Report", note: "Tallied from daily marking" },
  { icon: BookCopy, name: "Class Record / E-Class Record", note: "Computed from raw scores" },
  { icon: HeartPulse, name: "SF8 — Health & Nutrition Report", note: "One entry, reused every year" },
  { icon: ClipboardCheck, name: "SF3 & SF7 — Books & Personnel", note: "Filled from records already on file" },
];

const STEPS = [
  {
    n: "1",
    title: "Each school sets up once",
    body: "A registrar enters grade levels, sections, subjects, and the student list at the start of the year. That's it — the whole campus is now configured.",
  },
  {
    n: "2",
    title: "Teachers just enter scores & attendance",
    body: "Through the quarter, teachers mark daily attendance and type in Written Work, Performance Task, and Exam scores. Nothing else to fill out.",
  },
  {
    n: "3",
    title: "The portal fills out the paperwork",
    body: "Grades compute automatically under DepEd's current rules, and report cards, class records, and attendance summaries generate themselves — ready to view or print.",
  },
];

export default function Landing() {
  return (
    <div className="bg-paper">
      {/* Nav */}
      <header className="sticky top-0 z-40 bg-paper/90 backdrop-blur border-b border-line">
        <div className="max-w-6xl mx-auto flex items-center justify-between px-5 sm:px-8 py-3.5">
          <Logo size={32} />
          <nav className="hidden md:flex items-center gap-7 text-[14.5px] font-medium text-ink-soft">
            <a href="#how" className="hover:text-ink transition-colors">How it works</a>
            <a href="#forms" className="hover:text-ink transition-colors">Forms it handles</a>
            <a href="#schools" className="hover:text-ink transition-colors">Our schools</a>
            <a href="#compliance" className="hover:text-ink transition-colors">DepEd &amp; privacy</a>
          </nav>
          <Button to="/login" size="sm">Sign in</Button>
        </div>
      </header>

      {/* Hero */}
      <section className="max-w-6xl mx-auto px-5 sm:px-8 pt-14 sm:pt-20 pb-16 sm:pb-24">
        <div className="grid lg:grid-cols-[1.05fr_0.95fr] gap-12 lg:gap-16 items-center">
          <div>
            <div className="text-[12.5px] font-semibold text-moss-700 uppercase tracking-[0.14em] mb-4">
              {ORG.name} · Pilot Build
            </div>
            <h1 className="font-display text-[40px] sm:text-[52px] leading-[1.05] font-semibold text-ink tracking-tight">
              One portal.<br />Every form, <span className="text-moss-600">done.</span>
            </h1>
            <p className="mt-5 text-[17px] sm:text-[18px] text-ink-soft leading-relaxed max-w-lg">
              Set up each school once. From there, teachers only type in attendance and scores —
              the portal computes grades and fills out the report cards, class records, and school
              forms automatically, for all six campuses.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Button to="/login" size="lg" icon={Users2}>Sign in as a teacher</Button>
              <Button to="/login" size="lg" variant="outline" icon={ShieldCheck}>Sign in as admin</Button>
            </div>
            <div className="mt-10 flex items-center gap-5 text-[13px] text-ink-faint">
              <span className="flex items-center gap-1.5"><School size={15} /> 6 campuses</span>
              <span className="flex items-center gap-1.5"><Users2 size={15} /> ~1,780 learners</span>
              <span className="flex items-center gap-1.5"><ShieldCheck size={15} /> Built alongside DepEd LIS</span>
            </div>
          </div>
          <GradeCalculatorDemo />
        </div>
      </section>

      {/* Problem */}
      <section className="border-y border-line bg-paper-sunk">
        <div className="max-w-6xl mx-auto px-5 sm:px-8 py-14 sm:py-16">
          <div className="grid md:grid-cols-[0.9fr_1.1fr] gap-10 items-start">
            <div>
              <div className="text-[12.5px] font-semibold text-brass-600 uppercase tracking-[0.14em] mb-3">The problem today</div>
              <h2 className="font-display text-[26px] sm:text-[30px] font-semibold text-ink leading-tight">
                Six schools, six binders, one shared headache
              </h2>
            </div>
            <div className="space-y-4 text-[15.5px] text-ink-soft leading-relaxed">
              <p>
                Every quarter, class advisers tally attendance by hand, compute grades on paper,
                and copy the same student details onto form after form — the report card, the
                permanent record, the class record — one at a time, per campus, with no shared system.
              </p>
              <p>
                Administration can't easily check or pull up a record without requesting the physical
                folder from that school. This portal replaces that with one shared structure that
                every teacher's entries flow into automatically.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* How it works */}
      <section id="how" className="max-w-6xl mx-auto px-5 sm:px-8 py-16 sm:py-24">
        <div className="max-w-xl mb-12">
          <div className="text-[12.5px] font-semibold text-moss-700 uppercase tracking-[0.14em] mb-3">How it works</div>
          <h2 className="font-display text-[28px] sm:text-[32px] font-semibold text-ink leading-tight">
            Three steps, once the school year is set
          </h2>
        </div>
        <div className="grid md:grid-cols-3 gap-6 sm:gap-8">
          {STEPS.map((s) => (
            <div key={s.n} className="relative">
              <div className="font-display text-5xl font-semibold text-moss-200 mb-3">{s.n}</div>
              <h3 className="font-display text-[19px] font-semibold text-ink mb-2">{s.title}</h3>
              <p className="text-[14.5px] text-ink-soft leading-relaxed">{s.body}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Forms grid */}
      <section id="forms" className="bg-ink">
        <div className="max-w-6xl mx-auto px-5 sm:px-8 py-16 sm:py-24">
          <div className="max-w-xl mb-12">
            <div className="text-[12.5px] font-semibold text-moss-300 uppercase tracking-[0.14em] mb-3">Generated automatically</div>
            <h2 className="font-display text-[28px] sm:text-[32px] font-semibold text-paper leading-tight">
              The paperwork teachers won't have to type twice
            </h2>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {FORMS.map((f) => (
              <div key={f.name} className="rounded-2xl border border-white/10 bg-white/[0.04] p-5">
                <f.icon size={22} className="text-moss-300 mb-3" strokeWidth={1.8} />
                <div className="text-paper font-semibold text-[15px] leading-snug">{f.name}</div>
                <div className="text-paper/50 text-[13px] mt-1">{f.note}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Schools */}
      <section id="schools" className="max-w-6xl mx-auto px-5 sm:px-8 py-16 sm:py-24">
        <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 mb-10">
          <div className="max-w-xl">
            <div className="text-[12.5px] font-semibold text-moss-700 uppercase tracking-[0.14em] mb-3">One organization, six campuses</div>
            <h2 className="font-display text-[28px] sm:text-[32px] font-semibold text-ink leading-tight">Built to work the same way everywhere</h2>
          </div>
          <Button to="/login" variant="ghost" size="sm" iconRight={ChevronRight}>Sign in to the admin dashboard</Button>
        </div>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {SCHOOLS.map((s) => (
            <div key={s.id} className="rounded-2xl border border-line bg-white p-5">
              <Badge tone={s.level === "Elementary" ? "moss" : "brass"}>{s.level}</Badge>
              <div className="font-display text-[16.5px] font-semibold text-ink mt-3 leading-snug">{s.name}</div>
              <div className="text-[13px] text-ink-faint mt-1">{s.town}, {ORG.region}</div>
              <div className="flex items-center gap-4 mt-3 text-[13px] text-ink-soft">
                <span>{s.learners} learners</span>
                <span>{s.teachers} teachers</span>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Compliance */}
      <section id="compliance" className="border-y border-line bg-moss-50">
        <div className="max-w-6xl mx-auto px-5 sm:px-8 py-14 sm:py-16">
          <div className="grid md:grid-cols-[auto_1fr] gap-6 items-start">
            <ShieldCheck size={34} className="text-moss-600 shrink-0" strokeWidth={1.6} />
            <div>
              <h2 className="font-display text-[22px] sm:text-[24px] font-semibold text-ink mb-3">
                Works alongside DepEd's LIS, not around it
              </h2>
              <p className="text-[15px] text-ink-soft leading-relaxed max-w-3xl">
                A handful of official forms — the School Register and promotion reports — are only
                valid when generated directly from DepEd's own Learner Information System, so this
                portal doesn't try to replace those. It automates the forms schools already prepare
                themselves, and hands the LIS Coordinator clean, ready-to-encode data for the rest.
                Learner records stay access-controlled per school, in line with the Data Privacy Act.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Final CTA */}
      <section className="max-w-6xl mx-auto px-5 sm:px-8 py-16 sm:py-24 text-center">
        <h2 className="font-display text-[28px] sm:text-[34px] font-semibold text-ink leading-tight max-w-2xl mx-auto">
          Ready to start testing it
        </h2>
        <p className="mt-3 text-ink-soft text-[15.5px]">This build is live and connected to a real database — create an account to try it yourself.</p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Button to="/login" size="lg" icon={Users2}>Sign in</Button>
        </div>
      </section>

      <footer className="border-t border-line">
        <div className="max-w-6xl mx-auto px-5 sm:px-8 py-10 flex flex-col sm:flex-row items-center justify-between gap-4">
          <Logo size={26} />
          <p className="text-[12.5px] text-ink-faint text-center sm:text-right max-w-md">
            Pilot build for internal testing by {ORG.name}. Not affiliated with or
            endorsed by the Department of Education. School Forms 1, 4, 5, and 6 remain
            official only when generated from DepEd's LIS.
          </p>
        </div>
      </footer>
    </div>
  );
}
