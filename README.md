# Better Warden Extension

**[Build the extension](patches/BUILD.md) · [See the changes](#what-changes) · [Follow updates](patches/UPDATES.md) · [Read upstream documentation](https://github.com/bitwarden/clients/tree/browser-v2026.11.2)**

An independent fork of the Bitwarden® browser extension for people who manage multiple logins on the same site. Search suggestions as you type, see which accounts have passkeys and find recently used logins first.

> **Developer preview · Chromium · Based on browser 2026.11.2 OSS**
> This fork is unaudited. Try it in an isolated profile with a disposable vault. There is no store listing or automatic extension update. Bitwarden does not sponsor or endorse this project.

## Find one account among 1,000

Both screenshots use the same 1,000 synthetic accounts in the packaged inline menu. The account we want is last in the list. In this fork, typing part of its address leaves one match.

| Upstream · start of the list | This fork · after typing a few characters |
| :--- | :--- |
| ![Upstream suggestions showing the first passkey and the start of the password section](patches/docs/dark-lit-upstream.png) | ![Filtered menu showing one match for studio plus photos](patches/docs/dark-lit-filtered.png) |

Press **/** while a suggestion has focus, type a fragment, then press **↓** to move to the results. **Esc** clears your search. Only the site's existing suggestions are searched.

## What changes

| When you… | Upstream 2026.11.2 | Better Warden Extension |
| :--- | :--- | :--- |
| Search your vault for an email | General search ordering | Exact web origin first, then other approved site matches, then the remaining results |
| Choose a login in the popup | Similar entries can look alike | See **Passkey**, **Password** or **Passkey + Password** beside the name |
| Save a passkey | Look through eligible logins | Recently used logins first, with alphabetical ties |
| Update an existing login | Scroll through candidate accounts | Search by account or username, with recent items first |
| Generate a new password | Some change forms fill only the first field | Also fill one clearly identified, empty confirmation field in the same form and frame |
| Get two automatic passkey menus | Browser and extension can compete | Conditional requests use the extension when its integration is active. Explicit sign-in keeps device fallback |

### Know what is saved

<picture>
  <source media="(max-width: 420px)" srcset="patches/docs/methods-320.png">
  <img src="patches/docs/methods-456.png" width="520" alt="Example rows for a passkey, a password, and an account with both">
</picture>

This popup layout preview uses fictional logins and the actual badge CSS. On small screens, **Both** saves space. Labels describe stored methods. A website still has to request a passkey, and the Fill button keeps its original behavior.

### Update the right account

<img src="patches/docs/update-filtered.png" width="415" alt="The packaged update prompt filtered to one fictional account">

The update prompt waits for you to choose **Update**. The search never selects an account on your behalf.

## Inside this fork

The [patches and test fixtures](patches/tools) live together under [patches/](patches/). The rest of the client tree comes from the [upstream release](https://github.com/bitwarden/clients/releases/tag/browser-v2026.11.2). The build uses the official OSS Chrome archive and checks its SHA-256 before extraction. It applies reviewed edits to that release's compiled files. Running the upstream Angular build alone produces upstream behavior.

Each release needs a compatibility review. [See how updates are checked](patches/UPDATES.md). No live credentials are needed to run the test suite.

**Contributing** · Include a small reproduction with fake accounts, browser version and expected behavior. Keep vault exports, real account screenshots, authentication data and security-sensitive reports out of public issues. [Report an ordinary bug](https://github.com/Emmanuelasika/better-warden-extension/issues/new).

**License** · Better Warden Extension additions are licensed under [GPL-3.0-only](LICENSE_GPL.txt). [Upstream licensing](LICENSE.txt) applies to the inherited tree, including separate terms for the bitwarden_license directory. The Better Warden Extension build uses the OSS distribution. Bitwarden is a trademark of Bitwarden Inc. Some upstream UI strings and artwork remain in local builds. This repository distributes source changes only.
