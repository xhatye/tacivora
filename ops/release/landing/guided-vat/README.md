# Guided VAT demo shortcut
The source baseline is the reviewed first-paint homepage at
`ops/release/minimal/marketing/index.html`. Build the single public HTML
overlay with:
```sh
out=$(mktemp -d)
python ops/release/landing/build_hero_vat_cta.py ops/release/minimal/marketing/index.html "$out/index.html"
checksum="$PWD/ops/release/landing/guided-vat/sha256.txt"
(cd "$out" && sha256sum --strict -c "$checksum")
```
Apply to a complete, verified Pages candidate as `/index.html` only. Keep the
existing first-paint content, device screenshots and canonical controls intact.
The 90-second label identifies the fictional guided exercise, not a time-saving
or service-level promise for a real cabinet. No new analytics, API route, or
account flow is added. Roll back to R15 if necessary.
