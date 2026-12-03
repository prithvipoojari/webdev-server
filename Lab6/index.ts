import mongoose from "mongoose";
import TodosDao from "./dao";
export default function Lab6(app) {
  const dao = TodosDao();
  app.get("/lab6/status", (req, res) => {
    const status = {
      mongo: mongoose.connection.readyState === 1,
      database: mongoose.connection.name,
    };
    if (!process.env.DATABASE_CONNECTION_STRING) {
      status["note"] = "DATABASE_CONNECTION_STRING is not set.";
    }
    res.json(status);
  });
  app.get("/lab6/todos", async (req, res) => {
    const { completed } = req.query;
    const todos = completed === undefined
      ? await dao.findAllTodos()
      : await dao.findTodosByCompleted(completed === "true");
    res.json(todos);
  });
  app.get("/lab6/todos/:todoId", async (req, res) => {
    const todo = await dao.findTodoById(req.params.todoId);
    if (!todo) {
      res.status(404).json({ message: `Todo ${req.params.todoId} not found` });
      return;
    }
    res.json(todo);
  });
  app.post("/lab6/todos", async (req, res) => {
    const todo = await dao.createTodo(req.body);
    res.json(todo);
  });
  app.put("/lab6/todos/:todoId", async (req, res) => {
    const { _id, ...updates } = req.body;
    const todo = await dao.updateTodo(req.params.todoId, updates);
    if (!todo) {
      res.status(404).json({ message: `Todo ${req.params.todoId} not found` });
      return;
    }
    res.json(todo);
  });
  app.delete("/lab6/todos/:todoId", async (req, res) => {
    const status = await dao.deleteTodo(req.params.todoId);
    res.json(status);
  });
}
