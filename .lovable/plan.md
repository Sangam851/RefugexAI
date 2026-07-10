
This is a very large scope — realistically 4–6 build turns. I'll ship it in phases so each phase leaves the app working. Confirm the phase order (or reshuffle) and I'll start on Phase 1.

## Phase 1 — Core visual system + shell (this turn)
- New premium design tokens in `index.css` (light/dark, refined neutrals, primary/secondary/success/warning/danger, gradients, shadows, radii, typography scale).
- Auto system theme + manual toggle.
- Install AI Elements (`conversation`, `message`, `prompt-input`, `shimmer`, `tool`) and rebuild the chat surface on them.
- New app shell with a ChatGPT/Notion-style **sidebar**: logo, search, new chat, pinned, folders (UI), chat history list, rename/delete via context menu, user profile card w/ subscription badge + storage indicator, settings shortcut. Collapsible with smooth animation.
- New **home / empty state**: animated logo, welcome, suggested + trending prompt cards, recent chats, quick actions.
- New **input bar**: rounded auto-grow textarea, attachment / image / file / voice buttons (wired where possible), drag-and-drop, character counter, send animation, stop-generating.
- Markdown rendering with `react-markdown` + `remark-gfm` + code highlighting (`react-syntax-highlighter`), tables, lists, copy button on code + messages.
- Message actions: copy, edit prompt, regenerate, like/dislike, share.
- Skeletons + shimmer "Thinking…" indicator, streaming cursor.
- Persist chat history + threads in `localStorage` (multiple conversations, rename, delete, pin). Route `/c/:threadId`.

## Phase 2 — Streaming + model layer
- Migrate edge function from Groq non-streaming to **streaming** via AI SDK (`streamText` + `toUIMessageStreamResponse`), switch client to `@ai-sdk/react` `useChat`.
- Model selector (Groq Llama 3.3, plus Lovable AI Gemini + GPT-5.5 through the gateway).
- Conversation memory (full history sent every call), system prompt preserved.

## Phase 3 — AI capabilities
- Image understanding (upload → multimodal message).
- Image generation tool (Gemini image).
- PDF / document chat (parse client-side, send as context).
- Speech-to-text (mic → `gpt-4o-transcribe`) and text-to-speech playback of replies.
- Web search tool.

## Phase 4 — Settings, polish, a11y
- Settings page: profile, theme, language, memory, privacy, export chats, delete account, API/model prefs.
- Keyboard shortcuts (⌘K search, ⌘N new chat, ⌘/ shortcuts modal), focus states, ARIA.
- Toasts, error UI with retry, offline banner, confetti on first successful reply, onboarding tour.
- Performance pass: lazy routes, code-split syntax highlighter, image `aspect-*`, `h-dvh`.

## Technical notes
- Stack stays Vite + React 18 + Tailwind + shadcn.
- Auth/profiles not requested → user card is a static local profile for now (I'll ask before adding real auth).
- All colors via semantic tokens — no hardcoded hex in components.
- Existing Groq edge function keeps working through Phase 1; swapped in Phase 2.

Reply "go" to start Phase 1, or tell me which phase to prioritize first.
