import { v4 as uuidv4 } from "uuid";
import QuizAttemptsDao from "../QuizAttempts/dao";
import type { GradedAnswer } from "../QuizAttempts/schema";
import model from "./model";
import type { Quiz } from "./schema";

export type SubmittedAnswer = {
  question: string;
  answer: unknown;
};

export function gradeQuiz(quiz: Pick<Quiz, "questions">, answers: SubmittedAnswer[]) {
  const questions = new Map((quiz.questions ?? [])
    .filter((question) => question != null)
    .map((question) => [question._id, question]));
  const submittedAnswers = new Map(answers.map(({ question, answer }) => [question, answer]));
  const gradedAnswers: GradedAnswer[] = [];

  for (const [questionId, answer] of submittedAnswers) {
    const question = questions.get(questionId);
    if (!question) continue;

    let correct = false;
    switch (question.type) {
      case "MULTIPLE_CHOICE":
        correct = (question.choices ?? []).some(
          (choice) => choice?.correct === true && choice._id === answer,
        );
        break;
      case "TRUE_FALSE":
        correct = typeof answer === "boolean" && answer === question.correctAnswer;
        break;
      case "FILL_IN_BLANK":
        if (typeof answer === "string") {
          const normalized = answer.trim().toLowerCase();
          correct = (question.possibleAnswers ?? []).some(
            (possibleAnswer) => possibleAnswer?.toLowerCase() === normalized,
          );
        }
        break;
    }

    gradedAnswers.push({
      question: questionId,
      answer,
      correct,
      points: correct ? (question.points ?? 0) : 0,
    });
  }

  return {
    answers: gradedAnswers,
    score: gradedAnswers.reduce((total, answer) => total + answer.points, 0),
  };
}

function quizDetails(fields: Record<string, unknown>) {
  const { _id, course, points, __v, ...details } = fields ?? {};
  return details;
}

export default function QuizzesDao(db) {
  const attemptsDao = QuizAttemptsDao(db);

  async function findQuizzesForCourse(courseId: string, publishedOnly: boolean) {
    return await model.find(publishedOnly ? { course: courseId, published: true } : { course: courseId });
  }

  async function createQuiz(courseId: string, fields: Record<string, unknown>) {
    return await model.create({
      ...quizDetails(fields),
      _id: uuidv4(),
      course: courseId,
    });
  }

  async function findQuizById(quizId: string) {
    return await model.findById(quizId);
  }

  async function updateQuiz(quizId: string, fields: Record<string, unknown>) {
    const quiz = await model.findById(quizId);
    if (!quiz) return null;
    quiz.set(quizDetails(fields));
    return await quiz.save();
  }

  async function deleteQuiz(quizId: string) {
    const quiz = await model.findByIdAndDelete(quizId);
    await attemptsDao.deleteAttemptsForQuiz(quizId);
    return quiz;
  }

  return { findQuizzesForCourse, createQuiz, findQuizById, updateQuiz, deleteQuiz };
}
