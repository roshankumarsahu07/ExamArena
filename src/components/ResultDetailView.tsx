import React from "react";
import { Award, CheckCircle, AlertCircle, HelpCircle, RotateCcw, Clock, BarChart4, ChevronRight } from "lucide-react";
import { QuizResult } from "../types";

interface ResultDetailViewProps {
  result: QuizResult;
  onRetake: () => void;
  onViewHistory?: () => void;
  onViewLeaderboard?: () => void;
}

export default function ResultDetailView({
  result,
  onRetake,
  onViewHistory,
  onViewLeaderboard,
}: ResultDetailViewProps) {
  const percentage = Math.round(result.percentage);
  const isPass = result.passFailStatus === "Pass";

  // Calculations for custom SVG Donut Chart
  const correctCount = result.correctAnswers;
  const wrongCount = result.wrongAnswers;
  const skippedCount = result.skippedQuestions;
  const totalCount = result.totalQuestions;

  // Donut values
  const r = 40;
  const c = 2 * Math.PI * r;
  const correctPct = (correctCount / totalCount) * 100;
  const wrongPct = (wrongCount / totalCount) * 100;
  const skippedPct = (skippedCount / totalCount) * 100;

  const correctOffset = c;
  const wrongOffset = c - (correctPct / 100) * c;
  const skippedOffset = wrongOffset - (wrongPct / 100) * c;

  return (
    <div className="max-w-4xl mx-auto space-y-8 animate-fade-in">
      {/* Top Banner Pass/Fail Card */}
      <div className={`p-8 rounded-3xl border flex flex-col md:flex-row items-center justify-between text-center md:text-left gap-6 shadow-md ${
        isPass
          ? "bg-emerald-500/5 dark:bg-emerald-950/10 border-emerald-200 dark:border-emerald-900/40 text-emerald-950 dark:text-emerald-300"
          : "bg-rose-500/5 dark:bg-rose-950/10 border-rose-200 dark:border-rose-900/40 text-rose-950 dark:text-rose-300"
      }`}>
        <div className="space-y-3">
          <div className={`p-4 rounded-2xl w-fit mx-auto md:mx-0 border ${
            isPass
              ? "bg-emerald-500/10 border-emerald-200 dark:border-emerald-800"
              : "bg-rose-500/10 border-rose-200 dark:border-rose-800"
          }`}>
            <Award className={`w-8 h-8 ${isPass ? "text-emerald-600 dark:text-emerald-400" : "text-rose-600 dark:text-rose-400"}`} />
          </div>
          <div>
            <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight">
              Test Completed: <span className="capitalize">{result.passFailStatus}!</span>
            </h1>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-1 max-w-md">
              Congratulations <span className="font-bold">{result.studentName}</span>, you finished your exam on <span className="font-semibold">{result.subjectName}</span>{result.examName && result.examName !== "All Exams" ? <> for <span className="px-1.5 py-0.5 rounded-md font-mono text-[10px] font-bold bg-amber-500/15 text-amber-700 dark:text-amber-400 uppercase tracking-wide">{result.examName}</span></> : ""}.
            </p>
          </div>
        </div>

        <div className="flex flex-col items-center justify-center p-6 bg-white dark:bg-slate-900/60 dark:border-slate-800 border border-blue-100 rounded-2xl w-full md:w-44 text-center shadow-md shadow-blue-50/20">
          <span className="text-xs uppercase font-bold tracking-wider font-mono text-slate-400">Scorecard</span>
          <span className="text-5xl font-black font-sans text-slate-900 dark:text-white mt-1">
            {result.finalScore}
          </span>
          <span className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Out of {result.totalQuestions} points
          </span>
          <div className={`w-14 h-1.5 rounded-full mt-3 ${isPass ? "bg-emerald-500" : "bg-rose-500"}`} />
        </div>
      </div>

      {/* Main stats visual review */}
      <div className="grid md:grid-cols-3 gap-6">
        
        {/* Statistics Grid */}
        <div className="md:col-span-2 grid grid-cols-2 gap-4">
          {[
            {
              label: "Percentage Score",
              value: `${percentage}%`,
              desc: isPass ? "Passed Standard (>= 55%)" : "Failed Standard (< 55%)",
              color: isPass ? "text-emerald-600 dark:text-emerald-400" : "text-rose-500",
            },
            {
              label: "Correct Submissions",
              value: `${correctCount}/${totalCount}`,
              desc: "Earned +1.0 points each",
              color: "text-emerald-600 dark:text-emerald-400",
            },
            {
              label: "Wrong Selections",
              value: `${wrongCount}/${totalCount}`,
              desc: result.negativeMarking ? "Deducted -0.25 points" : "Yielded 0 points",
              color: wrongCount > 0 ? "text-rose-500" : "text-slate-500",
            },
            {
              label: "Skipped Questions",
              value: `${skippedCount}`,
              desc: "Skipped during countdown",
              color: "text-slate-500",
            },
          ].map((stat, i) => (
            <div key={i} className="p-5 rounded-2xl bg-white dark:bg-slate-900/60 border border-blue-100 dark:border-slate-800/50 flex flex-col justify-between shadow-md shadow-blue-50/20">
              <span className="text-xs uppercase font-bold tracking-wider font-mono text-slate-400">{stat.label}</span>
              <p className={`text-3xl font-black font-sans mt-2 ${stat.color}`}>{stat.value}</p>
              <span className="text-xs text-slate-500 dark:text-slate-400 mt-2">{stat.desc}</span>
            </div>
          ))}
        </div>

        {/* Custom SVG Performance Donut Chart */}
        <div className="p-6 rounded-2xl bg-white dark:bg-slate-900/60 border border-blue-100 dark:border-slate-800/50 flex flex-col items-center justify-center space-y-4 shadow-md shadow-blue-50/20">
          <h3 className="text-xs uppercase font-semibold tracking-wider font-mono text-slate-400">Response distribution</h3>
          
          <div className="relative w-40 h-40 flex items-center justify-center">
            <svg className="w-full h-full transform -rotate-90">
              {/* Backing Ring */}
              <circle cx={80} cy={80} r={r} fill="transparent" stroke="rgb(226,232,240)" className="dark:stroke-slate-800" strokeWidth="11" />
              
              {/* Correct ring slice */}
              {correctPct > 0 && (
                <circle
                  cx={80}
                  cy={80}
                  r={r}
                  fill="transparent"
                  stroke="#10b981"
                  strokeWidth="11"
                  strokeDasharray={c}
                  strokeDashoffset={c - (correctPct / 100) * c}
                  strokeLinecap="round"
                />
              )}
              {/* Wrong ring slice */}
              {wrongPct > 0 && (
                <circle
                  cx={80}
                  cy={80}
                  r={r}
                  fill="transparent"
                  stroke="#f43f5e"
                  strokeWidth="11"
                  strokeDasharray={c}
                  strokeDashoffset={wrongOffset}
                  strokeLinecap="round"
                />
              )}
              {/* Skipped ring slice */}
              {skippedPct > 0 && (
                <circle
                  cx={80}
                  cy={80}
                  r={r}
                  fill="transparent"
                  stroke="#94a3b8"
                  strokeWidth="11"
                  strokeDasharray={c}
                  strokeDashoffset={skippedOffset}
                  strokeLinecap="round"
                />
              )}
            </svg>
            <div className="absolute flex flex-col items-center justify-center text-center">
              <span className="text-sm font-semibold text-slate-400">Accuracy</span>
              <span className="text-3xl font-extrabold text-slate-900 dark:text-white leading-none">
                {percentage}%
              </span>
            </div>
          </div>

          <div className="flex flex-wrap justify-center gap-4 text-xs font-semibold">
            <span className="flex items-center gap-1.5 text-emerald-600 dark:text-emerald-400">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" /> Correct
            </span>
            <span className="flex items-center gap-1.5 text-rose-500">
              <span className="w-2.5 h-2.5 rounded-full bg-rose-500" /> Wrong
            </span>
            <span className="flex items-center gap-1.5 text-slate-500">
              <span className="w-2.5 h-2.5 rounded-full bg-slate-400" /> Skipped
            </span>
          </div>
        </div>
      </div>

      {/* Answer reviewer sheet */}
      <div className="space-y-4">
        <div className="flex items-center space-x-2">
          <BarChart4 className="w-5 h-5 text-blue-500" />
          <h2 className="text-xl font-bold text-slate-950 dark:text-white">Question by Question Analytics</h2>
        </div>

        <div className="space-y-4">
          {result.answersReview.filter((r) => r.selectedAnswer !== null).length === 0 ? (
            <div className="p-8 text-center rounded-2xl bg-slate-50 dark:bg-slate-900/40 border border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400 font-semibold shadow-sm">
              No questions were attempted during this examination.
            </div>
          ) : (
            result.answersReview
              .filter((review) => review.selectedAnswer !== null)
              .map((review) => {
                const isCorrect = review.isCorrect;
                const originalIndex = result.answersReview.indexOf(review);
                
                return (
                  <div
                    key={originalIndex}
                    className={`p-6 rounded-2xl border transition-all ${
                      isCorrect
                        ? "bg-emerald-500/5 border-emerald-250 dark:border-emerald-950/40"
                        : "bg-rose-500/5 border-rose-250 dark:border-rose-950/40"
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-slate-200/50 dark:border-slate-800/40">
                      <div className="flex items-center space-x-2">
                        <span className="font-mono text-xs text-slate-500 uppercase tracking-widest font-semibold">
                          QUESTION {originalIndex + 1}
                        </span>
                        <span className="w-1.5 h-1.5 rounded-full bg-slate-350" />
                        <span className="flex items-center text-xs text-slate-500 font-mono">
                          <Clock className="w-3.5 h-3.5 mr-1 text-slate-400" /> Took {review.timeTaken} seconds
                        </span>
                      </div>

                      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                        isCorrect
                          ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-400"
                          : "bg-rose-50 text-rose-700 dark:bg-rose-900/40 dark:text-rose-400"
                      }`}>
                        {isCorrect ? "CORRECT (+1.0)" : result.negativeMarking ? "WRONG (-0.25)" : "WRONG (0)"}
                      </span>
                    </div>

                    <div className="mt-4 space-y-4">
                      <p className="text-base font-bold text-slate-950 dark:text-white leading-relaxed">
                        {review.questionText}
                      </p>

                      {review.imageUrl && (
                        <div className="my-3 max-w-sm overflow-hidden rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/30 dark:bg-slate-950/20 p-2">
                          <img
                            src={review.imageUrl}
                            alt="Answer review diagram reference"
                            className="max-h-40 rounded-lg object-contain"
                            referrerPolicy="no-referrer"
                          />
                        </div>
                      )}

                      <div className="grid sm:grid-cols-2 gap-2.5">
                        {review.options.map((opt, oIdx) => {
                          const alphabet = String.fromCharCode(65 + oIdx);
                          const isOptionSelected = review.selectedAnswer === opt;
                          const isOptionCorrect = review.correctAnswer === opt;

                          let styleClass = "border-slate-150 text-slate-800 dark:border-slate-800 dark:text-slate-300";
                          let badgeColor = "bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-400";

                          if (isOptionCorrect) {
                            styleClass = "bg-emerald-500/10 border-emerald-500 text-emerald-900 dark:text-emerald-300 ring-2 ring-emerald-500/20";
                            badgeColor = "bg-emerald-500 text-white";
                          } else if (isOptionSelected && !isCorrect) {
                            styleClass = "bg-rose-500/10 border-rose-500 text-rose-900 dark:text-rose-300 ring-2 ring-rose-500/20";
                            badgeColor = "bg-rose-500 text-white";
                          }

                          return (
                            <div key={oIdx} className={`p-4 border rounded-xl flex items-center text-sm font-medium ${styleClass}`}>
                              <span className={`w-6 h-6 rounded-lg text-xs font-bold flex items-center justify-center mr-3 ${badgeColor}`}>
                                {alphabet}
                              </span>
                              <span className="flex-1">{opt}</span>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                );
              })
          )}
        </div>
      </div>

      {/* Button footer actions */}
      <div className="flex flex-col sm:flex-row items-center gap-4 pt-6 border-t border-slate-200 dark:border-slate-800">
        <button
          onClick={onRetake}
          className="w-full sm:flex-1 py-4 bg-blue-600 text-white hover:bg-blue-500 rounded-xl font-bold transition-all shadow-md hover:shadow-blue-500/20 active:scale-[0.98] flex items-center justify-center gap-2 cursor-pointer"
        >
          <RotateCcw className="w-5 h-5" /> Re-enter Examination Gate
        </button>
        {onViewLeaderboard && (
          <button
            onClick={onViewLeaderboard}
            className="w-full sm:flex-1 py-4 bg-slate-100 hover:bg-slate-200 dark:bg-slate-850 dark:hover:bg-slate-800 text-slate-800 dark:text-white rounded-xl font-bold transition-all border border-slate-200 dark:border-slate-800 flex items-center justify-center gap-2 cursor-pointer"
          >
            Check Rankings Leaderboard <ChevronRight className="w-5 h-5" />
          </button>
        )}
      </div>
    </div>
  );
}
