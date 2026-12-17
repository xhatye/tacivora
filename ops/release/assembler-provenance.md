# Recovered public source

Independent builds of the active subscription page, its runtime script and CSS, sixteen informational pages, and the legal JavaScript module reproduce the published bytes. Two historical physical route shells are rebuilt from pinned public Git snapshots. The active routes and rewrite rules are unchanged. The original archive is still required for the rest of the Pages baseline; it is not in this repository.

```sh
node ops/release/pricing/build.mjs /scratch/new-pricing
node ops/release/build-information.mjs /scratch/new-information
```

When assembling the provider payload, pass `--pricing /scratch/new-pricing --information /scratch/new-information --checkout <repo root>` alongside the existing inputs. The rebuild still checks every one of the 928 deployed paths, plus both routing controls. The verified historical input can be restored locally with `restore_pages_base.py` using [the private input protocol](PRIVATE-INPUT.md). No job deploys these files.
