import { Timestamp } from 'firebase/firestore';

// Conversation document in conversations/{conversationId}
export interface Conversation {
  id: string; // Document ID
  userId: string; // Owner's auth UID
  title: string; // Display title (first 50 chars of first message)
  createdAt: Timestamp; // Server timestamp
  updatedAt: Timestamp; // Server timestamp, updated on new message
}

// Message document in conversations/{conversationId}/messages/{messageId}
export interface FirestoreMessage {
  id: string; // Document ID
  text: string; // Message content
  role: 'user' | 'assistant'; // Sender role (aligned with OpenAI naming for Phase 3)
  timestamp: Timestamp; // Server timestamp
}
