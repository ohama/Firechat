import Markdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { CodeBlock } from './CodeBlock';

interface MarkdownMessageProps {
  content: string;
}

export function MarkdownMessage({ content }: MarkdownMessageProps) {
  return (
    <Markdown
      remarkPlugins={[remarkGfm]}
      components={{
        code: CodeBlock,
      }}
      className="prose prose-sm dark:prose-invert max-w-none"
    >
      {content}
    </Markdown>
  );
}
