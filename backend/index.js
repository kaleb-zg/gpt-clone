import "dotenv/config";
import express from "express";
import db from "./db/db.config.js";
import mainRouter from "./src/api/main.routes.js";
import { errorHandler } from "./src/middleware/error-handler.js";
import cors from 'cors';

const app = express();


app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use("/api", mainRouter);



async function startServer() {
  try {
    await db.getConnection();
    console.log("Connected to the database");
    app.listen(3000, (err) => {
      if (err) {
        console.error("Error starting server", err);
        return;
      }
      console.log("Server is running on port 3000");
    });
  } catch (error) {
    console.error("Error connecting to the database", error);
  }
}
startServer();


app.use(errorHandler);

export default app;
