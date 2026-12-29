import { ChevronDown, Menu } from "lucide-react";
import styles from "./ChatHeader.module.css";

function ChatHeader({ onToggleSidebar }) {
  return (
    <header className={styles.header}>
      <div className={styles.left}>
        <button
          type="button"
          className={styles.menuBtn}
          onClick={onToggleSidebar}
          aria-label="Open sidebar"
        >
          <Menu size={18} />
        </button>
        <span>ChatGPT</span>
        <ChevronDown size={16} />
      </div>
      <div className={styles.right}>
        <div className={styles.avatar}>HA</div>
      </div>
    </header>
  );
}

export default ChatHeader;
