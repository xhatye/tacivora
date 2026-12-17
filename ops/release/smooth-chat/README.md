# Smooth side chat
Keep the last chat frame only long enough to finish its exit transition. Losing
focus, starting a closing animation, or keeping a request in flight must not
replay an unrelated workspace entrance or recreate the chat subtree.
Reduced-motion users see an immediate close. No browser storage, marketing,
service entitlement, API, ontology, or billing behavior changed.
Rebuild with `bash ops/release/smooth-chat/rebuild.sh <new scratch directory>`.
Rollback: Cloudflare Pages e4cff125-29d6-48b9-9874-6357e794cf19 only; leave Edge v83 untouched.
