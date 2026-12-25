# Tracking upstream

The default branch for Better Warden Extension is **better-warden-extension**. The inherited main branch is separate. The compatibility target is the latest stable browser release with a published Chrome OSS archive. A new upstream commit is a review signal, not a reason to run unreviewed code inside a password manager.

From the patches directory run:

~~~sh
node tools/release.cjs --check
~~~

This read-only check compares the [tested version](upstream.json) with upstream browser tags. Exit code 0 means the newest numeric tag matches. Code 2 means investigate a difference. A tag can precede its release. Confirm publication on the [release page](https://github.com/bitwarden/clients/releases) before changing any pins.

## Maintainer checklist

1. Review upstream browser and shared vault changes, release notes, security fixes and licensing. Check the tag commit and official OSS Chrome SHA-256 against GitHub release metadata.
2. Work on a dedicated branch in this fork. Bring in the release tree, preserving the fork documentation and tools. Keep the upstream license notices. Never target the upstream repository with maintenance PRs.
3. Compare each modified file, Angular binding slot, module alias, selector and authentication path. Update the version, hashes and fixtures only after review. Missing or ambiguous anchors must fail the build.
4. Run the [clean build and test suite](BUILD.md). Compare both menu renderers and the login update prompt. Check keyboard navigation, stale search cancellation, hidden fields, explicit passkey fallback and mismatched origins. Review permission changes and refresh example screenshots with synthetic data.
5. Publish the evidence in a pull request against the better-warden-extension branch. If any check fails, keep the previous pin, call out security implications and describe the blocker. Never ship untested updates to installed extensions.

## Compatibility record

| Upstream browser | Build | Synthetic tests | Live vault |
| --- | --- | --- | --- |
| 2026.11.2 | Chrome OSS | Passed on Windows with Chromium | Untested |

The test harness is version-specific. Reassess it when upstream changes. No GitHub Actions credits are required.
