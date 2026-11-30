# Graphical system verification — 5 November 2026

The previous reference build is now governed by `src/workspace-system.css`, imported after legacy application styles. Values below were measured from the visible Scribe session and checked against computed styles in Tacivora's production preview. This is a reference adaptation with Tacivora's own Mona Sans, light palette, imagery and content, not a pixel-identical Scribe reproduction.

| Component | Scribe observed | Tacivora verified |
|---|---|---|
| Sidebar | 240 px | 240 px |
| Utility bar | 64 px class / 32 px controls | 64 px / 32 px New control |
| Navigation type | 14 / 20 px, 400/700 | 14 / 20 px, regular/semibold |
| Navigation row | 28 px | 32 px, 44 px on mobile (deliberate usability adaptation) |
| Main title | 24 px class | 24 / 32 px |
| Compact controls | 14 px, 32 px high, radius 6 | 14 px, 32 px high; radius 8 for Tacivora |
| Primary action card | 312 × 378.17 px | 312 × 377.33 px |
| Action-card padding | 24 px | 24 px |
| Action-card button | 40 px high, width 262.67 px | 40 px high, width 262.67 px |
| Card grid gap | 24 px | 24 px |
| Small metadata | 12 px class | 12 / 16 px |
| Main document content | not observable in empty Scribe account | 16 / 28 px, 960 px dialog |

Spacing scale: 8, 16, 24, 32, 40 px. A common 8 px component radius, neutral border, restrained menu/hover shadow, 160 ms color transitions and 2 px visible focus ring now govern the main workspace components. Mobile controls grow to at least 44 px; search text inputs use 16 px. Reduced-motion preference removes transitions.

Changes: less oversized greeting, duplicate wide home search removed (sidebar search and Ctrl K preserved), bounded action cards, readable metadata, consistent button/field sizing, unified reader and operational panel typography. No accounts, backend/API behavior, permissions, AI, prices, payment or real-data settings modified.

Verification: server/TypeScript/Vite builds passed, client-secret scan passed. At 1440 px the sidebar, title, cards, buttons and grid were measured and saved in `capture/scribe-reference/system-validation.json`. At 768 px all three cards share the same height and their button content fits; no horizontal document overflow. At 390 px all library selects and layout controls measure 44 px high; no horizontal document overflow. Library navigation, New menu, keyboard focus (2 px blue outline), Escape dismissal and fiche reader checked. Source observations are saved in `measured-components.json` and `measured-home.json`. No pixel-parity percentage is claimed.

Published: dpl_HVHYU6iQy4tKVWjo7d2qNjG1t7k3 reached READY and was promoted to www.tacivora.com. Live computed values: sidebar 240, bar 64, nav type 14, card 312, gap 24 px. No console errors observed. Health 200 with realDataAllowed=false; private state 401 without a session. Proof: capture/scribe-reference/rebuild/system-live.png. Previous release: dpl_2z3ghHhKqCyB5ntCeXU3VCJsKHxe.
