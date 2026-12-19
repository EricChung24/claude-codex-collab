# Changelog

<p><a href="CHANGELOG.md">繁體中文</a> | <b>English</b></p>

What changed in each SoCollab version, newest first. For installing and using it, see the [README](README.en.md).

## v0.28.0

- **Swarm mode (off by default)**: pick "On" under "Swarm mode" on the launcher or add `--swarm`. The planning AI acts as the queen and sends workers by module (2 even with no sub-agents set); each worker's folder holds only its own module's files plus shared files, other modules' files are left out, and changes to another module aren't put back into the main folder.
- **Each worker is checked as it lands**: once a worker is merged back, its module's tests run right away (the "Test:" line in `.collab/MODULES.md`); when all are done, the full regression suite runs, and an APPROVED from the reviewer doesn't count until it passes. The numbers stay conservative: at most 4 workers at once and 2 per AI, scheduled as a pipeline. The dashboard's split table says "🐝 Swarm", how many files each worker got and whether its module tests passed.
- **Security mode (off by default)**: pick "On" under "Security mode" on the launcher or add `--secure`. A command on the dangerous list (sudo, git push, publishing a package, ssh, running a download straight away, reading ~/.ssh…) stops the work until you look and press Continue; add your own entries in `.collab/SECURITY.md`. Claude is blocked from running these commands at all, and Codex builds inside a sandbox that can only write to the work folder.
- **More protection**: key-like strings in a ticket are hidden before it goes to an AI; links an AI makes that point outside the project are removed; new packages in `package.json`, `requirements.txt` and the like are flagged; the reviewer gets a security checklist and what was found in the last build; the dashboard stays on this computer only (`--lan` is ignored).
- **Honest limits**: commands run by Codex and Gemini can only be caught afterwards (the work stops, but the command has already run); Gemini CLI has no folder sandbox; new packages are only flagged, not judged. All of this is in the README's "Security mode" section. Also, links are never put back when helpers are merged, and the README screenshots now show the new colors, and the text in the Versions window no longer touches its edge.

## v0.27.0

