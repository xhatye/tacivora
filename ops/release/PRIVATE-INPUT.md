# Optional offline restoration of a private Pages base

This helper only checks local files and restores a historical input. It cannot
retrieve credentials, fetch remote releases, run extracted code or deploy.
It does not recover editable source or make a public checkout self-contained.

Use an isolated, single-writer Linux scratch directory outside the checkout.
If a protected store is approved, keep the exact versioned parts, reference
and lock together as **private** immutable assets. Do not select a mutable
`latest` version or share these inputs in public releases, logs, artifacts,
caches, PR jobs or unreviewed workflows. Only a separate, trusted job should
have read-only access. Ensure any downstream release process publishes the
verified assembled site, never this staging directory or its private inputs.

The original Pages reference uses the same format as `check_pages.py`, but
describes the **base**, not the final deployment. The JSON lock has this
schema (replace placeholders with independently reviewed SHA-256 values):

```json
{
  "version": 1,
  "reference_sha256": "<64 lowercase hex characters>",
  "parts": {"part-1.tar.gz": "<64 lowercase hex characters>"}
}
```

Pin the SHA-256 of the exact lock bytes independently, e.g. in a protected
environment setting. Do not derive it from a download or a PR at runtime.
Review changes to the lock and its trusted pin separately. Each part must
be a single gzip stream containing a plain POSIX ustar archive of regular
files only. The reader rejects missing or unexpected entries, links, duplicate
names, traversal, extra streams, bad digests, and oversized inputs. It accepts
up to eight 20 MiB compressed parts, 40 MiB uncompressed per part, 25 MiB per
file, 1,024 entries and 256 MiB total file content.

```sh
python ops/release/restore_pages_base.py \
  --parts "$PRIVATE_INPUT/parts" --reference "$PRIVATE_INPUT/reference.json" \
  --lock "$PRIVATE_INPUT/lock.json" --lock-sha256 "$TRUSTED_LOCK_SHA256" \
  --output "$PRIVATE_SCRATCH/verified-base"
```

Only a newly created, verified output is suitable for the workspace rebuilds
and the `--original` input of `assemble_pages.py`. Never reuse an output after
a failed command. Check the final composition separately against the published
manifest and both routing controls. The unit tests use only synthetic data.
