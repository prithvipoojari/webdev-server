import { v4 as uuidv4 } from "uuid";
import quizModel from "../Quizzes/model";
import model from "./model";
import type { GradedAnswer } from "./schema";

export default function QuizAttemptsDao(db) {
  async function findCurrentAttempt(quizId: string, userId: string) {
    const lastAttempt = await model.findOne({ quiz: quizId, user: userId })
      .sort({ attemptNumber: -1 });
    // Attempts are numbered consecutively and only removed together.
    return { attemptCount: lastAttempt?.attemptNumber ?? 0, lastAttempt };
  }

  async function createAttempt(
    quizId: string,
    userId: string,
    courseId: string,
    limit: number,
    graded: { answers: GradedAnswer[]; score: number },
  ) {
    await model.init();
    while (true) {
      const { attemptCount } = await findCurrentAttempt(quizId, userId);
      if (attemptCount >= limit) return { status: "limit" } as const;

      try {
        const attempt = await model.create({
          _id: uuidv4(),
          quiz: quizId,
          user: userId,
          course: courseId,
          attemptNumber: attemptCount + 1,
          answers: graded.answers,
          score: graded.score,
          submittedAt: new Date(),
        });
        // Creation may have raced with deleting the quiz and its attempts.
        if (!(await quizModel.exists({ _id: quizId }))) {
          await model.deleteOne({ _id: attempt._id });
          return { status: "missing" } as const;
        }
        return { status: "saved", attempt } as const;
      } catch (error) {
        const duplicate = error as { code?: number; keyPattern?: { attemptNumber?: number } };
        if (duplicate.code !== 11000 || !duplicate.keyPattern?.attemptNumber) throw error;
        // Another submission took this attempt number. Recheck the limit.
      }
    }
  }

  async function deleteAttemptsForQuiz(quizId: string) {
    return await model.deleteMany({ quiz: quizId });
  }

  return { findCurrentAttempt, createAttempt, deleteAttemptsForQuiz };
}
