# Tacivora : finitions de l’espace et de la démo

This release extends the verified chat-centered release. The interface preserves
the existing data and authentication paths, plan entitlements and the prior rule
that ontology actions require confirmation. Real documents and client accounts
are not needed to verify the changes.

- The full Chat page and the Matrix use the available frame height. On wide
  screens the main view and the chat share surface geometry and a narrow gap.
  Navigation preserves the mounted conversation, keyboard access and draft.
- The guided tour follows distinct screens and real controls. The chat waiting
  indicator is restrained and respects reduced-motion preferences.
- In the public demo, a bounded provider timeout does not retry the same request
  or fabricate a result. The authenticated request and voice defaults stay the
  same. The compatible Edge rollback preserves the proposal safety controls.
- No new plan, paid model, charge, real-data consent, or processor is activated.

## Verification

Run the workspace recipe with a new scratch directory. The checked UI manifest
lists only namespaced workspace artifacts; the three HTML wrappers are updated
only to those entry points. Build both existing Supabase profiles and compare
`ops/release/brief/{off,opt-in}.sha256`.

Rollback: restore the verified preceding Pages deployment on the existing
project. After new deadline-removal drafts exist, use a verified compatible
reader bundle for an emergency server rollback rather than an older function
that ignores the preview marker. Deployment rollback never changes database rows.

Public Pages overlay: run `python ops/release/polish/build_public_first_paint.py
VERIFIED_R5_PAGES_TREE NEW_OVERLAY` and compare the four files with
`public-overlay.sha256`. Retain the active hero and booking destination;
verify the first paint at throttled speed. The two pages use plain data
protection links, not a seal or an assertion of RGPD certification. The private
verified assets are still necessary for the complete static archive rebuild.
