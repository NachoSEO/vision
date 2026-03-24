import { useEffect, useRef } from "react";
import type { ChatMessage } from "../../shared/types";
import MessageBubble from "./MessageBubble";

interface Props {
  messages: ChatMessage[];
  isLoading: boolean;
}

export default function ChatWindow({ messages, isLoading }: Props) {
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  if (messages.length === 0) {
    return (
      <div className="flex-1 flex items-center justify-center p-6">
        <div className="text-center">
          <div className="text-4xl mb-3">👁</div>
          <p className="text-sm text-gray-500">
            Ask anything about what you see on screen.
          </p>
          <p className="text-xs text-gray-400 mt-1">
            A screenshot is captured with each message.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 overflow-y-auto p-3 space-y-3">
      {messages.map((msg) => (
        <MessageBubble key={msg.id} message={msg} />
      ))}
      {isLoading && messages[messages.length - 1]?.text === "" && (
        <div className="flex gap-1 px-3 py-2">
          <span className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" />
          <span
            className="w-2 h-2 bg-gray-400 rounded-full animate-bounce"
            style={{ animationDelay: "0.1s" }}
          />
          <span
            className="w-2 h-2 bg-gray-400 rounded-full animate-bounce"
            style={{ animationDelay: "0.2s" }}
          />
        </div>
      )}
      <div ref={bottomRef} />
    </div>
  );
}
