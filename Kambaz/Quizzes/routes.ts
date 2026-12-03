import type { Express, Request, Response } from "express";
import QuizzesDao, { gradeQuiz, type SubmittedAnswer } from "./dao";

const facultyRoles = ["FACULTY", "ADMIN"];
const quizRoles = [...facultyRoles, "STUDENT"];

type QuizUser = { _id: string; role: string };
type QuizDocument = NonNullable<
  Awaited<ReturnType<ReturnType<typeof QuizzesDao>["findQuizById"]>>
>;

export function requireQuizUser(
  req: Request,
  res: Response,
  allowedRoles?: string[],
): QuizUser | null {
  const currentUser = req.session?.["currentUser"] as QuizUser | undefined;
  if (!currentUser) {
    res.sendStatus(401);
    return null;
  }
  if (allowedRoles && !allowedRoles.includes(currentUser.role)) {
    res.sendStatus(403);
    return null;
  }
  return currentUser;
}

export function readQuizAnswers(req: Request, res: Response): SubmittedAnswer[] | null {
  const answers = req.body?.answers;
  if (
    !Array.isArray(answers) ||
    !answers.every(
      (entry) =>
        entry &&
        typeof entry.question === "string" &&
        Object.hasOwn(entry, "answer"),
    )
  ) {
    res.status(400).json({ message: "Provide answers as an array of question and answer pairs." });
    return null;
  }
  return answers;
}

function withoutCorrectAnswers(quiz: QuizDocument) {
  const visibleQuiz = quiz.toJSON();
  for (const question of visibleQuiz.questions ?? []) {
    if (!question) continue;
    delete question.correctAnswer;
    delete question.possibleAnswers;
    for (const choice of question.choices ?? []) {
      if (choice) delete choice.correct;
    }
  }
  return visibleQuiz;
}

export default function QuizRoutes(app: Express, db) {
  const dao = QuizzesDao(db);

  const findQuizzesForCourse = async (req: Request<{ cid: string }>, res: Response) => {
    const user = requireQuizUser(req, res, quizRoles);
    if (!user) return;

    const isStudent = user.role === "STUDENT";
    const quizzes = await dao.findQuizzesForCourse(req.params.cid, isStudent);
    res.json(isStudent ? quizzes.map(withoutCorrectAnswers) : quizzes);
  };

  const createQuiz = async (req: Request<{ cid: string }>, res: Response) => {
    if (!requireQuizUser(req, res, facultyRoles)) return;
    const quiz = await dao.createQuiz(req.params.cid, req.body);
    res.json(quiz);
  };

  const findQuiz = async (req: Request<{ qid: string }>, res: Response) => {
    const user = requireQuizUser(req, res, quizRoles);
    if (!user) return;

    const quiz = await dao.findQuizById(req.params.qid);
    const isStudent = user.role === "STUDENT";
    if (!quiz || (isStudent && !quiz.published)) {
      res.sendStatus(404);
      return;
    }
    res.json(isStudent ? withoutCorrectAnswers(quiz) : quiz);
  };

  const updateQuiz = async (req: Request<{ qid: string }>, res: Response) => {
    if (!requireQuizUser(req, res, facultyRoles)) return;
    const quiz = await dao.updateQuiz(req.params.qid, req.body);
    if (!quiz) {
      res.sendStatus(404);
      return;
    }
    res.json(quiz);
  };

  const deleteQuiz = async (req: Request<{ qid: string }>, res: Response) => {
    if (!requireQuizUser(req, res, facultyRoles)) return;
    const quiz = await dao.deleteQuiz(req.params.qid);
    res.sendStatus(quiz ? 200 : 404);
  };

  const previewQuiz = async (req: Request<{ qid: string }>, res: Response) => {
    if (!requireQuizUser(req, res, facultyRoles)) return;
    const answers = readQuizAnswers(req, res);
    if (!answers) return;

    const quiz = await dao.findQuizById(req.params.qid);
    if (!quiz) {
      res.sendStatus(404);
      return;
    }
    res.json(gradeQuiz(quiz, answers));
  };

  app.get("/api/courses/:cid/quizzes", findQuizzesForCourse);
  app.post("/api/courses/:cid/quizzes", createQuiz);
  app.get("/api/quizzes/:qid", findQuiz);
  app.put("/api/quizzes/:qid", updateQuiz);
  app.delete("/api/quizzes/:qid", deleteQuiz);
  app.post("/api/quizzes/:qid/preview", previewQuiz);
}
