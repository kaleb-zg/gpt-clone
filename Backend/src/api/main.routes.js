import express from "express";
import chatRouter from "./chat/chat.routes.js";
import { authMiddleware } from "../middleWare/auth.middleware.js";

const mainRouter = express.Router();

mainRouter.use("/chat", authMiddleware, chatRouter);

export default mainRouter;
