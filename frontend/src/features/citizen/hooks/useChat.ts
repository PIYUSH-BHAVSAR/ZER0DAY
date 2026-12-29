import { useState } from "react";
import { sendMessage } from "../api/citizenApi";
import type { Message } from "../api/contracts";
import { useMockApi } from "../api/config";
import type { Language } from "../i18n/labels";

type Turn = { message: Message; reply?: string };
export function useChat(language: Language) {
  const [session, setSession] = useState<string | null>(null);
  const [turns, setTurns] = useState<Turn[]>([]);
  const [text, setText] = useState("");
  const [loading, setLoading] = useState(false);
  const [failed, setFailed] = useState<Message>();
  function reset() {
    if (loading) return;
    setSession(null);
    setText("");
    setFailed(undefined);
    setTurns([]);
  }
  async function send() {
    if (!useMockApi || loading || !text.trim()) return;
    const message: Message =
      failed?.text === text
        ? failed
        : {
            session_id: session,
            message_id: crypto.randomUUID(),
            language,
            channel: "web",
            attachments: [],
            text,
          };
    setLoading(true);
    setFailed(undefined);
    setText("");
    setTurns([...turns, { message }]);
    try {
      const result = await sendMessage(message);
      setSession(result.session_id);
      setTurns([...turns, { message, reply: result.response_text }]);
    } catch {
      setTurns(turns);
      setText(message.text);
      setFailed(message);
    } finally {
      setLoading(false);
    }
  }
  return { turns, text, setText, loading, failed, send, reset };
}
