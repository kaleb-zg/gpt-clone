import styles from "./MessageList.module.css";
import ChatMessages from "../ChatMessages/ChatMessages";
import { Bot } from "lucide-react";
function MessageList({ loading,conversations,messagesEndRef }) {
  console.log(conversations);
  return (
    <div className={styles.messages}>
      {conversations.length === 0 ? (
        <div className={styles.empty}>What are you working on?</div>
      ) : (
        conversations.map((msg) => (
          <ChatMessages key={msg.id} role={msg.role} content={msg.content} />
        ))
      )}
      {loading && (
        <div className={styles.loadingContainer}>
          <div className={styles.loadingAvatar}>
            <Bot size={18} color="white" />
          </div>
          <div className={styles.loading}>
            <div className={styles.loadingDot}></div>
            <div className={styles.loadingDot}></div>
            <div className={styles.loadingDot}></div>
          </div>
        </div>
      )}
      <div ref={messagesEndRef} />
    </div>
  );
}

export default MessageList;
