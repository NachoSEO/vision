import { useMemo } from "react";
import { marked } from "marked";
import DOMPurify from "dompurify";
import type { ChatMessage } from "../../shared/types";

interface Props {
  message: ChatMessage;
}

marked.setOptions({
  breaks: true,
  gfm: true,
});

export default function MessageBubble({ message }: Props) {
  const isUser = message.role === "user";
  const isError = message.text.startsWith("Error:");

  const sanitizedHtml = useMemo(() => {
    if (isUser || !message.text) return null;
    const rawHtml = marked.parse(message.text) as string;
    return DOMPurify.sanitize(rawHtml);
  }, [message.text, isUser]);

  if (isUser) {
    return (
      <div className="flex justify-end">
        <div className="max-w-[85%] bg-blue-600 text-white rounded-2xl rounded-br-md px-3 py-2 text-sm">
          {message.text}
        </div>
      </div>
    );
  }

  return (
    <div className="flex justify-start">
      <div
        className={`max-w-[85%] rounded-2xl rounded-bl-md px-3 py-2 text-sm ${
          isError
            ? "bg-red-50 text-red-700 border border-red-200"
            : "bg-white text-gray-800 border border-gray-200"
        }`}
      >
        {sanitizedHtml ? (
          <div
            className="prose prose-sm max-w-none [&_pre]:bg-gray-100 [&_pre]:p-2 [&_pre]:rounded [&_pre]:overflow-x-auto [&_code]:text-xs [&_p]:my-1 [&_ul]:my-1 [&_ol]:my-1 [&_li]:my-0"
            dangerouslySetInnerHTML={{ __html: sanitizedHtml }}
          />
        ) : (
          <span className="text-gray-400">...</span>
        )}
      </div>
    </div>
  );
}
