import { useState, useEffect, useRef } from "react";
import axios from "axios";
import ChatHeader from "./components/ChatHeader/ChatHeader";
import MessageList from "./components/MessageList/MessageList";
import Sidebar from "./components/sidebar/Sidebar";
import Chatinput from "./components/Chatinput/Chatinput";

const API_BASE_URL =
  "https://chatgptclone.be.habibaweb.com/api/chat/conversations";
const SESSIONS_URL = API_BASE_URL.replace(/\/conversations\/?$/, "/sessions");

const SESSION_STORAGE_KEY = "chatgpt_clone_session_id";
const GUEST_STORAGE_KEY = "chatgpt_clone_guest_id";
const TOKEN_STORAGE_KEY = "chatgpt_clone_token";

function createSessionId() {
  if (typeof crypto !== "undefined" && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  return `session-${Date.now()}`;
}

function getOrCreateGuestId() {
  const existing = localStorage.getItem(GUEST_STORAGE_KEY)?.trim();
  if (existing) return existing;
  const fresh = `guest-${createSessionId()}`;
  localStorage.setItem(GUEST_STORAGE_KEY, fresh);
  return fresh;
}

function getAuthHeaders() {
  const token = localStorage.getItem(TOKEN_STORAGE_KEY)?.trim();
  if (token) {
    return { Authorization: `Bearer ${token}` };
  }

  return { "x-user-id": getOrCreateGuestId() };
}

function getOrCreateSessionId() {
  const existing = localStorage.getItem(SESSION_STORAGE_KEY);
  if (existing) return existing;
  const fresh = createSessionId();
  localStorage.setItem(SESSION_STORAGE_KEY, fresh);
  return fresh;
}

function getSessionIdValue(item) {
  return item?.sessionId ?? item?.session_id;
}

function App() {
  const [sessionId, setSessionId] = useState(() => getOrCreateSessionId());
  const pendingSessionIdRef = useRef(null);
  const [sessions, setSessions] = useState([]);
  const [conversations, setConversations] = useState([]);
  const [loading, setLoading] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [activeTab, setActiveTab] = useState("chat");
  const [searchQuery, setSearchQuery] = useState("");
  const messagesEndRef = useRef(null);

  async function fetchSessions() {
    try {
      const { data } = await axios.get(SESSIONS_URL, {
        headers: {
          ...getAuthHeaders(),
          "Cache-Control": "no-store",
          Pragma: "no-cache",
        },
        params: { _t: Date.now() },
      });
      const list = Array.isArray(data)
        ? data
        : Array.isArray(data?.data)
          ? data.data
          : Array.isArray(data?.sessions)
            ? data.sessions
            : [];

      const activePendingId = pendingSessionIdRef.current;
      const hasPendingInDb =
        activePendingId &&
        list.some((item) => getSessionIdValue(item) === activePendingId);

      if (hasPendingInDb) {
        pendingSessionIdRef.current = null;
      }

      const merged =
        activePendingId && !hasPendingInDb
          ? [
              { sessionId: activePendingId, title: "New chat", isTemp: true },
              ...list,
            ]
          : list;

      setSessions(merged);
    } catch (error) {
      console.log("Error fetching sessions:", error);
    }
  }

  async function fetchConversations(currentSessionId = sessionId) {
    try {
      const { data } = await axios.get(API_BASE_URL, {
        params: { sessionId: currentSessionId },
        headers: getAuthHeaders(),
      });
      const list = Array.isArray(data?.data) ? data.data : [];
      setConversations(list);
    } catch (error) {
      console.log("Error fetching conversations:", error);
    }
  }

  function handleSelectSession(targetSessionId) {
    if (!targetSessionId) return;
    localStorage.setItem(SESSION_STORAGE_KEY, targetSessionId);
    setSearchQuery("");
    setActiveTab("chat");
    setSidebarOpen(false);
    if (targetSessionId === sessionId) {
      fetchConversations(targetSessionId);
    } else {
      setSessionId(targetSessionId);
    }
  }

  async function handleDeleteSession(targetSessionId) {
    if (!targetSessionId) return;

    const isTempSession = targetSessionId === pendingSessionIdRef.current;

    try {
      if (!isTempSession) {
        await axios.delete(
          `${SESSIONS_URL}/${encodeURIComponent(targetSessionId)}`,
          {
            headers: {
              ...getAuthHeaders(),
              "Cache-Control": "no-store",
              Pragma: "no-cache",
            },
          },
        );
      } else {
        pendingSessionIdRef.current = null;
      }

      setSessions((prev) =>
        prev.filter((item) => getSessionIdValue(item) !== targetSessionId),
      );

      if (targetSessionId === sessionId) {
        const fresh = createSessionId();
        localStorage.setItem(SESSION_STORAGE_KEY, fresh);
        pendingSessionIdRef.current = fresh;
        setSessionId(fresh);
        setConversations([]);
      }
    } catch (error) {
      console.log("Error deleting session:", error);
    }
  }

  function handleNewChat() {
    const fresh = createSessionId();
    localStorage.setItem(SESSION_STORAGE_KEY, fresh);
    pendingSessionIdRef.current = fresh;
    setSessionId(fresh);
    setConversations([]);
    setSearchQuery("");
    setActiveTab("chat");
    setSidebarOpen(false);
    setSessions((prev) => {
      const withoutOldTemp = prev.filter((item) => !item?.isTemp);
      return [
        { sessionId: fresh, title: "New chat", isTemp: true },
        ...withoutOldTemp,
      ];
    });
  }

  async function handleSubmit(question) {
    const trimmed = question.trim();
    if (!trimmed) return;

    const tempId = `temp-${Date.now()}`;
    const tempQuestion = {
      id: tempId,
      content: trimmed,
      role: "user",
    };

    setConversations((prev) => [...prev, tempQuestion]);

    try {
      setLoading(true);
      const { data } = await axios.post(
        API_BASE_URL,
        {
          question: trimmed,
          sessionId,
        },
        {
          headers: getAuthHeaders(),
        },
      );

      const savedUser = data?.data?.userConversation;
      const assistantMsg = data?.data?.assistantConversation;

      setConversations((prev) => {
        const withoutTemp = prev.filter((item) => item.id !== tempId);
        const next = [...withoutTemp];
        if (savedUser) next.push(savedUser);
        else next.push(tempQuestion);
        if (assistantMsg) next.push(assistantMsg);
        return next;
      });

      await fetchSessions();
    } catch (error) {
      console.log("Error submitting question:", error);
      setConversations((prev) => prev.filter((item) => item.id !== tempId));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchConversations(sessionId);
    fetchSessions();
  }, [sessionId]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [conversations, loading]);

  const normalizedQuery = searchQuery.trim().toLowerCase();

  const visibleConversations = normalizedQuery
    ? conversations.filter((item) =>
        item?.content?.toLowerCase().includes(normalizedQuery),
      )
    : conversations;

  const visibleSessions = normalizedQuery
    ? sessions.filter((item) =>
        (item?.title || "").toLowerCase().includes(normalizedQuery),
      )
    : sessions;

  const tabBannerText = {
    images: "Images — Coming soon (UI preview)",
    apps: "Apps — Coming soon (UI preview)",
    research: "Deep research — Ask for structured breakdowns",
    codex: "Codex — Ask for code, debugging, or refactoring",
    projects: "Projects — Coming soon (UI preview)",
  }[activeTab];

  return (
    <div className={`app ${sidebarOpen ? "sidebar-open" : ""}`}>
      <Sidebar
        isOpen={sidebarOpen}
        onToggle={() => setSidebarOpen((prev) => !prev)}
        onClose={() => setSidebarOpen(false)}
        onNewChat={handleNewChat}
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        conversations={conversations}
        sessions={visibleSessions}
        currentSessionId={sessionId}
        onSelectSession={handleSelectSession}
        onDeleteSession={handleDeleteSession}
      />

      {sidebarOpen && (
        <div
          className="sidebar-backdrop"
          onClick={() => setSidebarOpen(false)}
          aria-hidden="true"
        />
      )}

      <main className="chat">
        <ChatHeader onToggleSidebar={() => setSidebarOpen((prev) => !prev)} />
        {tabBannerText && (
          <div className="mode-banner" role="status">
            {tabBannerText}
          </div>
        )}
        <MessageList
          messagesEndRef={messagesEndRef}
          loading={loading}
          conversations={visibleConversations}
        />
        <Chatinput loading={loading} handleSubmit={handleSubmit} />
      </main>
    </div>
  );
}

export default App;
