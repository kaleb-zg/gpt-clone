import db from "../../../../db/db.config.js"; // Imports the database connection configuration
import { GoogleGenAI } from "@google/genai"; // Imports the official Google GenAI SDK

// Sets the Gemini model name from environment variables, defaulting to 'gemini-3.5-flash-lite'
const GEMINI_MODEL = process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";

const createGeminiClient = () => {
  if (!process.env.GEMINI_API_KEY) {
    throw new Error("GEMINI_API_KEY env is required!");
  }
  return new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
};
// Singleton-style instance of the Gemini client
let geminiClient = createGeminiClient();

export const getRecentConversationRows = async (limit = 5) => {
  const normalizedLimit = Number.parseInt(limit, 10);
  // Defaults to 20 if limit is NaN or less than or equal to 0
  const safeLimit =
    Number.isNaN(normalizedLimit) || normalizedLimit <= 0
      ? 20
      : normalizedLimit;

  // Query recent conversation records sorted in descending order of ID
  const [rows] = await db.query(
    "SELECT id, role, content, created_at FROM conversations ORDER BY id DESC LIMIT ?",
    [safeLimit],
  );

  // Reverses the array so older messages appear first in chronological order
  return rows.reverse();
};

const generateAssistantAnswer = async ({ historyRows, question }) => {
  // Format history for Gemini startChat format (mapping 'assistant' to 'model')
  const formattedHistory = historyRows.map((row) => ({
    role: row.role === "assistant" ? "model" : "user",
    parts: [{ text: row.content }],
  }));

  // Create a chat session with the previous history
  const chat = geminiClient.chats.create({
    model: GEMINI_MODEL,
    config: {
      maxOutputTokens: 1024,
    },
    history: formattedHistory,
  });

  // Send the new user question to the model
  const result = await chat.sendMessage({ message: question });

  return {
    text: result.text,
    totalTokens: result.usageMetadata.totalTokenCount,
  };
};

const getMessageId = async (messageId) => {
  const [rows] = await db.execute(
    "SELECT id, role, content, token_count, created_at FROM conversations WHERE id = ? LIMIT 1",
    [messageId],
  );

  if (!rows[0]) return null;
  return {
    id: rows[0].id,
    role: rows[0].role,
    content: rows[0].content,
    tokenCount: Number(rows[0].token_count || 0),
    createdAt: rows[0].created_at,
  };
};

export async function createConversationService(question) {
  try {
    // Validate that the question is not empty or just whitespace
    if (!question.trim()) {
      const error = new Error("Question is required!");
      error.status = 400;
      throw error;
    }

    // Get recent conversation history
    const historyRows = await getRecentConversationRows(5);

    // Insert the new user question/conversation into the database
    const [resultNewQuestion] = await db.execute(
      'INSERT INTO conversations(content, role) VALUES (?, "user")',
      [question],
    );

    // Generate the assistant's answer using the history and current question f
    const { text, totalTokens } = await generateAssistantAnswer({
      historyRows,
      question,
    });

    // Insert assistant answer to database
    const [createAssisitantMessageResult] = await db.execute(
      "INSERT INTO conversations(role, content, token_count) VALUES (?, ?, ?)",
      ["assistant", text, totalTokens],
    );
    const userConversation = await getMessageId(resultNewQuestion.insertId);
    console.log(userConversation);

    const assistantConversation = await getMessageId(
      createAssisitantMessageResult.insertId,
    );
    console.log(assistantConversation);
    return { userConversation, assistantConversation };
  } catch (error) {
    throw error;
  }
}

export async function getConversationService() {
  try {
    const res = await getRecentConversationRows(4)
    return res; 
  } catch (error) {
    throw error;
  }
}
