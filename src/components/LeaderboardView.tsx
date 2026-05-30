import React, { useState, useEffect } from "react";
import { Award, Trophy, Medal, Search, Filter, RefreshCw, Calendar, BookOpen } from "lucide-react";
import { api } from "../lib/api";

interface LeaderboardViewProps {
  onSelectResult?: (r: any) => void;
}

export default function LeaderboardView({ onSelectResult }: LeaderboardViewProps) {
  const [board, setBoard] = useState<any[]>([]);
  const [subjectsList, setSubjectsList] = useState<any[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [subjectFilter, setSubjectFilter] = useState("all");
  const [loading, setLoading] = useState(true);

  const fetchBoardData = () => {
    setLoading(true);
    Promise.all([api.getLeaderboard(), api.getSubjects()])
      .then(([lData, sData]) => {
        setBoard(lData);
        setSubjectsList(sData);
        setLoading(false);
      })
      .catch((err) => {
        console.error("Critical: Failed to load Leaderboard", err);
        setLoading(false);
      });
  };

  useEffect(() => {
    fetchBoardData();
  }, []);

  // Filter leaderboard
  const filteredBoard = board.filter((entry) => {
    const matchesSearch = entry.studentName.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesSubject = subjectFilter === "all" || entry.subjectName === subjectFilter;
    return matchesSearch && matchesSubject;
  });

  // Top 3 positions
  const podiumEntries = filteredBoard.slice(0, 3);
  const remainingEntries = filteredBoard.slice(3);

  return (
    <div className="max-w-4xl mx-auto space-y-8 animate-fade-in">
      {/* Page Title */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white flex items-center gap-2">
            <Trophy className="w-8 h-8 text-amber-500" /> Intellectual Leaderboard
          </h1>
          <p className="text-slate-500 dark:text-slate-400 text-sm mt-1">
            Browse overall student performance rankings based on correctness and score density.
          </p>
        </div>
        <button
          onClick={fetchBoardData}
          className="flex items-center justify-center gap-1.5 px-4 py-2 border border-slate-200 dark:border-slate-800 rounded-xl text-xs font-semibold hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 transition-all cursor-pointer"
        >
          <RefreshCw className="w-3.5 h-3.5" /> Reload Rankings
        </button>
      </div>

      {loading ? (
        <div className="flex flex-col items-center justify-center py-20 space-y-4">
          <div className="w-8 h-8 border-3 border-amber-500 border-t-transparent rounded-full animate-spin"></div>
          <p className="text-slate-500 font-mono text-xs">Computing overall rankings...</p>
        </div>
      ) : (
        <>
          {/* Visual Podium for Top 3 */}
          {podiumEntries.length > 0 && (
            <div className="grid sm:grid-cols-3 gap-6 items-end pt-12 max-w-2xl mx-auto">
              
              {/* Second Place (Silver) */}
              {podiumEntries[1] && (
                <div className="order-2 sm:order-1 flex flex-col items-center group">
                  <div className="relative mb-3 flex flex-col items-center">
                    <div className="p-4 rounded-2xl bg-slate-100 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700/50 shadow-md transform group-hover:scale-105 transition-transform">
                      <Medal className="w-8 h-8 text-slate-400" />
                    </div>
                    <span className="absolute -top-3 -right-3 w-7 h-7 rounded-full bg-slate-400 border-2 border-white text-white font-black text-xs flex items-center justify-center">
                      2
                    </span>
                  </div>
                  <div className="p-5 text-center bg-white dark:bg-slate-900/40 rounded-2xl border border-blue-100 dark:border-slate-800/50 w-full shadow-sm shadow-blue-50/20">
                    <span className="text-sm font-bold text-slate-900 dark:text-white block truncate max-w-[150px] mx-auto">
                      {podiumEntries[1].studentName}
                    </span>
                    <span className="text-[10px] font-mono text-slate-500 uppercase mt-0.5 block">
                      {podiumEntries[1].subjectName}
                    </span>
                    <span className="text-xl font-bold text-slate-700 dark:text-emerald-400 block mt-2">
                      {Math.round(podiumEntries[1].percentage)}%
                    </span>
                    <span className="text-[10px] text-slate-400 dark:text-slate-500 font-medium block">
                      {podiumEntries[1].score} pts
                    </span>
                  </div>
                </div>
              )}

              {/* First Place (Gold) */}
              {podiumEntries[0] && (
                <div className="order-1 sm:order-2 flex flex-col items-center group">
                  <div className="relative mb-3 flex flex-col items-center">
                    <div className="p-5 rounded-2xl bg-amber-500/10 border-2 border-amber-400/50 dark:border-amber-950/20 shadow-lg transform group-hover:scale-105 transition-transform ring-4 ring-amber-500/10">
                      <Trophy className="w-10 h-10 text-amber-500 animate-bounce" />
                    </div>
                    <span className="absolute -top-3 -right-3 w-8 h-8 rounded-full bg-amber-500 border-2 border-white text-white font-black text-sm flex items-center justify-center">
                      1
                    </span>
                  </div>
                  <div className="p-6 text-center bg-gradient-to-b from-amber-500/5 to-transparent bg-white/60 dark:bg-slate-900/60 backdrop-blur-md rounded-2xl border-2 border-amber-300 dark:border-amber-900/40 w-full shadow-md">
                    <span className="text-base font-extrabold text-slate-950 dark:text-white block truncate max-w-[170px] mx-auto">
                      {podiumEntries[0].studentName}
                    </span>
                    <span className="text-xs font-mono font-semibold text-amber-600 dark:text-amber-400 uppercase mt-1 block">
                      {podiumEntries[0].subjectName}
                    </span>
                    <span className="text-2xl font-black text-amber-600 dark:text-amber-400 block mt-2">
                      {Math.round(podiumEntries[0].percentage)}%
                    </span>
                    <span className="text-[11px] text-slate-500 dark:text-slate-400 font-bold block">
                      {podiumEntries[0].score} pts
                    </span>
                  </div>
                </div>
              )}

              {/* Third Place (Bronze) */}
              {podiumEntries[2] && (
                <div className="order-3 flex flex-col items-center group">
                  <div className="relative mb-3 flex flex-col items-center">
                    <div className="p-4 rounded-2xl bg-amber-700/5 dark:bg-amber-950/30 border border-amber-700/20 dark:border-amber-900/30 shadow-md transform group-hover:scale-105 transition-transform">
                      <Medal className="w-8 h-8 text-amber-700 dark:text-amber-600" />
                    </div>
                    <span className="absolute -top-3 -right-3 w-7 h-7 rounded-full bg-amber-700 border-2 border-white text-white font-black text-xs flex items-center justify-center">
                      3
                    </span>
                  </div>
                  <div className="p-5 text-center bg-white dark:bg-slate-900/40 rounded-2xl border border-blue-100 dark:border-slate-800/50 w-full shadow-sm shadow-blue-50/20">
                    <span className="text-sm font-bold text-slate-900 dark:text-white block truncate max-w-[150px] mx-auto">
                      {podiumEntries[2].studentName}
                    </span>
                    <span className="text-[10px] font-mono text-slate-500 uppercase mt-0.5 block">
                      {podiumEntries[2].subjectName}
                    </span>
                    <span className="text-xl font-bold text-slate-700 dark:text-emerald-400 block mt-2">
                      {Math.round(podiumEntries[2].percentage)}%
                    </span>
                    <span className="text-[10px] text-slate-400 dark:text-slate-500 font-medium block">
                      {podiumEntries[2].score} pts
                    </span>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Filters Deck */}
          <div className="flex flex-col sm:flex-row gap-4 bg-white dark:bg-slate-900/60 p-4 rounded-2xl border border-blue-100 dark:border-slate-800/50 max-w-3xl mx-auto w-full shadow-md shadow-blue-50/20">
            <div className="relative flex-1 rounded-xl shadow-xs">
              <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-405">
                <Search className="w-4 h-4 text-slate-440" />
              </div>
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search candidate name..."
                className="block w-full pl-10 pr-4 py-2.5 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white bg-slate-50/50 dark:bg-slate-950/50 rounded-xl focus:ring-1 focus:ring-blue-550 focus:outline-hidden text-sm font-medium"
              />
            </div>

            <div className="flex items-center gap-2">
              <Filter className="w-4 h-4 text-slate-400 hide-mobile" />
              <select
                value={subjectFilter}
                onChange={(e) => setSubjectFilter(e.target.value)}
                className="block w-full sm:w-48 px-3.5 py-2.5 border border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-300 bg-slate-50/50 dark:bg-slate-950/50 rounded-xl text-sm font-medium focus:outline-hidden"
              >
                <option value="all">All Subjects</option>
                {subjectsList.map((s) => (
                  <option key={s.id} value={s.name}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Roster results Table */}
          <div className="overflow-hidden rounded-2xl border border-blue-100 dark:border-slate-800 bg-white dark:bg-slate-900/40 shadow-sm shadow-blue-50/30">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="bg-slate-100/55 dark:bg-slate-800/40 text-slate-600 dark:text-slate-400 font-mono text-xs uppercase tracking-wider border-b border-slate-200 dark:border-slate-800">
                    <th className="py-4 px-6 font-medium text-center w-16">Rank</th>
                    <th className="py-4 px-6 font-medium">Student Name</th>
                    <th className="py-4 px-6 font-medium">Examized Subject</th>
                    <th className="py-4 px-6 font-medium text-center">Score</th>
                    <th className="py-4 px-6 font-medium text-center">Correct Ratio</th>
                    <th className="py-4 px-6 font-medium">Test Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200/50 dark:divide-slate-800/50 text-slate-700 dark:text-slate-300">
                  {filteredBoard.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-12 px-6 text-center text-slate-400 font-mono text-xs">
                        No submissions recorded matching selected criteria.
                      </td>
                    </tr>
                  ) : (
                    filteredBoard.map((entry, index) => {
                      const rank = index + 1;
                      let rankBadge = (
                        <span className="w-7 h-7 rounded-full bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-400 text-xs font-bold font-mono flex items-center justify-center mx-auto">
                          {rank}
                        </span>
                      );

                      if (rank === 1) {
                        rankBadge = (
                          <span className="w-7 h-7 rounded-full bg-amber-500/20 text-amber-600 text-xs font-extrabold flex items-center justify-center mx-auto ring-2 ring-amber-400/30">
                            🏆
                          </span>
                        );
                      } else if (rank === 2) {
                        rankBadge = (
                          <span className="w-7 h-7 rounded-full bg-slate-400/20 text-slate-500 text-xs font-extrabold flex items-center justify-center mx-auto ring-2 ring-slate-400/30">
                            🥈
                          </span>
                        );
                      } else if (rank === 3) {
                        rankBadge = (
                          <span className="w-7 h-7 rounded-full bg-amber-700/20 text-amber-750 text-xs font-extrabold flex items-center justify-center mx-auto ring-2 ring-amber-700/30">
                            🥉
                          </span>
                        );
                      }

                      return (
                        <tr
                          key={entry.id}
                          className="hover:bg-slate-50/50 dark:hover:bg-slate-800/30 transition-colors"
                        >
                          <td className="py-3.5 px-6 text-center">{rankBadge}</td>
                          <td className="py-3.5 px-6">
                            <span className="font-bold text-slate-950 dark:text-white block">
                              {entry.studentName}
                            </span>
                            {entry.examName && (
                              <span className="inline-flex px-1.5 py-0.2 rounded text-[10px] bg-amber-500/10 text-amber-600 dark:text-amber-400 font-semibold font-mono uppercase mt-0.5">
                                {entry.examName}
                              </span>
                            )}
                          </td>
                          <td className="py-3.5 px-6 font-medium">
                            <span className="inline-flex items-center gap-1.5">
                              <BookOpen className="w-3.5 h-3.5 text-slate-400" />
                              {entry.subjectName}
                            </span>
                          </td>
                          <td className="py-3.5 px-6 text-center font-bold text-emerald-600 dark:text-emerald-400">
                            {entry.score} pts
                          </td>
                          <td className="py-3.5 px-6 text-center">
                            <span className="font-mono font-bold">{Math.round(entry.percentage)}%</span>
                          </td>
                          <td className="py-3.5 px-6 font-mono text-xs text-slate-500 dark:text-slate-400">
                            <span className="flex items-center gap-1.5">
                              <Calendar className="w-3.5 h-3.5 text-slate-400" />
                              {new Date(entry.date).toLocaleDateString()}
                            </span>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
