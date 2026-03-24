// Messages between side panel and service worker
export type PanelToWorkerMessage =
  | { type: "send_chat"; message: string }
  | { type: "new_session" }
  | { type: "get_status" };

export type WorkerToPanelMessage =
  | { type: "delta"; text: string }
  | { type: "done"; sessionId: string; text: string }
  | { type: "error"; message: string }
  | { type: "connection_status"; connected: boolean }
  | { type: "session_cleared" };

// Messages between service worker and native host
export type ToNativeMessage =
  | { type: "chat"; message: string; screenshot: string; sessionId?: string }
  | { type: "new_session" }
  | { type: "ping" };

export type FromNativeMessage =
  | { type: "delta"; text: string }
  | { type: "done"; sessionId: string; text: string }
  | { type: "error"; message: string }
  | { type: "pong" }
  | { type: "session_cleared" };

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  text: string;
  screenshotUrl?: string;
  timestamp: number;
}
