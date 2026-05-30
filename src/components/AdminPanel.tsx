import React, { useState, useEffect, useRef } from "react";
import { Lock, Layers, BookOpen, Plus, Trash2, Edit2, Search, Filter, RefreshCw, UploadCloud, FileDown, CheckCircle, AlertTriangle, X, ShieldAlert, Image } from "lucide-react";
import { api, DashboardStats } from "../lib/api";
import { Subject, Question } from "../types";

export default function AdminPanel() {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [pinInput, setPinInput] = useState("");
  const [errorMessage, setErrorMessage] = useState("");

  const [activeTab, setActiveTab] = useState<"stats" | "subjects" | "exams" | "questions" | "backups">("stats");
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [loading, setLoading] = useState(true);

  // Stats
  const [stats, setStats] = useState<DashboardStats | null>(null);

  // Subjects state
  const [subjectName, setSubjectName] = useState("");
  const [subjectDesc, setSubjectDesc] = useState("");
  const [editingSubject, setEditingSubject] = useState<Subject | null>(null);

  // Exams state
  const [exams, setExams] = useState<any[]>([]);
  const [examNameInput, setExamNameInput] = useState("");

  // Questions state
  const [editingQuestion, setEditingQuestion] = useState<Question | null>(null);
  const [qSubjectId, setQSubjectId] = useState("");
  const [qQuestionText, setQQuestionText] = useState("");
  const [qOptions, setQOptions] = useState<string[]>(["", "", "", ""]);
  const [qAnswer, setQAnswer] = useState("");
  const [qExams, setQExams] = useState<string[]>([]);
  const [qImageUrl, setQImageUrl] = useState("");
  const [qYear, setQYear] = useState("");
  const [isAddingQuestion, setIsAddingQuestion] = useState(false);

  // Custom visual Alert/Confirm states
  const [customAlert, setCustomAlert] = useState<{ title?: string; message: string } | null>(null);
  const [customConfirm, setCustomConfirm] = useState<{
    title?: string;
    message: string;
    onConfirm: () => void;
  } | null>(null);

  const showAlert = (message: string, title = "Notification") => {
    setCustomAlert({ title, message });
  };

  const showConfirm = (message: string, onConfirm: () => void, title = "Confirm Action") => {
    setCustomConfirm({ title, message, onConfirm });
  };

  // Query / filters
  const [qFilterSubject, setQFilterSubject] = useState("all");
  const [qFilterYear, setQFilterYear] = useState("all");
  const [qSearchQuery, setQSearchQuery] = useState("");

  // Bulk / Backups state
  const [bulkJsonText, setBulkJsonText] = useState("");
  const [importReport, setImportReport] = useState<{ message: string; type: "success" | "error"; count: number } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [submittingPin, setSubmittingPin] = useState(false);

  // Restore session authorization flag when component mounts
  useEffect(() => {
    const savedSession = sessionStorage.getItem("admin-verified-token");
    if (savedSession === "authorized-admin-session-active") {
      setIsAuthenticated(true);
      fetchDashboardData();
    }
  }, []);

  // Securely check admin pin with server request
  const handlePinSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pinInput.trim()) return;

    setSubmittingPin(true);
    setErrorMessage("");

    try {
      const res = await api.verifyAdminPin(pinInput);
      if (res.success) {
        setIsAuthenticated(true);
        sessionStorage.setItem("admin-verified-token", res.token || "authorized-admin-session-active");
        fetchDashboardData();
      } else {
        setErrorMessage("Incorrect administrator PIN. enter the correct code.");
      }
    } catch (err: any) {
      setErrorMessage(err.message || "Credential verification failed. Please try again.");
    } finally {
      setSubmittingPin(false);
    }
  };

  const fetchDashboardData = () => {
    setLoading(true);
    setImportReport(null);
    Promise.all([api.getSubjects(), api.getQuestions(), api.getDashboardStats(), api.getExams()])
      .then(([subData, qData, statData, examData]) => {
        setSubjects(subData);
        setQuestions(qData);
        setStats(statData);
        setExams(examData);
        if (subData.length > 0 && !qSubjectId) {
          setQSubjectId(subData[0].id);
        }
        setLoading(false);
      })
      .catch((err) => {
        console.error("Critical: Admin stats download fail", err);
        setLoading(false);
      });
  };

  // EXAMS CRUD
  const handleSaveExam = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!examNameInput.trim()) {
      showAlert("Exam name is required.", "Input Required");
      return;
    }

    try {
      await api.createExam(examNameInput);
      setExamNameInput("");
      fetchDashboardData();
    } catch (e: any) {
      showAlert(e.message || "Failed to save exam name.", "Error");
    }
  };

  const handleDeleteExam = async (id: string, name: string) => {
    showConfirm(
      `Are you sure you want to delete the exam name "${name}"?\nQuestions tagged to this exam will not be deleted, but the tag will be removed.`,
      async () => {
        try {
          await api.deleteExam(id);
          fetchDashboardData();
        } catch (err: any) {
          showAlert(err.message || "Failed to delete exam.", "Error");
        }
      },
      "Delete Exam Name"
    );
  };

  // SUBJECT CRUD
  const handleSaveSubject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!subjectName.trim()) {
      showAlert("Subject title is required.", "Input Required");
      return;
    }

    try {
      if (editingSubject) {
        await api.updateSubject(editingSubject.id, subjectName, subjectDesc);
      } else {
        await api.createSubject(subjectName, subjectDesc);
      }
      setSubjectName("");
      setSubjectDesc("");
      setEditingSubject(null);
      fetchDashboardData();
    } catch (e: any) {
      showAlert(e.message || "Failed to save subject.", "Error");
    }
  };

  const handleDeleteSubject = async (id: string, name: string) => {
    showConfirm(
      `CRITICAL WARNING:\n\nAre you sure you want to delete the subject "${name}"?\nThis operation will PERMANENTLY delete the subject AND all associated questions! This action is irreversible.`,
      async () => {
        try {
          await api.deleteSubject(id);
          fetchDashboardData();
        } catch (err: any) {
          showAlert(err.message || "Failed to complete deletion.", "Error");
        }
      },
      "Delete Subject"
    );
  };

  // QUESTION CRUD
  const handleSaveQuestion = async (e: React.FormEvent) => {
    e.preventDefault();
    const formattedQuestion = qQuestionText.trim();
    const formattedOptions = qOptions.map((o) => o.trim()).filter((o) => o !== "");
    const formattedAnswer = qAnswer.trim();

    if (!qSubjectId) {
      showAlert("Please select or create an active subject first.", "Input Required");
      return;
    }
    if (!formattedQuestion) {
      showAlert("Please enter the question text statement.", "Input Required");
      return;
    }
    if (formattedOptions.length < 2) {
      showAlert("Please enter at least 2 non-empty values for choice options.", "Input Required");
      return;
    }
    if (!formattedAnswer) {
      showAlert("Please choose or specify a correct answer.", "Input Required");
      return;
    }
    if (!formattedOptions.includes(formattedAnswer)) {
      showAlert("The correct answer text value must precisely match one of your alternative options.", "Mismatch Detected");
      return;
    }

    const payload = {
      subjectId: qSubjectId,
      question: formattedQuestion,
      options: formattedOptions,
      answer: formattedAnswer,
      exams: qExams,
      imageUrl: qImageUrl.trim() || undefined,
      year: qYear.trim() ? parseInt(qYear.trim()) : undefined,
    };

    try {
      if (editingQuestion) {
        await api.updateQuestion(editingQuestion.id, payload);
      } else {
        await api.createQuestion(payload);
      }
      resetQuestionForm();
      fetchDashboardData();
    } catch (e: any) {
      showAlert(e.message || "Failed to save question.", "Error");
    }
  };

  const handleEditQuestionClick = (q: Question) => {
    setEditingQuestion(q);
    setQSubjectId(q.subjectId);
    setQQuestionText(q.question);
    setQOptions(q.options);
    setQAnswer(q.answer);
    setQExams(q.exams || []);
    setQImageUrl(q.imageUrl || "");
    setQYear(q.year ? String(q.year) : "");
    setIsAddingQuestion(true);
    // Smooth scroll to top when editing triggers
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const resetQuestionForm = () => {
    setEditingQuestion(null);
    setQQuestionText("");
    setQOptions(["", "", "", ""]);
    setQAnswer("");
    setQExams([]);
    setQImageUrl("");
    setQYear("");
    setIsAddingQuestion(false);
    if (subjects.length > 0) {
      setQSubjectId(subjects[0].id);
    }
  };

  const handleDeleteQuestion = async (id: number) => {
    showConfirm(
      "Are you sure you want to delete this question?",
      async () => {
        try {
          await api.deleteQuestion(id);
          fetchDashboardData();
        } catch (e: any) {
          showAlert(e.message || "Failed to delete question.", "Error");
        }
      },
      "Delete Question"
    );
  };

  // Backup files download
  const handleExportBackup = () => {
    window.open(api.getBackupUrl(), "_blank");
  };

  // Bulk files drag upload or manual submit
  const handleBulkSubmit = async () => {
    if (!bulkJsonText.trim()) {
      alert("Please enter or drop valid JSON content statements first.");
      return;
    }

    try {
      const parsed = JSON.parse(bulkJsonText.trim());
      const response = await api.bulkUploadQuestions(parsed);
      
      if (response.successCount > 0) {
        setImportReport({
          message: response.message,
          type: "success",
          count: response.successCount,
        });
        setBulkJsonText("");
        fetchDashboardData();
      } else {
        setImportReport({
          message: response.message,
          type: "error",
          count: 0,
        });
      }
    } catch (err: any) {
      setImportReport({
        message: `JSON Parsing failure: ${err.message}. Please double check brackets format.`,
        type: "error",
        count: 0,
      });
    }
  };

  // File picker handler for JSON upload
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const result = event.target?.result as string;
      setBulkJsonText(result);
    };
    reader.readAsText(file);
  };

  if (!isAuthenticated) {
    return (
      <div className="max-w-md mx-auto py-16 animate-fade-in">
        <div className="p-8 rounded-3xl bg-white dark:bg-slate-900/65 border border-blue-100 dark:border-slate-800/50 shadow-xl shadow-blue-50/40 space-y-6 text-center select-none">
          <div className="p-4 bg-blue-500/10 text-blue-550 border border-blue-200/20 rounded-2xl w-fit mx-auto">
            <Lock className="w-8 h-8 text-blue-500" />
          </div>
          <div>
            <h1 className="text-2xl font-black text-slate-950 dark:text-white">Admin Credentials required</h1>
            <p className="text-slate-500 dark:text-slate-400 text-xs mt-2">
              Authentication is required to unlock administrative question pools or curricula controls.
            </p>
          </div>

          <form onSubmit={handlePinSubmit} className="space-y-4 text-left">
            <div className="space-y-1.5">
              <label className="text-xs font-bold uppercase tracking-wider text-slate-400 font-mono">
                Access code PIN (Default: 1172)
              </label>
              <input
                type="password"
                value={pinInput}
                onChange={(e) => {
                  setPinInput(e.target.value);
                  setErrorMessage("");
                }}
                maxLength={8}
                disabled={submittingPin}
                placeholder="••••"
                className="block w-full py-3 px-4 text-center font-mono text-2xl tracking-widest border border-slate-150 dark:border-slate-800 rounded-xl bg-slate-50/50 dark:bg-slate-950/50 focus:outline-hidden text-slate-900 dark:text-white disabled:opacity-50"
              />
            </div>

            {errorMessage && (
              <p className="text-xs font-semibold text-rose-500 flex items-center gap-1.5 justify-center">
                <ShieldAlert className="w-4 h-4" /> {errorMessage}
              </p>
            )}

            <button
              type="submit"
              disabled={submittingPin}
              className="w-full py-3.5 bg-blue-600 text-white font-bold rounded-xl text-sm transition-all shadow-md hover:bg-blue-500 active:scale-[0.98] cursor-pointer disabled:opacity-50 flex items-center justify-center gap-2"
            >
              {submittingPin ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin" />
                  Verifying server keys...
                </>
              ) : (
                "Verify Administrative Gate"
              )}
            </button>
          </form>
        </div>
      </div>
    );
  }

  // Filtered queries list for questions admin manager
  const filteredQuestions = questions.filter((q) => {
    const matchesSubject = qFilterSubject === "all" || q.subjectId === qFilterSubject;
    const matchesSearch = q.question.toLowerCase().includes(qSearchQuery.toLowerCase());
    const matchesYear = qFilterYear === "all" || String(q.year) === qFilterYear;
    return matchesSubject && matchesSearch && matchesYear;
  });

  return (
    <div className="max-w-6xl mx-auto space-y-8 animate-fade-in">
      
      {/* Tab controls */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 pb-4 border-b border-slate-150 dark:border-slate-850">
        <div>
          <h1 className="text-3xl font-black text-slate-950 dark:text-white">Admin Management Desk</h1>
          <p className="text-slate-500 dark:text-slate-400 text-xs mt-1">Configure subjects, manage assessment keys, and import/export raw back-ups.</p>
        </div>

        <div className="flex flex-wrap items-center bg-slate-100/50 dark:bg-slate-900/50 p-1 rounded-xl border border-slate-205 dark:border-slate-800 gap-1 w-full md:w-auto">
          {[
            { id: "stats", label: "Stats overview" },
            { id: "subjects", label: "Subject settings" },
            { id: "exams", label: "Exam names" },
            { id: "questions", label: "Questions inventory" },
            { id: "backups", label: "Operations & uploads" },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => {
                setActiveTab(tab.id as any);
                setImportReport(null);
              }}
              className={`flex-1 md:flex-initial px-4 py-2 text-xs font-bold rounded-lg transition-all cursor-pointer ${
                activeTab === tab.id
                  ? "bg-white dark:bg-slate-800 text-blue-600 dark:text-blue-300 shadow-xs"
                  : "text-slate-500 hover:text-slate-800 dark:hover:text-slate-300"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="flex flex-col items-center justify-center py-20 space-y-4">
          <div className="w-8 h-8 border-3 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
          <p className="text-slate-500 font-mono text-xs">Syncing diagnostic desks...</p>
        </div>
      ) : (
        <>
          {/* STATS TAB */}
          {activeTab === "stats" && stats && (
            <div className="space-y-8">
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                {[
                  { label: "Total subjects", value: stats.totalSubjects },
                  { label: "Drafted questions", value: stats.totalQuestions },
                  { label: "Registered candidates", value: stats.totalStudents },
                  { label: "Attempts evaluated", value: stats.totalTestsTaken },
                ].map((st, i) => (
                  <div key={i} className="p-5 rounded-2xl bg-white dark:bg-slate-900/60 border border-blue-100 dark:border-slate-800/10 shadow-md shadow-blue-50/20">
                    <span className="text-[10px] uppercase font-bold tracking-wider font-mono text-slate-400">{st.label}</span>
                    <p className="text-3xl font-black font-sans mt-1 text-slate-950 dark:text-white">{st.value}</p>
                  </div>
                ))}
              </div>

              {/* Roster database logs view */}
              <div className="p-6 rounded-2xl bg-white dark:bg-slate-900/60 border border-blue-100 dark:border-slate-850 shadow-md shadow-blue-50/20 space-y-4">
                <div className="flex justify-between items-center pb-2 border-b border-slate-150 dark:border-slate-800">
                  <span className="text-sm font-bold font-mono text-slate-500 uppercase tracking-widest leading-none">
                    Recent result journals
                  </span>
                  <button
                    onClick={fetchDashboardData}
                    className="p-1 rounded hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-440 cursor-pointer"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="overflow-x-auto text-sm">
                  <table className="w-full text-left">
                    <thead>
                      <tr className="text-slate-505 dark:text-slate-400 text-xs font-mono uppercase border-b border-slate-100 dark:border-slate-800 pb-2">
                        <th className="pb-3 font-medium">Student Name</th>
                        <th className="pb-3 font-medium">Examized subject</th>
                        <th className="pb-3 font-medium">Correct percent</th>
                        <th className="pb-3 font-medium">Grade outcome</th>
                        <th className="pb-3 font-medium">Date logged</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-150/40 dark:divide-slate-800/50 text-slate-700 dark:text-slate-300">
                      {stats.recentResults.length === 0 ? (
                        <tr>
                          <td colSpan={5} className="py-6 text-center text-slate-400 font-mono text-xs">
                            No test attempts logged yet.
                          </td>
                        </tr>
                      ) : (
                        stats.recentResults.map((rl) => (
                          <tr key={rl.id}>
                            <td className="py-3.5 font-semibold text-slate-900 dark:text-white">{rl.studentName}</td>
                            <td className="py-3.5">{rl.subjectName}</td>
                            <td className="py-3.5 font-mono text-xs text-slate-500 font-bold">
                              {rl.correctAnswers}/{rl.totalQuestions} ({Math.round(rl.percentage)}%)
                            </td>
                            <td className="py-3.5">
                              <span className={`inline-flex px-2 py-0.5 text-xs font-bold rounded-full ${
                                rl.passFailStatus === "Pass"
                                  ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/20 dark:text-emerald-400"
                                  : "bg-rose-50 text-rose-700 dark:bg-rose-950/20 dark:text-rose-450"
                              }`}>
                                {rl.passFailStatus}
                              </span>
                            </td>
                            <td className="py-3.5 font-mono text-xs text-slate-500 dark:text-slate-400">
                              {new Date(rl.testDate).toLocaleDateString()}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* SUBJECTS TAB */}
          {activeTab === "subjects" && (
            <div className="grid md:grid-cols-3 gap-8">
              {/* Creator form */}
              <div className="p-6 rounded-2xl bg-white dark:bg-slate-900/60 border border-blue-100 dark:border-slate-800 shadow-md shadow-blue-50/20 h-fit space-y-4">
                <h2 className="text-lg font-bold text-slate-950 dark:text-white">
                  {editingSubject ? "Modify Subject Profile" : "Create New Subject"}
                </h2>

                <form onSubmit={handleSaveSubject} className="space-y-4 text-sm">
                  <div className="space-y-1.5 animate-delay-1">
                    <label className="text-xs font-bold text-slate-500 dark:text-slate-400">Subject Name</label>
                    <input
                      type="text"
                      value={subjectName}
                      onChange={(e) => setSubjectName(e.target.value)}
                      placeholder="e.g. Science"
                      className="block w-full px-3.5 py-2.5 border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950 text-slate-900 dark:text-white rounded-xl focus:outline-hidden focus:ring-1 focus:ring-blue-500"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-slate-500 dark:text-slate-400">Description text</label>
                    <textarea
                      value={subjectDesc}
                      rows={3}
                      onChange={(e) => setSubjectDesc(e.target.value)}
                      placeholder="Enter details on subject content..."
                      className="block w-full px-3.5 py-2.5 border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950 text-slate-900 dark:text-white rounded-xl focus:outline-hidden focus:ring-1 focus:ring-blue-500"
                    />
                  </div>

                  <div className="flex gap-2.5 pt-2">
                    <button
                      type="submit"
                      className="flex-1 py-2.5 bg-blue-600 text-white font-bold rounded-xl hover:bg-blue-500 shadow-sm cursor-pointer"
                    >
                      {editingSubject ? "Update Subject" : "Register Subject"}
                    </button>
                    {editingSubject && (
                      <button
                        type="button"
                        onClick={() => {
                          setEditingSubject(null);
                          setSubjectName("");
                          setSubjectDesc("");
                        }}
                        className="py-2.5 px-4 border border-slate-200 dark:border-slate-800 rounded-xl text-slate-500 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                      >
                        Cancel
                      </button>
                    )}
                  </div>
                </form>
              </div>

              {/* Subjects roster */}
              <div className="md:col-span-2 space-y-4">
                <h2 className="text-lg font-bold text-slate-950 dark:text-white">Active Subjects listing</h2>
                
                <div className="grid sm:grid-cols-2 gap-4">
                  {subjects.length === 0 ? (
                    <p className="text-slate-400 font-mono text-xs col-span-2 text-center py-6">
                      No subjects configured. Submit subject on the left card to seed.
                    </p>
                  ) : (
                    subjects.map((sub) => {
                      // Count questions mapped
                      const qCount = questions.filter((q) => q.subjectId === sub.id).length;

                      return (
                        <div
                          key={sub.id}
                          className="p-5 rounded-2xl bg-white dark:bg-slate-900/60 border border-blue-100 dark:border-slate-800/10 hover:shadow-md hover:border-blue-300 transition-all flex flex-col justify-between"
                        >
                          <div>
                            <span className="text-[10px] font-mono tracking-wider font-semibold uppercase text-slate-400">
                              SUBJECT ID #{sub.id}
                            </span>
                            <h3 className="font-extrabold text-base text-slate-950 dark:text-white mt-1 leading-snug">
                              {sub.name}
                            </h3>
                            <p className="text-xs text-slate-500 dark:text-slate-400 mt-2 line-clamp-3 leading-relaxed">
                              {sub.description || "No description provided."}
                            </p>
                          </div>

                          <div className="mt-5 pt-4 border-t border-slate-150/50 dark:border-slate-800/50 flex justify-between items-center">
                            <span className="text-xs font-mono font-bold text-blue-500">{qCount} Questions</span>
                            
                            <div className="flex space-x-1">
                              <button
                                onClick={() => {
                                  setEditingSubject(sub);
                                  setSubjectName(sub.name);
                                  setSubjectDesc(sub.description);
                                }}
                                className="p-2 border border-slate-200 dark:border-slate-800 text-slate-520 hover:text-blue-500 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                              >
                                <Edit2 className="w-3.5 h-3.5" />
                              </button>
                              <button
                                onClick={() => handleDeleteSubject(sub.id, sub.name)}
                                className="p-2 border border-rose-200 dark:border-rose-950 text-rose-500 rounded-lg hover:bg-rose-500/5 transition-colors cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            </div>
          )}

          {/* EXAMS TAB */}
          {activeTab === "exams" && (
            <div className="grid md:grid-cols-3 gap-8">
              {/* Creator form */}
              <div className="p-6 rounded-2xl bg-white dark:bg-slate-900/60 border border-blue-100 dark:border-slate-800 shadow-md shadow-blue-50/20 h-fit space-y-4">
                <h2 className="text-lg font-bold text-slate-950 dark:text-white">
                  Create New Exam Category
                </h2>

                <form onSubmit={handleSaveExam} className="space-y-4 text-sm">
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold uppercase tracking-wider text-slate-400 font-mono">
                      Exam Name (e.g., CGL, CHSL, MTS)
                    </label>
                    <input
                      type="text"
                      value={examNameInput}
                      onChange={(e) => setExamNameInput(e.target.value)}
                      placeholder="e.g. CGL"
                      className="block w-full py-2.5 px-3 text-slate-900 dark:text-white border border-slate-200 dark:border-slate-800 rounded-lg bg-slate-50/20 dark:bg-slate-950/20 focus:outline-hidden focus:ring-1 focus:ring-blue-500/50"
                    />
                  </div>

                  <div className="pt-2">
                    <button
                      type="submit"
                      className="w-full py-2.5 bg-blue-600 text-white font-bold rounded-xl text-xs sm:text-sm hover:bg-blue-500 hover:shadow-md active:scale-[0.98] transition-all flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Plus className="w-4 h-4" /> Add Exam Name
                    </button>
                  </div>
                </form>
              </div>

              {/* Roster list */}
              <div className="md:col-span-2 space-y-4">
                <h2 className="text-lg font-bold text-slate-950 dark:text-white">Active Exam Names listing</h2>
                
                <div className="grid sm:grid-cols-2 gap-4">
                  {exams.length === 0 ? (
                    <p className="text-slate-400 font-mono text-xs col-span-2 text-center py-6">
                      No exam names configured. Submit exam on the left to seed.
                    </p>
                  ) : (
                    exams.map((ex) => {
                      // Count questions mapped
                      const qCount = questions.filter((q) => q.exams && q.exams.includes(ex.id)).length;

                      return (
                        <div
                          key={ex.id}
                          className="p-5 rounded-2xl bg-white dark:bg-slate-900/60 border border-blue-100 dark:border-slate-800/10 hover:shadow-md hover:border-blue-300 transition-all flex flex-col justify-between"
                        >
                          <div>
                            <span className="text-[10px] font-mono tracking-wider font-semibold uppercase text-slate-400">
                              EXAM ID #{ex.id}
                            </span>
                            <h3 className="font-extrabold text-base text-slate-950 dark:text-white mt-1 leading-snug">
                              {ex.name}
                            </h3>
                          </div>

                          <div className="mt-5 pt-4 border-t border-slate-150/50 dark:border-slate-800/50 flex justify-between items-center">
                            <span className="text-xs font-mono font-bold text-blue-500">{qCount} Questions</span>
                            
                            <button
                              onClick={() => handleDeleteExam(ex.id, ex.name)}
                              className="p-2 border border-rose-200 dark:border-rose-950 text-rose-500 rounded-lg hover:bg-rose-500/5 transition-colors cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            </div>
          )}

          {/* QUESTIONS TAB */}
          {activeTab === "questions" && (
            <div className="space-y-6">
              
              {/* Creator dashboard section */}
              {isAddingQuestion ? (
                <div className="p-6 rounded-2xl bg-white dark:bg-slate-900/60 border border-blue-100 dark:border-slate-800 shadow-lg shadow-blue-50/40 space-y-6 max-w-3xl mx-auto">
                  <div className="flex justify-between items-center pb-2 border-b border-slate-150 dark:border-slate-800">
                    <h2 className="text-lg font-bold text-slate-950 dark:text-white">
                      {editingQuestion ? `Edit Question ID #${editingQuestion.id}` : "Submit New Quiz Question"}
                    </h2>
                    <button
                      onClick={resetQuestionForm}
                      className="p-1 rounded hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400"
                    >
                      ✕
                    </button>
                  </div>

                  <form onSubmit={handleSaveQuestion} className="space-y-4 text-sm">
                    <div className="grid sm:grid-cols-3 gap-4">
                      {/* Subject mapping */}
                      <div className="space-y-1.5">
                        <label className="text-xs font-bold text-slate-500 dark:text-slate-400">Target Subject</label>
                        <select
                          value={qSubjectId}
                          onChange={(e) => setQSubjectId(e.target.value)}
                          className="block w-full px-3.5 py-2.5 border border-slate-205 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950 text-slate-800 dark:text-slate-300 rounded-xl focus:outline-hidden"
                        >
                          {subjects.map((sub) => (
                            <option key={sub.id} value={sub.id}>
                              {sub.name}
                            </option>
                          ))}
                        </select>
                      </div>

                      {/* Correct answer choices specify */}
                      <div className="space-y-1.5">
                        <label className="text-xs font-bold text-slate-550 dark:text-slate-400">Correct Answer text</label>
                        <select
                          value={qAnswer}
                          onChange={(e) => setQAnswer(e.target.value)}
                          className="block w-full px-3.5 py-2.5 border border-slate-205 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950 text-slate-850 dark:text-slate-300 rounded-xl focus:outline-hidden font-bold"
                        >
                          <option value="">-- Choose correct answer below --</option>
                          {qOptions.map((opt, oIdx) => {
                            const trimmedOpt = opt.trim();
                            if (!trimmedOpt) return null;
                            const alphabet = String.fromCharCode(65 + oIdx);
                            return (
                              <option key={oIdx} value={trimmedOpt}>
                                Option {alphabet}: {trimmedOpt}
                              </option>
                            );
                          })}
                        </select>
                      </div>

                      {/* Question Year optional specifying */}
                      <div className="space-y-1.5">
                        <label className="text-xs font-bold text-slate-550 dark:text-slate-400">Question Year (Optional)</label>
                        <input
                          type="number"
                          value={qYear}
                          onChange={(e) => setQYear(e.target.value)}
                          min="1990"
                          max="2100"
                          placeholder="e.g. 2024"
                          className="block w-full px-3.5 py-2.5 border border-slate-205 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950 text-slate-850 dark:text-slate-350 rounded-xl focus:outline-hidden"
                        />
                      </div>
                    </div>

                    {/* Target Exam names multi-selection */}
                    <div className="p-4 rounded-xl bg-slate-50/20 dark:bg-slate-950/20 border border-slate-150 dark:border-slate-850 space-y-2">
                      <span className="text-xs font-bold text-slate-500 dark:text-slate-400 block pb-1 border-b border-slate-150/40 dark:border-slate-800/40">
                        Tag to Exam Names (Multiple select selection)
                      </span>
                      {exams.length === 0 ? (
                        <p className="text-xs text-slate-400 italic">No exams configured. Please add some under the "Exam names" tab.</p>
                      ) : (
                        <div className="flex flex-wrap gap-x-5 gap-y-2 pt-1">
                          {exams.map((ex) => {
                            const isChecked = qExams.includes(ex.id);
                            return (
                              <label key={ex.id} className="inline-flex items-center gap-1.5 text-xs text-slate-700 dark:text-slate-300 font-medium cursor-pointer select-none">
                                <input
                                  type="checkbox"
                                  checked={isChecked}
                                  onChange={(e) => {
                                    if (e.target.checked) {
                                      setQExams([...qExams, ex.id]);
                                    } else {
                                      setQExams(qExams.filter((id) => id !== ex.id));
                                    }
                                  }}
                                  className="rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                                />
                                {ex.name}
                              </label>
                            );
                          })}
                        </div>
                      )}
                    </div>

                    {/* Question text */}
                    <div className="space-y-1.5">
                      <label className="text-xs font-bold text-slate-500 dark:text-slate-400">Question Statement text</label>
                      <textarea
                        value={qQuestionText}
                        rows={2}
                        onChange={(e) => setQQuestionText(e.target.value)}
                        placeholder="e.g. What is the value of Pi (π) rounded to 2 decimals?"
                        className="block w-full px-3.5 py-2.5 border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950 text-slate-900 dark:text-white rounded-xl focus:outline-hidden"
                      />
                    </div>

                    {/* Image Attachment (Diagram/Illustration) option */}
                    <div className="p-4 rounded-xl bg-slate-50/20 dark:bg-slate-950/20 border border-slate-150 dark:border-slate-850 space-y-3.5">
                      <span className="text-xs font-bold text-slate-500 dark:text-slate-400 block pb-1 border-b border-slate-150/40 dark:border-slate-800/40">
                        Question Diagram/Image Option (Optional)
                      </span>
                      <div className="grid md:grid-cols-2 gap-4">
                        {/* URL input and upload buttons */}
                        <div className="space-y-3">
                          <div className="space-y-1">
                            <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                              Paste Diagram/Image URL link
                            </label>
                            <input
                              type="text"
                              value={qImageUrl}
                              onChange={(e) => setQImageUrl(e.target.value)}
                              placeholder="https://example.com/diagram.png"
                              className="block w-full px-3 py-2 border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 text-slate-900 dark:text-white rounded-lg text-xs focus:outline-hidden font-medium"
                            />
                          </div>

                          <div className="space-y-1">
                            <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                              Or Upload Diagram Image file
                            </label>
                            <div className="relative group cursor-pointer">
                              <input
                                type="file"
                                accept="image/*"
                                onChange={(e) => {
                                  const file = e.target.files?.[0];
                                  if (file) {
                                    if (file.size > 2 * 1024 * 1024) {
                                      showAlert("Image size is larger than 2MB. Please upload a compressed or smaller image.", "File Too Large");
                                      return;
                                    }
                                    const reader = new FileReader();
                                    reader.onload = (uploadEvent) => {
                                      if (uploadEvent.target?.result) {
                                        setQImageUrl(uploadEvent.target.result as string);
                                      }
                                    };
                                    reader.readAsDataURL(file);
                                  }
                                }}
                                className="absolute inset-0 opacity-0 w-full h-full cursor-pointer z-10"
                              />
                              <div className="p-3 text-center border-2 border-dashed border-slate-200 dark:border-slate-800 rounded-lg group-hover:border-blue-500 transition-colors flex items-center justify-center gap-2">
                                <UploadCloud className="w-4 h-4 text-slate-400 group-hover:text-blue-500" />
                                <span className="text-xs text-slate-600 dark:text-slate-400 font-semibold group-hover:text-blue-500">
                                  Choose file...
                                </span>
                              </div>
                            </div>
                          </div>
                        </div>

                        {/* Visual Image Preview */}
                        <div className="flex flex-col items-center justify-center border border-slate-150 dark:border-slate-800 rounded-xl bg-slate-50/50 dark:bg-slate-950/40 p-2.5 relative min-h-[110px]">
                          {qImageUrl ? (
                            <>
                              <img
                                src={qImageUrl}
                                alt="Question diagram preview"
                                className="max-h-24 max-w-full rounded-lg object-contain shadow-xs border border-slate-100 dark:border-slate-800"
                                referrerPolicy="no-referrer"
                                onError={() => {
                                  // Handled gracefully if invalid URL
                                }}
                              />
                              <button
                                type="button"
                                onClick={() => setQImageUrl("")}
                                className="absolute top-1.5 right-1.5 p-1 bg-rose-500 hover:bg-rose-650 text-white rounded-full transition-colors cursor-pointer shadow-sm"
                                title="Remove Image"
                              >
                                <X className="w-3 h-3" />
                              </button>
                            </>
                          ) : (
                            <div className="text-center p-4">
                              <Image className="w-6 h-6 text-slate-300 dark:text-slate-700 mx-auto mb-1" />
                              <span className="text-[10px] font-bold font-mono text-slate-400 uppercase tracking-widest block font-sans">No diagram attached</span>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Multi choices options */}
                    <div className="space-y-3">
                      <label className="text-xs font-bold text-slate-500 dark:text-slate-400 block">Choices Options (enter values and choose CORRECT above)</label>
                      <div className="grid sm:grid-cols-2 gap-3.5">
                        {qOptions.map((opt, idx) => {
                          const alphabet = String.fromCharCode(65 + idx);
                          const isCorrect = qAnswer !== "" && qAnswer === opt;

                          return (
                            <div key={idx} className="space-y-1">
                              <span className="text-[10px] font-mono tracking-widest text-slate-400 uppercase font-semibold">
                                Option {alphabet} {isCorrect && "• CORRECT CHOICE"}
                              </span>
                              <input
                                type="text"
                                value={opt}
                                onChange={(e) => {
                                  const updated = [...qOptions];
                                  const oldValue = updated[idx];
                                  const newValue = e.target.value;
                                  updated[idx] = newValue;
                                  setQOptions(updated);
                                  if (qAnswer !== "" && qAnswer === oldValue) {
                                    setQAnswer(newValue);
                                  }
                                }}
                                placeholder={`Enter Option ${alphabet} text value`}
                                className={`block w-full px-3.5 py-2.5 border rounded-xl bg-slate-50/50 dark:bg-slate-950 focus:outline-hidden font-medium text-sm ${
                                  isCorrect
                                    ? "border-emerald-500 text-emerald-900 dark:text-emerald-300 ring-1 ring-emerald-500/20"
                                    : "border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white"
                                }`}
                              />
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    <div className="flex gap-3 pt-4 border-t border-slate-150 dark:border-slate-850">
                      <button
                        type="submit"
                        className="px-6 py-2.5 bg-blue-600 text-white font-bold rounded-xl hover:bg-blue-500 shadow-sm cursor-pointer"
                      >
                        {editingQuestion ? "Update Question Details" : "Publish Question to Pool"}
                      </button>
                      <button
                        type="button"
                        onClick={resetQuestionForm}
                        className="px-5 py-2.5 border border-slate-200 dark:border-slate-800 text-slate-500 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-xl transition-colors cursor-pointer"
                      >
                        Discard Changes
                      </button>
                    </div>
                  </form>
                </div>
              ) : (
                <div className="flex justify-end">
                  <button
                    onClick={() => {
                      resetQuestionForm();
                      setIsAddingQuestion(true);
                    }}
                    className="flex items-center justify-center gap-1.5 px-4 py-2.5 bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs rounded-xl shadow-xs cursor-pointer"
                  >
                    <Plus className="w-4 h-4" /> Add New Question
                  </button>
                </div>
              )}

              {/* Questions database browser */}
              <div className="space-y-4">
                {/* Searching / filtration bar */}
                <div className="flex flex-col sm:flex-row gap-4 bg-white/60 dark:bg-slate-900/60 p-4 border border-slate-200/50 dark:border-slate-800/50 rounded-2xl">
                  {/* Search bar */}
                  <div className="relative flex-1 rounded-xl shadow-xs">
                    <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-350">
                      <Search className="w-4 h-4 text-slate-400" />
                    </div>
                    <input
                      type="text"
                      value={qSearchQuery}
                      onChange={(e) => setQSearchQuery(e.target.value)}
                      placeholder="Search question statement text..."
                      className="block w-full pl-10 pr-4 py-2 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white bg-slate-50/50 dark:bg-slate-950 text-sm font-semibold rounded-xl focus:outline-hidden focus:ring-1 focus:ring-blue-500"
                    />
                  </div>

                  {/* Filter selectors */}
                  <div className="flex items-center gap-2">
                    <Filter className="w-4 h-4 text-slate-400" />
                    <select
                      value={qFilterSubject}
                      onChange={(e) => setQFilterSubject(e.target.value)}
                      className="block w-full sm:w-48 px-3.5 py-1.5 border border-slate-200 dark:border-slate-800 text-slate-755 dark:text-slate-300 bg-slate-50/50 dark:bg-slate-950 text-sm font-semibold rounded-xl focus:outline-hidden"
                    >
                      <option value="all">All Subjects</option>
                      {subjects.map((sub) => (
                        <option key={sub.id} value={sub.id}>
                          {sub.name}
                        </option>
                      ))}
                    </select>

                    <select
                      value={qFilterYear}
                      onChange={(e) => setQFilterYear(e.target.value)}
                      className="block w-full sm:w-36 px-3.5 py-1.5 border border-slate-200 dark:border-slate-800 text-slate-755 dark:text-slate-300 bg-slate-50/50 dark:bg-slate-950 text-sm font-semibold rounded-xl focus:outline-hidden"
                    >
                      <option value="all">All Years</option>
                      {(Array.from(new Set(questions.map((q) => q.year).filter((y) => typeof y === "number"))) as number[]).sort((a, b) => b - a).map((yr) => (
                        <option key={yr} value={String(yr)}>
                          Year {yr}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Table list rows */}
                <div className="space-y-4">
                  {filteredQuestions.length === 0 ? (
                    <div className="py-12 bg-slate-50 dark:bg-slate-900/10 border border-slate-150 dark:border-slate-850 rounded-2xl text-center">
                      <p className="text-slate-430 font-mono text-xs uppercase">No matching questions pooled.</p>
                    </div>
                  ) : (
                    filteredQuestions.map((q) => {
                      const correlatedSubject = subjects.find((s) => s.id === q.subjectId);

                      return (
                        <div
                          key={q.id}
                          className="p-5 md:p-6 rounded-2xl bg-white/60 dark:bg-slate-900/60 border border-slate-200/50 dark:border-slate-800/15 flex flex-col md:flex-row justify-between items-start md:items-center gap-6 hover:shadow-xs transition-shadow"
                        >
                          <div className="space-y-3 flex-1">
                            <div className="flex flex-wrap items-center gap-2.5">
                              <span className="text-[10px] uppercase tracking-wider font-mono font-bold text-slate-400">
                                QUESTION #{q.id}
                              </span>
                              <span className="w-1 h-1 rounded-full bg-slate-300" />
                              <span className="inline-flex px-2 py-0.5 rounded-full text-[10px] font-bold font-mono tracking-wide bg-blue-50 text-blue-650 dark:bg-blue-900/20 dark:text-blue-300 uppercase ring-1 ring-blue-105">
                                {correlatedSubject ? correlatedSubject.name : "Unassigned"}
                              </span>
                              {q.year && (
                                <span className="inline-flex px-2 py-0.5 rounded-full text-[10px] font-bold font-mono tracking-wide bg-emerald-50 text-emerald-700 dark:bg-emerald-950/20 dark:text-emerald-400 uppercase ring-1 ring-emerald-100/50">
                                  Year {q.year}
                                </span>
                              )}
                              {q.exams && q.exams.map((exId) => {
                                const matchedExam = exams.find((e) => e.id === exId);
                                if (!matchedExam) return null;
                                return (
                                  <span key={exId} className="inline-flex px-2 py-0.5 rounded-full text-[10px] font-bold font-mono tracking-wide bg-amber-50 text-amber-700 dark:bg-amber-950/20 dark:text-amber-450 uppercase ring-1 ring-amber-100/50">
                                    {matchedExam.name}
                                  </span>
                                );
                              })}
                            </div>

                            <p className="font-bold text-base text-slate-950 dark:text-white leading-snug">
                              {q.question}
                            </p>

                            {q.imageUrl && (
                              <div className="my-3 max-w-md max-h-56 overflow-hidden rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/30 dark:bg-slate-950/20 p-2">
                                <img
                                  src={q.imageUrl}
                                  alt={`Diagram for Question #${q.id}`}
                                  className="max-h-48 max-w-full rounded-lg object-contain"
                                  referrerPolicy="no-referrer"
                                />
                              </div>
                            )}

                            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                              {q.options.map((opt, oIdx) => {
                                const alphabet = String.fromCharCode(65 + oIdx);
                                const isAnswer = q.answer === opt;

                                return (
                                  <div
                                    key={oIdx}
                                    className={`px-2.5 py-1.5 border rounded-lg max-w-full truncate ${
                                      isAnswer
                                        ? "bg-emerald-500/10 border-emerald-500 text-emerald-900 dark:text-emerald-300 font-bold"
                                        : "border-slate-150 text-slate-500 dark:border-slate-800 dark:text-slate-400"
                                    }`}
                                  >
                                    <span className="font-mono font-black pr-1">{alphabet}:</span> {opt}
                                  </div>
                                );
                              })}
                            </div>
                          </div>

                          <div className="flex md:flex-col gap-2 w-full md:w-auto shrink-0 justify-end pt-4 md:pt-0 border-t md:border-t-0 border-slate-100 dark:border-slate-800">
                            <button
                              onClick={() => handleEditQuestionClick(q)}
                              className="flex-1 md:flex-initial px-3.5 py-2 text-xs font-semibold rounded-lg border border-slate-200 dark:border-slate-805 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-center gap-1 cursor-pointer"
                            >
                              <Edit2 className="w-3.5 h-3.5" /> Edit Question
                            </button>
                            <button
                              onClick={() => handleDeleteQuestion(q.id)}
                              className="flex-1 md:flex-initial px-3.5 py-2 text-xs font-semibold rounded-lg border border-rose-200 dark:border-rose-900 text-rose-500 hover:bg-rose-500/5 flex items-center justify-center gap-1 cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" /> Delete
                            </button>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            </div>
          )}

          {/* BACKUPS TAB */}
          {activeTab === "backups" && (
            <div className="grid md:grid-cols-2 gap-8">
              
              {/* Export backup instructions block */}
              <div className="p-6 rounded-2xl bg-white/60 dark:bg-slate-900/60 border border-slate-200/50 dark:border-slate-800/10 shadow-xs flex flex-col justify-between space-y-6">
                <div className="space-y-3">
                  <div className="p-3 w-fit rounded-xl bg-indigo-50 dark:bg-indigo-950 text-indigo-600 dark:text-indigo-400 border border-indigo-110">
                    <FileDown className="w-6 h-6" />
                  </div>
                  <h3 className="text-lg font-bold text-slate-950 dark:text-white">Export Question database</h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                    Protect details or capture current state easily. Clicking download exports the current live `/data/questions.json` backup directly from our node storage tables in standard JSON format.
                  </p>
                </div>

                <button
                  onClick={handleExportBackup}
                  className="w-full py-3.5 bg-indigo-600 hover:bg-indigo-500 text-white font-bold rounded-xl text-xs transition-colors flex items-center justify-center gap-2 cursor-pointer shadow-sm"
                >
                  <FileDown className="w-4 h-4" /> Backup Download Questions File
                </button>
              </div>

              {/* Bulk upload data validation console */}
              <div className="p-6 rounded-2xl bg-white/60 dark:bg-slate-900/60 border border-slate-200/50 dark:border-slate-800 shadow-xs space-y-4">
                <div className="space-y-1">
                  <h3 className="text-lg font-bold text-slate-950 dark:text-white flex items-center gap-2">
                    <UploadCloud className="w-5 h-5 text-blue-500" /> JSON Bulk Importer
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Seed questions into active databases via text JSON strings or selecting local `.json` documents.
                  </p>
                </div>

                {importReport && (
                  <div className={`p-4 rounded-xl text-xs border ${
                    importReport.type === "success"
                      ? "bg-emerald-500/5 border-emerald-500/30 text-emerald-800 dark:text-emerald-400"
                      : "bg-rose-500/5 border-rose-510/20 text-rose-800 dark:text-rose-400"
                  } animate-scale-up space-y-1.5`}>
                    <p className="font-bold flex items-center gap-1.5">
                      {importReport.type === "success" ? <CheckCircle className="w-4 h-4 text-emerald-500" /> : <AlertTriangle className="w-4 h-4 text-rose-500" />}
                      {importReport.type === "success" ? "Bulk Import Completed" : "Verification Rejected"}
                    </p>
                    <p className="leading-relaxed text-[11px]">{importReport.message}</p>
                  </div>
                )}

                <div className="space-y-2 text-xs font-semibold">
                  <div className="flex gap-2">
                    <button
                      onClick={() => fileInputRef.current?.click()}
                      className="px-3 py-1.5 border border-slate-200 dark:border-slate-800 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-350 cursor-pointer"
                    >
                      Choose JSON File
                    </button>
                    <input
                      type="file"
                      ref={fileInputRef}
                      onChange={handleFileChange}
                      accept=".json"
                      className="hidden"
                    />
                    {bulkJsonText && (
                      <button
                        onClick={() => setBulkJsonText("")}
                        className="px-2 py-1.5 text-rose-500 font-bold hover:underline cursor-pointer"
                      >
                        Clear Upload
                      </button>
                    )}
                  </div>

                  <textarea
                    value={bulkJsonText}
                    rows={4}
                    onChange={(e) => setBulkJsonText(e.target.value)}
                    placeholder='Paste raw questions array:&#10;[&#10;  {&#10;    "subjectId": "maths",&#10;    "question": "What is 2+2?",&#10;    "options": ["3", "4", "5"],&#10;    "answer": "4"&#10;  }&#10;]'
                    className="block w-full font-mono text-[10px] px-3.5 py-2.5 border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950 text-slate-800 dark:text-slate-300 rounded-xl focus:outline-hidden"
                  />
                </div>

                <button
                  onClick={handleBulkSubmit}
                  className="w-full py-3.5 bg-blue-600 hover:bg-blue-500 text-white font-bold rounded-xl text-xs flex items-center justify-center gap-1.5 cursor-pointer shadow-sm"
                >
                  <UploadCloud className="w-4 h-4" /> Validate & Import JSON
                </button>
              </div>
            </div>
          )}
        </>
      )}

      {/* Custom Alert Modal */}
      {customAlert && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-fade-in">
          <div className="w-full max-w-sm bg-white dark:bg-slate-900 rounded-2xl border border-slate-100 dark:border-slate-800 p-6 shadow-xl space-y-4">
            <div className="flex items-start gap-3">
              <div className="p-2 bg-blue-50 dark:bg-blue-950 text-blue-600 dark:text-blue-400 rounded-lg">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div className="space-y-1">
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  {customAlert.title || "Message Alert"}
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                  {customAlert.message}
                </p>
              </div>
            </div>
            <div className="flex justify-end pt-2">
              <button
                onClick={() => setCustomAlert(null)}
                className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold rounded-xl transition-all cursor-pointer shadow-sm"
              >
                Accept
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Custom Confirm Modal */}
      {customConfirm && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-fade-in">
          <div className="w-full max-w-sm bg-white dark:bg-slate-900 rounded-2xl border border-slate-100 dark:border-slate-800 p-6 shadow-xl space-y-4">
            <div className="flex items-start gap-3">
              <div className="p-2 bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-450 rounded-lg">
                <ShieldAlert className="w-5 h-5" />
              </div>
              <div className="space-y-1">
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  {customConfirm.title || "Confirm Action"}
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed whitespace-pre-wrap">
                  {customConfirm.message}
                </p>
              </div>
            </div>
            <div className="flex justify-end gap-2.5 pt-2">
              <button
                onClick={() => setCustomConfirm(null)}
                className="px-3.5 py-2 border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-500 dark:text-slate-400 text-xs font-bold rounded-xl transition-all cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={() => {
                  const onConfirm = customConfirm.onConfirm;
                  setCustomConfirm(null);
                  onConfirm();
                }}
                className="px-4 py-2 bg-rose-650 hover:bg-rose-600 text-white text-xs font-bold rounded-xl transition-all cursor-pointer shadow-sm"
              >
                Confirm
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
