import { Link } from 'react-router-dom';
import {
  ArrowRight,
  ShieldCheck,
  GitBranch,
  Radar,
  HeartHandshake,
  Users,
  QrCode,
  BarChart3,
  FileText,
  CheckCircle2,
  Bell,
} from 'lucide-react';

import ScoreBar, { SCORE_COLORS } from '../components/ui/ScoreBar';

export default function Landing() {
  return (
    <div className="min-h-screen bg-slate-50 text-slate-950">
      <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4 lg:px-10">
          <Link to="/" className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-blue-600 text-white shadow-lg shadow-blue-100">
              <HeartHandshake size={23} />
            </div>

            <div>
              <p className="text-xl font-extrabold tracking-tight">SDMS</p>
              <p className="hidden text-xs font-medium text-slate-500 sm:block">
                Smart Donation Management System
              </p>
            </div>
          </Link>

          <nav className="flex items-center gap-3">
            <Link
              to="/login"
              className="rounded-xl px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-100"
            >
              Sign in
            </Link>

            <Link
              to="/register"
              className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-bold text-white shadow-lg shadow-blue-100 hover:bg-blue-700"
            >
              Get started
              <ArrowRight size={16} />
            </Link>
          </nav>
        </div>
      </header>

      <main>
        <section className="relative overflow-hidden border-b border-slate-200">
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_left,#dbeafe,transparent_34%),radial-gradient(circle_at_bottom_right,#ccfbf1,transparent_34%)]" />

          <div className="relative mx-auto grid max-w-7xl gap-12 px-6 py-14 lg:grid-cols-[1fr_0.95fr] lg:items-center lg:px-10 lg:py-20">
            <div>
              <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-blue-200 bg-white px-4 py-2 text-sm font-bold text-blue-700 shadow-sm">
                <ShieldCheck size={16} />
                Donor → Verified NGO → Beneficiary
              </div>

              <h1 className="max-w-3xl text-4xl font-black leading-[1.05] tracking-tight text-slate-950 md:text-5xl xl:text-6xl">
                Transparent donation management with smart tracking.
              </h1>

              <p className="mt-6 max-w-2xl text-base leading-8 text-slate-600 md:text-lg">
                SDMS is a MERN-stack platform that manages donations, NGO needs,
                beneficiary verification, smart matching, fair allocation,
                QR tracking, notifications, analytics, and PDF receipts.
              </p>

              <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                <Link
                  to="/register"
                  className="inline-flex items-center justify-center gap-2 rounded-2xl bg-blue-600 px-6 py-4 text-sm font-bold text-white shadow-xl shadow-blue-100 hover:bg-blue-700"
                >
                  Start donating
                  <ArrowRight size={18} />
                </Link>

                <Link
                  to="/register"
                  className="inline-flex items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-white px-6 py-4 text-sm font-bold text-slate-800 shadow-sm hover:bg-slate-50"
                >
                  Register NGO
                </Link>
              </div>

              <div className="mt-9 grid max-w-2xl gap-4 sm:grid-cols-3">
                <MiniStat value="3" label="Role dashboards" />
                <MiniStat value="AI-style" label="Matching logic" />
                <MiniStat value="QR + PDF" label="Tracking proof" />
              </div>
            </div>

            <div className="rounded-[2rem] border border-slate-200 bg-white p-5 shadow-2xl shadow-slate-200 lg:p-6">
              <div className="mb-5 flex items-start justify-between gap-4">
                <div>
                  <p className="text-sm font-bold text-blue-700">
                    Fair allocation example
                  </p>
                  <h2 className="mt-2 text-2xl font-extrabold text-slate-950">
                    Beneficiary selected by score
                  </h2>
                  <p className="mt-2 text-sm leading-6 text-slate-500">
                    Allocation considers urgency, income vulnerability, request
                    age, location fit, and previous assistance.
                  </p>
                </div>

                <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700">
                  Allocated
                </span>
              </div>

              <div className="rounded-3xl bg-slate-50 p-5">
                <div className="flex items-center justify-between gap-4">
                  <div>
                    <p className="text-lg font-extrabold text-slate-950">
                      Lakshmi Devi
                    </p>
                    <p className="mt-1 text-xs text-slate-500">
                      BEN-2026-000042 · Clothes needed
                    </p>
                  </div>

                  <div className="text-right">
                    <p className="text-4xl font-black text-blue-600">80</p>
                    <p className="text-xs font-bold text-slate-500">
                      Score
                    </p>
                  </div>
                </div>

                <div className="mt-6">
                  <ScoreBar
                    total={80}
                    segments={[
                      { label: 'Urgency', value: 28.5, colorClass: SCORE_COLORS[0] },
                      { label: 'Income vulnerability', value: 22.5, colorClass: SCORE_COLORS[1] },
                      { label: 'Request age', value: 16, colorClass: SCORE_COLORS[2] },
                      { label: 'Location', value: 9, colorClass: SCORE_COLORS[3] },
                      { label: 'Prior assistance', value: 4, colorClass: SCORE_COLORS[4] },
                    ]}
                  />
                </div>
              </div>

              <div className="mt-5 grid gap-3 sm:grid-cols-3">
                <WorkflowItem number="01" label="Donation submitted" />
                <WorkflowItem number="02" label="NGO match accepted" />
                <WorkflowItem number="03" label="Beneficiary allocated" />
              </div>
            </div>
          </div>
        </section>

        <section className="bg-white px-6 py-14 lg:px-10">
          <div className="mx-auto grid max-w-7xl gap-5 sm:grid-cols-2 lg:grid-cols-4">
            <FeatureCard
              icon={GitBranch}
              title="Smart matching"
              description="Ranks donations against NGO needs using category, location, priority, quantity, and deadline."
            />

            <FeatureCard
              icon={ShieldCheck}
              title="Beneficiary audit"
              description="Risk scoring, document upload, verification timeline, and admin review support."
            />

            <FeatureCard
              icon={Radar}
              title="Donation tracking"
              description="Tracking ID, QR code, lifecycle updates, delivery confirmation, and donor acknowledgement."
            />

            <FeatureCard
              icon={BarChart3}
              title="Analytics dashboard"
              description="Admin-level metrics for donations, needs, allocations, beneficiaries, and impact score."
            />
          </div>
        </section>

        <section className="border-y border-slate-200 bg-slate-50 px-6 py-16 lg:px-10">
          <div className="mx-auto max-w-7xl">
            <div className="mx-auto mb-10 max-w-3xl text-center">
              <p className="text-sm font-black uppercase tracking-wide text-blue-700">
                Built like a real platform
              </p>
              <h2 className="mt-3 text-3xl font-black tracking-tight text-slate-950 md:text-4xl">
                Production-style features recruiters can understand quickly
              </h2>
              <p className="mt-4 text-slate-600">
                Designed to demonstrate full-stack development, REST APIs,
                role-based access control, database workflows, and practical
                dashboard engineering.
              </p>
            </div>

            <div className="grid gap-5 md:grid-cols-3">
              <CapabilityCard
                icon={Users}
                title="Role-based dashboards"
                points={[
                  'Donor donation workflow',
                  'NGO need and beneficiary workflow',
                  'Admin verification and analytics workflow',
                ]}
              />

              <CapabilityCard
                icon={QrCode}
                title="Traceability features"
                points={[
                  'QR-based donation tracking',
                  'Status history and lifecycle updates',
                  'Downloadable donation PDF receipt',
                ]}
              />

              <CapabilityCard
                icon={FileText}
                title="Auditable operations"
                points={[
                  'NGO verification',
                  'Beneficiary risk scoring',
                  'Fair allocation engine',
                ]}
              />
            </div>
          </div>
        </section>

        <section className="bg-white px-6 py-14 lg:px-10">
          <div className="mx-auto grid max-w-7xl gap-5 md:grid-cols-3">
            <TechCard title="Frontend" value="React • Tailwind • Context API" />
            <TechCard title="Backend" value="Node.js • Express • REST APIs" />
            <TechCard title="Database & Tools" value="MongoDB • JWT • Cloudinary • PDF • QR" />
          </div>
        </section>
      </main>

      <footer className="border-t border-slate-200 bg-white px-6 py-8 text-center lg:px-10">
        <p className="text-sm font-bold text-slate-800">
          Smart Donation Management System
        </p>
        <p className="mt-1 text-xs text-slate-500">
          A transparency-first donation platform built for real-world aid distribution workflows.
        </p>
      </footer>
    </div>
  );
}