- **Redesigned colors**: the pages used to pick their own background, button and tag colors, and they didn't go together. The launcher, dashboard, intro page and PDF report now share one palette (`lib/tokens.mjs`): the indigo from the logo as the main color, a few layers of neutral color for backgrounds and cards, and one color each for success, warning, danger and info. Cards are flat with thin borders; the glow and frosted glass are gone.
- **Dark, light or system**: switch at the top right (on the dashboard it's under "⋯ More"), and your choice is remembered; by default it follows your computer. The demo embedded in the intro page and other tabs of the same site switch too. Light mode uses the dark version of the logo, and dark mode the light one.
- **Buttons in only three styles**: primary (solid indigo, such as "Start" and "Send"), secondary (gray with a thin border, such as "Cool down" and "Restart") and ghost (text only, such as the toolbar); the emergency stop is solid red.
- **Tags, modules and branch lines share one set of 8 colors**, each readable on both dark and light backgrounds; the PDF uses a print version of the same colors.
- **Contrast, and no more stray colors**: every text color passes WCAG AA on both the dark and light backgrounds (`node scripts/test-colors.mjs` checks it); the code can no longer hard-code a color and must take it from the palette, and this check runs for every release. The pixel characters (octopus, cloud, star, robot) keep their colors; a character that's waiting is only slightly muted.

## v0.26.0

- **Sub-agents stop waiting on each other (pipeline, off by default)**: parts used to run in waves, and wave 2 waited for *all* of wave 1, even when it only needed one part. Pick "Pipeline" under "Sub-agent scheduling" on the launcher or add `--pipeline`: each part waits only for the parts it needs and starts as soon as they're done; each part is merged back as soon as it finishes.
- **Fewer dependencies in the plan**: with the pipeline on, the planning AI marks a dependency only when a part truly can't start without another part's finished files; a part that only needs to know an interface gets the interface written out, and both sides work at the same time (for example tests are written from the requirements alongside the feature).
- **One AI isn't overloaded**: with the pipeline, one AI runs at most 3 parts at once (change it with `--max-per-ai`); the rest queue, and the dashboard says "Queued: one AI runs at most 3 parts at once".
- **See whether splitting is worth it**: the split table shows how long each part waited and why, and a line under it gives the turn's real time, the parts' total work time and the share spent waiting; the terminal prints it too. Measured with the fake AI (`node scripts/bench-workers.mjs`): waves 4.4s with 40% waiting; pipeline 3.6s with 16% waiting; with fewer dependencies in the plan, 0% waiting.
- Helpers now copy their folders at the same time without freezing the program (they used to copy one after another); this applies to both kinds of scheduling.

## v0.25.1

- **Fixed "Close out" freezing with no message**: to build the report, the program re-read a turn's whole change record for every changed file and ran git hundreds of times. When thousands of files appeared at once (a virtual environment, for example), the whole program froze for tens of seconds or more, and the dashboard stopped responding with it. The change record is now read once and the git graph in the report takes at most 3 seconds; the same 3000 files went from a 28-second freeze to under 2 seconds.
- **Progress the moment you press it**: the close-out panel turns into a step list (send, handoff document, clean up worker copies, HTML report, PDF, done), and the terminal prints each step and how long it took. If one step takes over 45 seconds, the panel says which step and what you can do. Failures show the reason, and so does a dropped connection.
- **The PDF downloads by itself**: when close-out finishes, the PDF downloads, the panel shows where it was saved, and "Open the PDF in the browser" is there too. The dashboard stays up a little longer so you can get the PDF (60 seconds at most).
- **No silent waits**: every request from the pages gives up after 45 seconds, and the keychain and git got time limits too; the new check `scripts/check-timeouts.mjs` finds waits without a time limit. When many files appear at once, the terminal lists only the first 12.
- **Every release is tested on Windows, macOS and Linux**: GitHub runs the full flow with the fake AI (including close-out and the PDF), then opens a real browser and presses every button once; if anything fails, it isn't merged. The release checklist is in CONTRIBUTING.

## v0.25.0

- **Quality guard (fixing B doesn't break A), off by default**: it only runs if you pick "On" for "Quality guard" on the launcher or add `--guard`; when off, the flow is the same as v0.24.1.
- **Tests after every build**: first the tests of the modules the turn touched, then the whole suite (`npm test`, pytest, `go test` or `cargo test` are found automatically, or "All tests" in `.collab/MODULES.md`). If they fail, an APPROVED from the reviewer doesn't count, and the failing output goes to the builder to fix.
- **Files and interface per module**: under each module in `.collab/MODULES.md` you can write "Files", "Interface" and "Test", and the planning AI fills them in. Changes to another module's files are flagged as cross-module changes.
- **Duplicate code and lean code**: code that appears the same in two places goes to the reviewer; the builder gets lean-code rules (reuse first, only what was asked, small changes, no extra packages). Each turn's card on the dashboard has "🧪 Tests" and "⧉ Duplicates" to open.
- Tests run in the workspace with key and password environment variables removed; `--no-tests` skips them and `--test-timeout` sets the time limit per test.

## v0.24.1

- **Skills are now off by default**: unless you turn them on, the plan, split table, task list and dashboard show no skill fields, buttons or hints, and the flow is the same as v0.23.1.
- **Turn them on when you want them**: pick "On" for "AIs pick their own skills" on the launcher, or add `--skills`. The choice is saved in your settings folder and survives updates.
- **Fixed starting from the launcher in English mode**: the launcher didn't recognize the dashboard address in English, so pressing Start didn't open the dashboard (it waited 20 seconds and asked you to look in the terminal). It now opens right away in both languages.
- Once on, it works as in v0.24.0: each task gets a skill, missing ones are suggested and installed only after you press Install; the `node collab.mjs skill` command always works.

## v0.24.0

- **AIs pick their own skills**: the planning turn first checks which skills (how-to guides for a kind of work) the project's `.claude/skills`, your `~/.claude/skills` and `~/.codex/skills` have, gives each task one and tags it "(skill: name)". The AI doing the work gets those guides, whether it's Claude, Codex or Gemini; when a review rewrites the task list, the tags stay.
- **Missing ones are looked up, and installed only when you press**: when the planner thinks a skill would really help and none is at hand, SoCollab only searches trusted sources (by default the official anthropics/skills on GitHub; add GitHub repos you trust in `~/.claude-codex-collab/skill-sources.json`) and puts what it finds under "🧩 Skills" on the dashboard for you to decide. Nothing is installed automatically.
- **Scanned before installing**: every suggestion shows its source, description, license and file count, and is scanned for bundled scripts, going online, deleting files, mentions of keys or .env, and running other programs; risky ones are red and need a second confirmation. Skills install into the project's `.claude/skills`, are recorded in `.collab/skills.json`, and can be removed from the dashboard or with a command (skills you added yourself are never touched).
- **Guarded when handed to an AI**: a skill's text is wrapped with a note to follow its method toward the goal and to stop and report instead if it asks to go online, read secrets or run a bundled script. Up to 4,000 characters each, at most 3 per turn.
- New commands: `node collab.mjs skill` (list), `skill search <keyword>` (search only), `skill install <name>` (shows the scan first, installs only if you type y) and `skill remove <name>`. Skills tagged on tasks show as small pills, and the demo page has a "🧩 Skills" button to try.

## v0.23.1

- **Fixed the launcher breaking as soon as it opened**: since v0.18.0 (the custom-AI release), the launcher hit a script error on load and the code after it never ran: the template list was empty, the model menus only had "Default" and "Type my own…", accounts kept saying "Loading…", and your last choices couldn't be put back. It all works now, and your settings and templates are still there.
- The launcher's API key box only appears after you pick "Use an API key", and the sign-in method menu is in English in English mode.
- New `scripts/test-pagejs.mjs`: without a browser or any packages, it runs the scripts of the launcher, the dashboard demos and the landing pages (in Chinese and English), so a page that breaks on load can't ship again.

## v0.23.0

- **No setting up again after an update**: accounts, sign-in method, the launcher's last choices (lead, rounds, sub-agents, permissions…), the models picked for each folder, saved templates and models you added all live in `.claude-codex-collab` in your home folder, so `git pull`, a new ZIP or a fresh download never loses them. Claude, Codex and Gemini's own sign-ins were never in the SoCollab folder.
- **Old versions' things move over automatically**: old versions wrote the templates you saved into `templates.json` in the program folder (which can stop `git pull`). The first time the new version opens, it moves the templates and models you added to the settings folder, without overwriting or duplicating anything. The README has steps for "Updating from a version before v0.22.0".
- **The model menu no longer turns into a text box**: if the model you picked last time isn't in the new version's list, the menu gets an extra "(used last time)" item and keeps it selected. The model list has two layers: the built-in list in the program folder updates with SoCollab, and the ones you add go in `models.json` in the settings folder.
- **The launcher remembers you**: reopening it puts your last choices back, and the access code in its address stays the same, so old tabs keep working after a restart or update (for a new one: `node collab.mjs ui --new-token`).
- **New commands**: `node collab.mjs where` lists where each setting is kept; `node collab.mjs account import <folder>` brings settings over from an old computer, a backup or an old SoCollab folder, adding only what's missing.
- **API key mode (optional)**: plan accounts are still the default; people without a plan can switch one AI to an API key in the launcher or with `account key set <AI>`. The key goes into your computer's own safe (Windows encryption, the Mac Keychain, a Linux keyring or encrypted file), the screen only shows its last 4 characters, and only that AI's program receives it; if a key shows up in logs or on screen, it is replaced by the last 4.
- **Usage and limits**: with an API key, SoCollab says the run is billed by usage before it starts, stops at a default limit of 1,000,000 tokens (changeable, 0 = none), shows the tokens used at the top of the dashboard, and the health check says whether each AI uses its plan or a key.

## v0.22.0

- **Branch graph**: a new "🌿 Branches" button at the top. One commit per row, like VS Code, newest first; the colored lines on the left are branches, the dots are commits, forks and merges are joined by lines, and merge commits are hollow dots. The top row counts the files with uncommitted changes.
- **Click a row for details**: open it to see the full message, author, time and the files it changed, and click a file name for the line-by-line diff (in the same window as each turn's diff, with a way back to the branch graph). Switch between "Project git" and "SoCollab versions"; if the folder isn't a git project or the computer has no git, it says so.
- **Read-only**: the branch graph only runs git commands that look. It never switches branches, commits or pushes, and doesn't update git's index file; it lists up to the newest 300 commits. Saved reports (the HTML replay and the demo pages) include it, so it works offline too.
- **Labels are now pills and bullets**: branch names are bullet-shaped (pointed on the right), tags and HEAD are pills; modules and "wave 2" are bullets too, and roles, statuses, case IDs and the other labels are all pills.
- New dashboard screenshots in the READMEs (Chinese screens in the Chinese README, English in the English one); the intro page and READMEs explain the branch graph, and the demo page has a small git project to click through.

## v0.21.0

- **A dashboard that's easier to read**: the status bar, the two AI cards and each turn now show at a glance who is working, how far along it is and whether you're needed. AI cards keep only who it is and what it's doing now; the line repeating the role tag, the usual-account line and "Read the rules" once work has started are tucked away (another account still shows when used).
- **Split turns show the split table first**: each part's full report sits under "Each part's full report" and opens on click, so the same table no longer shows twice. A turn's header shows the exit code only when something went wrong.
- **On phones**: the buttons at the top sit in one row you can swipe sideways instead of wrapping into three rows; the split table puts the status on the same line as the name, on the right; tables in AI replies scroll sideways instead of breaking words into single letters; sub-agent mini cards keep only the name and status.
- Buttons share one size and corner style: "Ticket" in each turn header and "Source" at the top right look the same.

## v0.20.1

- The site's home page (intro page) now covers today's features: version points and rollback, the file map, comments on the diff, attaching files and screenshots, custom AIs, plus module case IDs (A01, B01, C01) and sub-agent labels in the feature cards and in "How a round goes". The safety section adds "never touches your own git".
- New README screenshots: the current dashboard, plus the split table and the versions window. The feature list adds "Records survive updates".
- Install notes: Windows step 1 now installs git too (`winget install Git.Git`, needed for version points); the health check now says "no ✖ is fine", and a ⚠ is only a reminder.
- Fixed: in English mode, the split plan table in a planning turn still had Chinese headers.
- Every version bump now checks the intro page kept up (`scripts/test-landing.mjs` in `npm test`): it fails until someone has re-checked the intro page, and main features must appear on the intro page and in both READMEs.

## v0.20.0

- **Version control: a version point after every turn**: each time an AI finishes a turn that changed files, the work folder is saved as a version (plus a "Before the AIs started" starting point). The "🕘 Versions" button at the top of the dashboard lists every version, when it was saved and which files it changed; click a file to see the line-by-line diff. Versions live in each project's own `.collab/history.git`; your own git, branches and remotes are never touched, and nothing is pushed online.
- **Roll back to a version**: while the task is running, press Cool down so no AI is working, then press "↩ Roll back to this" in "🕘 Versions". The current state is saved as a version first, so a wrong rollback can be undone, and the next AI is told to look at the files as they are now before carrying on. After the task ends you can list versions with `node collab.mjs history -w <folder>` and roll back with `node collab.mjs history restore <number> -w <folder>`.
- **Project records stay after you update SoCollab**: records live in each project folder's `.collab/` (chats, case IDs, sub-agent logs, reports, version points), and `git pull` doesn't touch them. When the new version opens an old project, it first backs up the old records to `.collab/backups/`, then writes the new format (`.collab/FORMAT.json`); no old line is changed, new ones are only added. Older projects without modules get modules from their case ID letters when you continue them.
- The health check (`node collab.mjs doctor`) now checks git: without git everything still runs, just without version points. You can also turn version points off with `--no-versions`.
- The README has a new section on whether records survive an update: where they live, what would delete them (such as replacing the whole folder with a new ZIP, or `git clean -fdx`) and how to avoid that.

## v0.19.2

- In a planning or review turn's reply, the split plan for sub-agents used to show as one long line of code. It's now a table: what each part does, its module, role, case IDs, which parts it waits for and the files it owns. The AI's original text is folded under the table; if it can't be read, it's shown as written.

## v0.19.1

- Fixed a wrong role guess: an English title like "Show today's date" was taken as "docs" (because "Show today" hides "how to"). Role guessing now only counts how-to, form, auth and unit as whole words.
- In English mode, the tooltip on module labels is in English too.

## v0.19.0

- **Case IDs grouped by feature into modules: A01, B01, C01 …**: the planning AI now groups the task list by feature into modules. Each module gets a letter and its own numbering from 01, for example "A Screens & front end" has A01 and A02, "B Back end & API" has B01, and "C Data & storage" has C01. B03 means item 3 of module B.
  - How modules are decided: the planning AI picks the modules from the features this job needs (a small job with one kind of work uses only A); with a spec, it follows the spec's task list. When a new requirement comes in without a case ID, the system guesses its module from what it says (screens, back end, data, tests, docs, deploy) and gives it that module's next number; if it can't tell, it goes in A.
  - You can rename or add modules: click the pencil next to a module in the task list, or press "+ Module"; or edit `.collab/MODULES.md` in the work folder (one "letter name" per line), which the next turn uses; or just tell the PM. The AI won't change a name you chose, and existing case IDs never change.
  - The task list is grouped by module, each with its own colour and progress, and you can show one module only. The PDF report has a new "Module overview", and the traceability table is grouped by module too.
  - Older projects with only A01, A02 … still work; with a single module, the screens look as before.
- **Clearer sub-agent split: every part has labels**: module (colour), role (front end, back end, data, tests, docs, deploy, review, each with an icon), the case IDs it owns, and its wave. Click a label above the split table to filter; the file map can show only the files one module touched, and dots at a node's top right show which modules touched it. The PM and the PDF report see these labels too.
  - Parts with dependencies run in waves: for example "write tests" waits for "build the feature". The planning AI lists in deps which parts to wait for, and the system starts that part only after wave 1 is done and merged back (wave 2), so it builds right on top of the earlier work. Parts without dependencies still run at the same time.
  - Each part says which files it owns. When two parts change the same file, the part that owns it is kept (before, the first one to finish was kept); files a part changed without owning them are marked "outside its files" for the reviewer. When one part fails, only the parts waiting for it are skipped; the rest carry on.
  - When the planning AI doesn't split the work, the system hands out the open case IDs module by module, keeping one module's IDs in the same part where it can.
  - How every build turn was split is written to `.collab/SUBTASKS.md` (module, role, case IDs, who, wave, files put back, result), so whoever picks it up later, person or AI, can look it up.
- New icons still come from Lucide: server, database, flask-conical, rocket, scan-search, puzzle, funnel, pencil and plus.
- Adds `lib/modules.mjs` (modules and labels), `lib/labels.mjs` (the dashboard's labels and filters) and `scripts/test-v19.mjs` (68 checks, including a fake-AI run with modules, a second wave, renaming a module in the dashboard and editing MODULES.md).
- The ideas of waves, merging in order and keeping a split log were inspired by other AI workflow tools; the code and text are SoCollab's own.

## v0.18.1

- The demo's sample page (index.html) now links style.css, so opening "🕸 File map" shows a dashed reference line. Only the demo's fake AI changed; real AIs aren't affected.
- The changelog has always had an English version ([CHANGELOG.en.md](CHANGELOG.en.md)), and all 27 versions match. Tests now check that every version is in both languages with the same number of items and that the English one is in English, so a missing entry fails. The README's file list gives the English changelog its own line too.

## v0.18.0

- **Custom AIs: one command line brings another terminal AI in**: besides Claude Code, Codex and Gemini CLI, any AI that takes a ticket and prints its result in the terminal, such as OpenCode, Aider or Qwen Code, can plan, review or build.
  - Register it with `node collab.mjs agent add "OpenCode=opencode run"`, or press "+ Custom AI" in the launcher's "How" card. Then use its name with `--lead` / `--coder`, or pick it in the launcher's menus. For a single run, add `--agent "name=command"`.
  - The ticket goes in through stdin by default; `{prompt_file}` in the command becomes a temporary file holding the ticket (deleted afterwards), and `{prompt}` passes it as an argument. The command doesn't go through a shell.
  - Saved in `~/.claude-codex-collab/agents.json` (names and commands only), 6 at most; `node collab.mjs agent` lists them and `agent remove` removes one; the health check checks each command can be found.
  - A new original pixel character: the **little green robot** (a small terminal with an antenna, whose screen is its face). The dashboard, launcher, sub-agent icons, toasts and time charts all know it.
  - SoCollab can't limit a custom AI's permissions; protected files, bulk deletes and keys are still checked after every turn, and the emergency stop still works. Custom AIs have no account switching, model menu or sub-agents.
- **File map**: the dashboard has a new "🕸 File map" button. It draws the work folder as a node map: folders and files are nodes, solid lines lead to the folder each is in, and dashed arrows are references (JS/TS import and require, web pages' script and link, CSS @import, Python import). Files added, changed or deleted this task are green, orange and red, and whatever the latest turn touched pulses. Drag nodes, pan, zoom, fold folders, search file names or show changed files only; click a node to see what it references and what references it, and open a changed file's diff right there. Downloaded reports and the demo page show it too.
- New icons still come from Lucide: network (the map), zoom-in, zoom-out and maximize.
- Adds `lib/custom-agents.mjs`, `lib/agent-cli.mjs`, `lib/custom-ui.mjs`, `lib/filemap.mjs` and `scripts/test-v18.mjs` (72 checks, including a fake custom AI running a task from start to approval).

## v0.17.0

- **Comment on the diff for the AI**: open a file's diff (click a file name), click any line and write a comment, like "check for an empty value here". You can comment on several lines in several files. Each comment shows under its line, and you can delete it. Press "💬 Send to the next turn" and all comments become one note that names the file, the line (deleted lines say "old line N"), what that line says, and your comment, so the next AI fixes exactly that. Comments stay when you close the window, and the note area reminds you how many are still unsent. Ctrl+Enter adds a comment too. You can try it on the demo page; there it doesn't reach any AI.
- **Attach files and screenshots to a note**: the note area has a new "📎 Attach" button. You can also drag files onto the note area, or paste a screenshot into the box with Ctrl+V. Files are saved in the work folder's `.collab/attachments/`, and a line like "Attached image: path (please open it and look)" is added to your note, so the next AI opens it. Up to 8 MB per file and 60 per folder; file names are cleaned of folders and odd characters, and an existing file is never overwritten. Attachments don't count as "changed files", and they are copied into sub-agents' work copies so sub-agents can see them too.
- **Unread markers**: while you're in another window, finished turns are counted in the tab title (for example "(3) Running · SoCollab") and the tab icon gets a red dot. When you come back, the cards of turns that finished while you were away have a small dot in the corner, which goes away when you open the card or look at it for a second.
- New icons still come from Lucide: 📎 paperclip and 💬 message.
- Adds `lib/attach.mjs` (saving attachments), `lib/annotate.mjs` (the screens for diff comments, attachments and unread markers) and `scripts/test-v17.mjs` (47 checks, including a fake-AI run that attaches a file with a note and confirms the next turn's ticket names it).
- The ideas this round came from other terminal AI collaboration tools; the code, icons and text are all SoCollab's own.

## v0.16.1

- **Fixed the broken logo in the launcher's top-left corner**: the launcher's (`node collab.mjs ui`) security policy didn't allow inline images, so the browser blocked the logo and showed only an underlined "SoCollab" and a broken-image icon. The same cause hid the launcher's Lucide icons and its tab icon. Inline images from the page itself are now allowed (`img-src 'self' data:`); everything else is unchanged, and it still accepts only local connections with the access code.
- New test: the launcher's and dashboard's security policies must both allow inline images, so this can't break again.

## v0.16.0

- **A new intro page**: [ericchung24.github.io/socollab](https://ericchung24.github.io/socollab/) (English: `en.html`) is now a one-page introduction to SoCollab. The dashboard demo moved to `demo.html` (English: `demo-en.html`), and the old address now opens the intro page.
  - At the top: a version tag, a two-line headline (the second line in a gradient of the three AIs' colors), one sentence, one main button, "Watch the live demo", and quiet text links for Mac and Windows install and GitHub.
  - Below it, a window frame runs the live demo itself, with the three pixel characters standing on its top edge.
  - Three "terminal AIs that can play" cards, a five-step "how one round goes" you can click through (arrow keys work too), a six-tile feature grid, a "SoCollab never / always asks you first" safety section, and finally downloads plus the three `git clone` lines with a copy button.
  - Sections fade up once as they appear; nothing moves when your system asks for reduced motion. On phones it becomes one column. There is one page per language, and the English page is fully English.
- The feature grid gains a "Chinese and English" tile so it fills three even columns, and the subtitle and headline balance their line breaks, so the English headline stays on two lines and no single word hangs on its own.
- **An easier-to-read README**: a row of badges at the top (license, Node version, zero dependencies, platforms, interface languages), links to the intro page and the live demo, a new "Supported AIs" table and a "Screenshots" grid of four (dashboard, automatic hand-off, launcher, PDF close-out report). Each language uses screenshots in its own language, stored in `docs/screens/`.
- This round borrowed layout techniques from another project's intro page (headline hierarchy, one main button, a window framing the real app, a table of supported tools, two-column screenshots with captions); the code, images and text are all SoCollab's own.
- Adds `lib/landing.mjs`; `lib/icons.mjs` gains 17 Lucide icons for the intro page.

## v0.15.0

- **Smoother to use**: changes on screen now glide instead of jumping.
  - Tabs: a highlight slides under the tab you pick.
  - Panels that appear (approval, quota, cool-down, spec, milestone, PM question cards) fade in and rise slightly.
  - The status line at the top, and the role, job and "doing now" text on both AI cards, cross-fade when they change.
  - The round ring turns smoothly from its old position to the new one, and is no longer redrawn when the round hasn't changed.
  - Expanding sections (each turn, advanced settings, project instructions) open smoothly (in recent Chrome and Edge; other browsers open them as before).
  - Switching between Chinese and English cross-fades the whole page.
  - Scrolling: "↓ New messages" and keyboard page scrolling glide.
- **No slowdown**: only cheap properties such as transform and opacity are animated, and height only moves for the one section you open. Manual scrolling, alignment and the "screen doesn't jump" protection are unchanged. Nothing moves when your system asks for reduced motion or you press "Motion: off".
- Adds `lib/smooth.mjs`; `scripts/test-v14.mjs` adds checks for the smooth motion.

## v0.14.1

- **Interface icons switched to Lucide, OK for commercial use**: the small icons on buttons, statuses and features used to be emoji, which look different on every computer and system and come from each system's own font. Pages now swap them automatically for one set of line icons, [Lucide](https://lucide.dev) (ISC license, free for commercial use; a few come from Feather, MIT license). They take the text color and stay clear on the dark screens. Drop-down menus can't hold icons, so the emoji is removed there and only the text stays.
- 29 were replaced: 🗺 map, 🔧 wrench, 🧊 snowflake, 📄 document, 📁 folder, ⬇ download, ⬆ upload, 🌐 globe, ✨ sparkles, 🔕/🔔 bell, ⏸ pause, ⏳ hourglass, 🧬 fork, ⚠ warning triangle, 💤 moon, 📊 bar chart, 💡 light bulb, 📚 book, ⚡ lightning, 📝 notebook, 🏗 layers, 📦 package, 🎉 party popper, 🔗 link, ✅ check circle, 🔑 key and 🔊/🔇 speaker. The warning mark in the launcher's folder check uses the same icon.
- **Unchanged**: the SoCollab name and logo, the original pixel characters (little octopus, little cloud, little star), and the names Claude, Codex and Gemini. Plain text symbols such as ✓ ✔ ✖ ▶ → ↻ × and terminal text are unchanged too.
- The full license is in `third_party/lucide/LICENSE`, with a copy in the pages' CSS; the README's License section names the source.
- The language switch still works: after the icon swap, translations and switching back to Chinese still line up. `scripts/test-v14.mjs` adds icon checks.

## v0.14.0

- **Architecture discussion**: spec mode (including PRD input) adds a round just for the technical architecture. The PM first reads your requirements, then asks in order: whether to split front end and back end, the front end, the back end, the database and how to deploy, skipping topics that don't apply. Every question has 2 to 6 options, a suggested option and a one-sentence "Why this is suggested"; you can pick an option, take the suggestion or type your own. The decisions go into the "Technical architecture" section of `SPEC.md`, and every later turn follows them without switching tools; if something truly can't work, the turn explains why in its report so the PM can ask you.
- **Automatic architecture diagram**: a Mermaid diagram is drawn from the technical architecture (user → front end → back end → database, with deployment as a dashed link) into an "Architecture diagram" section of the spec. Section 2 of the PDF close-out report lists the architecture and draws the same diagram. Other Mermaid flowcharts in the spec are drawn in the PDF appendix too.
- **Deploy preview**: when a web project reaches a milestone, the results panel has a "🔗 Deploy preview" box. "Open the site" serves the finished site from a read-only local server (127.0.0.1 only; dotfiles and anything outside the site folder are hidden). Projects that need a build first get a reminder. For a public preview link, you press "⬆ Publish preview link" yourself, and it uploads with the Vercel CLI you signed in to in your terminal (or a linked Netlify CLI). Nothing is published automatically, and the program never reads or stores any key.
- **Learning mode**: the 📚 switch on the launcher or in the PM chat, or `--learn`. When on, the PM explains in plain words after each turn what changed and why, and teaches one idea. Explanations are written in the background and never hold up the next turn. It uses some extra quota and can be switched off any time.
- New `scripts/test-v14.mjs` tests the architecture diagram and the local preview server's safety.

## v0.13.2

- **A prettier octopus animation**: rounded squares in a softer purple palette, framed in a card with month labels on top, weekday labels on the left and the year's contribution count in the corner. The octopus is a little bigger, bobs and blinks, blows bubbles, carries a shadow and glides between squares with eased motion.
- **Eating effects**: a square pops before it shrinks away, with a small sparkle beside it. When the grid is cleared, the squares grow back in a wave from left to right, then the round starts again.
- **Stars in the dark version**: a deep purple night sky with twinkling stars. The pixels stay crisp on high-resolution screens.

## v0.13.1

- **Octopus animation at the top of the README**: SoCollab's pixel octopus walks over EricChung24's GitHub contribution grid for the past year and eats every square that has contributions, then starts again. A GitHub Action redraws it every day (`scripts/contrib-octopus.mjs`, saved to the `output` branch), in light and dark versions, using only the repository's own token.
- **The README teaches downloading and updating**: "How to use it" now covers `git clone` to download, `git pull` to update, and what to do if you changed files or downloaded the ZIP instead (with Mac and Windows commands).
- **A shorter README**: the per-version notes moved into this changelog. The README keeps the introduction, installing and using it.
- `.gitignore` now includes `workspace-*/` (the folders made by "New project" after close-out), so `git pull` stays clean.

## v0.13.0

- Setting sub-agents now always splits the work. Every build turn is split into exactly that many parts that run at the same time (with 1 sub-agent, the main agent does a part too, so there are always 2 parts). If the AI doesn't write a split, SoCollab splits by the task list and fills any spare parts with a self-check, a test list, usage notes and edge cases. Each turn card now has a split table: who does each part, what it covers, which files it changed, how far along it is and how long it took, plus how many files were merged back and whether anything clashed.

## v0.12.2

- The AI's reply in each turn card is now shown as formatted Markdown (bold, headings, tables and code are easy to read). "Source" in the top right switches back to the raw text. Links the AI writes to files on your computer (like `C:/…/style.css:15`) show as a small "style.css:15" tag, with the full path on hover.

## v0.12.1

- The pixel characters had a few semi-transparent square "glow" blocks behind them. On the dark background they looked like a dark box around the character, with an extra dark block between the legs (most visible on the octopus in the top left of the launcher, where it looked like a broken image). They are gone; the characters now have a soft glow instead.

## v0.12.0

- **A calmer dashboard**: the main view keeps only who is working, how far along it is, whether you need to do anything, and the main buttons. PM chat, gauges, turns, log and report sit in tabs below, and a tab shows a small dot when something new arrives.
- **"Tell the PM"**: a button beside the status line jumps straight to the PM chat so you can change direction.
- **Rarely used switches moved into "⋯ More"**: motion, sound, volume and the HTML replay live there, so the top bar keeps only the main buttons.
- **Better type**: Space Grotesk for English text, JetBrains Mono for numbers and code (fixed-width digits, so changing numbers don't wobble), Huninn kept for Chinese. All three are OFL fonts with their licenses bundled, and the PDF report uses the same set.
- **A full visual pass**: a tighter palette, one set of radii and shadows, more space between sections, and a deeper, quieter starfield.
- **Automatic alignment check**: add `#align` (or `#overlap-align=8`) to the URL to find blocks that are off by a few pixels.
- Fix: the replay clock no longer shows a negative time at the start.

## v0.11.1

| Change | In plain words |
|---|---|
| **Sub-agents split off on screen** | When a main agent hands out work, its body pops off a smaller copy of itself, like a cell dividing, and the copy flies down to its slot. The layout slides open quickly to make room (no jump), with sound. When the sub-agent is done, the copy flies back into the main agent and the layout folds back. Where you are looking stays put during the animation; scroll or press a key and the page is yours again. |
| **Close-out is a stamp now** | No more confetti. A stamp presses down and leaves a red "CLOSED / CASE CLOSED" mark with the date; the ink spreads a little, the screen gives a small shake and you hear a short thud. The mark stays in the top right, and the PDF report's cover carries the same stamp. All drawn by code, no images. |
| **The bottom bar is no longer cut off** | In short windows (about 600–760 px tall) the stop bar gets thinner with smaller buttons so all of it fits. After a task ends, the grey "Ended" button that looked selected is gone; one line says "Task ended. Every AI is closed; no need to stop anything." |

## v0.11.0

| Change | In plain words |
|---|---|
| **A more refined look** | A smaller set of colors, soft shadows and frosted glass on the cards, retuned spacing and animation speed, and less visual noise. The pixel octopus, cloud and star stay. |
| **Better frames** | Every frame uses the same thin border with a faint gradient edge and the same corner radius. Each AI's card has its own light tint, and **only the AI that is working glows**, so you can see at a glance who is busy. |
| **Starry sky with the Milky Way** | The launcher, the dashboard and the demo pages now sit on a starry sky with a Milky Way band, faint nebula, twinkling stars and the odd shooting star. It is all drawn by code (original, no image files), text stays readable and nothing is covered. With "Motion" off or "reduce motion" set in your system, it draws one still frame; in a background tab it stops to save power. |
| **The dashboard updates instantly** | Before, the dashboard asked "anything new?" once a second, so AI output took about 0.5 s on average and up to about 1 s to show. Now SoCollab **pushes** new output the moment it arrives: about **0.03 s** on average and **0.06 s** for 95% of lines. Log files are written in batches, process checks share one scan, the dashboard redraws only the turns that changed, and a background tab updates at most once a second. The AI's own thinking time can't be removed; this cuts SoCollab's own waiting. Measure it yourself with `npm run bench`. |
| **Easier to use** | Launcher: rounds, permissions, models, what to do when out of quota and the URL to test are now under "**Advanced settings**". When folded, one line shows what's set, and you can start without opening it. A sticky **start bar** at the bottom lists what's still missing (no goal yet, which AI isn't signed in) and takes you there with one click; Check-up and Save as template are smaller buttons with tooltips. Dashboard: a new "**what's happening now**" line, e.g. "Codex is building (round 2 of 3). Nothing needed from you"; when you're needed it says so with a "Go there" button. |

| Measured (same machine, a fake AI writing 60 lines a second for 10 s) | Before | After |
|---|---|---|
| Average delay from AI output to screen | about 0.51 s | about 0.03 s |
| 95% of lines within | about 0.96 s | about 0.06 s |
| Slowest | about 1.07 s | about 0.09 s |
| SoCollab's own stalls (event loop p99) | about 6 ms | about 6 ms |

## v0.10.0

| Feature | In plain words |
|---|---|
| **Cute sounds and a transmission sound** | When work or a message passes between the AIs (a hand-off, the PM passing on a request, your note, sub-agents being sent out), you hear a short beep-boop **transmission sound**. Sub-agents splitting off go "pop pop", coming back goes "gulp", a ticked task goes "ding", a PM reply goes "bip-boop", approval gets a little fanfare, and pause, stop and out-of-quota each have their own sound. All sounds are made live in the browser (Web Audio): no sound files, and all original. The **🔊 Sound** switch and volume slider at the top right are saved like the language. Browsers only allow sound after you click the page once; the demo's own replay stays silent until you press play or "Restart"; and in a background tab only the important sounds play (approved, waiting for you, stopped, error). |
| **Neat type** | Every screen uses one set of font sizes and line heights, with the same heading weights. Counters, times and percentages use **same-width digits**, so they don't wobble as they change. The dashboard header is tidied into two rows: actions on the left; language, motion and sound on the right. Checked in English and Chinese, on desktop and phone: no squeezed text, no half-cut words, no odd line breaks. |
| **Nothing covered** | Pop-up notices now sit **inside the bottom stop bar** instead of over the content, and the page leaves room for that bar, so the very bottom is always visible. In English the round gauges use smaller text that stays inside the ring; the close-out stamp is see-through and shorter. Launcher dropdowns never cut their text off. |
| **Overlap check (for developers)** | Add `#overlap` to the address (e.g. `…/en.html#overlap`, or `#overlap=33` to wait for the replay to finish). The page scrolls itself top to bottom and lists any text, button or field covered by something else, plus cut-off text (dropdowns included), in a box at the bottom left. It never runs otherwise and sends nothing anywhere. |

## v0.9.0

| Feature | In plain words |
|---|---|
| **English mode is all English** | In English, the screens, terminal messages, errors, the health check, the PDF report, the PM chat, the built-in rules (`RULES.md`), the protection list (`PROTECT.txt`), hand-off files and the instructions given to the AIs are **written in English to begin with**, not half-translated. Templates have English versions too. Only what you type yourself (goal, PRD, project instructions) stays in your language. An automated check (`npm run test:english`) does a whole run in English and scans the terminal, files, PDF and screens; a single Chinese character fails it. |
| **Rules switch language** | When you switch to English, `RULES.md` and `PROTECT.txt` are replaced with the English versions if they are still the built-in Chinese ones. **Files you edited are never overwritten**; the terminal tells you it kept your version, and you can delete the file and start again to get the built-in English one. |
| **Animated dashboard gauges** | A new row of live gauges: an overall progress ring (the inner ring is rounds), a mini ring for each requirement (A01…), usage and live-activity bars for each AI (sub-agents as small squares), counters for turns, rounds, working time, files changed, lines changed and checks passed (they count up), a live activity sparkline, and a phase timeline (rules → plan → build → review → done) with a moving marker. Animation uses only transform and opacity, and stops when you turn Motion off or your system asks for reduced motion. |
| **Layout pass** | The header, character cards, PM chat, task list, notifications and the bottom button bar were rearranged: consistent spacing and nothing overlapping. On phones the cards are smaller, the toolbar scrolls sideways, and notifications don't cover content. |
| **The screen stays still** | When a new turn, banner or list item appears, the part you are reading stays where it is. AI output and the PM chat only follow new lines while you are at the bottom; if you scroll up to read, they stay put and a "↓ New messages" button appears. Gauges have fixed sizes, so updates don't push the content below. |
| **Demo in both languages** | [Chinese demo](https://ericchung24.github.io/socollab/), [English demo](https://ericchung24.github.io/socollab/en.html) (recorded from a whole run in English); 🌐 jumps to the other one. There is also a [launcher preview](https://ericchung24.github.io/socollab/launcher.html) to see the launcher before installing (Start doesn't really run anything there). |

## v0.8.1

| What changed | In plain words |
|---|---|
| **Replay follows the clock** | Before, a replay started with the task list already fully checked, and the PM's close-out note and the "out of quota" banner already showing. Now they appear when they actually happened: the list shows up when the planning turn hands it over, and items get checked when the review checks them. |
| **English interface filled in** | Chinese left in English mode is now translated: the round counter in the middle, the analysis sentences, chart labels, the hint text inside input boxes, and the note status. |
| **A failing button no longer closes everything** | Before, if a button's handler failed on the dashboard or launcher, the whole program closed (and the working AIs stopped with it). Now it just returns an error message and the run carries on. The dashboard also only accepts 127.0.0.1 or localhost in the address (unless you use `--lan`). |
| **Launcher port** | `node collab.mjs ui --port 8000` (it still picks another port if that one is taken). |

## v0.8.0

| Feature | In plain words |
|---|---|
| **Gemini joins** | Besides Claude Code and Codex, you can now use Google's **Gemini CLI**. All three AIs can plan/review or build, and all can split into sub-agents. When one runs out of quota, whichever of the other two still has quota takes over (the PM too). Gemini's character is an original **purple little star** drawn for this project (not Google's logo). Install checks, sign-in, multiple accounts, model choice, stop and cool-down work the same as for the other two. Options: `--lead gemini`, `--coder gemini`, `--gemini-workers 2`, `--gemini-model`, `--gemini-account`. |
| **English interface** | The launcher and dashboard have a **🌐 English / 🌐 繁中** switch at the top right. Your choice is saved (in `~/.claude-codex-collab/settings.json`) and used next time. In English, terminal messages, the health check and the PDF close-out report are in English too, and the AIs and the PM are asked to reply in English. Option: `--lang en` or `--lang zh`. (From v0.9 English mode is entirely English; see above.) |
| **More models** | The model lists now include more mainstream models (14 Claude, 7 Codex, 14 Gemini), and you can also type a full model name. Sub-agents still use one tier lower than their main agent automatically. Run `node collab.mjs models` to see the list. |
| **Old branding removed** | The leftover "Claude × Codex" label at the top left, in the PDF and in the docs is gone; it's all SoCollab now. |

> **Note on Gemini:** Gemini CLI needs a paid Google AI plan (for example Google AI Pro / Ultra, or your company's Gemini Code Assist). From June 18, 2026, Google moved free-tier and Google One users to Antigravity CLI, so those accounts may not work in Gemini CLI. `node collab.mjs doctor` reminds you.

## v0.7.0

| Feature | In plain words |
|---|---|
| **Renamed to SoCollab** | The launcher, the dashboard's top-left corner, the tab icon and the PDF cover all use the SoCollab logo (a white-text version on the dark screens). The GitHub project is renamed `socollab`, and the demo page moves to `ericchung24.github.io/socollab`. |
| **Pick the main agents, then split each one** | On the launcher, "Main agents" picks who plans and reviews and who writes the code (Claude + Codex, swapped, two Claudes, two Codex). In the "Sub-agents" area each main agent has its own ＋／− counter: how many little octopuses Claude splits into and how many little clouds Codex splits into, 0–6 each, 8 in total at most. Sub-agents use a model **one tier lower** than their own main agent. On screen they pop out of their own AI and fly back into it when done. Command line: `--claude-workers 2 --codex-workers 1`. |
| **Different options, different buttons** | If you only use Claude, only Claude's models, sub-agents and accounts appear; with both, both appear. Sub-agent models appear only once you add sub-agents. The PRD area opens fully only in "spec" mode. The browser-check note appears only once you enter a URL to test. Things slide and fade in and out. |
| **Mock mode removed** | The screens and the docs no longer have a "mock" option; pressing Start always runs for real. The demo page is a recording of a demo run. |
| **Formal PDF close-out report** | "⬇ Download report (PDF)" produces a close-out report in a practical business format: cover, document control (revision history, review and approval, distribution), table of contents, executive summary, scope and objectives, **requirements traceability matrix**, development process and timeline (charts), deliverables and changes, testing and verification, information security, risks and open items, resource usage, recommendations, and a close-out sign-off block. Appendices hold the spec, the PRD and a glossary. It is in Traditional Chinese with the font embedded, page headers and footers, and "page X of Y". **It is generated entirely on your computer and never uploaded.** A copy is also saved automatically to `.collab/reports/` when a run ends. The original HTML replay report is still there (the "HTML replay" button). |
| **Requirement case IDs A01, A02…** | Every requirement has a fixed case ID. The spec, the PRD summary, the task list, the sub-agent split, review comments, the PM's explanations and the PDF traceability table all use the same number. IDs never get renumbered; new requirements continue after the last one (A07, A08…). Tell the PM "make A03 blue" and it knows which item you mean. The dashboard's task list shows the IDs and animates as items get checked off. |
| **Start a new project after close-out** | After you close a project, the dashboard shows "＋ New project". For a run started from the launcher, it takes you back to the launcher with a cleared form and a fresh workspace folder (`workspace-2`, `workspace-3`…). The previous project's history and reports stay in its own folder. |
| **More motion** | Launcher: controls slide in and out with your choices, the sub-agent counter rolls, each added sub-agent pops out as a mini clone, the main-agent character changes to whoever you picked, skeleton placeholders while loading, button ripples. Dashboard: task items slide in one by one and bounce when checked, cards catch a glare that follows the mouse, frost creeps in at the edges while cooling down, a red ring glows on stop, confetti plus a "CASE CLOSED" stamp at close-out. Only transform and opacity are animated (smooth, no jank). It switches off automatically when your system asks for reduced motion, and you can turn it off any time at the top right. |
| **Huninn font (粉圓體)** | The interface font is jf open Huninn (粉圓), bundled in `fonts/` so no internet is needed; code and logs stay monospaced. The PDF uses Huninn too, and characters Huninn lacks fall back to a Chinese font on your computer. |

Motion references (only ideas, rhythm and easing curves were borrowed; all code and animation is hand-written CSS / JavaScript, no one else's assets are used, and no Lottie or Rive player was added):

| Reference | Where it shows up |
|---|---|
| [60fps.design](https://60fps.design) | Small feedback: the counter rolling up and down, a press that shrinks slightly, hover lift |
| [Ripplix](https://ripplix.com) | Button ripples, the shimmer on loading skeletons, toasts sliding in and out |
| [Design Spells](https://designspells.com) | Little details that make you smile: a mini clone popping out when you add a sub-agent, the character hopping when the main agent changes, the close-out stamp, the mouse-following glare on cards |
| [Motion Reference (takayustudio)](https://motion-reference.takayustudio.jp) | The one-after-another rhythm (each item offset by 40–90 ms), entrances slower than exits |
| [Zajno Motion](https://motion.zajno.com) | Curves: a slightly overshooting spring for entrances, a crisp accelerating curve for exits |
| [LottieFiles](https://lottiefiles.com), [Rive](https://rive.app/marketplace) | Not used: no one else's animation files and no player for them (each license would need checking, and the files are large) |

What was studied this time were these sites' category pages and principle write-ups (for example Zajno on easing, staggering and follow-through). No single work was copied.

## v0.6.0

| Feature | In plain words |
|---|---|
| **Feed it a PRD** | The launcher has a "📄 PRD" box: paste the content, pick a file or drag one in (Markdown, text, Word `.docx`, PDF, PowerPoint `.pptx`, web pages). Files are turned into text on your computer only and are not uploaded anywhere. With a PRD, spec mode turns on automatically: the PM reads it all, writes a spec and a task list, and only asks about what the PRD leaves unclear or contradicts. Work starts only after you confirm and press "▶ Build from the spec". The PRD is saved as `.collab/PRD.md`, and every later turn can see it (where it differs from the spec, the spec wins). Command line: `node collab.mjs --prd requirements.docx`; with no goal given, the PRD's title is used. |
| **Formatted Markdown** | "📄 Documents" at the dashboard's top right shows the PRD, spec, project instructions, imported material, collaboration rules, handover doc and handover log in formatted form (headings, lists, checklists, tables, code, quotes, Mermaid flowcharts), with one click to switch to the raw text or copy it. The PM's answers, the spec preview and milestone summaries use the same renderer. Code in documents never runs, and links only accept http, https and mailto. |
| **Pixel-art characters** | The orange octopus and the little cloud were redrawn as original pixel art (not official logos): square cells, a handful of colors; legs paddle, the cloud breathes, both blink, and they sleep with eyes closed while cooling down. Splitting, transforming, flying back and particles all became step-by-step pixel animations too. |
| **Stop and cool-down really stop** | When you press stop or cool-down, the programs the AI started on its own (for example codex.exe or the command it was running) are closed too, so the screen doesn't hang at "in progress". |

## v0.5.0

| Feature | In plain words |
|---|---|
| **PM chat** | There's a PM on the right of the dashboard. Ask it "what's happening now" at any time and it answers in plain words. Say "make the title blue" and it passes that on to the AI that's working. Say "stop now, change direction" and it interrupts the current turn and restarts it. The PM can only look, never edit files. If the PM's AI runs out of quota, the other AI takes over as PM. |
| **Spec mode** | Choose "📝 Spec" as the way of working: the PM asks detailed questions over a few rounds (each with options and a default, or type your own), and a draft spec grows on the right in real time; you can edit it directly. When you're happy, press **▶ Build from the spec**. It's saved as `SPEC.md` in the workspace and every later turn follows it; the same folder reuses it next time. |
| **Task list** | Planning produces a `- [ ]` task list, and review checks items off. The dashboard shows a progress bar. |
| **Milestones and close-out** | Each time review passes, the PM explains in plain words: what was done, what features exist, how to try them, known limits, suggested next steps. If you're happy, press **✔ Close out** (writes a handover doc `.collab/HANDOFF.md`, saves the report, retires the sub-agents). To add more, type in the box and press "Keep going". To add more after close-out: `node collab.mjs --resume -w folder "new request"`. |
| **Sub-agents (clones)** | Pick 2–4 "sub-agents": the manager splits this round's work into independent parts, the engineer splits into mini clones, each works on its own copy of the folder at the same time, and when done the changed files go back into the original (if two clones changed the same file, the first one in wins and it's noted for the reviewer). Clones use a model **one tier lower** than the main agent. On screen they pop out of the character and fly back into it when done. |
| **Model picker** | Claude and Codex each have dropdowns for the main-agent and sub-agent models; sub-agents default to one tier lower. Each workspace folder remembers your choice. `node collab.mjs models` lists what's available. |
| **Automatic switch when out of quota** | When one runs out of quota, a prompt lets you choose "switch to another account of the same AI", "let the other AI take over" or "wait for it to recover"; tick "switch automatically" to stop being asked. Once it recovers you can switch back with one click. |
| **Testing a live website** | Fill in "URL to test" (or `index.html`). After each build, a real browser opens it: takes a screenshot, records errors and hands them to the reviewer. It only looks: no form filling, no sign-in. The first time needs `node collab.mjs browser install` (it asks you first). |
| **Report charts** | The report and dashboard have charts for the time each turn took, lines changed, and how much each AI did. |
| **Choose a workspace folder** | The launcher can browse and pick folders. |
| **Project instructions, imported specs or flowcharts** | The launcher's "Project instructions" is saved as `.collab/PROJECT.md` and every turn reads it. You can also paste or pick Markdown or Mermaid flowchart files; Word, PDF and PowerPoint can be picked directly too. |
| **12 templates** | New project, small tool, study-notes cleanup, brand website, API, bug fix, refactor, add tests, write a README, data cleanup, website testing, a small practice page. |
| **Built-in collaboration rules** | RULES.md defaults to today's common good practice: write the plan and acceptance criteria first, change in small steps, verify every step, reviewers only send back concrete problems, don't quietly change tests, don't widen the scope. |
| **Built-in secret protection** | The rules already say "no hard-coded keys, use environment variables, never commit `.env`". `.env`, private keys and cloud account settings always count as protected files. Files changed on each turn are scanned for strings that look like keys, and if one is found it stops and asks you. Keys appearing on screen, in the log or in reports are masked. |
| **Full permissions by default** | Both AIs don't stop to ask by default (they can edit files and run commands). The dropdown can switch to more conservative settings. The safety net is always there: work only inside the workspace, protected files, mass deletions, emergency stop. |
| **Cool-down (pause)** | Press "🧊 Cool down": both AIs drop what they're doing right away and wait for you to press "Continue"; the turn that was interrupted restarts from the beginning. |
| **Look** | A holographic-glass dashboard whose particle effects change with the phase (see [Look and motion](README.en.md#look-and-motion) in the README). |

## v0.4.0

- **Switch accounts**: keep several accounts per AI (`node collab.mjs account …`, `--claude-account`/`--codex-account`) and switch when one runs out of quota.
- **A dark interface with motion**: original animated characters and dropdown menus.

## v0.3.0

- **An animated dashboard**, reports and replay, plus the live GitHub Pages demo.

## v0.2.0

- **The launcher** `node collab.mjs ui`, `start-collab.cmd` and templates.
- Per-file line changes in the dashboard, an operations log, protected files that ask you first, direct launch of npm-installed tools on Windows, and more workspace checks in the health check.

## v0.1.0

- First version: `node collab.mjs "goal"` has Claude plan and review and Codex build, taking turns until APPROVED.
- Local dashboard (127.0.0.1, with a token), emergency stop, receipts and `--resume`, reading `RULES.md` before starting, the `doctor` health check, interjecting and pausing, and an end-of-run summary and history.
