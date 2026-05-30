import React, { useEffect, useState } from "react";
import { GraduationCap, BookOpen, Award, Users, CheckCircle, Clock, LayoutDashboard, ArrowRight, TrendingUp } from "lucide-react";
import { api, DashboardStats } from "../lib/api";

interface HomeViewProps {
  onNavigate: (view: string) => void;
  onSelectSubjectExam?: (subjectId: string) => void;
}

export default function HomeView({ onNavigate, onSelectSubjectExam }: HomeViewProps) {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.getDashboardStats()
      .then((data) => {
        setStats(data);
        setLoading(false);
      })
      .catch((err) => {
        console.error("Failed to load dashboard stats", err);
        setLoading(false);
      });
  }, []);

  return (
    <div className="space-y-16 animate-fade-in">
      {/* Hero Section */}
      <div className="relative py-12 md:py-20 text-center rounded-3xl overflow-hidden bg-radial from-blue-500/15 to-transparent dark:from-sky-500/15 border border-blue-100 dark:border-slate-800/50 backdrop-blur-sm shadow-lg shadow-blue-50/50">
        <div className="absolute top-0 right-0 w-72 h-72 bg-blue-100/30 rounded-full blur-3xl -z-10"></div>
        <div className="absolute bottom-0 left-0 w-72 h-72 bg-sky-100/30 rounded-full blur-3xl -z-10"></div>
        
        <div className="max-w-3xl mx-auto px-6 space-y-6">
          <div className="inline-flex items-center space-x-2 px-3 py-1.5 rounded-full bg-blue-50 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300 text-xs font-semibold uppercase tracking-wider shadow-xs border border-blue-100 dark:border-blue-800">
            <GraduationCap className="w-4 h-4 text-blue-600 dark:text-blue-400" />
            <span>Interactive Examination Arena</span>
          </div>

          <h1 className="text-4xl md:text-6xl font-extrabold tracking-tight bg-gradient-to-r from-slate-950 via-slate-800 to-slate-900 dark:from-white dark:via-slate-200 dark:to-slate-400 bg-clip-text text-transparent">
            Evaluate Your Knowledge in Real Time
          </h1>

          <p className="text-base md:text-lg text-slate-600 dark:text-slate-400 max-w-2xl mx-auto leading-relaxed">
            A next-generation examination cockpit designed for flawless tests, subject management, automated circular timers, and deep charts analytics reports.
          </p>

          <div className="flex flex-col sm:flex-row justify-center items-center gap-4 pt-6">
            <button
              onClick={() => onNavigate("student")}
              className="group relative w-full sm:w-auto px-8 py-4 rounded-xl bg-blue-600 text-white font-medium hover:bg-blue-500 transition-all shadow-md hover:shadow-blue-500/20 active:scale-[0.98] cursor-pointer"
            >
              <span className="flex items-center justify-center gap-2">
                Launch Student Portal <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
              </span>
            </button>
            <button
              onClick={() => onNavigate("admin")}
              className="w-full sm:w-auto px-8 py-4 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-white font-medium border border-slate-200 dark:border-slate-700 transition-all cursor-pointer"
            >
              Administrative Gate
            </button>
          </div>
        </div>
      </div>

      {/* Metrics Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 md:gap-6">
        {[
          {
            label: "Active Subjects",
            value: loading ? "..." : stats?.totalSubjects || 0,
            icon: BookOpen,
            color: "text-blue-600 bg-blue-50 dark:bg-blue-900/30 dark:text-blue-400 border-blue-100 dark:border-blue-800",
          },
          {
            label: "Total Questions",
            value: loading ? "..." : stats?.totalQuestions || 0,
            icon: GraduationCap,
            color: "text-emerald-600 bg-emerald-50 dark:bg-emerald-900/30 dark:text-emerald-400 border-emerald-100 dark:border-emerald-800",
          },
          {
            label: "Enrolled Students",
            value: loading ? "..." : stats?.totalStudents || 0,
            icon: Users,
            color: "text-indigo-600 bg-indigo-50 dark:bg-indigo-900/30 dark:text-indigo-400 border-indigo-100 dark:border-indigo-800",
          },
          {
            label: "Tests Conducted",
            value: loading ? "..." : stats?.totalTestsTaken || 0,
            icon: CheckCircle,
            color: "text-amber-600 bg-amber-50 dark:bg-amber-900/30 dark:text-amber-400 border-amber-100 dark:border-amber-800",
          },
        ].map((item, index) => (
          <div
            key={index}
            className="p-6 rounded-2xl bg-white dark:bg-slate-900/65 border border-blue-100 dark:border-slate-800/50 shadow-md shadow-blue-50/20 flex items-center space-x-4 hover:border-blue-300 dark:hover:border-slate-700 transition-all group"
          >
            <div className={`p-4 rounded-xl border ${item.color} group-hover:scale-110 transition-transform`}>
              <item.icon className="w-6 h-6" />
            </div>
            <div>
              <p className="text-2xl font-bold font-sans text-slate-900 dark:text-white leading-none">
                {item.value}
              </p>
              <p className="text-xs font-mono tracking-wide uppercase text-slate-500 dark:text-slate-400 mt-1">
                {item.label}
              </p>
            </div>
          </div>
        ))}
      </div>

      {/* Feature matrix */}
      <div className="space-y-8">
        <div className="text-center max-w-2xl mx-auto">
          <h2 className="text-3xl font-bold text-slate-900 dark:text-white">Built for Comprehensive Testing</h2>
          <p className="text-slate-500 dark:text-slate-400 mt-2">Explore the rich capabilities powering the ultimate testing platform.</p>
        </div>

        <div className="grid md:grid-cols-3 gap-6">
          <div className="p-8 rounded-2xl bg-white dark:bg-slate-900/50 border border-blue-100 dark:border-slate-800/50 shadow-sm shadow-blue-50/30 space-y-4 hover:shadow-md transition-all">
            <div className="p-3 w-fit rounded-xl bg-blue-50 dark:bg-blue-950 text-blue-600 dark:text-blue-400 border border-blue-100 dark:border-blue-900">
              <Clock className="w-6 h-6" />
            </div>
            <h3 className="text-lg font-bold text-slate-900 dark:text-white">Active Circular Timers</h3>
            <p className="text-sm text-slate-500 dark:text-slate-400 leading-relaxed">
              Enforce strict limits via circular visual countdowns of 15 seconds per question. Features auto-move and exact answer latency tracking.
            </p>
          </div>

          <div className="p-8 rounded-2xl bg-white dark:bg-slate-900/50 border border-blue-100 dark:border-slate-800/50 shadow-sm shadow-blue-50/30 space-y-4 hover:shadow-md transition-all">
            <div className="p-3 w-fit rounded-xl bg-sky-50 dark:bg-sky-950 text-sky-600 dark:text-sky-400 border border-sky-100 dark:border-sky-900">
              <Award className="w-6 h-6" />
            </div>
            <h3 className="text-lg font-bold text-slate-900 dark:text-white">Automatic Live Leaderboard</h3>
            <p className="text-sm text-slate-500 dark:text-slate-400 leading-relaxed">
              Track global competition in real-time. Displays high scores, completion speed, correct percentage, and dates.
            </p>
          </div>

          <div className="p-8 rounded-2xl bg-white dark:bg-slate-900/50 border border-blue-100 dark:border-slate-800/50 shadow-sm shadow-blue-50/30 space-y-4 hover:shadow-md transition-all">
            <div className="p-3 w-fit rounded-xl bg-cyan-50 dark:bg-cyan-950 text-cyan-600 dark:text-cyan-400 border border-cyan-100 dark:border-cyan-900">
              <LayoutDashboard className="w-6 h-6" />
            </div>
            <h3 className="text-lg font-bold text-slate-900 dark:text-white">Robust Admin Operations</h3>
            <p className="text-sm text-slate-500 dark:text-slate-400 leading-relaxed">
              Full control over curriculum contents. Add, edit or prune subjects and questions. Support JSON backups and bulk question loads.
            </p>
          </div>
        </div>
      </div>

      {/* Recental tests overview */}
      {!loading && stats && stats.recentResults.length > 0 && (
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <TrendingUp className="w-5 h-5 text-blue-500" />
              <h2 className="text-2xl font-bold text-slate-900 dark:text-white">Recent Submissions</h2>
            </div>
            <button
              onClick={() => onNavigate("history")}
              className="text-sm font-semibold text-blue-600 dark:text-blue-400 hover:underline cursor-pointer"
            >
              View Full History
            </button>
          </div>

          <div className="overflow-hidden rounded-2xl border border-blue-100 dark:border-slate-800 bg-white dark:bg-slate-900/40 shadow-sm shadow-blue-50/30">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="bg-slate-100/55 dark:bg-slate-800/40 text-slate-600 dark:text-slate-400 font-mono text-xs uppercase tracking-wider border-b border-slate-200 dark:border-slate-800">
                    <th className="py-4 px-6 font-medium">Candidate</th>
                    <th className="py-4 px-6 font-medium">Subject</th>
                    <th className="py-4 px-6 font-medium">Correct Ratio</th>
                    <th className="py-4 px-6 font-medium">Final Score</th>
                    <th className="py-4 px-6 font-medium">Outcome</th>
                    <th className="py-4 px-6 font-medium">Test Time</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200/50 dark:divide-slate-800/50 text-slate-700 dark:text-slate-300">
                  {stats.recentResults.map((r, i) => (
                    <tr key={i} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/30 transition-colors">
                      <td className="py-3.5 px-6 font-medium text-slate-900 dark:text-white">
                        {r.studentName}
                      </td>
                      <td className="py-3.5 px-6">{r.subjectName}</td>
                      <td className="py-3.5 px-6 font-mono text-xs">
                        {r.correctAnswers}/{r.totalQuestions} ({Math.round(r.percentage)}%)
                      </td>
                      <td className="py-3.5 px-6 font-bold">{r.finalScore}</td>
                      <td className="py-3.5 px-6">
                        <span
                          className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold ${
                            r.passFailStatus === "Pass"
                              ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400"
                              : "bg-rose-50 text-rose-700 dark:bg-rose-900/30 dark:text-rose-400"
                          }`}
                        >
                          {r.passFailStatus}
                        </span>
                      </td>
                      <td className="py-3.5 px-6 text-xs text-slate-500 dark:text-slate-400 font-mono">
                        {new Date(r.testDate).toLocaleDateString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
