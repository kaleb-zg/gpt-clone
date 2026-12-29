import {
  createConversationService,
  getRecentConversationRows,
  getChatSessionsService,
  deleteChatSessionService,
} from "../service/chat.service.js";

function resolveUserId(req) {
  return req.user?.id ?? req.user?.userId ?? req.user?.sub ?? null;
}

export async function createConversationController(req, res, next) {
  try {
    const { question, sessionId } = req.body;
    const activeSessionId = sessionId?.trim() || "legacy-session";
    const userId = resolveUserId(req);

    if (!userId) {
      return res.status(401).json({
        success: false,
        message: "Authenticated user id is missing.",
      });
    }

    const result = await createConversationService(
      question,
      activeSessionId,
      userId,
    );
    return res.status(201).json({
      success: true,
      message: "conversation created successfully",
      data: result,
    });
  } catch (error) {
    console.error("CREATE_CONVERSATION_ERROR:", error);
    return res.status(error.status || 500).json({
      success: false,
      message: error.message || "Internal server error",
    });
  }
}

export async function getConversationsController(req, res, next) {
  try {
    const sessionId =
      typeof req.query.sessionId === "string" && req.query.sessionId.trim()
        ? req.query.sessionId.trim()
        : "legacy-session";
    const userId = resolveUserId(req);

    if (!userId) {
      return res.status(401).json({
        success: false,
        message: "Authenticated user id is missing.",
      });
    }

    const result = await getRecentConversationRows(100, sessionId, userId);
    return res.status(200).json({
      success: true,
      message: "Conversations fetched successfully.",
      data: result,
    });
  } catch (error) {
    console.error("GET_CONVERSATIONS_ERROR:", error);
    return res.status(error.status || 500).json({
      success: false,
      message: error.message || "Internal server error",
    });
  }
}

export async function getSessionsController(req, res, next) {
  try {
    const userId = resolveUserId(req);

    if (!userId) {
      return res.status(401).json({
        success: false,
        message: "Authenticated user id is missing.",
      });
    }

    const sessions = await getChatSessionsService(userId, 30);
    return res.status(200).json({
      success: true,
      message: "Sessions fetched successfully.",
      data: sessions,
    });
  } catch (error) {
    console.error("GET_SESSIONS_ERROR:", error);
    return res.status(error.status || 500).json({
      success: false,
      message: error.message || "Internal server error",
    });
  }
}

export async function deleteSessionController(req, res) {
  try {
    const userId = resolveUserId(req);
    const sessionId = req.params.sessionId?.trim();

    if (!userId) {
      return res.status(401).json({
        success: false,
        message: "Authenticated user id is missing.",
      });
    }

    if (!sessionId) {
      return res.status(400).json({
        success: false,
        message: "Session id is required.",
      });
    }

    const deletedCount = await deleteChatSessionService(sessionId, userId);
    if (deletedCount === 0) {
      return res.status(404).json({
        success: false,
        message: "Session not found.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Session deleted successfully.",
    });
  } catch (error) {
    console.error("DELETE_SESSION_ERROR:", error);
    return res.status(error.status || 500).json({
      success: false,
      message: error.message || "Internal server error",
    });
  }
}
