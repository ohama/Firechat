// Message type - represents a single chat message
export interface Message {
  id: string;          // Unique identifier for the message
  text: string;        // Message content
  sender: 'user' | 'ai'; // Who sent the message
  timestamp: string;   // ISO timestamp when message was created
}

// Chat type - represents a conversation (for Phase 2)
export interface Chat {
  id: string;          // Unique identifier for the chat
  title: string;       // Display title for the chat
  messages: Message[]; // All messages in this chat
  createdAt: string;   // ISO timestamp when chat was created
}
