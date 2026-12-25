# Build Better Warden Extension

Use a fresh directory, Node.js 24, Git, curl and a ZIP-capable tar (Windows tar or bsdtar). Run the following in a terminal. On Windows, enable long paths if your checkout needs them. A sparse checkout avoids downloading the full app workspace.

~~~sh
git clone --filter=blob:none --sparse --single-branch --branch better-warden-extension https://github.com/Emmanuelasika/better-warden-extension.git
cd better-warden-extension
git sparse-checkout set patches
cd patches
node tools/release.cjs
~~~

The last command downloads the [Chrome OSS archive](https://github.com/bitwarden/clients/releases/tag/browser-v2026.11.2), verifies the digest in [upstream.json](upstream.json), and writes **staged/**. If you already downloaded the ZIP, pass its path as the first argument. An existing staged folder stops the build. Move it aside first. Never point the builder at a browser profile.

## Test locally

The test runner uses Playwright in an isolated Chromium process. Install the test dependency in its own directory to avoid changing upstream dependencies. Run these commands from the same directory as the previous block.

~~~sh
node -e "require('fs').mkdirSync('.cache/tests',{recursive:true}); require('fs').writeFileSync('.cache/tests/package.json','{}',{flag:'wx'})"
npm install --prefix .cache/tests --ignore-scripts --no-audit --no-fund playwright@1.61.1
node .cache/tests/node_modules/playwright/cli.js install chromium
node tools/verify.cjs .cache/tests/node_modules/playwright
~~~

The setup command creates a new test project once. On a subsequent run, just run the verifier. For an existing installation supply the Playwright module directory, headless shell executable and full Chromium executable as three arguments. Keep tests offline from any real vault. The suite uses synthetic entries and a temporary browser profile. It checks both inline renderers, narrow and wide layouts, site ranking, popup code and labels, password confirmation, recent-first lists, update targeting, cancellation and explicit device fallback. The mock tests do not establish that a real website, hardware key, native messaging host or biometric login will work.

## Try it in Brave or Chrome

1. Create a separate test profile without real passwords or signed-in accounts.
2. Open **Extensions → Manage extensions**, turn on **Developer mode**, choose **Load unpacked** and select the generated **staged** directory.
3. Enable inline autofill suggestions in Better Warden Extension. Use only a disposable test vault. Keep one password manager active in that profile.
4. To update, test the new build separately, keep a rollback copy, replace the contents at the same path, then reload the extension and refresh open test pages. To remove it, use **Remove** on its extension card.

## Limits worth checking

- Passkey integration can suppress the automatic system picker even on a vault miss. An explicit device request is still supported. Keep an independent recovery route.
- Password pairing requires a visible, empty confirmation input. Ambiguous forms, explicit fill targets and late-rendered fields may need manual entry.
- Login labels use the fields available to the current view. An absent label cannot establish that an account has no password or passkey.
- The extension inherits its upstream permission set. The changes add no extension permissions. Review [the builder](tools/build.cjs) and the [pinned archive](upstream.json) before loading a local build.
