import express from "express";
import {
  createConversationController,
  getConversationsController,
  getSessionsController,
  deleteSessionController,
} from "./controller/chat.controller.js";

const chatRouter = express.Router();

// /api/chat
chatRouter.post("/conversations", createConversationController);
chatRouter.get("/conversations", getConversationsController);
chatRouter.get("/sessions", getSessionsController);
chatRouter.delete("/sessions/:sessionId", deleteSessionController);
export default chatRouter;
