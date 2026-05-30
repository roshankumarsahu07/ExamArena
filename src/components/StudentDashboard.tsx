import React, { useState, useEffect } from "react";
import { User, BookOpen, AlertTriangle, ShieldCheck, HelpCircle, Check, ArrowRight } from "lucide-react";
import { api } from "../lib/api";
import { Subject, Question, Exam } from "../types";

interface StudentDashboardProps {
  onStartExam: (config: {
    studentName: string;
    subject: Subject;
    negativeMarking: boolean;
    shuffleQuestions: boolean;
    questionTimeLimit: number;
    totalQuestionsLimit: number;
    examId?: string;
    examName?: string;
    year?: string;
  }) => void;
}

export default function StudentDashboard({ onStartExam }: StudentDashboardProps) {
  const [studentName, setStudentName] = useState(() => {
    return localStorage.getItem("exam-portal-student-name") || "";
  });
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [exams, setExams] = useState<Exam[]>([]);
  const [selectedSubjectId, setSelectedSubjectId] = useState<string>("");
  const [selectedExamId, setSelectedExamId] = useState<string>("all");
  const [selectedYear, setSelectedYear] = useState<string>("all");
  const [negativeMarking, setNegativeMarking] = useState<boolean>(false);
  const [shuffleQuestions, setShuffleQuestions] = useState<boolean>(true);
  const [questionTimeLimit, setQuestionTimeLimit] = useState<number>(15);
  const [totalQuestionsLimit, setTotalQuestionsLimit] = useState<number>(10);
  const [loading, setLoading] = useState(true);
  const [submittedNameError, setSubmittedNameError] = useState(false);

  useEffect(() => {
    Promise.all([api.getSubjects(), api.getQuestions(), api.getExams()])
      .then(([subData, qData, examData]) => {
        setSubjects(subData);
        setQuestions(qData);
        setExams(examData);
        if (subData.length > 0) {
          setSelectedSubjectId(subData[0].id);
        }
        setLoading(false);
      })
      .catch((err) => {
        console.error("Failed to load Student Dashboard configs", err);
        setLoading(false);
      });
  }, []);

  // Compute question counts filtered per subject, exam, and year
  const getFilteredQuestionsCount = (subjectId: string, examId: string, yearVal: string) => {
    return questions.filter((q) => {
      const matchesSubject = q.subjectId === subjectId;
      const matchesExam = examId === "all" || (q.exams && q.exams.includes(examId));
      const matchesYear = yearVal === "all" || String(q.year) === yearVal;
      return matchesSubject && matchesExam && matchesYear;
    }).length;
  };

  // Update totalQuestionsLimit whenever subject, exam, or year filters shift
  useEffect(() => {
    if (selectedSubjectId) {
      const qCount = getFilteredQuestionsCount(selectedSubjectId, selectedExamId, selectedYear);
      setTotalQuestionsLimit(qCount || 1);
    }
  }, [selectedSubjectId, selectedExamId, selectedYear, questions]);

  // Adjust selectedSubjectId dynamically if the active subject has 0 questions
  useEffect(() => {
    if (subjects.length > 0 && selectedSubjectId) {
      const activeCount = getFilteredQuestionsCount(selectedSubjectId, selectedExamId, selectedYear);
      if (activeCount === 0) {
        const firstValid = subjects.find(sub => getFilteredQuestionsCount(sub.id, selectedExamId, selectedYear) > 0);
        if (firstValid) {
          setSelectedSubjectId(firstValid.id);
        } else {
          setSelectedSubjectId("");
        }
      }
    }
  }, [selectedExamId, selectedYear, subjects, questions]);

  // Compute question counts per subject
  const getQuestionCountForSubject = (subjectId: string) => {
    return questions.filter((q) => q.subjectId === subjectId).length;
  };

  const handleStart = (e: React.FormEvent) => {
    e.preventDefault();
    setSubmittedNameError(false);

    const name = studentName.trim();
    if (!name) {
      setSubmittedNameError(true);
      return;
    }

    // Save name securely in localStorage
    localStorage.setItem("exam-portal-student-name", name);

    const matchedSubject = subjects.find((s) => s.id === selectedSubjectId);
    if (!matchedSubject) return;

    const availableCount = getFilteredQuestionsCount(matchedSubject.id, selectedExamId, selectedYear);
    if (availableCount === 0) {
      alert("This subject has no questions registered for the selected exam and year yet. Please select another configuration.");
      return;
    }

    const examObj = exams.find((ex) => ex.id === selectedExamId);
    const examName = examObj ? examObj.name : "All Exams";

    onStartExam({
      studentName: name,
      subject: matchedSubject,
      negativeMarking,
      shuffleQuestions,
      questionTimeLimit,
      totalQuestionsLimit,
      examId: selectedExamId,
      examName: examName,
      year: selectedYear,
    });
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-20 space-y-4">
        <div className="w-10 h-10 border-4 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
        <p className="text-slate-500 font-mono text-sm">Preparing Examination Hall...</p>
      </div>
    );
  }

  const selectedSubject = subjects.find((s) => s.id === selectedSubjectId);
  const questCount = selectedSubject ? getFilteredQuestionsCount(selectedSubject.id, selectedExamId, selectedYear) : 0;

  const availableYears = (Array.from(
    new Set(
      questions
        .filter((q) => selectedExamId === "all" || (q.exams && q.exams.includes(selectedExamId)))
        .map((q) => q.year)
        .filter((y) => typeof y === "number")
    )
  ) as number[]).sort((a, b) => b - a);

  return (
    <div className="max-w-4xl mx-auto space-y-8 animate-fade-in">
      <div className="space-y-2 text-center">
        <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight text-slate-900 dark:text-white">
          Enter Examination Gate
        </h1>
        <p className="text-slate-500 dark:text-slate-400 max-w-lg mx-auto text-sm">
          Please provide your details, choose your program & year, and pick an active subject before beginning.
        </p>
      </div>

      <form onSubmit={handleStart} className="grid md:grid-cols-3 gap-8">
        {/* Left 2 Columns: Config details */}
        <div className="md:col-span-2 space-y-6">
          <div className="p-6 rounded-2xl bg-white dark:bg-slate-900/60 border border-blue-105/50 dark:border-slate-800/50 shadow-md shadow-blue-50/20 space-y-8">
            {/* Input Name */}
            <div className="space-y-2">
              <label className="block text-sm font-semibold text-slate-755 dark:text-slate-300">
                Candidate Full Name
              </label>
              <div className="relative rounded-xl shadow-xs">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                  <User className="w-5 h-5" />
                </div>
                <input
                  type="text"
                  value={studentName}
                  onChange={(e) => {
                    const typedValue = e.target.value;
                    setStudentName(typedValue);
                    localStorage.setItem("exam-portal-student-name", typedValue);
                    if (typedValue.trim()) setSubmittedNameError(false);
                  }}
                  placeholder="Enter your name here to register"
                  className={`block w-full pl-11 pr-4 py-3 border rounded-xl text-slate-900 dark:text-white bg-slate-50/50 dark:bg-slate-950/50 focus:ring-2 focus:outline-hidden transition-all text-sm font-medium ${
                    submittedNameError
                      ? "border-rose-500 focus:ring-rose-200 focus:border-rose-500"
                      : "border-slate-205 dark:border-slate-800 focus:ring-blue-200 focus:border-blue-500"
                  }`}
                />
              </div>
              {submittedNameError && (
                <p className="text-xs text-rose-500 font-medium flex items-center gap-1.5 mt-1">
                  <AlertTriangle className="w-3.5 h-3.5" />
                  Candidate name is required to log attempt.
                </p>
              )}
            </div>

            <hr className="border-slate-100 dark:border-slate-800/80" />

            {/* STEP 1: SELECT EXAM NAME */}
            <div className="space-y-3.5 relative">
              <span className="text-[10px] font-bold font-mono text-blue-600 dark:text-blue-400 uppercase tracking-wider block">Step 1</span>
              <label className="block text-base font-bold text-slate-900 dark:text-white">
                Choose Target Examination Category
              </label>
              <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                Select the target exam classification you want to prepare or practice.
              </p>
              
              <div className="flex flex-wrap gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    setSelectedExamId("all");
                    setSelectedYear("all");
                  }}
                  className={`px-4.5 py-2.5 text-xs font-bold rounded-xl border transition-all cursor-pointer flex items-center gap-2 ${
                    selectedExamId === "all"
                      ? "bg-blue-600 border-blue-600 text-white shadow-xs"
                      : "bg-slate-50/50 hover:bg-slate-100 dark:bg-slate-950/20 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-355"
                  }`}
                >
                  All Exams Combined
                  <span className="text-[10px] px-1.5 py-0.2 rounded-full font-mono bg-blue-500/10 text-slate-500">{questions.length}</span>
                </button>
                {exams.map((ex) => {
                  const activeCount = questions.filter(q => q.exams && q.exams.includes(ex.id)).length;
                  return (
                    <button
                      key={ex.id}
                      type="button"
                      onClick={() => {
                        setSelectedExamId(ex.id);
                        setSelectedYear("all");
                      }}
                      className={`px-4.5 py-2.5 text-xs font-bold rounded-xl border transition-all cursor-pointer flex items-center gap-2.5 ${
                        selectedExamId === ex.id
                          ? "bg-blue-600 border-blue-600 text-white shadow-xs"
                          : "bg-slate-50/50 hover:bg-slate-100 dark:bg-slate-950/20 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-355"
                      }`}
                    >
                      {ex.name}
                      <span className={`text-[10px] px-1.5 py-0.2 rounded-full font-mono ${
                        selectedExamId === ex.id ? "bg-white/20 text-white" : "bg-slate-150-dark:bg-slate-800/60 text-slate-500"
                      }`}>{activeCount}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <hr className="border-slate-100 dark:border-slate-800/80" />

            {/* STEP 2: SELECT YEAR */}
            <div className="space-y-3.5 relative">
              <span className="text-[10px] font-bold font-mono text-indigo-600 dark:text-indigo-400 uppercase tracking-wider block">Step 2</span>
              <label className="block text-base font-bold text-slate-900 dark:text-white">
                Choose Target Examination Year
              </label>
              <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                Filter and practice with questions registered for a specific year.
              </p>
              
              <div className="flex flex-wrap gap-2.5">
                <button
                  type="button"
                  onClick={() => setSelectedYear("all")}
                  className={`px-4.5 py-2.5 text-xs font-bold rounded-xl border transition-all cursor-pointer ${
                    selectedYear === "all"
                      ? "bg-indigo-600 border-indigo-600 text-white shadow-xs"
                      : "bg-slate-50/50 hover:bg-slate-100 dark:bg-slate-950/20 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-355"
                  }`}
                >
                  All Available Years
                </button>
                {availableYears.map((yr) => {
                  const qCountInYear = questions.filter((q) => {
                    const matchesExam = selectedExamId === "all" || (q.exams && q.exams.includes(selectedExamId));
                    const matchesYear = String(q.year) === String(yr);
                    return matchesExam && matchesYear;
                  }).length;

                  return (
                    <button
                      key={yr}
                      type="button"
                      onClick={() => setSelectedYear(String(yr))}
                      className={`px-4.5 py-2.5 text-xs font-bold rounded-xl border transition-all cursor-pointer flex items-center gap-2.5 ${
                        selectedYear === String(yr)
                          ? "bg-indigo-600 border-indigo-600 text-white shadow-xs"
                          : "bg-slate-50/50 hover:bg-slate-100 dark:bg-slate-950/20 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-355"
                      }`}
                    >
                      {yr} Edition
                      <span className={`text-[10px] px-1.5 py-0.2 rounded-full font-mono ${
                        selectedYear === String(yr) ? "bg-white/20 text-white" : "bg-slate-150-dark:bg-slate-800/60 text-slate-400"
                      }`}>{qCountInYear}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <hr className="border-slate-100 dark:border-slate-800/80" />

            {/* STEP 3: CHOOSE SUBJECT */}
            <div className="space-y-3.5 relative">
              <span className="text-[10px] font-bold font-mono text-emerald-600 dark:text-emerald-400 uppercase tracking-wider block">Step 3</span>
              <label className="block text-base font-bold text-slate-900 dark:text-white">
                Select Practices Subject Exam
              </label>
              <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                Choose from available preparation disciplines matching the exam and year options specified.
              </p>
              
              <div className="grid sm:grid-cols-2 gap-4">
                {subjects.map((sub) => {
                  const qCount = getFilteredQuestionsCount(sub.id, selectedExamId, selectedYear);
                  const isSelected = selectedSubjectId === sub.id;
                  const isDisabled = qCount === 0;

                  return (
                    <button
                      key={sub.id}
                      type="button"
                      disabled={isDisabled}
                      onClick={() => {
                        if (!isDisabled) setSelectedSubjectId(sub.id);
                      }}
                      className={`relative flex flex-col justify-between p-5 rounded-xl border text-left transition-all group cursor-pointer ${
                        isSelected
                          ? "bg-emerald-50/40 dark:bg-emerald-950/20 border-emerald-500 text-emerald-950 dark:text-emerald-300 ring-2 ring-emerald-500/20"
                          : isDisabled
                          ? "opacity-40 cursor-not-allowed bg-slate-50 dark:bg-slate-900/10 border-slate-100/50 dark:border-slate-800/40"
                          : "bg-transparent hover:bg-slate-50 dark:hover:bg-slate-800/40 border-slate-200 dark:border-slate-850 text-slate-700 dark:text-slate-300 font-semibold"
                      }`}
                    >
                      {isSelected && (
                        <div className="absolute top-3 right-3 w-5 h-5 rounded-full bg-emerald-500 text-white flex items-center justify-center shadow-xs">
                          <Check className="w-3 h-3" />
                        </div>
                      )}
                      <div className="space-y-1 pr-6">
                        <span className="font-bold text-sm block tracking-tight">{sub.name}</span>
                        <span className="text-xs text-slate-500 dark:text-slate-400 font-normal line-clamp-2 leading-relaxed">
                          {sub.description || "No description provided."}
                        </span>
                      </div>
                      <div className="mt-4 flex items-center space-x-1.5">
                        <BookOpen className={`w-4 h-4 ${isSelected ? "text-emerald-500" : "text-slate-400 group-hover:text-blue-500"} transition-colors`} />
                        <span className="text-[11px] font-mono font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wide">
                          {qCount} {qCount === 1 ? "Question" : "Questions"} matching
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>

        {/* Right 1 Column: Summary & Rule settings */}
        <div className="space-y-6">
          <div className="p-6 rounded-2xl bg-white dark:bg-slate-900/60 border border-blue-100 dark:border-slate-800/50 shadow-md shadow-blue-50/20 space-y-6">
            <h2 className="text-sm font-bold uppercase tracking-wider font-mono text-slate-500 dark:text-slate-400 border-b border-slate-150 dark:border-slate-800 pb-2 flex items-center gap-2">
              <ShieldCheck className="w-4 h-4" /> Assessment Parameters
            </h2>

            {/* Negative Marking Toggle & More parameters */}
            <div className="space-y-5">
              <div className="flex items-center justify-between">
                <div>
                  <span className="text-sm font-bold text-slate-900 dark:text-white block">Negative Marking</span>
                  <span className="text-xs text-slate-500 dark:text-slate-400">Deducts 0.25 points for wrong answers.</span>
                </div>
                <button
                  type="button"
                  onClick={() => setNegativeMarking(!negativeMarking)}
                  className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-hidden ${
                    negativeMarking ? "bg-blue-600" : "bg-slate-200 dark:bg-slate-800"
                  }`}
                >
                  <span
                    className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-sm ring-0 transition duration-200 ease-in-out ${
                      negativeMarking ? "translate-x-5" : "translate-x-0"
                    }`}
                  />
                </button>
              </div>

              {/* Shuffling Toggle */}
              <div className="flex items-center justify-between">
                <div>
                  <span className="text-sm font-bold text-slate-900 dark:text-white block">Randomize Order</span>
                  <span className="text-xs text-slate-500 dark:text-slate-400">Shuffles questions & choice items.</span>
                </div>
                <button
                  type="button"
                  onClick={() => setShuffleQuestions(!shuffleQuestions)}
                  className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-hidden ${
                    shuffleQuestions ? "bg-blue-600" : "bg-slate-200 dark:bg-slate-800"
                  }`}
                >
                  <span
                    className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-sm ring-0 transition duration-200 ease-in-out ${
                      shuffleQuestions ? "translate-x-5" : "translate-x-0"
                    }`}
                  />
                </button>
              </div>

              <hr className="border-slate-100 dark:border-slate-800" />

              {/* Each Question Time Set */}
              <div className="space-y-2">
                <div className="flex justify-between items-center">
                  <span className="text-sm font-bold text-slate-900 dark:text-white block">Time per Question</span>
                  <span className="text-xs text-slate-500 dark:text-slate-400">Seconds raw limit</span>
                </div>
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    min={5}
                    max={600}
                    value={questionTimeLimit}
                    onChange={(e) => setQuestionTimeLimit(Math.max(5, parseInt(e.target.value) || 5))}
                    className="block w-full px-3 py-2 border border-slate-200 dark:border-slate-800 rounded-xl text-slate-900 dark:text-white bg-slate-50/50 dark:bg-slate-950/50 font-mono text-center text-sm font-semibold focus:outline-hidden focus:ring-2 focus:ring-blue-200 focus:border-blue-500"
                  />
                  <span className="text-xs font-mono font-bold text-slate-500 dark:text-slate-400 uppercase">Secs</span>
                </div>
                <div className="flex flex-wrap gap-1.5 pt-0.5">
                  {[10, 15, 30, 45, 60].map((t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => setQuestionTimeLimit(t)}
                      className={`px-2 py-1 text-[10px] font-mono font-bold rounded-lg border cursor-pointer transition-all ${
                        questionTimeLimit === t
                          ? "bg-blue-600 border-blue-600 text-white"
                          : "border-slate-200 dark:border-slate-850 text-slate-500 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800/40"
                      }`}
                    >
                      {t}s
                    </button>
                  ))}
                </div>
              </div>

              <hr className="border-slate-100 dark:border-slate-800" />

              {/* Total Question Set */}
              <div className="space-y-2">
                <div className="flex justify-between items-center">
                  <span className="text-sm font-bold text-slate-900 dark:text-white block">Total Questions Set</span>
                  <span className="text-xs text-slate-500 dark:text-slate-400">Total in this assessment</span>
                </div>
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    min={1}
                    max={questCount}
                    value={totalQuestionsLimit}
                    onChange={(e) => {
                      const val = parseInt(e.target.value) || 1;
                      setTotalQuestionsLimit(Math.min(questCount, Math.max(1, val)));
                    }}
                    className="block w-full px-3 py-2 border border-slate-200 dark:border-slate-800 rounded-xl text-slate-900 dark:text-white bg-slate-50/50 dark:bg-slate-950/50 font-mono text-center text-sm font-semibold focus:outline-hidden focus:ring-2 focus:ring-blue-200 focus:border-blue-500"
                  />
                  <span className="text-xs font-mono font-bold text-slate-500 dark:text-slate-400 uppercase">of {questCount}</span>
                </div>
                <div className="flex flex-wrap gap-1.5 pt-0.5">
                  {[3, 5, 10, 15, questCount].filter(v => v > 0 && v <= questCount).map((v, i, arr) => {
                    if (arr.indexOf(v) !== i) return null; // Avoid duplicate buttons
                    const isMax = v === questCount;
                    return (
                      <button
                        key={v}
                        type="button"
                        onClick={() => setTotalQuestionsLimit(v)}
                        className={`px-2 py-1 text-[10px] font-mono font-bold rounded-lg border cursor-pointer transition-all ${
                          totalQuestionsLimit === v
                            ? "bg-blue-600 border-blue-600 text-white"
                            : "border-slate-200 dark:border-slate-850 text-slate-500 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800/40"
                        }`}
                      >
                        {isMax ? "All Pool" : `${v} Qs`}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Quick Rules Card */}
            <div className="p-4 rounded-xl bg-amber-500/5 border border-amber-500/20 text-amber-900 dark:text-amber-300 text-xs space-y-2.5">
              <span className="font-bold flex items-center gap-1.5 uppercase font-mono tracking-wider">
                <HelpCircle className="w-4 h-4 text-amber-500" /> Ground Rules:
              </span>
              <ul className="list-disc pl-4 space-y-1.5 leading-relaxed">
                <li>Strict limit of <span className="font-bold">{questionTimeLimit} seconds per question</span></li>
                <li>Contains <span className="font-bold">{totalQuestionsLimit} total questions</span> chosen</li>
                <li>System automatically skips forward on timer expiration</li>
                <li>Correct submissions register <span className="font-bold text-emerald-600 dark:text-emerald-400">+1.0 point</span></li>
                {negativeMarking ? (
                  <li>Incorrect selections deduct <span className="font-bold text-rose-500">-0.25 points</span></li>
                ) : (
                  <li>Incorrect selections yield <span className="font-bold">0.0 points</span></li>
                )}
                <li>Skipped answers yield <span className="font-bold text-slate-500">0.0 points</span></li>
              </ul>
            </div>

            {/* Launch Block */}
            <div className="pt-2">
              <button
                type="submit"
                disabled={questCount === 0}
                className={`w-full py-4 px-6 rounded-xl font-bold flex items-center justify-center gap-2 group transition-all cursor-pointer ${
                  questCount === 0
                    ? "bg-slate-200 text-slate-400 dark:bg-slate-800 dark:text-slate-600 cursor-not-allowed"
                    : "bg-blue-600 text-white hover:bg-blue-500 shadow-lg hover:shadow-blue-500/20 active:scale-[0.98]"
                }`}
              >
                <span>Launch Exam</span>{" "}
                <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
              </button>
              {questCount === 0 && selectedSubject && (
                <p className="text-[10px] text-center text-rose-500 font-medium mt-2 flex items-center justify-center gap-1">
                  <AlertTriangle className="w-3.5 h-3.5" /> No active questions pooled for {selectedSubject.name}.
                </p>
              )}
            </div>
          </div>
        </div>
      </form>
    </div>
  );
}
