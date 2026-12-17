# Quiet workspace header
The hamburger disclosure, current page icon/name, and permission-gated Nouveau
are inline in a transparent strip. The main sidebar no longer repeats Tacivora
branding or a colored demo badge. Fictional data status is still indicated.
The handover guide is available under settings and account help.
No server code, public marketing, security headers, or routes changed.

Run `bash ops/release/quiet-header/rebuild.sh <new scratch directory>` to
rebuild from the exact previous workspace and pin the new artifact checksums.
The previous Pages deployment e32eca2e-e7c0-4531-89de-5767ae0555d2 remains
available for workspace rollback, without backend or data changes.
