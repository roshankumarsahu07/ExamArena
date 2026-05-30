import React, { useState, useEffect } from "react";
import { GraduationCap, Award, Trophy, History, LayoutDashboard, Moon, Sun, Shield, Sparkles, BookOpen } from "lucide-react";
import HomeView from "./components/HomeView";
import StudentDashboard from "./components/StudentDashboard";
import QuizEngine from "./components/QuizEngine";
import ResultDetailView from "./components/ResultDetailView";
import LeaderboardView from "./components/LeaderboardView";
import ResultsHistory from "./components/ResultsHistory";
import AdminPanel from "./components/AdminPanel";
import { Subject, QuizResult } from "./types";

type ViewState = "home" | "student" | "admin" | "leaderboard" | "history" | "review";

export default function App() {
  const [currentView, setCurrentView] = useState<ViewState>("home");
  const [darkMode, setDarkMode] = useState<boolean>(() => {
    const cached = localStorage.getItem("exam-portal-theme");
    return cached === "dark";
  });
  
  // Active test state
  const [activeQuizConfig, setActiveQuizConfig] = useState<{
    studentName: string;
    subject: Subject;
    negativeMarking: boolean;
    shuffleQuestions: boolean;
    questionTimeLimit: number;
    totalQuestionsLimit: number;
    examId?: string;
    examName?: string;
  } | null>(null);

  // Active result inspection state
  const [inspectedResult, setInspectedResult] = useState<QuizResult | null>(null);

  useEffect(() => {
    if (darkMode) {
      document.documentElement.classList.add("dark");
      localStorage.setItem("exam-portal-theme", "dark");
    } else {
      document.documentElement.classList.remove("dark");
      localStorage.setItem("exam-portal-theme", "light");
    }
  }, [darkMode]);

  const handleStartExam = (config: {
    studentName: string;
    subject: Subject;
    negativeMarking: boolean;
    shuffleQuestions: boolean;
    questionTimeLimit: number;
    totalQuestionsLimit: number;
    examId?: string;
    examName?: string;
    year?: string;
  }) => {
    setActiveQuizConfig(config);
  };

  const handleFinishExam = (result: QuizResult) => {
    setActiveQuizConfig(null);
    setInspectedResult(result);
    setCurrentView("review");
  };

  const handleInspectResult = (result: QuizResult) => {
    setInspectedResult(result);
    setCurrentView("review");
  };

  const handleNavigate = (view: string) => {
    setCurrentView(view as ViewState);
    setInspectedResult(null);
    setActiveQuizConfig(null);
  };

  return (
    <div className="min-h-screen bg-white text-slate-900 dark:bg-slate-950 dark:text-slate-100 transition-colors duration-300 flex flex-col font-sans">
      
      {/* Decorative gradient blur background */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full max-w-7xl h-[450px] bg-gradient-to-b from-sky-400/10 via-blue-200/5 to-transparent rounded-full blur-3xl pointer-events-none -y-10" />

      {/* Conditionally hide navigation when in an active quiz to lock candidate context */}
      {!activeQuizConfig && (
        <header className="sticky top-0 z-40 w-full backdrop-blur-md bg-white/70 dark:bg-slate-950/70 border-b border-slate-200/50 dark:border-slate-800/40 transition-colors">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 min-h-16 py-3 flex flex-col md:flex-row items-center justify-between gap-4">
            
            {/* Logo area */}
            <div
              onClick={() => handleNavigate("home")}
              className="flex items-center space-x-2.5 cursor-pointer group select-none"
            >
              <div className="p-2 bg-gradient-to-tr from-blue-600 to-indigo-600 text-white rounded-xl shadow-md group-hover:scale-105 transition-transform">
                <GraduationCap className="w-5 h-5" />
              </div>
              <div>
                <span className="font-black tracking-tight text-slate-950 dark:text-white text-base md:text-lg flex items-center gap-1.5">
                  ExamArena <span className="text-[10px] bg-blue-500/10 text-blue-600 dark:bg-blue-900/30 dark:text-blue-300 font-bold px-1.5 py-0.5 rounded-md uppercase tracking-wider font-mono">Arena v1</span>
                </span>
                <span className="text-[10px] text-slate-500 block leading-none font-medium mt-0.5">Online Examination System</span>
              </div>
            </div>

            {/* Responsive Navbar keys */}
            <nav className="flex items-center justify-start bg-slate-100/50 dark:bg-slate-900/30 border border-slate-200/55 dark:border-slate-800/40 p-1 rounded-xl max-w-full overflow-x-auto scrollbar-none gap-0.5">
              {[
                { id: "home", label: "Overview", icon: LayoutDashboard },
                { id: "student", label: "Student Exam Gate", icon: BookOpen },
                { id: "admin", label: "Curriculum Admin", icon: Shield },
                { id: "leaderboard", label: "Scholars Leaderboard", icon: Trophy },
                { id: "history", label: "Exam History Registries", icon: History },
              ].map((item) => {
                const isActive = currentView === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => handleNavigate(item.id)}
                    className={`flex items-center space-x-1 sm:space-x-2 px-2.5 sm:px-4 py-1.5 sm:py-2 font-bold text-[11px] sm:text-xs rounded-lg transition-all cursor-pointer select-none whitespace-nowrap ${
                      isActive
                        ? "bg-white dark:bg-slate-800 text-blue-600 dark:text-blue-300 shadow-xs"
                        : "text-slate-500 hover:text-slate-800 dark:hover:text-slate-205"
                    }`}
                  >
                    <item.icon className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>

            {/* Right toolbar controls */}
            <div className="flex items-center space-x-2">
              
              {/* Theme toggle switch */}
              <button
                onClick={() => setDarkMode(!darkMode)}
                className="p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-900/80 transition-colors cursor-pointer text-slate-505 dark:text-slate-350"
                title={darkMode ? "Switch to Light Mode" : "Switch to Dark Mode"}
              >
                {darkMode ? <Sun className="w-4 h-4 text-amber-500" /> : <Moon className="w-4 h-4 text-purple-600" />}
              </button>

              {/* Roster shortcuts */}
              <button
                onClick={() => handleNavigate("student")}
                className="hidden md:flex items-center justify-center gap-1.5 px-4 h-[38px] bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs rounded-xl shadow-xs cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5" /> Start Exam
              </button>
            </div>
          </div>
        </header>
      )}

      {/* Main View Area */}
      <main className="flex-1 max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-8 relative z-10">
        
        {/* ACTIVE EXAM RUNNING OVERLAY */}
        {activeQuizConfig ? (
          <QuizEngine
            studentName={activeQuizConfig.studentName}
            subject={activeQuizConfig.subject}
            negativeMarking={activeQuizConfig.negativeMarking}
            shuffleQuestions={activeQuizConfig.shuffleQuestions}
            questionTimeLimit={activeQuizConfig.questionTimeLimit}
            totalQuestionsLimit={activeQuizConfig.totalQuestionsLimit}
            examId={activeQuizConfig.examId}
            examName={activeQuizConfig.examName}
            year={activeQuizConfig.year}
            onExit={() => setActiveQuizConfig(null)}
            onFinish={handleFinishExam}
          />
        ) : (
          /* STANDARD SPA TERMINALS */
          <>
            {currentView === "home" && (
              <HomeView
                onNavigate={handleNavigate}
                onSelectSubjectExam={(subId) => {
                  // Direct shortcut launcher
                  setCurrentView("student");
                }}
              />
            )}

            {currentView === "student" && (
              <StudentDashboard onStartExam={handleStartExam} />
            )}

            {currentView === "admin" && <AdminPanel />}

            {currentView === "leaderboard" && (
              <LeaderboardView onSelectResult={handleInspectResult} />
            )}

            {currentView === "history" && (
              <ResultsHistory onInspectResult={handleInspectResult} />
            )}

            {currentView === "review" && inspectedResult && (
              <ResultDetailView
                result={inspectedResult}
                onRetake={() => handleNavigate("student")}
                onViewHistory={() => handleNavigate("history")}
                onViewLeaderboard={() => handleNavigate("leaderboard")}
              />
            )}
          </>
        )}
      </main>



      {/* Subtle Footer */}
      {!activeQuizConfig && (
        <footer className="py-6 border-t border-slate-200/50 dark:border-slate-800/40 text-center text-xs text-slate-400 dark:text-slate-500 mt-20">
          <p>© 2026 Online Examination System • Executed in Cloud Containers • No Database required (fs-json storage)</p>
        </footer>
      )}
    </div>
  );
}
