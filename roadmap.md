# Command Mode upgrade
- [x] Add mode navbar and monitoring workspace with streams, map, event log, and command bar.
- [x] Connect validated WebSocket events, camera highlights, alert audio, and voice waveform.
- [x] Add user-owned camera, log, conversation, context, and shortcut storage and settings drawer.
- [x] Render safe code previews and structured telemetry in chat messages.
- [x] Test authenticated flows, event handling, persistence, and desktop/mobile layouts.
- [ ] Verify actual live streams and real microphone transcription — needs user devices and server URLs.

# Phone Control Phase 1 verification
- [ ] Add ?mode=phone with truthful disconnected state and disabled controls; check desktop/mobile and mode switching.
- [ ] Inspect and fix Android source/build configuration; deliver a revised standalone ZIP with CI and instructions.
- [ ] Run available web tests and source checks; clearly distinguish them from unrun Android compilation/device tests.
- [ ] Android CI build and real-device tests — waits for the owner to run the workflow and install the APK.
- [ ] Phase 2 — waits for the owner to reply OK.