function MiniStat({ value, label }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
      <p className="text-2xl font-black text-slate-950">{value}</p>
      <p className="mt-1 text-xs font-bold text-slate-500">{label}</p>
    </div>
  );
}

function WorkflowItem({ number, label }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-4">
      <p className="text-xs font-black text-blue-600">{number}</p>
      <p className="mt-1 text-sm font-bold text-slate-800">{label}</p>
    </div>
  );
}

function FeatureCard({ icon: Icon, title, description }) {
  return (
    <div className="rounded-3xl border border-slate-200 bg-slate-50 p-6 transition hover:-translate-y-1 hover:bg-white hover:shadow-xl hover:shadow-slate-100">
      <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-50 text-blue-700">
        <Icon size={23} />
      </div>

      <h3 className="text-lg font-black text-slate-950">{title}</h3>

      <p className="mt-3 text-sm leading-6 text-slate-600">{description}</p>
    </div>
  );
}

function CapabilityCard({ icon: Icon, title, points }) {
  return (
    <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
      <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-700">
        <Icon size={23} />
      </div>

      <h3 className="text-lg font-black text-slate-950">{title}</h3>

      <div className="mt-5 space-y-3">
        {points.map((point) => (
          <div key={point} className="flex items-start gap-2 text-sm text-slate-600">
            <CheckCircle2 size={16} className="mt-0.5 shrink-0 text-emerald-600" />
            <span>{point}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function TechCard({ title, value }) {
  return (
    <div className="rounded-3xl border border-slate-200 bg-slate-50 p-6">
      <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-2xl bg-blue-50 text-blue-700">
        <Bell size={21} />
      </div>

      <p className="text-sm font-bold uppercase tracking-wide text-blue-700">
        {title}
      </p>
      <p className="mt-2 text-lg font-black text-slate-950">{value}</p>
    </div>
  );
}