import type { Meta, StoryObj } from "@storybook/react-vite";
import { NobarPanel } from "@/components/player/NobarPanel";
import { CLOSE, type ServerMessage } from "@/lib/nobar";
import { clearNobarSession, saveNobarSession } from "@/lib/nobar-session";

const ROOM = "ABCDEFGH";

/** Mengganti WebSocket dengan balasan tetap, lalu menyambung otomatis lewat sesi tersimpan. */
const withRoom = (reply: (ws: WebSocket) => void) => () => {
  const original = window.WebSocket;
  class FakeSocket extends EventTarget {
    static OPEN = 1;
    readyState = 1;
    onopen: (() => void) | null = null;
    constructor() {
      super();
      setTimeout(() => {
        this.onopen?.();
        reply(this as unknown as WebSocket);
      });
    }
    send() {}
    close() {}
  }
  window.WebSocket = FakeSocket as unknown as typeof WebSocket;
  saveNobarSession({ room: ROOM, mediaKey: "movie:550", name: "Dina", at: "1:1", following: true });
  return () => {
    window.WebSocket = original;
    clearNobarSession();
  };
};

const push = (ws: WebSocket, message: ServerMessage) =>
  ws.onmessage?.(new MessageEvent("message", { data: JSON.stringify(message) }));

const welcome = (ws: WebSocket) =>
  push(ws, {
    type: "welcome",
    id: "b",
    role: "guest",
    media: { mediaType: "movie", id: 550 },
    state: null,
    serverNow: Date.now(),
    members: [
      { id: "a", name: "Raka", role: "host" },
      { id: "b", name: "Dina", role: "guest" },
    ],
  });

const meta: Meta<typeof NobarPanel> = {
  title: "Player/NobarPanel",
  component: NobarPanel,
  args: {
    mediaType: "movie",
    id: 550,
    season: 1,
    episode: 1,
    server: "vidrift",
    onNavigate: () => {},
    onSyncChange: () => {},
    onClose: () => {},
  },
  decorators: [
    (Story) => (
      <div className="watch max-w-[360px]">
        <Story />
      </div>
    ),
  ],
};

export default meta;
type Story = StoryObj<typeof NobarPanel>;

export const Default: Story = {
  beforeEach: withRoom((ws) => {
    welcome(ws);
    push(ws, { type: "chat", from: "a", name: "Raka", text: "Siap?" });
    push(ws, { type: "react", from: "b", emoji: "🔥" });
  }),
};

export const Loading: Story = { beforeEach: withRoom(() => {}) };

export const Empty: Story = {};

export const ErrorState: Story = {
  beforeEach: withRoom((ws) => {
    ws.onclose?.(new CloseEvent("close", { code: CLOSE.notFound }));
  }),
};
