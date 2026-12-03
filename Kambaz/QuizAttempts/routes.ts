import type { Express, Request, Response } from "express";
import QuizAttemptsDao from "./dao";
import QuizzesDao, { gradeQuiz } from "../Quizzes/dao";
import { readQuizAnswers, requireQuizUser } from "../Quizzes/routes";

export default function QuizAttemptRoutes(app: Express, db) {
  const quizzesDao = QuizzesDao(db);
  const attemptsDao = QuizAttemptsDao(db);

  const submitAttempt = async (req: Request<{ qid: string }>, res: Response) => {
    const user = requireQuizUser(req, res, ["STUDENT"]);
    if (!user) return;
    const answers = readQuizAnswers(req, res);
    if (!answers) return;

    const { qid } = req.params;
    const quiz = await quizzesDao.findQuizById(qid);
    if (!quiz?.published) {
      res.sendStatus(404);
      return;
    }
    const limit = quiz.multipleAttempts ? quiz.howManyAttempts : 1;
    const graded = gradeQuiz(quiz, answers);
    const result = await attemptsDao.createAttempt(qid, user._id, quiz.course, limit, graded);
    if (result.status === "limit") {
      res.sendStatus(403);
      return;
    }
    if (result.status === "missing") {
      res.sendStatus(404);
      return;
    }
    res.json(result.attempt);
  };

  const findCurrentAttempt = async (req: Request<{ qid: string }>, res: Response) => {
    const user = requireQuizUser(req, res);
    if (!user) return;
    const summary = await attemptsDao.findCurrentAttempt(req.params.qid, user._id);
    res.json(summary);
  };

  app.post("/api/quizzes/:qid/attempts", submitAttempt);
  app.get("/api/quizzes/:qid/attempts/current", findCurrentAttempt);
}
