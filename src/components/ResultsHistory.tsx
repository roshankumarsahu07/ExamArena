import React, { useState, useEffect } from "react";
import { History, Search, Calendar, ChevronRight, RefreshCw, Award, BookOpen } from "lucide-react";
import { api } from "../lib/api";
import { QuizResult } from "../types";

interface ResultsHistoryProps {
  onInspectResult: (result: QuizResult) => void;
}

export default function ResultsHistory({ onInspectResult }: ResultsHistoryProps) {
  const [history, setHistory] = useState<QuizResult[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [loading, setLoading] = useState(true);

  const fetchHistoryData = () => {
    setLoading(true);
    api.getResults()
      .then((data) => {
        setHistory(data);
        setLoading(false);
      })
      .catch((err) => {
        console.error("Critical: Failed to load results history", err);
        setLoading(false);
      });
  };

  useEffect(() => {
    fetchHistoryData();
  }, []);

  const filteredHistory = history.filter((r) => {
    return (
      r.studentName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      r.subjectName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (r.examName && r.examName.toLowerCase().includes(searchQuery.toLowerCase()))
    );
  });

  return (
    <div className="max-w-4xl mx-auto space-y-8 animate-fade-in">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white flex items-center gap-2.5">
            <History className="w-8 h-8 text-blue-500" /> Assessment History Registry
          </h1>
          <p className="text-slate-500 dark:text-slate-400 text-sm mt-1">
            Browse, search, and audit past test transcripts, and inspect question answer mappings.
          </p>
        </div>
        <button
          onClick={fetchHistoryData}
          className="flex items-center justify-center gap-1.5 px-4 py-2 border border-slate-200 dark:border-slate-800 rounded-xl text-xs font-semibold hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 transition-all cursor-pointer"
        >
          <RefreshCw className="w-3.5 h-3.5" /> Synchronize Records
        </button>
      </div>

      {/* Filter search bar */}
      <div className="relative rounded-xl shadow-xs">
        <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
          <Search className="w-5 h-5 text-slate-400" />
        </div>
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Filter logs by student name or subject title..."
          className="block w-full pl-11 pr-4 py-3 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white bg-white dark:bg-slate-950 rounded-xl focus:ring-1 focus:ring-blue-550 focus:outline-hidden text-sm font-medium"
        />
      </div>

      {loading ? (
        <div className="flex flex-col items-center justify-center py-20 space-y-4">
          <div className="w-8 h-8 border-3 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
          <p className="text-slate-500 font-mono text-xs">Querying database journals...</p>
        </div>
      ) : filteredHistory.length === 0 ? (
        <div className="text-center py-16 bg-slate-50 dark:bg-slate-900/20 border border-dashed border-slate-200 dark:border-slate-800 rounded-2xl">
          <p className="text-slate-400 font-mono text-xs uppercase tracking-wider">No historic attempts logged.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredHistory.map((item) => {
            const isPass = item.passFailStatus === "Pass";
            const dateStr = new Date(item.testDate).toLocaleDateString(undefined, {
              year: "numeric",
              month: "long",
              day: "numeric",
              hour: "2-digit",
              minute: "2-digit",
            });

            return (
              <div
                key={item.id}
                onClick={() => onInspectResult(item)}
                className="p-6 rounded-2xl bg-white dark:bg-slate-900/60 border border-blue-100 dark:border-slate-800/10 hover:border-blue-500 hover:shadow-md transition-all flex flex-col md:flex-row justify-between items-start md:items-center gap-6 group cursor-pointer shadow-sm shadow-blue-50/20"
              >
                <div className="space-y-2.5 flex-1 select-none">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-bold text-lg text-slate-950 dark:text-white group-hover:text-blue-500 transition-colors">
                      {item.studentName}
                    </span>
                    <span className="text-slate-300 dark:text-slate-700">|</span>
                    <span className="text-sm text-slate-500 dark:text-slate-400 font-semibold flex items-center gap-1">
                      <BookOpen className="w-3.5 h-3.5" />
                      {item.subjectName}
                    </span>
                    {item.examName && (
                      <>
                        <span className="text-slate-300 dark:text-slate-700">|</span>
                        <span className="inline-flex px-2 py-0.5 rounded-full text-[10px] font-bold font-mono tracking-wide bg-amber-50 text-amber-700 dark:bg-amber-950/20 dark:text-amber-450 uppercase ring-1 ring-amber-100/50">
                          {item.examName}
                        </span>
                      </>
                    )}
                  </div>

                  <div className="flex items-center space-x-1.5 text-xs text-slate-550 dark:text-slate-400 font-mono">
                    <Calendar className="w-3.5 h-3.5 text-slate-400" />
                    <span>{dateStr}</span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-5 w-full md:w-auto justify-between md:justify-end border-t md:border-t-0 border-slate-100 dark:border-slate-800/50 pt-4 md:pt-0">
                  <div className="text-left md:text-right">
                    <span className="text-[10px] sm:text-xs font-mono text-slate-400 dark:text-slate-500 uppercase font-semibold">
                      Accuracy score
                    </span>
                    <div className="flex items-center md:justify-end gap-1.5 mt-0.5">
                      <span className="font-sans font-black text-slate-950 dark:text-white leading-none text-xl">
                        {item.finalScore}
                      </span>
                      <span className="text-xs text-slate-400">/ {item.totalQuestions} pts</span>
                      <span className="text-xs font-bold font-mono text-slate-500 dark:text-slate-400">
                        ({Math.round(item.percentage)}%)
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center space-x-4">
                    <span
                      className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-bold ring-1 ${
                        isPass
                          ? "bg-emerald-500/10 text-emerald-600 ring-emerald-500/30"
                          : "bg-rose-500/10 text-rose-500 ring-rose-500/30"
                      }`}
                    >
                      {item.passFailStatus}
                    </span>

                    <div className="p-2 rounded-xl border border-slate-205 dark:border-slate-800 text-slate-400 group-hover:bg-blue-500 group-hover:text-white group-hover:border-blue-500 transition-all">
                      <ChevronRight className="w-4 h-4" />
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
