import styles from "./Sidebar.module.css";
import {
  MessageSquare,
  Search,
  Image as ImageIcon,
  LayoutGrid,
  Microscope,
  Code2,
  FolderKanban,
  PanelLeftClose,
  Trash2,
} from "lucide-react";

function Sidebar({
  isOpen = false,
  onToggle,
  onClose,
  onNewChat,
  activeTab = "chat",
  onSelectTab,
  searchQuery = "",
  onSearchChange,
  sessions = [],
  currentSessionId = "",
  onSelectSession,
  onDeleteSession,
}) {
  const navItems = [
    { id: "chat", label: "New chat", Icon: MessageSquare, action: "newChat" },
    { id: "search", label: "Search chats", Icon: Search, action: "search" },
    { id: "images", label: "Images", Icon: ImageIcon, action: "tab" },
    { id: "apps", label: "Apps", Icon: LayoutGrid, action: "tab" },
    { id: "research", label: "Deep research", Icon: Microscope, action: "tab" },
    { id: "codex", label: "Codex", Icon: Code2, action: "tab" },
    { id: "projects", label: "Projects", Icon: FolderKanban, action: "tab" },
  ];

  function handleNewChat() {
    onNewChat?.();
    onClose?.();
  }

  function handleNavClick(item) {
    if (item.action === "newChat") {
      handleNewChat();
      return;
    }
    onSelectTab?.(item.id);
    if (item.action !== "search" && window.innerWidth <= 900) {
      onClose?.();
    }
  }

  function handleSessionClick(sid) {
    onSelectSession?.(sid);
    if (window.innerWidth <= 900) {
      onClose?.();
    }
  }

  function handleDeleteClick(e, sid) {
    e.stopPropagation();
    onDeleteSession?.(sid);
  }

  return (
    <aside
      className={`${styles.sidebar} ${isOpen ? styles.open || "" : ""}`.trim()}
    >
      <div className={styles.header}>
        <div className={styles.logo}>
          <button
            type="button"
            className={styles.iconBtn}
            onClick={onToggle}
            aria-label="Toggle sidebar"
          >
            <PanelLeftClose size={20} />
          </button>
        </div>
        <button
          type="button"
          className={styles.iconBtn}
          onClick={handleNewChat}
          aria-label="New chat"
        >
          <MessageSquare size={20} />
        </button>
      </div>

      <nav className={styles.nav}>
        {navItems.map(({ id, label, Icon, action }) => {
          const isActive = activeTab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => handleNavClick({ id, action })}
              className={`${styles.item} ${isActive ? styles.active || "" : ""}`.trim()}
              aria-current={isActive ? "page" : undefined}
            >
              <Icon size={18} />
              <span>{label}</span>
            </button>
          );
        })}
      </nav>

      {activeTab === "search" && (
        <div className={styles.searchBox || ""}>
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => onSearchChange?.(e.target.value)}
            placeholder="Search in current chat..."
            aria-label="Search in current chat"
          />
        </div>
      )}

      <div className={styles.recentsSection || ""}>
        <div className={styles.recentsTitle || ""}>Recents</div>
        <div className={styles.recentsList || ""}>
          {sessions.length === 0 ? (
            <div className={styles.emptyRecents || ""}>No recent chats yet</div>
          ) : (
            sessions.map((item, idx) => {
              const sid = item.sessionId ?? item.session_id ?? `session-${idx}`;
              const isCurrent = sid === currentSessionId;
              return (
                <div
                  key={sid}
                  className={`${styles.recentItem || ""} ${
                    isCurrent ? styles.active || "" : ""
                  }`.trim()}
                >
                  <button
                    type="button"
                    onClick={() => handleSessionClick(sid)}
                    className={styles.recentSelectBtn || ""}
                    title={item.title || "Untitled chat"}
                  >
                    {item.title || "Untitled chat"}
                  </button>
                  <button
                    type="button"
                    onClick={(e) => handleDeleteClick(e, sid)}
                    className={styles.deleteBtn || ""}
                    aria-label="Delete chat session"
                    title="Delete chat session"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              );
            })
          )}
        </div>
      </div>
    </aside>
  );
}

export default Sidebar;
