# Architecture rules
- Keep Command Mode in dedicated components and hooks; Standard Chat continues using its existing provider and message pipeline.
- Validate incoming socket events before displaying or saving them; sockets reconnect only while explicitly connected and close on unmount.
- Store command settings, feeds, logs, and conversation snapshots in user-scoped Cloud tables; existing threads/messages remain the canonical chat history.
- Run browser-compatible generated code only in sandboxed iframes without same-origin permissions or network access; never execute generated code in the app origin.
- Keep the Phone Control workspace in src/components/phone, separate from chat and command pipelines; Phase 1 has no device connection or remote execution.