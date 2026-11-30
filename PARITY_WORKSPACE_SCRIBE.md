# Tacivora — application reference build, 5 November 2026

Reference: the user's signed-in Scribe welcome, home, document library, New menu and search. Lane: reference build; fresh Tacivora code and content, no pixel-equivalence claim. Capture and brief: `capture/scribe-reference/`.

| Area | 390 | 768 | 1440 | States verified |
|---|---|---|---|---|
| Compact shell | inspected | inspected | inspected | Mobile drawer, desktop sidebar, role navigation |
| Guided home | inspected | inspected | inspected | Action entry, dossier selection, operational view |
| Dossier library | inspected through shared shell | responsive layout inspected | inspected | Grid/list, search returning one dossier, status and sort controls |
| Knowledge library | inspected | shared responsive layout | inspected | Grid/list, dossier + published filter (four valid Atelier cards), title ordering |
| Document/source reader | mobile entry and source flow | shared shell | inspected | Open card, open cited source, return to card |
| Creation | inspected | shared control | inspected | New menu, save a fictional note into the chosen dossier |
| Permissions | reader home inspected | n/a | demo role switch | Reader sees three assigned dossiers; no creation or validation controls |

Observed reference patterns: concise welcome, three action cards, 240 px class sidebar, compact utility bar, single creation menu, library display switch and focused search. Tacivora retains white/gray, Mona Sans, glacier accents and its existing server/API model. The Scribe account had no documents; its populated editor was not observed and is not claimed as reproduced. No recording extension installed, no Scribe invitations sent, no paid feature activated. Tacivora's reader and illustrations are original.

Implementation: `WorkspaceHome.tsx`, `WorkspaceLibrary.tsx`, `WorkspaceCreateMenu.tsx`, `workspace-library.css`, plus integration in `App.tsx`. Existing operational dashboard is under “Suivi du cabinet”. Search now matches authorized card titles, contents and authors. A published filter excludes invalidated cards. Existing onboarding receives restrained layout/type refinements; its server flow is unchanged.

Verification: TypeScript/server/Vite build passed; nine dashboard and activation tests passed; client-secret scan passed for 50 files and 14 secret variables. Local production preview console: no errors observed. Source scan found no Scribe-domain references in the client or bundle. No pixel diff is applicable to this reference build. Physical mobile devices, a new real-account onboarding and the complete real-data pilot are not claimed as tested by this visual delivery.

Constraints preserved: `realDataAllowed=false`, prices 149/299 EUR HT, payment and billing deferred, legal/operator details pending, no new model calls or third-party services.

## Published verification

Deployment `dpl_2z3ghHhKqCyB5ntCeXU3VCJsKHxe` reached READY and was promoted to https://www.tacivora.com. Public `/demo` displays the new home; the live library's Atelier Lumière + Validées filters return four fiches. No live browser console errors observed. HTTP checks: home/demo/health 200; private state 401 without a session; health retains `realDataAllowed=false`.

Final live screenshots: `capture/scribe-reference/rebuild/home-live.png` and `library-live.png`. Previous deployment for rollback: `dpl_791BdA8Xadm6QxdnTKC2Ba7k3qdx`.
