import type { Conversation, FirestoreMessage } from '@/types/firestore';

export function exportAsJSON(conversation: Conversation, messages: FirestoreMessage[]) {
  const data = {
    title: conversation.title,
    createdAt: conversation.createdAt.toDate().toISOString(),
    messages: messages.map(m => ({
      role: m.role,
      text: m.text,
      timestamp: m.timestamp.toDate().toISOString()
    }))
  };

  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `${sanitizeFilename(conversation.title)}-${Date.now()}.json`;
  link.click();
  URL.revokeObjectURL(url);
}

export function exportAsMarkdown(conversation: Conversation, messages: FirestoreMessage[]) {
  const lines = [
    `# ${conversation.title}`,
    '',
    `생성일: ${conversation.createdAt.toDate().toLocaleString('ko-KR')}`,
    '',
    '---',
    '',
    ...messages.map(m => {
      const role = m.role === 'user' ? '사용자' : 'AI';
      const time = m.timestamp.toDate().toLocaleTimeString('ko-KR', {
        hour: 'numeric',
        minute: '2-digit',
        hour12: true
      });
      return `**${role}** (${time})\n\n${m.text}\n`;
    })
  ];

  const blob = new Blob([lines.join('\n')], { type: 'text/markdown' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `${sanitizeFilename(conversation.title)}-${Date.now()}.md`;
  link.click();
  URL.revokeObjectURL(url);
}

function sanitizeFilename(name: string): string {
  return name.replace(/[^a-zA-Z0-9가-힣\s-]/g, '').replace(/\s+/g, '-').slice(0, 50);
}
