# Tacivora recovered editable source kit

Do not deploy. These are source inputs and a verification record, not a published-site copy or a complete December 15 checkout. Make a separate local copy of private xhatye/tacivora commit 19012cecf29c601cc7b4855abd2d27cb1649eaa5; the dashboard-overlay/ paths replace their counterparts in that new copy. The two paths listed in PROOF.json were absent in the December 2 build and should be omitted only in that separate copy. Do not edit the existing Windows checkout, the backup, or the GitHub default branch when reviewing this kit.

A clean Vite workspace build from these editable inputs reproduced all 21 December 2 JavaScript/CSS assets byte for byte with the original lockfile and the public frontend build configuration from that archived build. Public build setting values are not included here. The verified overlay is therefore the source baseline for the original dashboard, not for the later compiled release modifications.

landing-historical/ preserves the original device-hero React source and companion candidates separately. These files are evidence and reconstruction inputs; do not copy them wholesale over the workspace or assume they reproduce the final landing without the subsequent, verified release changes.

Production comparison release: Cloudflare Pages 6e22ea24, December 15. Final parity still requires moving the later landing, onboarding, AI, typography, and pricing overlays into editable source and testing the resulting frontend and its configured services. The software recovery and the prior test batches are separate.
