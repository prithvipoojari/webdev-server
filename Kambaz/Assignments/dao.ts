import { v4 as uuidv4 } from "uuid";
import model from "./model";
export default function AssignmentsDao(db) {
  async function findAssignmentsForCourse(courseId) {
    return await model.find({ course: courseId });
  }
  async function createAssignment(assignment) {
    const newAssignment = { ...assignment, _id: uuidv4() };
    return await model.create(newAssignment);
  }
  async function updateAssignment(assignmentId, assignmentUpdates) {
    return await model.findByIdAndUpdate(assignmentId, assignmentUpdates, { new: true });
  }
  async function deleteAssignment(assignmentId) {
    return await model.findByIdAndDelete(assignmentId);
  }
  return { findAssignmentsForCourse, createAssignment, updateAssignment, deleteAssignment };
}

