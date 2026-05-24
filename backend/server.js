import express from "express";
import { mkdirSync } from "node:fs";
import { dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { defaultDbPath, migrate, openDatabase } from "./db.js";
import { EmployeeRepository, ValidationError } from "./employeeRepository.js";

export function createApp(db) {
  const app = express();
  const repository = new EmployeeRepository(db);

  app.use(express.json());
  app.use((_, response, next) => {
    response.setHeader("Access-Control-Allow-Origin", "*");
    response.setHeader("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, OPTIONS");
    response.setHeader("Access-Control-Allow-Headers", "Content-Type");
    next();
  });

  app.options("*", (_, response) => response.sendStatus(204));

  app.get("/api/health", (_, response) => {
    response.json({ status: "ok" });
  });

  app.get("/api/meta", (_, response) => {
    response.json({ countries: repository.countries(), job_titles: repository.jobTitles() });
  });

  app.get("/api/employees", (request, response) => {
    response.json(repository.list(request.query));
  });

  app.post("/api/employees", (request, response, next) => {
    try {
      response.status(201).json(repository.create(request.body));
    } catch (error) {
      next(error);
    }
  });

  app.get("/api/employees/:id", (request, response, next) => {
    try {
      response.json(repository.get(Number(request.params.id)));
    } catch (error) {
      next(error);
    }
  });

  app.put("/api/employees/:id", (request, response, next) => {
    try {
      response.json(repository.update(Number(request.params.id), request.body));
    } catch (error) {
      next(error);
    }
  });

  app.delete("/api/employees/:id", (request, response, next) => {
    try {
      repository.delete(Number(request.params.id));
      response.json({ deleted: true });
    } catch (error) {
      next(error);
    }
  });

  app.get("/api/insights/salary", (request, response, next) => {
    try {
      response.json(repository.salaryInsights(request.query));
    } catch (error) {
      next(error);
    }
  });

  app.use((error, _request, response, _next) => {
    if (error instanceof ValidationError) {
      response.status(400).json({ error: error.message });
      return;
    }
    if (error.message === "Employee not found") {
      response.status(404).json({ error: error.message });
      return;
    }
    response.status(500).json({ error: "Internal server error" });
  });

  return app;
}

export function start({ port = 8000, host = "127.0.0.1", dbPath = defaultDbPath } = {}) {
  mkdirSync(dirname(dbPath), { recursive: true });
  const db = openDatabase(dbPath);
  migrate(db);
  const app = createApp(db);
  app.listen(port, host, () => {
    console.log(`API listening on http://${host}:${port}`);
  });
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  start({ port: Number(process.env.PORT) || 8000 });
}
