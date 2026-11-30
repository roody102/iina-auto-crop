# GitHub setup

> Historical record from the preparation of 1.5.0. Status statements and pending steps describe that stage, not the current release. See the [publication report](../../PUBLICATION.md) for the final outcome.

Current status (2026-11-29): user reports roody102/iina-auto-crop created. Public author: roody102; license: MIT. Account/repository creation instructions below are retained for reference.
## Account
Create a personal account at [github.com/signup](https://github.com/signup). A free account is sufficient for this project. Choose a public username, verify your email and enable two-factor authentication. Keep recovery codes yourself; never put passwords, access tokens or codes in the repository or chat.

Official guide: [creating an account](https://docs.github.com/en/account-and-profile/how-tos/account-management/creating-an-account-on-github).

## Repository
After the account is ready, create a repository named **iina-auto-crop**. Start private while reviewing the staged content. Do not initialize it with another README or license if importing these files.
Use this description:
“Automatically removes top and bottom black bars in IINA for macOS, with optional Forced Crop for ultrawide viewing.”

Suggested topics: iina, iina-plugin, macos, ultrawide, autocrop, black-bars, video.

The username/repository pair will supply ghRepo in Info.json. Decide the public author name separately; it may be a chosen public handle.

## Updates
IINA documents ghRepo and an increasing integer ghVersion for GitHub updates:
[development guide](https://docs.iina.io/pages/dev-guide.html) and
[distribution guide](https://docs.iina.io/pages/creating-plugins.html).
RC.3 sets ghRepo to roody102/iina-auto-crop and ghVersion to 1. See [verified update behavior](../../UPDATES.md). Native update testing remains blocked by private repository visibility.

Before publishing:
1. Keep the configured ghRepo and increase ghVersion for each distributed update.
2. Test installing an older candidate from the repository, then a newer candidate with an increased counter.
3. Check that IINA offers the update and that preferences/data survive.
4. Do not assume GitHub's prerelease checkbox alone separates beta updates from stable users. Test the actual update path; keep experimental code off the stable distribution path.
5. Set final version 1.5.0, build and verify the exact source/tag/package correspondence.

## Publication
After all gates pass, make the repository public and create the release with the installer and its SHA-256 checksum. Submit a listing request to [IINA's plugin list](https://iina.io/plugins/). List fields should match the actual repository and plugin identifier; do not submit placeholders.

Reddit outreach comes after initial external installations, with authorship disclosed and community rules checked.
