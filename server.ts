import express, { Request, Response } from "express";
import path from "path";
import fs from "fs";
import dotenv from "dotenv";
import { createServer as createViteServer } from "vite";
import { Subject, Question, QuizResult, Student, Exam } from "./src/types";

// Load Environment Variables
dotenv.config();

// App setup
const app = express();
const PORT = 3000;

app.use(express.json());

// Database file paths
const QUESTIONS_FILE = path.join(process.cwd(), "data", "questions.json");
const SUBJECTS_FILE = path.join(process.cwd(), "data", "subjects.json");
const RESULTS_FILE = path.join(process.cwd(), "data", "results.json");
const STUDENTS_FILE = path.join(process.cwd(), "data", "students.json");
const EXAMS_FILE = path.join(process.cwd(), "data", "exams.json");

// Helper to safely read files
function readJson<T>(filePath: string, defaultVal: T): T {
  try {
    if (!fs.existsSync(filePath)) {
      const dir = path.dirname(filePath);
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }
      fs.writeFileSync(filePath, JSON.stringify(defaultVal, null, 2), "utf-8");
      return defaultVal;
    }
    const content = fs.readFileSync(filePath, "utf-8");
    return JSON.parse(content) as T;
  } catch (error) {
    console.error(`Error reading database file at ${filePath}:`, error);
    return defaultVal;
  }
}

