import db from "../../../../db/db.config.js";
import { GoogleGenAI } from "@google/genai";

const GEMINI_MODEL = process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";
const geminiClient = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

export const getRecentConversationRows = async (
  limit = 5,
  sessionId = "legacy-session",
  userId,
) => {
  const normalizedLimit = Number.parseInt(limit, 10);
  const safeLimit =
    Number.isNaN(normalizedLimit) || normalizedLimit <= 0
      ? 20
      : normalizedLimit;

  const [rows] = await db.execute(
    `SELECT id, session_id, role, content, created_at
     FROM conversations
     WHERE session_id = ? AND user_id = ?
     ORDER BY id DESC
     LIMIT ${safeLimit}`,
    [sessionId, userId],
  );
  return rows.reverse();
};

const generateAssistantAnswer = async ({ historyRows, question }) => {
  const formattedHistory = historyRows.map((row) => ({
    role: row.role === "assistant" ? "model" : "user",
    parts: [{ text: row.content }],
  }));

  const chat = geminiClient.chats.create({
    model: GEMINI_MODEL,
    history: formattedHistory,
    config: {
      maxOutputTokens: 1024,
      systemInstruction: `You are a helpful assistant.
You should answer the user questions in amharic and english.`,
    },
  });

  const result = await chat.sendMessage({ message: question });
  const totalTokens = Number(result?.usageMetadata?.totalTokenCount || 0);
  console.log(totalTokens);

  return {
    text: result.text,
    totalTokens,
  };
};

const getMessageById = async (messageId, userId) => {
  const [rows] = await db.execute(
    `SELECT id, role, session_id, content, token_count, created_at
     FROM conversations
     WHERE id = ? AND user_id = ?
     LIMIT 1`,
    [messageId, userId],
  );
  if (!rows[0]) return null;
  return {
    id: rows[0].id,
    sessionId: rows[0].session_id,
    role: rows[0].role,
    content: rows[0].content,
    tokenCount: Number(rows[0].token_count || 0),
    createdAt: rows[0].created_at,
  };
};

export async function createConversationService(
  question,
  sessionId = "legacy-session",
  userId,
) {
  const trimmedQuestion = question?.trim();
  if (!trimmedQuestion) {
    const error = new Error("Question is required");
    error.status = 400;
    throw error;
  }

  const activeSessionId = sessionId?.trim() || "legacy-session";

  const historyRows = await getRecentConversationRows(
    5,
    activeSessionId,
    userId,
  );

  const [result] = await db.execute(
    "INSERT INTO conversations (user_id, session_id, content, role) VALUES (?, ?, ?, ?)",
    [userId, activeSessionId, trimmedQuestion, "user"],
  );

  const { text, totalTokens } = await generateAssistantAnswer({
    historyRows,
    question: trimmedQuestion,
  });

  const [createAssistantMessageResult] = await db.execute(
    "INSERT INTO conversations (user_id, session_id, role, content, token_count) VALUES (?, ?, ?, ?, ?)",
    [userId, activeSessionId, "assistant", text, totalTokens],
  );

  const userConversation = await getMessageById(result.insertId, userId);
  const assistantConversation = await getMessageById(
    createAssistantMessageResult.insertId,
    userId,
  );

  return {
    userConversation,
    assistantConversation,
  };
}

export const getChatSessionsService = async (userId) => {
  const [rows] = await db.execute(
    `SELECT
       c.session_id,
       MAX(c.created_at) AS last_activity,
       (
         SELECT c2.content
         FROM conversations c2
         WHERE c2.session_id = c.session_id
           AND c2.user_id = ?
           AND c2.role = 'user'
         ORDER BY c2.id ASC
         LIMIT 1
       ) AS title
     FROM conversations c
     WHERE c.user_id = ?
     GROUP BY c.session_id
     ORDER BY last_activity DESC
     LIMIT 30`,
    [userId, userId],
  );
  return rows;
};

export const deleteChatSessionService = async (sessionId, userId) => {
  const [result] = await db.execute(
    "DELETE FROM conversations WHERE session_id = ? AND user_id = ?",
    [sessionId, userId],
  );
  return result.affectedRows ?? 0;
};