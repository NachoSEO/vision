import { useState, useEffect, useCallback, useRef } from "react";
import type { ChatMessage, WorkerToPanelMessage } from "../../shared/types";

export function useChat() {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isConnected, setIsConnected] = useState(false);
  const [connectionError, setConnectionError] = useState("");
  const pendingTextRef = useRef("");
  const sessionIdRef = useRef<string | null>(null);

  useEffect(() => {
    // Check initial status
    chrome.runtime.sendMessage({ type: "get_status" }, (response) => {
      if (response?.connected) setIsConnected(true);
      if (response?.error) setConnectionError(response.error);
    });

    // Listen for messages from service worker
    const listener = (msg: WorkerToPanelMessage) => {
      switch (msg.type) {
        case "delta":
          pendingTextRef.current += msg.text;
          setMessages((prev) => {
            const last = prev[prev.length - 1];
            if (last?.role === "assistant" && last.id === "pending") {
              return [
                ...prev.slice(0, -1),
                { ...last, text: pendingTextRef.current },
              ];
            }
            return prev;
          });
          break;

        case "done":
          sessionIdRef.current = msg.sessionId;
          chrome.storage.session.set({ sessionId: msg.sessionId });
          // Finalize the pending message
          setMessages((prev) => {
            const last = prev[prev.length - 1];
            if (last?.role === "assistant" && last.id === "pending") {
              return [
                ...prev.slice(0, -1),
                {
                  ...last,
                  id: `msg-${Date.now()}`,
                  text: pendingTextRef.current || msg.text,
                },
              ];
            }
            return prev;
          });
          pendingTextRef.current = "";
          setIsLoading(false);
          break;

        case "error":
          setMessages((prev) => {
            // Remove pending message if exists
            const filtered = prev.filter((m) => m.id !== "pending");
            return [
              ...filtered,
              {
                id: `err-${Date.now()}`,
                role: "assistant",
                text: `Error: ${msg.message}`,
                timestamp: Date.now(),
              },
            ];
          });
          pendingTextRef.current = "";
          setIsLoading(false);
          break;

        case "connection_status":
          setIsConnected(msg.connected);
          setConnectionError((msg as any).error || "");
          break;

        case "session_cleared":
          sessionIdRef.current = null;
          chrome.storage.session.remove("sessionId");
          break;
      }
    };

    chrome.runtime.onMessage.addListener(listener);
    return () => chrome.runtime.onMessage.removeListener(listener);
  }, []);

  const sendMessage = useCallback(
    (text: string) => {
      if (!text.trim() || isLoading) return;

      // Add user message
      const userMsg: ChatMessage = {
        id: `user-${Date.now()}`,
        role: "user",
        text: text.trim(),
        timestamp: Date.now(),
      };

      // Add pending assistant message
      const pendingMsg: ChatMessage = {
        id: "pending",
        role: "assistant",
        text: "",
        timestamp: Date.now(),
      };

      setMessages((prev) => [...prev, userMsg, pendingMsg]);
      setIsLoading(true);
      pendingTextRef.current = "";

      chrome.runtime.sendMessage({ type: "send_chat", message: text.trim() });
    },
    [isLoading]
  );

  const newSession = useCallback(() => {
    setMessages([]);
    setIsLoading(false);
    pendingTextRef.current = "";
    sessionIdRef.current = null;
    chrome.storage.session.remove("sessionId");
    chrome.runtime.sendMessage({ type: "new_session" });
  }, []);

  return { messages, isLoading, isConnected, connectionError, sendMessage, newSession };
}
