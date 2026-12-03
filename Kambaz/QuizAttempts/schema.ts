import mongoose from "mongoose";

const answerSchema = new mongoose.Schema({
  question: String,
  answer: mongoose.Schema.Types.Mixed,
  correct: Boolean,
  points: Number,
}, { _id: false });

const schema = new mongoose.Schema({
  _id: String,
  quiz: String,
  user: String,
  course: String,
  attemptNumber: Number,
  answers: [answerSchema],
  score: Number,
  submittedAt: Date,
}, { collection: "quizAttempts" });

schema.index({ quiz: 1, user: 1, attemptNumber: -1 }, { unique: true });

export type GradedAnswer = mongoose.InferSchemaType<typeof answerSchema>;
export default schema;