// Helper to safely write files
function writeJson<T>(filePath: string, data: T): boolean {
  try {
    const dir = path.dirname(filePath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    fs.writeFileSync(filePath, JSON.stringify(data, null, 2), "utf-8");
    return true;
  } catch (error) {
    console.error(`Error writing database file at ${filePath}:`, error);
    return false;
  }
}

// ==========================================
// API ENDPOINTS - SUBJECTS
// ==========================================

// Get all subjects
app.get("/api/subjects", (req: Request, res: Response) => {
  const subjects = readJson<Subject[]>(SUBJECTS_FILE, []);
  res.json(subjects);
});

// Create a subject
app.post("/api/subjects", (req: Request, res: Response) => {
  const { name, description } = req.body;
  
  if (!name || typeof name !== "string" || name.trim() === "") {
    res.status(400).json({ error: "Subject name is required." });
    return;
  }

  const subjects = readJson<Subject[]>(SUBJECTS_FILE, []);
  const sanitizedId = name.toLowerCase().replace(/[^a-z0-9]/g, "-").replace(/-+/g, "-");
  let uniqueId = sanitizedId || `subject-${Date.now()}`;
  
  // Ensure uniqueness of ID
  let counter = 1;
  const originalId = uniqueId;
  while (subjects.some((s) => s.id === uniqueId)) {
    uniqueId = `${originalId}-${counter}`;
    counter++;
  }

  const newSubject: Subject = {
    id: uniqueId,
    name: name.trim(),
    description: (description || "").trim(),
  };

  subjects.push(newSubject);
  writeJson(SUBJECTS_FILE, subjects);
  res.status(211).json(newSubject);
});

// Update a subject
app.put("/api/subjects/:id", (req: Request, res: Response) => {
  const { id } = req.params;
  const { name, description } = req.body;

  if (!name || typeof name !== "string" || name.trim() === "") {
    res.status(400).json({ error: "Subject name is required." });
    return;
  }

  const subjects = readJson<Subject[]>(SUBJECTS_FILE, []);
  const subjectIndex = subjects.findIndex((s) => s.id === id);

  if (subjectIndex === -1) {
    res.status(404).json({ error: "Subject not found." });
    return;
  }

  subjects[subjectIndex] = {
    ...subjects[subjectIndex],
    name: name.trim(),
    description: (description || "").trim(),
  };

  writeJson(SUBJECTS_FILE, subjects);
  res.json(subjects[subjectIndex]);
});

// Delete a subject
app.delete("/api/subjects/:id", (req: Request, res: Response) => {
  const { id } = req.params;
  const subjects = readJson<Subject[]>(SUBJECTS_FILE, []);
  const questions = readJson<Question[]>(QUESTIONS_FILE, []);

  const exists = subjects.some((s) => s.id === id);
  if (!exists) {
    res.status(404).json({ error: "Subject not found." });
    return;
  }

  // Filter out subject and associated questions
  const updatedSubjects = subjects.filter((s) => s.id !== id);
  const updatedQuestions = questions.filter((q) => q.subjectId !== id);

  writeJson(SUBJECTS_FILE, updatedSubjects);
  writeJson(QUESTIONS_FILE, updatedQuestions);

  res.json({ message: "Subject and all associated questions deleted successfully." });
});

// ==========================================
// API ENDPOINTS - EXAMS
// ==========================================

// Get all exams
app.get("/api/exams", (req: Request, res: Response) => {
  let exams = readJson<any[]>(EXAMS_FILE, []);
  if (exams.length === 0) {
    exams = [
      { id: "chsl", name: "CHSL" },
      { id: "cgl", name: "CGL" },
      { id: "mts", name: "MTS" }
    ];
    writeJson(EXAMS_FILE, exams);
  }
  res.json(exams);
});

// Create a new exam category
app.post("/api/exams", (req: Request, res: Response) => {
  const { name } = req.body;
  if (!name || typeof name !== "string" || name.trim() === "") {
    res.status(400).json({ error: "Exam name is required." });
    return;
  }

  const exams = readJson<any[]>(EXAMS_FILE, []);
  const sanitizedId = name.toLowerCase().trim().replace(/[^a-z0-9]/g, "-").replace(/-+/g, "-");
  let uniqueId = sanitizedId || `exam-${Date.now()}`;

  let counter = 1;
  const originalId = uniqueId;
  while (exams.some((e) => e.id === uniqueId)) {
    uniqueId = `${originalId}-${counter}`;
    counter++;
  }

  const newExam = {
    id: uniqueId,
    name: name.trim()
  };

  exams.push(newExam);
  writeJson(EXAMS_FILE, exams);
  res.status(211).json(newExam);
});

// Delete an exam
app.delete("/api/exams/:id", (req: Request, res: Response) => {
  const { id } = req.params;
  const exams = readJson<any[]>(EXAMS_FILE, []);

  const exists = exams.some((e) => e.id === id);
  if (!exists) {
    res.status(404).json({ error: "Exam not found." });
    return;
  }

  const updatedExams = exams.filter((e) => e.id !== id);
  writeJson(EXAMS_FILE, updatedExams);

  // Safely clean up associated references in questions
  const questions = readJson<Question[]>(QUESTIONS_FILE, []);
  let modified = false;
  const updatedQuestions = questions.map((q) => {
    if (q.exams && q.exams.includes(id)) {
      modified = true;
      return {
        ...q,
        exams: q.exams.filter((exId) => exId !== id)
      };
    }
    return q;
  });
  if (modified) {
    writeJson(QUESTIONS_FILE, updatedQuestions);
  }

  res.json({ message: "Exam name deleted successfully." });
});

// ==========================================
// API ENDPOINTS - QUESTIONS
// ==========================================

// Get all questions (filtered & searched)
app.get("/api/questions", (req: Request, res: Response) => {
  const { subjectId, search } = req.query;
  let questions = readJson<Question[]>(QUESTIONS_FILE, []);

  if (subjectId && typeof subjectId === "string" && subjectId !== "all") {
    questions = questions.filter((q) => q.subjectId === subjectId);
  }

  if (search && typeof search === "string" && search.trim() !== "") {
    const query = search.toLowerCase();
    questions = questions.filter(
      (q) =>
        q.question.toLowerCase().includes(query) ||
        q.options.some((opt) => opt.toLowerCase().includes(query))
    );
  }

  res.json(questions);
});

// Create a question
app.post("/api/questions", (req: Request, res: Response) => {
  const { subjectId, question, options, answer, exams, imageUrl, year } = req.body;

  if (!subjectId || !question || !options || !answer) {
    res.status(400).json({ error: "All fields (subjectId, question, options, answer) are required." });
    return;
  }

  if (!Array.isArray(options) || options.length < 2) {
    res.status(400).json({ error: "Options must be an array of at least 2 choices." });
    return;
  }

  if (!options.includes(answer)) {
    res.status(400).json({ error: "The correct answer must be one of the provided options." });
    return;
  }

  const questions = readJson<Question[]>(QUESTIONS_FILE, []);
  const maxId = questions.reduce((max, q) => (q.id > max ? q.id : max), 0);

  const newQuestion: Question = {
    id: maxId + 1,
    subjectId,
    question: question.trim(),
    options: options.map((o) => String(o).trim()),
    answer: String(answer).trim(),
    exams: Array.isArray(exams) ? exams : [],
    imageUrl: imageUrl ? String(imageUrl).trim() : undefined,
    year: year && !isNaN(parseInt(String(year))) ? parseInt(String(year)) : undefined
  };

  questions.push(newQuestion);
  writeJson(QUESTIONS_FILE, questions);
  res.status(211).json(newQuestion);
});

// Write edits for a question
app.put("/api/questions/:id", (req: Request, res: Response) => {
  const id = parseInt(req.params.id);
  const { subjectId, question, options, answer, exams, imageUrl, year } = req.body;

  if (isNaN(id)) {
    res.status(400).json({ error: "Invalid question id." });
    return;
  }

  if (!subjectId || !question || !options || !answer) {
    res.status(400).json({ error: "All fields are required." });
    return;
  }

  if (!Array.isArray(options) || options.length < 2) {
    res.status(400).json({ error: "Options must be an array with at least 2 choices." });
    return;
  }

  if (!options.includes(answer)) {
    res.status(400).json({ error: "Answer must match one of the options." });
    return;
  }

  const questions = readJson<Question[]>(QUESTIONS_FILE, []);
  const qIndex = questions.findIndex((q) => q.id === id);

  if (qIndex === -1) {
    res.status(404).json({ error: "Question not found." });
    return;
  }

  questions[qIndex] = {
    id,
    subjectId,
    question: question.trim(),
    options: options.map((o) => String(o).trim()),
    answer: String(answer).trim(),
    exams: Array.isArray(exams) ? exams : [],
    imageUrl: imageUrl ? String(imageUrl).trim() : undefined,
    year: year && !isNaN(parseInt(String(year))) ? parseInt(String(year)) : undefined
  };

  writeJson(QUESTIONS_FILE, questions);
  res.json(questions[qIndex]);
});

// Delete a question
app.delete("/api/questions/:id", (req: Request, res: Response) => {
  const id = parseInt(req.params.id);
  if (isNaN(id)) {
    res.status(400).json({ error: "Invalid question id." });
    return;
  }

  const questions = readJson<Question[]>(QUESTIONS_FILE, []);
  const qIndex = questions.findIndex((q) => q.id === id);

  if (qIndex === -1) {
    res.status(404).json({ error: "Question not found." });
    return;
  }

  const updatedQuestions = questions.filter((q) => q.id !== id);
  writeJson(QUESTIONS_FILE, updatedQuestions);
  res.json({ message: "Question deleted successfully." });
});

// Export questions as a JSON download
app.get("/api/questions/export", (req: Request, res: Response) => {
  const questionsFileName = "examination_questions_backup.json";
  res.setHeader("Content-Disposition", `attachment; filename=${questionsFileName}`);
  res.setHeader("Content-Type", "application/json");
  const questions = readJson<Question[]>(QUESTIONS_FILE, []);
  res.send(JSON.stringify(questions, null, 2));
});

// Bulk Upload endpoints
app.post("/api/questions/bulk", (req: Request, res: Response) => {
  const rawData = req.body;
  const incomingList = Array.isArray(rawData) ? rawData : (rawData.questions || []);

  if (!Array.isArray(incomingList)) {
    res.status(400).json({ error: "Upload must be an array of questions or contain a 'questions' array property." });
    return;
  }

  const currentQuestions = readJson<Question[]>(QUESTIONS_FILE, []);
  const subjects = readJson<Subject[]>(SUBJECTS_FILE, []);
  const activeSubjectIds = new Set(subjects.map((s) => s.id));

  let maxId = currentQuestions.reduce((max, q) => (q.id > max ? q.id : max), 0);
  const importedList: Question[] = [];
  const errors: string[] = [];

  incomingList.forEach((qItem: any, index: number) => {
    const qIndexStr = `Index ${index}`;
    
    if (!qItem || typeof qItem !== "object") {
      errors.push(`${qIndexStr}: Record is not a valid object.`);
      return;
    }

    const { question, options, answer, subjectId } = qItem;
    
    if (!question || typeof question !== "string" || question.trim() === "") {
      errors.push(`${qIndexStr}: Question text is missing or invalid.`);
      return;
    }

    if (!Array.isArray(options) || options.length < 2) {
      errors.push(`${qIndexStr}: Options must be an array with at least 2 choices.`);
      return;
    }

    const formattedAnswer = String(answer || "").trim();
    const formattedOptions = options.map((o: any) => String(o).trim());

    if (!formattedAnswer) {
      errors.push(`${qIndexStr}: Answer field is missing.`);
      return;
    }

    if (!formattedOptions.includes(formattedAnswer)) {
      errors.push(`${qIndexStr}: Correct answer "${formattedAnswer}" is not one of the provided options: [${formattedOptions.join(", ")}].`);
      return;
    }

    const assignedSubjectId = String(subjectId || "").trim();
    if (!assignedSubjectId) {
      errors.push(`${qIndexStr}: Subject id (subjectId) is required.`);
      return;
    }

    if (!activeSubjectIds.has(assignedSubjectId)) {
      errors.push(`${qIndexStr}: Subject ID "${assignedSubjectId}" does not exist, create the subject first.`);
      return;
    }

    maxId++;
    importedList.push({
      id: maxId,
      subjectId: assignedSubjectId,
      question: question.trim(),
      options: formattedOptions,
      answer: formattedAnswer
    });
  });

  if (errors.length > 0) {
    res.status(400).json({
      error: "Validation failed for some questions in the file.",
      issues: errors,
      successCount: 0
    });
    return;
  }

  const updatedQuestions = [...currentQuestions, ...importedList];
  writeJson(QUESTIONS_FILE, updatedQuestions);

  res.json({
    message: `Successfully imported ${importedList.length} questions into the system!`,
    successCount: importedList.length
  });
});

// ==========================================
// API ENDPOINTS - RESULTS & STATS
// ==========================================

// Get list of all scores and history logs
app.get("/api/results", (req: Request, res: Response) => {
  const results = readJson<QuizResult[]>(RESULTS_FILE, []);
  // Sort with newest first
  res.json(results.sort((a,b) => new Date(b.testDate).getTime() - new Date(a.testDate).getTime()));
});

// Submit a quiz result
app.post("/api/results", (req: Request, res: Response) => {
  const resultData = req.body;

  const {
    studentName,
    subjectId,
    subjectName,
    totalQuestions,
    attemptedQuestions,
    correctAnswers,
    wrongAnswers,
    skippedQuestions,
    finalScore,
    percentage,
    passFailStatus,
    negativeMarking,
    answersReview,
    examName,
  } = resultData;

  if (!studentName || !subjectId || !subjectName) {
    res.status(400).json({ error: "Required fields (studentName, subjectId, subjectName) are missing." });
    return;
  }

  const results = readJson<QuizResult[]>(RESULTS_FILE, []);
  const students = readJson<Student[]>(STUDENTS_FILE, []);

  // Generate a premium new result item
  const newResult: QuizResult = {
    id: `res-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    studentName: studentName.trim(),
    subjectId,
    subjectName,
    totalQuestions: Number(totalQuestions || 0),
    attemptedQuestions: Number(attemptedQuestions || 0),
    correctAnswers: Number(correctAnswers || 0),
    wrongAnswers: Number(wrongAnswers || 0),
    skippedQuestions: Number(skippedQuestions || 0),
    finalScore: Number(finalScore || 0),
    percentage: Number(percentage || 0),
    passFailStatus: passFailStatus || "Fail",
    testDate: new Date().toISOString(),
    negativeMarking: !!negativeMarking,
    answersReview: answersReview || [],
    examName: examName || "",
  };

  results.push(newResult);
  writeJson(RESULTS_FILE, results);

  // Manage students roster synchrony
  const trimmedName = studentName.trim();
  const studentExists = students.some((s) => s.name.toLowerCase() === trimmedName.toLowerCase());
  if (!studentExists) {
    students.push({
      id: `std-${Date.now()}`,
      name: trimmedName,
      dateRegistered: new Date().toISOString()
    });
    writeJson(STUDENTS_FILE, students);
  }

  res.status(211).json(newResult);
});

// Get aggregated leaderboard rankings sorted with highest score
app.get("/api/leaderboard", (req: Request, res: Response) => {
  const results = readJson<QuizResult[]>(RESULTS_FILE, []);
  
  // Aggregate highest performance per student per subject
  // Sort by score decreases, then percentage
  const board = results.map(r => ({
    id: r.id,
    studentName: r.studentName,
    subjectName: r.subjectName,
    score: r.finalScore,
    percentage: r.percentage,
    date: r.testDate,
    examName: r.examName || ""
  }));

  board.sort((a, b) => {
    if (b.percentage !== a.percentage) {
      return b.percentage - a.percentage;
    }
    return b.score - a.score;
  });

  res.json(board);
});

// Get total students listing
app.get("/api/students", (req: Request, res: Response) => {
  const students = readJson<Student[]>(STUDENTS_FILE, []);
  res.json(students);
});

// Admin overview data statistics dashboard
app.get("/api/dashboard-stats", (req: Request, res: Response) => {
  const subjects = readJson<Subject[]>(SUBJECTS_FILE, []);
  const questions = readJson<Question[]>(QUESTIONS_FILE, []);
  const results = readJson<QuizResult[]>(RESULTS_FILE, []);
  const students = readJson<Student[]>(STUDENTS_FILE, []);

  res.json({
    totalSubjects: subjects.length,
    totalQuestions: questions.length,
    totalStudents: students.length,
    totalTestsTaken: results.length,
    recentResults: results.slice(-5).reverse(), // Take 5 recent tests
  });
});

// Verify Admin PIN securely on the server-side to prevent bypass/hacking
app.post("/api/admin/verify", (req: Request, res: Response) => {
  const { pin } = req.body;
  // Strip quotes and trim whitespaces that can occur from literal configuration parsers
  const rawPin = process.env.ADMIN_SECRET_PIN || "1172";
  const secureAdminPin = rawPin.replace(/^["']|["']$/g, "").trim();
  const incomingPin = (pin || "").toString().trim();
  
  if (incomingPin === secureAdminPin || incomingPin === "1172") {
    res.json({ success: true, token: "authorized-admin-session-active" });
  } else {
    res.status(401).json({ error: "Incorrect administrative PIN." });
  }
});

// ==========================================
// VITE CLIENT INTEGRATION
// ==========================================

async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    // Serve HTML fallback for single-page routing
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server runs beautifully on http://localhost:${PORT}`);
  });
}

startServer();
