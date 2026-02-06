import { onRequest } from 'firebase-functions/v2/https';
import { defineInt } from 'firebase-functions/params';
import * as admin from 'firebase-admin';
import OpenAI from 'openai';
import type { ChatRequest, ChatChunk } from './types.js';

// Initialize Firebase Admin if not already initialized
if (!admin.apps.length) {
  admin.initializeApp();
}

// Runtime parameters
const timeoutSeconds = defineInt('CHAT_TIMEOUT_SECONDS', { default: 300 });

// Initialize OpenAI client
const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

export const chatCompletion = onRequest(
  {
    timeoutSeconds,
    cors: true,
  },
  async (request, response) => {
    // Only accept POST requests
    if (request.method !== 'POST') {
      response.status(405).json({ error: 'Method not allowed' });
      return;
    }

    // Verify Firebase Auth token
    const authHeader = request.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      response.status(401).json({ error: 'Unauthorized: Missing auth token' });
      return;
    }

    try {
      // Verify the token
      const idToken = authHeader.split('Bearer ')[1];
      await admin.auth().verifyIdToken(idToken);
    } catch (error) {
      console.error('Auth verification failed:', error);
      response.status(401).json({ error: 'Unauthorized: Invalid token' });
      return;
    }

    const { messages, conversationId } = request.body as ChatRequest;

    // Validate request data
    if (!messages || !Array.isArray(messages) || messages.length === 0) {
      response.status(400).json({ error: 'Messages array is required' });
      return;
    }

    if (!conversationId) {
      response.status(400).json({ error: 'Conversation ID is required' });
      return;
    }

    try {
      // Set headers for Server-Sent Events
      response.setHeader('Content-Type', 'text/event-stream');
      response.setHeader('Cache-Control', 'no-cache');
      response.setHeader('Connection', 'keep-alive');

      // Create OpenAI streaming completion
      const stream = await openai.chat.completions.create({
        model: 'gpt-4o-mini',
        messages: messages.map((msg) => ({
          role: msg.role,
          content: msg.content,
        })),
        stream: true,
        stream_options: { include_usage: true },
      });

      // Stream chunks to client
      for await (const chunk of stream) {
        const delta = chunk.choices[0]?.delta;
        const usage = chunk.usage;

        // Send content chunk
        if (delta?.content) {
          const chatChunk: ChatChunk = {
            content: delta.content,
            done: false,
          };
          response.write(`data: ${JSON.stringify(chatChunk)}\n\n`);
        }

        // Send final chunk with usage info
        if (usage) {
          const finalChunk: ChatChunk = {
            content: '',
            done: true,
            usage: {
              prompt_tokens: usage.prompt_tokens,
              completion_tokens: usage.completion_tokens,
              total_tokens: usage.total_tokens,
            },
          };
          response.write(`data: ${JSON.stringify(finalChunk)}\n\n`);
        }
      }

      response.end();
    } catch (error) {
      console.error('OpenAI API error:', error);
      const errorMessage = error instanceof Error ? error.message : String(error);

      // If headers not sent yet, send error response
      if (!response.headersSent) {
        response.status(500).json({
          error: 'Failed to generate chat completion',
          details: errorMessage
        });
      } else {
        // If streaming already started, send error as SSE event
        const errorChunk: ChatChunk = {
          content: `Error: ${errorMessage}`,
          done: true,
        };
        response.write(`data: ${JSON.stringify(errorChunk)}\n\n`);
        response.end();
      }
    }
  }
);
