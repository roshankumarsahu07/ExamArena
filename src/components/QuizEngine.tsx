import React, { useState, useEffect, useRef } from "react";
import { Clock, CheckSquare, AlertCircle, HelpCircle, ArrowLeft, ArrowRight, Check, ListFilter, Save } from "lucide-react";
import { api } from "../lib/api";
import { Subject, Question, QuizResult, AnswerReviewItem } from "../types";

interface QuizEngineProps {
  studentName: string;
  subject: Subject;
  negativeMarking: boolean;
  shuffleQuestions: boolean;
  questionTimeLimit: number;
  totalQuestionsLimit: number;
  examId?: string;
  examName?: string;
  year?: string;
  onExit: () => void;
  onFinish: (result: QuizResult) => void;
}

export default function QuizEngine({
  studentName,
  subject,
  negativeMarking,
  shuffleQuestions,
  questionTimeLimit,
  totalQuestionsLimit,
  examId,
  examName,
  year,
  onExit,
  onFinish,
}: QuizEngineProps) {
  const [questionsList, setQuestionsList] = useState<Question[]>([]);
  const [shuffledOptionsMap, setShuffledOptionsMap] = useState<Record<number, string[]>>({});
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedAnswers, setSelectedAnswers] = useState<Record<number, string | null>>({});
  const [timeTakenPerQ, setTimeTakenPerQ] = useState<Record<number, number>>({});
  const [timeLeft, setTimeLeft] = useState(questionTimeLimit);
  const [showReviewPanel, setShowReviewPanel] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [loading, setLoading] = useState(true);
  const [tabSwitchWarnings, setTabSwitchWarnings] = useState(0);
  const [showWarningAlert, setShowWarningAlert] = useState(false);

  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const submitExamRef = useRef<() => void>();

  // Security Focus & Visibility Change Listeners (Anti-Cheat Engine)
  useEffect(() => {
    if (loading || submitting || questionsList.length === 0) return;

    const handleViolation = () => {
      setTabSwitchWarnings((prev) => {
        const nextVal = prev + 1;
        if (nextVal >= 3) {
          alert("ALERT SENT TO PROCTOR:\n\nMultiple tab switching or browser window focus changes detected. Your exam will be automatically submitted now due to security protocol violations.");
          submitExamRef.current?.();
        } else {
          setShowWarningAlert(true);
        }
        return nextVal;
      });
    };

    const handleVisibilityChange = () => {
      if (document.hidden) {
        handleViolation();
      }
    };

    const handleWindowBlur = () => {
      handleViolation();
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);
    window.addEventListener("blur", handleWindowBlur);

    return () => {
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      window.removeEventListener("blur", handleWindowBlur);
    };
  }, [loading, submitting, questionsList]);

  // Load questions
  useEffect(() => {
    api.getQuestions(subject.id)
      .then((data) => {
        // Filter downloaded template pool by active exam selection and year
        let processed = data.filter((q) => {
          const matchesExam = !examId || examId === "all" || (q.exams && q.exams.includes(examId));
          const matchesYear = !year || year === "all" || String(q.year) === year;
          return matchesExam && matchesYear;
        });

        if (processed.length === 0) {
          alert("Errors: Question pool returned empty for the selected exam.");
          onExit();
          return;
        }

        // Shuffle arrays if configured
        if (shuffleQuestions) {
          processed = shuffleArray(processed);
        }

        // Limit the pool size to totalQuestionsLimit as set by the user
        if (totalQuestionsLimit && totalQuestionsLimit < processed.length) {
          processed = processed.slice(0, totalQuestionsLimit);
        }

        // Pre-shuffle options for each question to avoid re-shuffling on answer choices clicks
        const optionsMap: Record<number, string[]> = {};
        processed.forEach((q) => {
          optionsMap[q.id] = shuffleQuestions ? shuffleArray(q.options) : q.options;
        });

        setQuestionsList(processed);
        setShuffledOptionsMap(optionsMap);
        setLoading(false);
      })
      .catch((err) => {
        console.error("Critical: Failed to load exam content", err);
        alert("An error occurred while loading exam contents.");
        onExit();
      });
  }, [subject.id, examId]);

  // Handle countdown interval and auto-submission
  useEffect(() => {
    if (loading || questionsList.length === 0 || submitting) return;

    // Reset countdown timer when step changes
    setTimeLeft(questionTimeLimit);

    if (timerRef.current) clearInterval(timerRef.current);

    timerRef.current = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          // Timer expired! Save current state and advance
          handleTimeExpiry();
          return questionTimeLimit;
        }
        return prev - 1;
      });
    }, 1000);

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [currentIndex, loading, questionsList]);

  // Simple shuffle algorithm
  function shuffleArray<T>(arr: T[]): T[] {
    const list = [...arr];
    for (let i = list.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [list[i], list[j]] = [list[j], list[i]];
    }
    return list;
  }

  // Handle active countdown completion
  const handleTimeExpiry = () => {
    const currentQ = questionsList[currentIndex];
    
    // Save duration as full allowed seconds
    setTimeTakenPerQ((prev) => ({
      ...prev,
      [currentQ.id]: (prev[currentQ.id] || 0) + questionTimeLimit,
    }));

    // If answer chosen, keep it, else set null (skipped)
    if (!selectedAnswers[currentQ.id]) {
      setSelectedAnswers((prev) => ({
        ...prev,
        [currentQ.id]: null,
      }));
    }

    // Attempt auto-advance
    if (currentIndex < questionsList.length - 1) {
      setCurrentIndex((p) => p + 1);
    } else {
      // Prompt final submit has reached, submit exam
      submitExamResult();
    }
  };

  // Move forward with latency tracking save
  const handleNext = () => {
    const currentQ = questionsList[currentIndex];
    const duration = questionTimeLimit - timeLeft;

    setTimeTakenPerQ((prev) => ({
      ...prev,
      [currentQ.id]: (prev[currentQ.id] || 0) + duration,
    }));

    if (currentIndex < questionsList.length - 1) {
      setCurrentIndex((prev) => prev + 1);
    }
  };

  // Move backward with latency tracking save
  const handlePrev = () => {
    const currentQ = questionsList[currentIndex];
    const duration = questionTimeLimit - timeLeft;

    setTimeTakenPerQ((prev) => ({
      ...prev,
      [currentQ.id]: (prev[currentQ.id] || 0) + duration,
    }));

    if (currentIndex > 0) {
      setCurrentIndex((prev) => prev - 1);
    }
  };

  // Mark current as explicitly skipped and skip to next
  const handleSkip = () => {
    const currentQ = questionsList[currentIndex];
    const duration = questionTimeLimit - timeLeft;

    setTimeTakenPerQ((prev) => ({
      ...prev,
      [currentQ.id]: (prev[currentQ.id] || 0) + duration,
    }));

    setSelectedAnswers((prev) => ({
      ...prev,
      [currentQ.id]: null,
    }));

    if (currentIndex < questionsList.length - 1) {
      setCurrentIndex((prev) => prev + 1);
    } else {
      setShowReviewPanel(true);
    }
  };

  // Save selected option
  const selectOption = (option: string) => {
    const currentQ = questionsList[currentIndex];
    setSelectedAnswers((prev) => ({
      ...prev,
      [currentQ.id]: option,
    }));
  };

  // Jumps through quick review layout indexes
  const navigateToQuestion = (index: number) => {
    const currentQ = questionsList[currentIndex];
    const duration = questionTimeLimit - timeLeft;

    // Save timer logic for departure question
    setTimeTakenPerQ((prev) => ({
      ...prev,
      [currentQ.id]: (prev[currentQ.id] || 0) + duration,
    }));

    setCurrentIndex(index);
    setShowReviewPanel(false);
  };

  // Process scorecard computations and save on backend
  const submitExamResult = async () => {
    if (timerRef.current) clearInterval(timerRef.current);
    setSubmitting(true);

    try {
      let scoreSum = 0;
      let corrects = 0;
      let wrongs = 0;
      let skipped = 0;
      let attempted = 0;

      const reviewLogs: AnswerReviewItem[] = questionsList.map((q) => {
        const selected = selectedAnswers[q.id] || null;
        const answerTime = timeTakenPerQ[q.id] || 0;
        
        let isCorrect = false;
        if (selected) {
          attempted++;
          if (selected === q.answer) {
            isCorrect = true;
            corrects++;
            scoreSum += 1.0;
          } else {
            wrongs++;
            if (negativeMarking) {
              scoreSum -= 0.25;
            }
          }
        } else {
          skipped++;
        }

        return {
          questionId: q.id,
          questionText: q.question,
          options: q.options,
          correctAnswer: q.answer,
          selectedAnswer: selected,
          isCorrect,
          timeTaken: answerTime,
          imageUrl: q.imageUrl,
        };
      });

      const totalQs = questionsList.length;
      // Calculate percentage based on correct answers
      const percentageScore = (corrects / totalQs) * 100;
      const passThreshold = 55; // 55% passing standard
      const status = percentageScore >= passThreshold ? "Pass" : "Fail";

      const finalPayload = {
        studentName,
        subjectId: subject.id,
        subjectName: subject.name,
        totalQuestions: totalQs,
        attemptedQuestions: attempted,
        correctAnswers: corrects,
        wrongAnswers: wrongs,
        skippedQuestions: skipped,
        finalScore: scoreSum,
        percentage: percentageScore,
        passFailStatus: status as "Pass" | "Fail",
        negativeMarking,
        answersReview: reviewLogs,
        examName: examName || "All Exams",
      };

      const result = await api.submitResult(finalPayload);
      onFinish(result);
    } catch (error) {
      console.error("Submission failed", error);
      alert("Failed to save results. Check your web connection.");
      setSubmitting(false);
    }
  };

  // Keep submission ref updated
  submitExamRef.current = submitExamResult;

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-20 space-y-4">
        <div className="w-10 h-10 border-4 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
        <p className="text-slate-500 font-mono text-sm">Locking examinee session data...</p>
      </div>
    );
  }

  if (submitting) {
    return (
      <div className="flex flex-col items-center justify-center py-20 space-y-4">
        <div className="w-12 h-12 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin"></div>
        <h2 className="text-xl font-bold text-slate-800 dark:text-white">Analyzing Diagnostic Review...</h2>
        <p className="text-slate-500 text-sm">Recording submission files in results database...</p>
      </div>
    );
  }

  const currentQ = questionsList[currentIndex];
  const qOptions = shuffledOptionsMap[currentQ.id] || currentQ.options;
  const currentSelection = selectedAnswers[currentQ.id];

  // Circular Timer Constants
  const circleRadius = 28;
  const circleCircumference = 2 * Math.PI * circleRadius;
  const strokeDashoffset = circleCircumference - (timeLeft / questionTimeLimit) * circleCircumference;

  // Question counts
  const totalQuestionsCount = questionsList.length;

  return (
    <div 
      className="max-w-4xl mx-auto space-y-8 animate-fade-in select-none"
      onCopy={(e) => e.preventDefault()}
      onContextMenu={(e) => e.preventDefault()}
    >
      {/* Warning Overlay Modal for Focus Loss */}
      {showWarningAlert && (
        <div className="fixed inset-0 z-55 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4">
          <div className="bg-white dark:bg-slate-950 border border-slate-200/60 dark:border-slate-800/80 p-6 rounded-2xl max-w-md w-full shadow-2xl text-center space-y-4">
            <div className="w-12 h-12 bg-rose-100 dark:bg-rose-950/40 text-rose-600 dark:text-rose-450 rounded-full flex items-center justify-center mx-auto">
              <AlertCircle className="w-6 h-6 animate-bounce" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-slate-950 dark:text-white">Security Violation Warn!</h3>
              <p className="text-sm text-slate-500 dark:text-slate-400 mt-2 leading-relaxed">
                Leaving the examination screen, changing tabs, or resizing windows is strictly prohibited. Your actions have been logged.
              </p>
              <div className="mt-3 inline-block px-3 py-1 bg-rose-50 dark:bg-rose-950/30 text-rose-700 dark:text-rose-400 text-xs font-mono font-bold rounded-lg border border-rose-100 dark:border-rose-900/20">
                Attempted focus change counter: {tabSwitchWarnings} / 3
              </div>
            </div>
            <button
              type="button"
              onClick={() => setShowWarningAlert(false)}
              className="w-full py-2.5 bg-rose-600 hover:bg-rose-700 text-white font-semibold rounded-xl text-xs sm:text-sm shadow-md transition-all cursor-pointer"
            >
              Resume Secured Assessment
            </button>
          </div>
        </div>
      )}
      {/* Top Controller Header */}
      <div className="flex flex-col md:flex-row justify-between items-center bg-white dark:bg-slate-900/60 p-6 rounded-2xl border border-blue-100 dark:border-slate-800/50 shadow-md shadow-blue-50/20 gap-4">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider font-mono text-blue-600 dark:text-blue-400">
            ACTIVE ASSESSMENTHALL • {subject.name}
          </span>
          <h2 className="text-xl font-bold text-slate-900 dark:text-white mt-1">
            Candidate: <span className="text-slate-700 dark:text-slate-300 font-sans">{studentName}</span>
          </h2>
        </div>

        {/* Dynamic timer circle */}
        <div className="flex items-center space-x-4">
          <div className="flex items-center space-x-2">
            <div className="text-right">
              <span className="text-[10px] uppercase font-bold tracking-wider font-mono text-slate-400 block leading-none">
                Time remaining
              </span>
              <span className={`text-sm font-bold font-mono ${timeLeft <= 5 ? "text-rose-500 animate-pulse" : "text-emerald-500"}`}>
                {timeLeft} seconds
              </span>
            </div>
            
            <div className="relative w-16 h-16 flex items-center justify-center">
              <svg className="w-full h-full transform -rotate-90">
                <circle
                  cx={32}
                  cy={32}
                  r={circleRadius}
                  className="stroke-slate-100 dark:stroke-slate-800"
                  strokeWidth="3.5"
                  fill="transparent"
                />
                <circle
                  cx={32}
                  cy={32}
                  r={circleRadius}
                  className={`transition-all duration-1000 ${timeLeft <= 5 ? "stroke-rose-500" : "stroke-blue-500"}`}
                  strokeWidth="3.5"
                  fill="transparent"
                  strokeDasharray={circleCircumference}
                  strokeDashoffset={strokeDashoffset}
                  strokeLinecap="round"
                />
              </svg>
              <span className={`absolute font-mono font-bold text-base ${timeLeft <= 5 ? "text-rose-600 dark:text-rose-400" : "text-slate-700 dark:text-white"}`}>
                {timeLeft}s
              </span>
            </div>
          </div>

          <button
            onClick={() => {
              if (confirm("Are you sure you want to abort the current exam? Progress will not be saved.")) {
                onExit();
              }
            }}
            className="px-4 py-2 border border-rose-200 text-rose-600 dark:border-rose-950 dark:text-rose-400 font-medium text-xs rounded-xl hover:bg-rose-500/5 transition-all cursor-pointer"
          >
            Abort Exam
          </button>
        </div>
      </div>

      {/* Progress metrics and timeline */}
      <div className="space-y-2">
        <div className="flex justify-between items-center text-xs font-semibold text-slate-500 dark:text-slate-400">
          <span className="font-mono text-slate-700 dark:text-slate-300">
            QUESTION <span className="font-bold text-blue-500 text-sm">{currentIndex + 1}</span> OF {totalQuestionsCount}
          </span>
          <span className="font-mono">
            {Math.round(((currentIndex + 1) / totalQuestionsCount) * 100)}% progress
          </span>
        </div>
        <div className="w-full h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
          <div
            className="h-full bg-gradient-to-r from-blue-500 to-indigo-600 rounded-full transition-all duration-300"
            style={{ width: `${((currentIndex + 1) / totalQuestionsCount) * 100}%` }}
          />
        </div>
      </div>

      {/* Main Panel Card */}
      <div className="p-6 md:p-8 rounded-3xl bg-white dark:bg-slate-900/60 border border-blue-100 dark:border-slate-800/50 shadow-md shadow-blue-50/20 space-y-8 min-h-[380px] flex flex-col justify-between">
        
        {/* Question display */}
        <div className="space-y-6">
          <div className="inline-flex items-center px-2.5 py-1 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 font-mono text-[10px] font-semibold tracking-wider">
            QUESTION ID #{currentQ.id}
          </div>

          <p className="text-xl md:text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            {currentQ.question}
          </p>

          {currentQ.imageUrl && (
            <div className="my-4 max-w-lg mx-auto bg-slate-50/50 dark:bg-slate-950/20 rounded-2xl border border-slate-100 dark:border-slate-800 p-3 shadow-xs">
              <img
                src={currentQ.imageUrl}
                alt="Exam diagram reference"
                className="max-h-64 md:max-h-80 mx-auto rounded-lg object-contain"
                referrerPolicy="no-referrer"
              />
            </div>
          )}

          <div className="grid md:grid-cols-2 gap-4 pt-2">
            {qOptions.map((option, index) => {
              const alphabet = String.fromCharCode(65 + index); // A, B, C, D
              const isSelected = currentSelection === option;

              return (
                <button
                  key={index}
                  type="button"
                  onClick={() => selectOption(option)}
                  className={`flex items-center p-5 rounded-2xl border text-left font-medium transition-all group cursor-pointer ${
                    isSelected
                      ? "bg-blue-500/10 border-blue-500 text-blue-900 dark:text-blue-300 ring-2 ring-blue-500/20"
                      : "bg-slate-50/50 hover:bg-slate-100 dark:bg-slate-950/20 dark:hover:bg-slate-800/50 border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-300"
                  }`}
                >
                  <span className={`w-8 h-8 rounded-xl flex items-center justify-center font-bold text-xs mr-4 transition-all ${
                    isSelected
                      ? "bg-blue-600 text-white"
                      : "bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-400 group-hover:bg-slate-300 dark:group-hover:bg-slate-700"
                  }`}>
                    {alphabet}
                  </span>
                  <span className="flex-1 text-sm md:text-base">{option}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Toolbar keys button */}
        <div className="flex flex-col sm:flex-row justify-between items-center pt-8 border-t border-slate-200/50 dark:border-slate-800/50 gap-4">
          <div className="flex space-x-2.5 w-full sm:w-auto justify-start">
            <button
              onClick={handlePrev}
              disabled={currentIndex === 0}
              className={`flex-1 sm:flex-initial px-5 py-3 border border-slate-200 dark:border-slate-800 text-xs font-semibold rounded-xl text-slate-700 dark:text-slate-300 flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                currentIndex === 0
                  ? "opacity-40 cursor-not-allowed"
                  : "hover:bg-slate-50 dark:hover:bg-slate-800"
              }`}
            >
              <ArrowLeft className="w-4 h-4" /> Previous
            </button>
            <button
              onClick={handleSkip}
              className="flex-1 sm:flex-initial px-5 py-3 border border-dashed border-amber-300 dark:border-amber-900 text-xs font-semibold rounded-xl text-amber-600 dark:text-amber-400 flex items-center justify-center gap-1.5 hover:bg-amber-500/5 transition-all cursor-pointer"
            >
              Skip Question
            </button>
          </div>

          <div className="flex items-center gap-2.5 w-full sm:w-auto">
            <button
              onClick={() => setShowReviewPanel(true)}
              className="flex-1 sm:flex-initial px-5 py-3 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 text-xs font-semibold rounded-xl hover:bg-slate-50 dark:hover:bg-slate-800 flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <ListFilter className="w-4 h-4 text-blue-500" /> Review Exam ({Object.keys(selectedAnswers).length}/{totalQuestionsCount})
            </button>

            {currentIndex < totalQuestionsCount - 1 ? (
              <button
                onClick={handleNext}
                disabled={!currentSelection}
                className="flex-1 sm:flex-initial px-6 py-3 bg-blue-600 text-white font-semibold text-xs rounded-xl hover:bg-blue-500 flex items-center justify-center gap-1.5 transition-all cursor-pointer"
              >
                Next <ArrowRight className="w-4 h-4" />
              </button>
            ) : (
              <button
                onClick={() => setShowReviewPanel(true)}
                className="flex-1 sm:flex-initial px-6 py-3 bg-indigo-600 text-white font-semibold text-xs rounded-xl hover:bg-indigo-500 flex items-center justify-center gap-1.5 shadow-lg shadow-indigo-500/10 transition-all cursor-pointer"
              >
                Review & Fin <Save className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Review overlay helper panel */}
      {showReviewPanel && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4">
          <div className="w-full max-w-2xl bg-white dark:bg-slate-900 rounded-3xl p-6 md:p-8 shadow-2xl border border-slate-200 dark:border-slate-800 space-y-6 transform animate-scale-up">
            <div className="flex justify-between items-start">
              <div>
                <h3 className="text-xl font-bold text-slate-950 dark:text-white">Exam Overview Dashboard</h3>
                <p className="text-slate-500 dark:text-slate-400 text-xs mt-1">Review your selections before completing submission.</p>
              </div>
              <button
                onClick={() => setShowReviewPanel(false)}
                className="p-1 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                ✕
              </button>
            </div>

            {/* Answer Grid */}
            <div className="grid grid-cols-5 sm:grid-cols-8 gap-3">
              {questionsList.map((q, idx) => {
                const answer = selectedAnswers[q.id];
                const isSelected = answer !== undefined && answer !== null;
                const isCurrent = currentIndex === idx;

                return (
                  <button
                    key={q.id}
                    onClick={() => navigateToQuestion(idx)}
                    className={`h-11 rounded-xl font-mono text-xs font-bold border transition-all flex flex-col items-center justify-center relative cursor-pointer ${
                      isCurrent
                        ? "border-blue-500 bg-blue-500/10 text-blue-600 ring-2 ring-blue-500/20"
                        : isSelected
                        ? "bg-emerald-500/10 text-emerald-600 border-emerald-500/30"
                        : "bg-slate-100 dark:bg-slate-800 text-slate-500 border-transparent hover:border-slate-300 dark:hover:border-slate-700"
                    }`}
                  >
                    <span>{idx + 1}</span>
                    {isSelected && (
                      <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 absolute bottom-1.5" />
                    )}
                  </button>
                );
              })}
            </div>

            {/* Legends */}
            <div className="flex justify-center items-center gap-6 text-xs text-slate-500">
              <span className="flex items-center gap-1.5 font-medium">
                <span className="w-3 h-3 rounded-full bg-blue-500" /> Current
              </span>
              <span className="flex items-center gap-1.5 font-medium">
                <span className="w-3 h-3 rounded-full bg-emerald-500" /> Answered
              </span>
              <span className="flex items-center gap-1.5 font-medium">
                <span className="w-3 h-3 rounded-full bg-slate-400" /> skipped
              </span>
            </div>

            <div className="border-t border-slate-100 dark:border-slate-800 pt-6 flex flex-col sm:flex-row gap-4">
              <button
                onClick={() => setShowReviewPanel(false)}
                className="w-full sm:flex-1 py-3 text-sm font-semibold rounded-xl text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              >
                Continue Answering
              </button>
              <button
                onClick={submitExamResult}
                className="w-full sm:flex-1 py-3 bg-emerald-600 text-white font-bold text-sm rounded-xl hover:bg-emerald-500 shadow-md shadow-emerald-500/10 transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Check className="w-4 h-4" /> Submit & Complete Exam
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
