import mongoose from "mongoose";
import { v4 as uuidv4 } from "uuid";

const choiceSchema = new mongoose.Schema({
  _id: { type: String, default: () => uuidv4() },
  text: String,
  correct: Boolean,
});

const questionSchema = new mongoose.Schema({
  _id: { type: String, default: () => uuidv4() },
  type: {
    type: String,
    enum: ["MULTIPLE_CHOICE", "TRUE_FALSE", "FILL_IN_BLANK"],
    default: "MULTIPLE_CHOICE",
  },
  title: String,
  points: Number,
  question: String,
  choices: [choiceSchema],
  correctAnswer: Boolean,
  possibleAnswers: [String],
});

const schema = new mongoose.Schema({
  _id: String,
  course: String,
  title: { type: String, default: "Unnamed Quiz" },
  description: { type: String, default: "" },
  quizType: {
    type: String,
    enum: ["GRADED_QUIZ", "PRACTICE_QUIZ", "GRADED_SURVEY", "UNGRADED_SURVEY"],
    default: "GRADED_QUIZ",
  },
  assignmentGroup: {
    type: String,
    enum: ["QUIZZES", "EXAMS", "ASSIGNMENTS", "PROJECT"],
    default: "QUIZZES",
  },
  points: { type: Number, default: 0 },
  shuffleAnswers: { type: Boolean, default: true },
  timeLimit: { type: Number, default: 20 },
  multipleAttempts: { type: Boolean, default: false },
  howManyAttempts: { type: Number, default: 1 },
  showCorrectAnswers: {
    type: String,
    enum: ["IMMEDIATELY", "AFTER_DUE_DATE", "NEVER"],
    default: "IMMEDIATELY",
  },
  accessCode: { type: String, default: "" },
  oneQuestionAtATime: { type: Boolean, default: true },
  webcamRequired: { type: Boolean, default: false },
  lockQuestionsAfterAnswering: { type: Boolean, default: false },
  dueDate: Date,
  availableDate: Date,
  untilDate: Date,
  published: { type: Boolean, default: false },
  questions: [questionSchema],
}, { collection: "quizzes" });

schema.pre("save", function () {
  let points = 0;
  for (const question of this.questions ?? []) {
    points += question?.points ?? 0;
  }
  this.points = points;
});

export type Quiz = mongoose.InferSchemaType<typeof schema>;
export default schema;
