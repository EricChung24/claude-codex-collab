# Contributing to SoCollab

<p><a href="CONTRIBUTING.md">繁體中文</a> | <b>English</b></p>

Thanks for wanting to help! This guide explains how to run SoCollab on your own computer, how to test it and how to send a PR. If anything is unclear or you get stuck, just open an [Issue](https://github.com/EricChung24/socollab/issues) and ask. English or Chinese is fine.

By taking part in this project, you agree to follow the [Code of Conduct](CODE_OF_CONDUCT.md).

## Ways to help

- **Report a problem**: open an Issue with the "bug report" template, including your OS (Windows / Mac / Linux), `node --version` and the output of `node collab.mjs doctor`.
- **Suggest an idea**: open an Issue with the "feature request" template.
- **Improve the docs**: typos or unclear parts of the READMEs are welcome as direct PRs. If you change one README, please update the other language too (or say in the PR that you couldn't, and someone will).
- **Write code**: look for Issues labelled `good first issue` or `help wanted`, or open an Issue first to say what you'd like to do.

Especially welcome: reports from trying it on a real Windows or Mac (most testing so far has been on Linux with fake AIs).

## Running it locally

You need **Node.js 20 or later**. The project has **no dependencies**, so there's no `npm install`.

```bash
git clone https://github.com/EricChung24/socollab.git
cd socollab
node collab.mjs doctor      # health check
node collab.mjs ui          # open the launcher
```

Development and testing **don't need a Claude Code or Codex sign-in and use no quota**: tests use the built-in fake AI (`--mock`, which is only for development and automated tests and is not shown in the UI).

```bash
node collab.mjs --mock --auto-close --claude-workers 1 --codex-workers 2 -w /tmp/try "Make a hello web page"
```

To have the launcher's Start button run the fake AI too, set the environment variable `COLLAB_TEST_MOCK=1` before starting it and send `mock: true` (this is what the automated tests do).

## Testing

Before sending a PR, please run at least these:

```bash
npm test                      # same as the four lines below
node scripts/test-server.mjs  # dashboard server: pass code, local only, an error doesn't close everything
node scripts/test-sfx.mjs     # sounds: silent until a click, switch and volume, replay gate, every sound can be made
node scripts/test-smoke.mjs   # case IDs, sub-agents, approval, PDF report
node scripts/test-stop.mjs    # emergency stop and cool-down really close the whole process tree
node scripts/test-close.mjs   # close-out: every step visible, the PDF opens, thousands of files don't freeze it
node scripts/check-timeouts.mjs  # every wait has a time limit
npm run test:browser          # opens a real browser and presses every button (needs npm i --no-save playwright && npx playwright install chromium)
npm run test:english          # English mode: a whole run; no Chinese in the terminal, files, PDF or screens (screens need jsdom)
```

Also:

- If you changed the screens (dashboard, launcher, phrase table), run the optional UI test. It finds Chinese left in English mode and checks the replay timeline: `npm i --no-save jsdom && node scripts/test-ui.mjs` (run `node scripts/build-pages.mjs` first to regenerate the demo). To give a sentence built in code its own English, use `data-en="English"` (for attributes, `data-en-placeholder`, `data-en-title`).
- If you changed the layout: add `#overlap` to the demo page address (`#overlap=33` on the replay page) and check the result at the bottom left at desktop and phone widths, in both languages. It should read `covered=0 clipped=0`. Add `#align` (or `#overlap-align=8`) to also find blocks that are a few pixels off.
- If you changed how the dashboard updates: `npm run bench` measures the delay from AI output to the screen.
- If you changed the octopus animation at the top of the README: `node scripts/contrib-octopus.mjs --demo --out /tmp/octo` draws it once from fake data (no network); open `/tmp/octo/socollab-octopus.svg` in a browser.
- If you changed a `.mjs` file, run `node --check file.mjs` first to catch syntax errors.
- If you changed the launcher or dashboard, click through it once with `node collab.mjs ui`; check motion with "Motion: off" and with the system's "reduce motion" setting too.
- If you changed the PDF report, open the PDF in `.collab/reports/` and check the layout of every page and that Chinese text doesn't turn into boxes.
- **Every version bump, look at the intro page** (`lib/landing.mjs`, the site's home page): are new features in the feature cards and steps, and are the install and usage notes still right? Check the README feature list and screenshots too. Then set `LANDING_CHECKED` to the new version, and add any big new feature to `LANDING_FEATURES`. `npm test` fails if you forget.
- If you changed something the demo page uses, regenerate `docs/` with `node scripts/build-pages.mjs`, then copy `docs/demo.html` to `dashboard-preview.html`.

## Branch and PR flow

1. Fork the project (or branch directly if you have access) and create a branch from the latest `main` with a name that says what it does, for example `fix/windows-stop` or `feat/pdf-cover`.
2. One PR, one change. Smaller changes are easier to review.
3. Write the PR description using the template: **before**, **after**, how it was done, how it was tested.
4. If there's a matching Issue, write `Closes #12`.
5. It's merged once someone has reviewed it and the tests pass.

## Release checklist (every release)

This list exists to stop the "it passed here but broke on your computer" kind of bug. Tick every item before merging; if any item isn't done, don't merge.

1. **All automated tests pass**: the `test` check on GitHub is green on **Windows, macOS and Linux** (`.github/workflows/test.yml`). It runs the full flow with the fake AI (including close-out and the PDF), then opens a real browser and **presses every button once** on the launcher, the dashboard, the PM panel and the closed-out panel. A button with no response, or any script error on the page, fails it.
2. **Also run locally**: `npm test` and `npm run test:english`; with Playwright installed, also `npm run test:browser`.
3. **No silent waits**: `node scripts/check-timeouts.mjs` passes. Anything new that waits on something else (an external program, git, tests, a network request) must have a time limit and say why when it runs out. Waits that are meant to wait for you (such as an interactive login) get a `// no-timeout: reason` comment on the line before.
4. **Every button responds**: a new button must show something right away (progress, a message or the result); when it can't act, it says why. Anything slow shows each step, in the page and in the terminal.
5. **Switches for new features**: big features that change the flow are off by default and can be turned on from the launcher and the command line.
6. **Docs**: `CHANGELOG.md` and `CHANGELOG.en.md` have the same number of items and the English one has no Chinese; both READMEs change together; check the intro page and update `LANDING_CHECKED`.
7. **Deploy**: after merging, wait for GitHub Pages to deploy, then open the site and confirm the new version.

## Requirement case IDs (A01, A02…)

Every requirement in SoCollab has a fixed case ID that both AIs and people use to stay aligned:

- Format: one capital letter plus two digits, for example `A01`, `A02`, `B01`. **The letter is the module** (grouped by feature, for example A Screens & front end, B Back end & API) and the number is the order inside the module, starting from 01 in each module. Module names live in `.collab/MODULES.md` in the work folder.
- **Existing IDs are never changed or renumbered**; new requirements continue after the last one in the same module (B03, B04…). Don't reuse the ID of a removed requirement.
- The spec, the task list, the sub-agent split, review comments, the PM's explanations and the PDF traceability table all use the same ID.
- When writing an Issue, PR or commit message about a requirement, include its ID too, for example `A03: switch to a blue theme`.

## English translation

The English interface comes from the phrase table in `lib/i18n-en.mjs`, one line per phrase: `中文 => English`.

- A line starting with `=` only replaces an exact whole-string match (good for short words, such as `=完成 => Done`).
- Other lines are replaced wherever they appear inside a string, longest first.
- Patterns with numbers or times (such as 「第 3 棒」 or 「2 分 5 秒」) live in `PAT` in `lib/i18n.mjs`.
- If you see Chinese left on an English screen, add that phrase to the table. Content the AIs write themselves (plans, review notes) doesn't need the table; the AIs write it in the chosen language.
- AI content sits inside `translate="no"`; for words the system adds inside it (such as a table header it builds), put `translate="yes"` on that element and it gets translated as usual.

## Code style

- **No dependencies.** Build what you need with Node's built-in modules (this is why SoCollab works right after unzipping).
- ES modules (`.mjs`), two-space indentation, double-quoted strings, semicolons at the end of statements.
- User-facing text is in **plain Traditional Chinese** without jargon (the English README is the exception). Code comments should explain "why".
- The launcher and dashboard pages live in `String.raw` templates: the page JavaScript must not use backticks or `${` (unless you deliberately want to inject a server-side value).
- Animate only `transform` and `opacity`, and stop under `body.still` (motion off) and `prefers-reduced-motion`.
- The launcher and dashboard listen only on `127.0.0.1` and need the access token in the URL; any new API must check the token too (public files such as the font are the exception).
- The characters (the octopus and the cloud) are original pixel art. Please don't add any company's official logo or mascot.

## Security: never include secrets

- **Never put keys, passwords, tokens or sign-in credentials in code, tests, Issues, PRs or screenshots.** SoCollab itself never touches passwords; sign-in is left to `claude` and `codex`.
- Don't commit `.env`, private keys or cloud account settings.
- If you find a security problem, please don't open a public Issue with details: open an Issue that only says "security problem, need private contact" (no details), and we'll arrange a private way to talk.

## License

Contributions are released under the [MIT License](LICENSE). The SoCollab name and logo (`assets/`) are the project owner's brand and are not covered by the MIT license; the Huninn font is under SIL OFL 1.1 (see `fonts/OFL.txt`); the interface icons are Lucide (ISC, see `third_party/lucide/LICENSE`). To add a new small icon, pick one from Lucide and add it to `lib/icons.mjs`; please don't use icons with unclear licenses.
