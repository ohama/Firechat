import {
  collection,
  addDoc,
  doc,
  deleteDoc,
  getDocs,
  updateDoc,
  query,
  orderBy,
  serverTimestamp
} from 'firebase/firestore';
import { db } from './firebase';

// Create new conversation with first message
export async function createConversation(userId: string, firstMessage: string) {
  // Create conversation document
  const conversationRef = await addDoc(collection(db, 'conversations'), {
    userId,
    title: firstMessage.slice(0, 50), // First 50 chars as title
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp()
  });

  // Add first message to subcollection
  await addDoc(collection(db, `conversations/${conversationRef.id}/messages`), {
    text: firstMessage,
    role: 'user',
    timestamp: serverTimestamp()
  });

  return conversationRef.id;
}

// Add message to existing conversation
export async function addMessage(
  conversationId: string,
  text: string,
  role: 'user' | 'assistant'
) {
  // Add message
  await addDoc(collection(db, `conversations/${conversationId}/messages`), {
    text,
    role,
    timestamp: serverTimestamp()
  });

  // Update conversation's updatedAt
  await updateDoc(doc(db, 'conversations', conversationId), {
    updatedAt: serverTimestamp()
  });
}

// Delete conversation and all messages
export async function deleteConversation(conversationId: string) {
  // Delete all messages first
  const messagesRef = collection(db, `conversations/${conversationId}/messages`);
  const messagesSnapshot = await getDocs(messagesRef);

  await Promise.all(
    messagesSnapshot.docs.map(msgDoc => deleteDoc(msgDoc.ref))
  );

  // Delete conversation
  await deleteDoc(doc(db, 'conversations', conversationId));
}

// Get all messages for a conversation (one-time fetch for export)
export async function getConversationMessages(conversationId: string) {
  const q = query(
    collection(db, `conversations/${conversationId}/messages`),
    orderBy('timestamp', 'asc')
  );
  const snapshot = await getDocs(q);
  return snapshot.docs.map(msgDoc => ({
    id: msgDoc.id,
    ...msgDoc.data()
  }));
}
