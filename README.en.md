<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/socollab-logo-light.png">
    <img src="assets/socollab-logo.png" alt="SoCollab" width="420">
  </picture>
</p>

<p align="center"><a href="README.md">繁體中文</a> | <b>English</b></p>

<p align="center"><b>SoCollab: let Claude Code, Codex and Gemini finish the job together</b><br>
<i>One plans and reviews, the other builds, and they take turns until the work passes.</i></p>

<p align="center">
  <a href="LICENSE"><img alt="MIT license" src="https://img.shields.io/badge/license-MIT-7c6cf2?style=flat-square"></a>
  <img alt="Node.js 20 or newer" src="https://img.shields.io/badge/node-%E2%89%A520-3fb68b?style=flat-square">
  <img alt="Zero dependencies" src="https://img.shields.io/badge/dependencies-0-4b8df8?style=flat-square">
  <img alt="macOS, Windows, Linux" src="https://img.shields.io/badge/platform-macOS%20%7C%20Windows%20%7C%20Linux-f08a4b?style=flat-square">
  <img alt="Interface: Traditional Chinese and English" src="https://img.shields.io/badge/UI-%E7%B9%81%E4%B8%AD%20%7C%20English-c56cf0?style=flat-square">
</p>

<p align="center"><a href="https://ericchung24.github.io/socollab/en.html">Intro page</a> ・ <a href="https://ericchung24.github.io/socollab/demo-en.html">Live demo</a> ・ <a href="#how-to-use-it-quick-start">How to use</a> ・ <a href="#contributing">Contributing</a> ・ <a href="CHANGELOG.en.md">Changelog</a></p>

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/EricChung24/socollab/output/socollab-octopus-dark.svg">
    <img src="https://raw.githubusercontent.com/EricChung24/socollab/output/socollab-octopus.svg" alt="SoCollab's pixel octopus eating the squares on EricChung24's GitHub contribution grid, one by one" width="100%">
  </picture>
  <br><sub>SoCollab's octopus eating EricChung24's contributions from the past year, redrawn every day</sub>
</p>

# SoCollab

One command gets terminal AIs (**Claude Code**, **OpenAI Codex** and **Google Gemini CLI**) working toward the same goal, and a **browser dashboard** shows you what each of them is doing in real time.

**See it first:** the [intro page](https://ericchung24.github.io/socollab/en.html) explains it on one page; the [live demo](https://ericchung24.github.io/socollab/demo-en.html) replays a real recorded demo run. Nothing to install, it works on a phone too, and you can download a sample PDF close-out report from the top right.

> The app's interface, messages and PDF report can be switched to English with the 中／EN button at the top right (or `--lang en`); your choice is remembered. A few quoted button names further down are from the Chinese interface.

### Supported AIs

| AI | Character | Terminal tool to install first | Plan & review | Build | Sub-agents | PM |
| --- | --- | --- | :---: | :---: | :---: | :---: |
| **Claude Code** | Orange octopus | `npm i -g @anthropic-ai/claude-code` | ✓ | ✓ | ✓ | ✓ |
| **OpenAI Codex** | Little cloud | `npm i -g @openai/codex` | ✓ | ✓ | ✓ | ✓ |
| **Google Gemini CLI** | Purple star | `npm i -g @google/gemini-cli` | ✓ | ✓ | ✓ | ✓ |
| **Custom AI** (OpenCode, Aider…) | Little green robot | A terminal AI you installed yourself, registered with one command line (see [Custom AIs](#custom-ais)) | ✓ | ✓ | | |

<sub>It uses the accounts you are already signed in with; SoCollab never reads or stores any password or key. Gemini CLI needs a paid Google AI plan; see [What it can do](#what-it-can-do).</sub>

### Screenshots

<table>
  <tr>
    <td width="50%"><img src="docs/screens/dashboard-en.jpg" alt="Dashboard: Codex building, with two sub-agents working alongside"></td>
    <td width="50%"><img src="docs/screens/switch-en.jpg" alt="Dashboard: Codex is out of quota, Claude takes over building and splits off three sub-agents"></td>
  </tr>
  <tr>
    <td><b>Dashboard</b>: plan and review on the left, building on the right; see who is working and how many sub-agents they split off.</td>
    <td><b>Automatic hand-off</b>: when Codex runs out of quota, Claude takes over with a quick transform, and the work keeps going.</td>
  </tr>
  <tr>
    <td width="50%"><img src="docs/screens/split-en.jpg" alt="Split table: each part labelled with its module, role and case IDs; the test part runs in wave 2"></td>
    <td width="50%"><img src="docs/screens/versions-en.jpg" alt="Versions window: the version point saved after each turn and the files it changed"></td>
  </tr>
  <tr>
    <td><b>Sub-agent split</b>: each part is labelled with its module (A screens, B tests &amp; docs), role and case IDs; parts that depend on others run in wave 2, and you can filter by label.</td>
    <td><b>Version points</b>: every turn that changes files saves a version; see what each one changed and roll back when needed.</td>
  </tr>
  <tr>
    <td width="50%"><img src="docs/screens/launcher-en.jpg" alt="Launcher: enter the goal, pick who plans and who builds, choose sub-agents and models"></td>
    <td width="50%"><img src="docs/screens/report-en.jpg" alt="PDF close-out report: cover, requirements traceability, development charts"></td>
  </tr>
  <tr>
    <td><b>Launcher</b>: fill in the goal, pick the AIs and sub-agents with the mouse, and start with one click.</td>
    <td><b>PDF close-out report</b>: every requirement has a case ID, with a traceability table, timeline and charts.</td>
  </tr>
</table>

## How to use it (quick start)

Pick your computer and follow the steps. Neither needs **`npm install`**: this project has no dependencies.

- [Mac: first-time install](#mac-quick-start)
- [Windows: first-time install](#windows-quick-start)
- Downloading and updating later: see [Download and update with git](#download-and-update-with-git)
- After installing: see [Getting started](#getting-started)

<a id="mac-quick-start"></a>
### Mac: first-time install (7 steps)

> Do everything in the Terminal app: press ⌘ Space, search for **Terminal** and press Enter. **Don't run any step with sudo.**

**1. Install Node.js (20 or later)**

Download the **LTS** version (`.pkg` file) from https://nodejs.org, double-click it and follow the installer. Then type in Terminal:

```bash
node --version
```

If you see `v20` or a higher number, you're set.

**2. Install the AI terminal tools**

```bash
npm i -g @anthropic-ai/claude-code
npm i -g @openai/codex
npm i -g @google/gemini-cli   # only if you want Gemini
```

If you get an `EACCES` permission error, use the official installers instead (the second line needs [Homebrew](https://brew.sh)):

```bash
curl -fsSL https://claude.ai/install.sh | bash
brew install --cask codex
```

**3. Quit Terminal completely and open it again**

Press **⌘Q** (closing the window isn't enough), then open Terminal again so it finds the tools you just installed.

**4. Download SoCollab**

```bash
cd ~
git clone https://github.com/EricChung24/socollab.git
cd socollab
```

> The first time you type `git`, your Mac may ask to install the command line developer tools. Press **Install**, then run the commands above again.
>
> Without git: on the [GitHub page](https://github.com/EricChung24/socollab) press the green **Code → Download ZIP**, double-click the zip in Downloads to unzip it, then type `cd ~/Downloads/socollab-main`.

**5. Run the health check**

```bash
node collab.mjs doctor
```

Each item gets ✔, ⚠ or ✖, and a ✖ shows "→ how to fix" under it. With no ✖, go on (a ⚠ is a reminder, such as Gemini or git not installed, and things still work). The check doesn't call any AI, so it uses no quota.

**6. Sign in to the AIs (once each)**

```bash
claude
```

Follow the screen to sign in to Claude in your browser, then type `/exit` once you see the chat screen.

```bash
codex login
```

Choose **Sign in with ChatGPT** and sign in in your browser. For Gemini, type `gemini`, choose **Sign in with Google**, then type `/quit`.

> You can also skip this step and press "Sign in" in the launcher's "Accounts" area later; it opens a Terminal window for you.

**7. Open the launcher and start**

```bash
node collab.mjs ui
```

The launcher opens in your browser. Write what you want built, pick the AIs and sub-agents, and press "Start".

**Every time after that**, open Terminal and type:

```bash
cd ~/socollab
node collab.mjs ui
```

To update to the latest version, see [Download and update with git](#download-and-update-with-git). If you get stuck, see [Installing on a Mac](#installing-on-a-mac) and [FAQ](#faq) below.

<a id="windows-quick-start"></a>
### Windows: first-time install (6 steps)

> Open Start → search for **PowerShell** → open it. Each step is explained in more detail in [First-time install (Windows PowerShell)](#windows-detailed-install) below.

1. **Install Node.js 20 or later, and git**: `winget install OpenJS.NodeJS.LTS` (or download it from https://nodejs.org), then `winget install Git.Git` (version points after each turn need it, and updating is easier). Then close PowerShell and open it again.
2. **Install the AI tools**:
   ```powershell
   npm i -g @anthropic-ai/claude-code
   npm i -g @openai/codex
   npm i -g @google/gemini-cli   # only if you want Gemini
   ```
   If you see "running scripts is disabled on this system", use `npm.cmd` instead of `npm`.
3. **Sign in**: type `claude` (then `/exit` once signed in), then `codex login`.
4. **Download SoCollab**: on the [GitHub page](https://github.com/EricChung24/socollab) press **Code → Download ZIP** and unzip it, or download it with git (see [Download and update with git](#download-and-update-with-git) below), then `cd` into the folder.
5. **Health check**: `node collab.mjs doctor`; you want no ✖ (a ⚠ is only a reminder).
6. **Start**: double-click **`start-collab.cmd`** in the folder, or type `node collab.mjs ui`.

<a id="download-and-update-with-git"></a>
### Download and update with git

**First download (git clone)**

Mac (Terminal):

```bash
cd ~
git clone https://github.com/EricChung24/socollab.git
cd socollab
```

Windows (PowerShell):

```powershell
cd $HOME
git clone https://github.com/EricChung24/socollab.git
cd socollab
```

This makes a `socollab` folder in your user folder (`~/socollab` on a Mac, `C:\Users\<your name>\socollab` on Windows).

> If Windows says `git` isn't a command, run `winget install Git.Git`, then close PowerShell and open it again. If a Mac asks to install the command line developer tools, press **Install**.

**Updating later (git pull)**

1. If SoCollab is running, press **Ctrl+C** in the terminal that runs it.
2. Go into the folder and pull the latest version:

   Mac:

   ```bash
   cd ~/socollab
   git pull
   ```

   Windows:

   ```powershell
   cd $HOME\socollab
   git pull
   ```

3. Start it again: `node collab.mjs ui` (on Windows you can also double-click `start-collab.cmd`). Close the old launcher or dashboard tabs in your browser and use the newly opened one.

Updating doesn't touch your things: accounts, sign-in method, the launcher's last choices, the models you picked and the templates you saved all live in `.claude-codex-collab` in your home folder (on Windows, `C:\Users\you\.claude-codex-collab`), not in the `socollab` folder; workspaces (`workspace`, `workspace-2`…) and each project's records (`.collab`) aren't tracked by git either. Run `node collab.mjs where` to see where each one is. See "[Do accounts and settings survive an update?](#do-accounts-and-settings-survive-an-update)" and "[Do records survive a SoCollab update?](#do-records-survive-a-socollab-update)" below. To see which version you have, run `git log -1 --oneline` or check [CHANGELOG.en.md](CHANGELOG.en.md).

**Updating from a version before v0.22.0**

Old versions wrote the templates you saved into `templates.json` inside the `socollab` folder, so `git pull` may stop. Do these steps once; later versions won't do this again:

```powershell
cd $HOME\socollab
git stash            # set aside what the old version wrote into templates.json and models.json
git pull
git stash pop        # put it back
node collab.mjs ui   # open it once: you'll see "Moved what the old version saved … to …\.claude-codex-collab"
```

After that, your last choices, chosen models and accounts are all there. To tidy the `socollab` folder later, run `git checkout -- templates.json models.json` (your templates have already moved to the settings folder). If you used another computer or another folder before, run `node collab.mjs account import <old folder>` to bring the old settings over; anything already here is left alone.

**If the update shows an error**

- **`Your local changes to the following files would be overwritten by merge`**: you changed one of SoCollab's own files (for example `templates.json`, which old versions wrote to when you saved a template). The easiest fix is "Updating from a version before v0.22.0" above; or pick one:
  - To keep your changes: run `git stash`, `git pull`, then `git stash pop`. If the last step reports a conflict, open the files it lists, keep the part you want and delete the `<<<<<<<`, `=======` and `>>>>>>>` lines.
  - To drop your changes: run `git reset --hard origin/main`, then `git pull`. This only discards your edits to SoCollab's files; your workspaces aren't affected.
- **`fatal: not a git repository`**: you downloaded the ZIP, so `git pull` can't work. Pick one:
  - Switch to git (recommended; later updates are just `git pull`): clone a fresh copy as in "First download" above, then move the `workspace` folder over from the old folder.
  - Keep using the ZIP: download it again, unzip it into a new folder, and move the old `workspace` folder over.
- **Any other error you don't understand**: rename the `socollab` folder as a backup (for example `socollab-old`), clone a fresh copy, then move `workspace` over.

---

## How it works (an analogy)

Picture two colleagues sharing **one desk** and **one handover notebook**:

- The desk = the workspace folder (`.\workspace` by default). Both of them read and edit files here.
- The handover notebook = `workspace\.collab\LOG.md`. Who said what on every turn is written in it.
- **Company rules** = `.collab\RULES.md`. Both read it before starting work and sign it (by replying `RULES-ACK`). No signature, no work.
- **Claude is the manager**: writes the plan first, then reviews the work.
- **Codex is the engineer**: builds what the plan says and fixes whatever gets sent back.

```
Read rules ─▶ Claude plans ─▶ Codex builds ─▶ Claude reviews ─┐
                              ▲                               │ not approved: list what to fix
                              └───────────────────────────────┘
                     approved: Claude's last line is APPROVED → done
```

At most 3 rounds of "build → review" (change it with `--rounds`). To swap roles (Codex manages, Claude codes), add `--swap`. Both seats can also use the same AI (`--lead claude --coder claude`).

**A character's look follows the AI, not the role.** Whichever seat uses Claude shows an **orange little octopus**; whichever uses Codex shows a **little cloud**; whichever uses Gemini shows a **purple little star** (all are original characters drawn for this project). So you may see two octopuses or two clouds; the screen labels them No. 1 and No. 2. The left side is always "plan · review" and the right side is always "build". When one runs out of quota and the other AI takes over, that seat's character spins once and "poofs" into the other one.

## What it can do

- **AIs take turns until the work passes**: one plans and reviews, one builds, until the review approves. Claude Code, Codex and Gemini CLI can each take either seat.
- **Sub-agents split the work**: if you set sub-agents, every build turn is split into exactly that many parts, then merged back. Every part has labels (module, role, the case IDs it owns), parts with dependencies run in waves (tests wait for the feature), and when two parts change the same file, the part that owns it is kept. To stop parts waiting on each other, use the pipeline (`--pipeline`); the split table shows how long each part waited. On screen, little copies pop out and fly back when they're done.
- **PM chat**: ask the PM what's happening at any time, or have it pass a change of direction to the AI that's working. The PM can only look; it can't edit files.
- **Specs and PRDs**: the PM asks detailed questions and writes a spec, or you feed it a PRD (Markdown, Word, PDF, PowerPoint, web page), and work starts once you confirm. The spec is saved as `SPEC.md` in the workspace and the PRD as `.collab/PRD.md`, and every turn reads them. Every requirement gets a fixed case ID, grouped by feature into modules: A01 and A02 belong to module A (say, screens) and B01 to module B (say, back end).
- **Architecture discussion and diagram**: spec mode adds a round just for the technical architecture: whether to split front end and back end, what to use for each, the database and how to deploy. Every question has a suggested option and a one-sentence reason; if you're not sure, take the suggestion. Your choices go into the "Technical architecture" section of `SPEC.md` and every later turn follows them. An architecture diagram (Mermaid) is drawn automatically into the spec and the PDF close-out report.
- **Deploy preview**: when a web project reaches a milestone, the results panel has "Open the site" to view it on your computer (only this computer can see it). For a public preview link, you press "⬆ Publish preview link" yourself, and it uploads with the Vercel CLI you're already signed in to. Nothing is published automatically, and the program never touches your keys.
- **Learning mode**: switch on 📚 Learning mode on the launcher or in the PM chat. After each turn the PM explains in plain words what changed and why, and teaches one idea. It uses some extra quota and can be switched off any time.
- **Browser dashboard**: see live who is working, how far along it is and whether you're needed. Every turn's output, the lines it changed and the split table are there.
- **Version control**: every turn that changes files saves a version point; press "🕘 Versions" to see what each version changed and roll back when needed (the current state is saved first, so you can undo it). Stored in the project's own `.collab`; your git is never touched and nothing is pushed.
- **Branch graph**: press "🌿 Branches" to see one commit per row, like VS Code, with colored lines for branches and merges and small labels for branch names, tags and HEAD. Click a row to see the files it changed and the line-by-line diff. Switch between the project's own git and SoCollab version points. It's read-only: no branch switches, commits or pushes.
- **Quality guard (off by default, opt in)**: runs tests after every build (no sign-off until they pass), flags changes to another module's files, finds duplicate code and asks the AIs for lean code.
- **Swarm mode (off by default)**: the queen sends workers by module; each gets only its own module's files, changes to another module aren't put back, and module tests plus the full regression run when they're done.
- **Security mode (off by default)**: dangerous commands stop and ask you, links pointing outside the project are removed, keys are hidden before tickets go out, new packages are flagged, and the review adds a security check. Its limits are in the "Security mode" section.
- **AIs pick their own skills (off by default, opt in)**: while planning, the AI checks which skills (how-to guides) the project and your computer have, gives each task one, and the AI doing it gets the guide; missing ones are only looked up in trusted sources, scanned for risk and license, and installed after you press Install on the dashboard.
- **No setting up again after an update**: accounts, the launcher's choices, picked models, saved templates and the launcher's access code live in `.claude-codex-collab` in your home folder, so `git pull` or a new ZIP never loses them; templates and models old versions kept in the program folder move over the first time you open it. `node collab.mjs where` shows where they are.
- **API key mode (optional)**: if you have no plan and only an API key, one AI can use the key instead. The key goes into your computer's own safe, the screen only shows its last 4 characters, and a usage limit stops the run when reached.
- **Records survive updates**: each project's chats, case IDs, split logs, reports and version points live in its own `.collab`, so `git pull` on SoCollab doesn't touch them; an old project opened by a new version is backed up first, then converted.
- **Stop, cool down, interject**: the red button stops at once; cool-down makes the AIs put their work down and wait for you; you can add an instruction mid-run.
- **Comment right on the diff**: open what changed in a file, click any line and write a comment, then send several at once to the next turn; the AI knows which file and line you mean.
- **Attach files and screenshots to a note**: press 📎, drag files onto the note area or paste a screenshot, and the next AI opens them (saved in `.collab/attachments/`; sub-agents see them too).
- **Unread markers**: while you're in another window, the tab title counts finished turns and the tab icon gets a red dot; when you come back, turns that finished meanwhile have a small dot.
- **Custom AIs**: register one line, "name=command", and another terminal AI (OpenCode, Aider, Qwen Code…) can plan, review or build. Its character is a little green robot.
- **File map**: press "🕸 File map" and the work folder becomes a node map: folders and files are nodes, dashed arrows show what references what, and files added, changed or deleted this task are colored. Drag, zoom, and click a node for details.
- **Automatic switch when quota runs out**: when one AI runs out, switch to another account of the same AI, or let another AI take over.
- **Pick models, switch accounts**: choose a model for each AI (sub-agents automatically use one tier lower) and keep several accounts to switch between.
- **Live website checks**: give a URL and after each build turn a real browser opens it, takes screenshots and notes errors. It only looks; it never changes anything.
- **Close-out and new projects**: "✔ Close out" writes a handoff document and saves a formal PDF close-out report (made on your computer, never uploaded). After close-out, "+ New project" takes you back to the launcher with a fresh workspace (`workspace-2`, `workspace-3`…).
- **Smooth to use**: tabs, panels, changing text, the round ring, expanding sections and the language switch all use smooth transitions, so numbers don't jump. Nothing moves when your system asks for reduced motion or you press "Motion: off".
- **Dark, light or system**: a redesigned palette with the logo's indigo as the main color, buttons in only three styles (primary, secondary, ghost), one shared set of colors for tags and modules, and text contrast that passes WCAG AA. Switch at the top right; your choice is remembered.
- **English and Traditional Chinese**: 🌐 switches with one click and remembers your choice (in `~/.claude-codex-collab/settings.json`). English mode is fully English.
- **Secret protection and a safety net**: work stays inside the workspace, protected files ask you first, and changed files are scanned for strings that look like keys.

> **A note on Gemini:** Gemini CLI needs a paid Google AI plan (for example Google AI Pro/Ultra or your company's Gemini Code Assist). Since June 18, 2026, Google moved free-tier and Google One users to Antigravity CLI, so those accounts may not work in Gemini CLI. `node collab.mjs doctor` reminds you.

What changed in each version is in [CHANGELOG.en.md](CHANGELOG.en.md).

A few designs that matter:

- **Dashboard**: one page in your browser shows everything. The left and right cards are Claude and Codex; the one that's working lights up, the arrow in the middle points to whose turn it is and shows the round. Below is a timeline of every turn; open one to see that turn's full output and which files it changed (green = added, yellow = modified, red = deleted). Cards show only who it is and what it's doing now; a split turn shows the split table first, with each part's full report folded underneath. On a phone the buttons at the top sit in one row you can swipe sideways.
- **Emergency stop**: the big red button at the bottom of the dashboard. Press it and both AIs are shut down immediately.
- **Interjecting and pausing**: want to add something halfway ("make the title blue")? Type it in the dashboard and the next turn will get it. Want to look before continuing? Press "Pause" and it stops after the current turn finishes.
- **Operation receipts**: every turn's start and finish is recorded in `.collab\journal.jsonl` (start time, end time, exit code, changed files). Crashes, closed windows and stops don't lose it. Next time, `--resume` first tells you where it stopped, then continues after the last completed turn without redoing finished work.

It uses your own plans' quota: Claude uses the Claude account you signed in with (Pro/Max) and Codex uses the ChatGPT account you signed in with. **No API key is needed.** The program removes `ANTHROPIC_API_KEY`, `OPENAI_API_KEY` and `CODEX_API_KEY` from the child processes so you don't accidentally switch to pay-per-use billing; if you really want an API key, see "[API key mode](#api-key-mode-optional-billed-by-usage)". Please use it only for your own work.

Want to see the dashboard first? Open `dashboard-preview.html` from this folder in a browser. It's the recording of a demo run (round 2, Codex building, one interjection delivered and one queued, with past runs from this folder listed below). Buttons in the snapshot don't do anything.

---

<a id="windows-detailed-install"></a>

## First-time install (Windows PowerShell)

> Open Start → search **PowerShell** → open it. If the prompt starts with `PS`, you're in the right place.

**1. Install Node.js (version 20 or later)**

Download the LTS version from https://nodejs.org and install it, or run in PowerShell:

```powershell
winget install OpenJS.NodeJS.LTS
```

After installing, **close PowerShell and open it again**, then check:

```powershell
node --version
```

**2. Install the AI command-line tools**

```powershell
npm i -g @anthropic-ai/claude-code
npm i -g @openai/codex
npm i -g @google/gemini-cli   # only if you want Gemini
```

> If you see "running scripts is disabled on this system", replace `npm` with `npm.cmd` and run it again, for example `npm.cmd i -g @openai/codex`. Later on, `claude` and `codex` can likewise be run as `claude.cmd` and `codex.cmd`.

**3. Sign in to each (once is enough)**

```powershell
claude
```

Follow the screen to sign in to your Claude account in the browser; once you see the chat screen, type `/exit` to leave.

```powershell
codex login
```

Choose **Sign in with ChatGPT** and sign in in the browser.

If you want Gemini:

```powershell
gemini
```

Choose **Sign in with Google**, sign in with the Google account that has your paid plan, and type `/quit` when the chat screen shows. You can also press "Sign in" in the launcher's accounts section.

**4. Unzip this project**

Assuming `socollab.zip` is in your Downloads folder:

```powershell
Expand-Archive -Path "$HOME\Downloads\socollab.zip" -DestinationPath "$HOME\socollab" -Force
cd "$HOME\socollab"
dir
```

`dir` should list `collab.mjs`, `start-collab.cmd`, `README.md` and `lib`. If it does, you're in the right place.

> File Explorer's "Extract All" works too; it extracts to `Downloads\socollab`, so use `cd "$HOME\Downloads\socollab"` instead. The zip has no extra folder level inside.
>
> Downloading from GitHub: press the green **Code** button → **Download ZIP**. GitHub's zip adds an extra `socollab-main` folder. You can also use git: `git clone https://github.com/EricChung24/socollab.git`. Just `cd` into that folder.

This project **needs no `npm install`**. It uses only what Node has built in and has no dependencies.

**5. Health check (recommended)**

```powershell
node collab.mjs doctor
```

It checks item by item: Node version, whether `claude` and `codex` are installed and signed in, whether they use a plan sign-in (not an API key), whether the dashboard port is free, and whether the workspace folder is writable (it warns about OneDrive folders, overly long paths and nearly full disks), and whether git works (for version points; it runs without it too). Each item gets ✔, ⚠ or ✖, and problems have a "→ how to fix" line under them. With no ✖ you're ready. The health check never calls an AI and uses no quota.

It also shows where `claude` and `codex` were found. If they aren't found, it lists the places it looked and gives you the install commands.

On Windows, the health check also tells you how the two AIs will be launched. The `claude.cmd` and `codex.cmd` that npm installs are just shims; the program finds the real file behind them and runs it with node directly, without cmd.exe. That keeps Chinese text and quotes intact, and Ctrl+C won't ask "Terminate batch job (Y/N)?".

### Installing on a Mac

> Open Terminal (in Applications → Utilities, or press ⌘ Space and search for Terminal).

The full first-time steps are in [Mac: first-time install](#mac-quick-start) at the top. This part is extra help if you get stuck.

As long as `claude` and `codex` are installed, the program finds them even when they aren't on your PATH (for example installed with nvm, fnm, Volta, Homebrew or the official installers). It looks in these common places: `/opt/homebrew/bin`, `/usr/local/bin`, `~/.local/bin`, `~/.claude/local`, npm's global folder, `~/.nvm`, `~/.volta/bin`, fnm's folders, and next to the Node you're running. If none of those work, give it the full path:

```bash
which claude            # see where it is
export COLLAB_CLAUDE_BIN="/full/path/to/claude"
export COLLAB_CODEX_BIN="/full/path/to/codex"
node collab.mjs ui
```

(`CLAUDE_BIN` and `CODEX_BIN` work too.)

---

## Getting started

### Easiest: the launcher

In File Explorer, **double-click `start-collab.cmd`**, or type in PowerShell:

```powershell
node collab.mjs ui
```

Your browser opens the launcher:

1. Pick one from the "Templates" dropdown (new project, small tool, study notes, bug fix, add tests, write a README…), or write your own goal; you can also add a PRD.
2. "Main agents" picks who plans and reviews and who writes the code; in "Sub-agents", use ＋／− to decide how many clones each main agent splits into; "Max rounds" and "Model" are dropdowns. If you only use one kind of AI, the other AI's options fold away automatically.
3. In "Accounts", pick which account Claude and Codex each use (see "Switching accounts" below).
4. Press **Health check** first, and when there's no ✖ press **Start**. The page jumps to this run's dashboard.

If the folder has an unfinished run from last time, the launcher shows an extra "Continue last run" button. Goals you use often can be saved with "Save as template"; they go into `templates.json`, which you can also edit in Notepad.

Like the dashboard, the launcher only listens on `127.0.0.1`, its URL carries an access token, and only one run can go at a time. Keep that black window open; press Ctrl+C to close it (a run in progress is emergency-stopped too).

### Custom AIs

Besides Claude Code, Codex and Gemini CLI, any AI that takes a ticket and prints its result in the terminal can play, for example OpenCode, Aider or Qwen Code. Install it on your computer, make sure it runs when you type its name in a terminal, then register one line, "name=command":

```bash
node collab.mjs agent add "OpenCode=opencode run"
node collab.mjs "build a to-do page" --lead claude --coder OpenCode
```

- **In the launcher:** in the "How" card, press "+ Custom AI", type `name=command` and press Add; the "Plan and review" and "Build" menus above now list that AI.
- **How the ticket reaches it:** by default through stdin. If it reads a file instead, put `{prompt_file}` in the command; it becomes a temporary file holding the ticket (deleted afterwards). `{prompt}` passes the ticket itself as an argument (long tickets can be too long on Windows).
- **It has to print its result to the terminal** (stdout) for SoCollab to get it. The command doesn't go through a shell, so `|`, `>` and `&` have no effect; if you need them, write a small script and register the script.
- **For one run only:** add `--agent "name=command"`; it isn't saved.
- Registered names and commands are saved in `~/.claude-codex-collab/agents.json` (no keys are stored), 6 at most. `node collab.mjs agent` lists them and `node collab.mjs agent remove name` removes one. The health check (`doctor`) checks that each custom AI's command can be found.
- A custom AI's character is the **little green robot**. It has no account switching, model menu or sub-agents.
- **Be aware:** SoCollab doesn't know its permission settings, so it can't keep it read-only while planning or reviewing. Protected files, bulk deletes and key-like strings are still checked after every turn, and the emergency stop still works.

### Switching accounts

One computer can hold several Claude and Codex accounts (for example "work" and "personal"). Switch to the one you want without signing out and back in every time.

**On the launcher:** pick an account from the "Accounts" dropdown and it stays in use. Choose "＋ Add account…", give it a name and press "Sign in"; a new window opens where you sign in to the account you want in the browser. Once signed in, the light on the page turns green. "Usual sign-in" is the one you use when you type `claude` or `codex` directly.

**From the command line:**

```powershell
node collab.mjs account                        # list accounts and who each is signed in as
node collab.mjs account add claude work        # add
node collab.mjs account login claude work      # sign in (opens the browser)
node collab.mjs account use claude work        # use it from now on (switch back: use claude default)
node collab.mjs account logout codex personal  # sign out
node collab.mjs account remove codex personal  # delete this account and its sign-in
node collab.mjs -w .\my-app --codex-account personal "goal"   # use another account just this once
```

How it works: each account is its own folder (`C:\Users\you\.claude-codex-collab\accounts\claude\work\`), and when running, `CLAUDE_CONFIG_DIR` and `CODEX_HOME` tell claude / codex which folder to use. Both are settings the tools themselves provide. Signing in and out is left to claude / codex themselves. **This program never sees or stores your password or sign-in credentials**; it only records account names and which one is in use. (The folder keeps its old name `.claude-codex-collab` on purpose so existing sign-ins keep working.)

Good to know:

- A new account starts with fresh settings: what you set up in your usual Claude Code (settings files, memory, MCP servers) doesn't carry over.
- Deleting an account deletes its sign-in too; you'll need to sign in again to use it.
- The health check (`doctor`) checks whether the currently selected account is signed in. When a run uses an account other than the usual one, the dashboard's cards show which one.
- If the sign-in window hits an error, the message also appears in the launcher's "Accounts" area, with a command you can retry. If `claude` or `codex` isn't installed, the accounts area shows the install command directly.
- Older Claude Code versions don't have `claude auth login`. In that case the sign-in window opens Claude itself; type `/login` there, then `/exit` once signed in. Updating first is recommended: `claude update`.
- On a Mac the sign-in window opens a `.command` file in Terminal (kept in `~/.claude-codex-collab/accounts/`). If it won't open, the page shows a command you can paste into Terminal.
- Account switching was tested on Linux with fake claude / codex, including simulated Mac situations (tools installed only under nvm or Volta, a short PATH). It hasn't been tested on a real Windows or Mac yet.

### From the command line

**Try a small task** (a new folder per task is recommended):

```powershell
node collab.mjs -w .\hello "Make a hello web page that shows today's date"
```

The dashboard opens in your browser automatically. The terminal also prints its URL, like this:

```text
儀表板：http://127.0.0.1:7788/?t=8fe71a94af415bf6df205c1a
```

The `t=...` at the end is this run's access token. It's different every time, and the page won't open without it.

**A bigger task, with sub-agents:**

```powershell
node collab.mjs -w .\todo-app --claude-workers 1 --codex-workers 2 "Build a to-do list web page with HTML and JavaScript, storing data in localStorage"
```

When it's done, the result is in `.\todo-app`, the conversation log is in `.\todo-app\.collab\LOG.md`, and the PDF close-out report is in `.\todo-app\.collab\reports\`.

### Emergency stop

Any of these four works the same way:

1. Press the red **■ Emergency stop** at the bottom of the dashboard.
2. On the launcher (`node collab.mjs ui`), press **■ Stop this run** on the "Run in progress" card.
3. Press `Ctrl + C` in the PowerShell window running the program (twice forces an immediate exit).
4. Create a file named `STOP` in the workspace's `.collab` folder:

   ```powershell
   New-Item .\todo-app\.collab\STOP
   ```

Stopping closes both AIs **and every program they started** (for example codex.exe under Codex, commands the AI is running, sub-agents, dev servers the AI started). While working, the program notes every few seconds "who started whom", so even if a program in the middle exits and breaks the chain, the rest can still be found. Windows uses `taskkill /T /F`; Mac / Linux ask them to exit first and force them a few seconds later if they're still there. If something still won't let go, it counts as stopped after 6 seconds at most; the dashboard shows "Stopping" and then "Emergency-stopped".

After stopping, half-finished files are kept and the receipt records "emergency-stopped".

To confirm that stopping really works on your computer, run `node scripts/test-stop.mjs` (uses fake AIs, no quota, about 30 seconds).

### Interjecting: extra instructions mid-run

Type in the "✎ Note for the next turn" box in the middle of the dashboard, choose who it's for (next turn, Claude only, Codex only) and press **Send**.

- The turn already running won't receive it (it has already started); **the next turn** adds your words to its brief, marked "extra instruction from the user, follow first".
- Under the box, each note shows its state: "⏳ waiting for the next turn" or "✔ received by turn 6". That turn's card also shows what it received.
- The rule-reading turn doesn't take notes; they're kept for the turn that does real work.
- When a note conflicts with the rules, the rules win (the AI explains this in its reply).

**Files and screenshots:** press **📎 Attach** next to the box, drag files onto the note area, or paste a screenshot into the box with Ctrl+V. Files are saved in the workspace's `.collab\attachments\` and a line like "Attached image: path (please open it and look)" is added to the box; after you send it, the next AI opens the file. Up to 8 MB per file; sub-agents can see attachments too.

**Comments on the diff:** click a file name on a card to open its diff, click any line, write a comment and press "Add" (or Ctrl+Enter). You can comment on several lines in several files, then press **💬 Send to the next turn**; it becomes one note with the file, line number, what the line says and your comment.

Without a browser: save the text as `.collab\NOTE.txt` in the workspace; the program picks it up and deletes the file.

```powershell
Set-Content -Path .\todo-app\.collab\NOTE.txt -Value "Make the title dark blue" -Encoding UTF8
```

### Cool-down: have both AIs put their work down

Press **🧊 Cool down** at the bottom of the dashboard. The turn in progress is **interrupted immediately** (the AI and the programs it started are closed) and the state becomes "Cooling down". Half-done changes are kept. You can look through the folder or leave a note, then press **▶ Continue**: the same turn starts again, carrying what was done so far and which files changed, and picks up from there.

Files work too: create `PAUSE` in `.collab` to cool down, delete it to continue.

```powershell
New-Item .\todo-app\.collab\PAUSE        # cool down
Remove-Item .\todo-app\.collab\PAUSE     # continue
```

Cool-down vs. emergency stop: cool-down means "put it down and wait here until you press Continue"; emergency stop means "end the whole run, continue later with `--resume`". You can still press emergency stop while cooling down.

### End-of-run summary and history

When a run finishes, the terminal prints a summary and the dashboard gets a "Run summary" block:

```text
總共 7 棒、2 輪，AI 實際工作 6 分 12 秒
  Claude：4 棒，2 分 40 秒
  Codex：3 棒，3 分 32 秒
  你插話：2 則
資料夾總變化：新增 index.html, style.css；修改 README.md
```

(That is: 7 turns over 2 rounds, 6 min 12 s of actual AI work; Claude 4 turns, 2 min 40 s; Codex 3 turns, 3 min 32 s; 2 notes from you; overall folder changes: added index.html, style.css; modified README.md.)

"Overall folder changes" compares the folder from before the first turn of this run to the end (a run continued with `--resume` counts as the same run). The same summary is appended to the end of the `LOG.md` handover log.

Once a workspace folder has had two or more runs, the bottom of the dashboard lists "Runs in this folder": start time, goal, result, rounds and turns, AI work time.

### Look and motion

The launcher, dashboard and intro page share one **color palette** (redesigned in v0.27.0): flat cards with thin borders, the indigo from the logo as the main color, and the round count as a ring gauge. It comes in **dark and light**; switch between dark, light or your computer's setting at the top right (on the dashboard it's under "⋯ More"), and your choice is remembered. Buttons come in only three styles: primary (solid indigo), secondary (gray with a thin border) and ghost (text only); the emergency stop is red. Tags, modules and branch lines share one set of 8 colors. All text passes WCAG AA contrast, and the PDF report uses a print version of the same colors. Each side has an original animated **pixel-art** character (not official logos; drawn in `lib/pixel.mjs`, 24×24 cells each); the characters' colors are unchanged:

- **Claude: the orange little octopus.** Its six legs paddle step by step, it blinks, and it paddles faster while working.
- **Codex: the little cloud.** It breathes, blinks, and has little pixel stars twinkling beside it.
- **An energy beam in the middle**: light flows from the one handing over to the one working. Whoever is working lights up; the one waiting dims.

**Particle effects change with the phase** (a full-page background layer that never blocks buttons):

| Phase | Effect |
|---|---|
| Planning | Thought sparks drift along a flow field and nearby ones link into constellations |
| Building | Little blocks (code fragments) burst from the engineer; with clones, pink sparks too |
| Fixing (builds from round 2 on) | Amber sparks |
| Reviewing | A green scan line sweeps left to right, lighting green dots as it passes |
| Cooling down | Snowflakes drift down |
| Out of quota | Zzz floats up beside the character |
| Spec | Question-mark bubbles float up |
| Milestone | Gold glitter |
| Approved, closed | Confetti fireworks |
| Error, stopped | A flash of red noise |

(The particle mood was inspired by 3dskill.dev's dark backgrounds with live particle flow fields. The code is a hand-written 2D canvas; none of its code or assets are used.)

The dashboard also has:

- **A relay ball**: the ball on the beam rolls to whoever is working and hops when the turn changes hands.
- **Sub-agent splitting**: clones pop out of the character (like cell division), each showing its part and latest line; when done they fly back into the body one by one, and the character gives a little "gulp".
- **Transforming on switch**: when an AI is swapped because of quota, that seat's character spins once and becomes the other character.
- **Timers and level meters**, **output appearing line by line**, **toasts at the bottom right**, **a progress bar at the very top**.

The "Motion" button at the top right turns it all off (the launcher has one too). If your system asks for reduced motion, it's off by default; when off, particles aren't drawn at all.

### Briefs, reports, replay, notifications

- **📄 Brief**: a button on every turn's card that opens exactly what was handed to the AI (goal, rules, the previous turn's reply, your notes). To know why the AI did something, see what it received first. Briefs are also saved as `.collab\turns\…-prompt.md`.
- **⬇ Download report**: top right. Saves the whole screen, every turn's brief and every file's line-by-line diff into **a single HTML file** that opens without internet. It includes your goal, the code and the AIs' replies, so check for anything you don't want to share before sending it to someone. A copy is also saved to `.collab\reports\` automatically when a run ends.
- **▶ Replay**: open the report file and press "Replay this run" to watch the whole run again as an animation (each turn compressed to a few seconds); you can pause, scrub and choose 0.5×–4× speed. During replay the buttons work but never actually ask the AIs to do anything.
- **🔔 Notifications**: turn this on at the top right and, even when you're in another window, you'll get desktop notifications for "waiting for your approval" and "run finished", and the tab title flashes.

### See which lines changed in each file

Below each turn's card is a list of changed files (`+` added, `~` modified, `−` deleted), with `+3 −1` meaning 3 lines added and 1 removed. **Click a file name** for the line-by-line diff: green is added, red is removed, with line numbers on both sides. After a run ends, the summary is clickable too, showing changes across the whole run.

Binary files (images, archives) and files over 512 KB are only recorded as "changed", without a line-by-line comparison.

### File map

Press **🕸 File map** at the top of the dashboard and the work folder is drawn as a node map:

- **Nodes**: every folder and file is a node, laid out left to right one folder level at a time, with a solid line to the folder it's in.
- **References**: dashed arrows mean "this file references that file". It understands JavaScript/TypeScript `import` and `require`, web pages' `<script src>` and `<link href>`, CSS `@import` and Python `import`.
- **What changed**: green outlines are files added this task, orange ones were changed, dashed red ones were deleted, and whatever the latest turn touched pulses. Tick "Changed only" to keep just those.
- **Modules**: dots at a node's top right show which modules touched it; the menu at the top (or clicking a module label in the split table or task list) shows only the files one module touched.
- **Controls**: drag nodes to move them, drag the background to pan, scroll or use the buttons at the top right to zoom (keys `+`, `-`, `0`), and click a folder's ▸ to fold it. Click a node to list what it references and what references it; for a changed file you can open its diff right there.
- It skips `node_modules`, `.git` and `.collab`, and never follows shortcuts out of the folder. With many files it draws up to 80 per folder and 600 nodes in all; the rest fold into "N more".
- Downloaded reports and the demo page show the file map as it was at the end.

### Case IDs and modules

Every requirement has a fixed case ID. **The letter is the module and the number is its order inside the module**: the planning AI groups the task list by feature into modules, for example:

```
### A Screens & front end
- [ ] A01 Home page
- [ ] A02 Sign-in screen
### B Back end & API
- [ ] B01 Sign-in API
### C Data & storage
- [ ] C01 Members table
```

- **How modules are decided**: the planning AI picks the modules from the features this job needs; a small job with one kind of work uses only A. With a spec, it follows the spec's task list. When a later requirement comes in without a case ID, the system guesses its module from what it says (screens, back end, data, tests, docs, deploy) and gives it that module's next number; if it can't tell, it goes in A. Existing case IDs never change.
- **Rename or add modules**: in the dashboard's task list, click the pencil next to a module to rename it or press "+ Module" to add one; or edit `.collab/MODULES.md` in the work folder (one "letter name" per line, for example `C Payments`), which the next turn uses; or tell the PM "rename module B to Members". The AI won't change a name you chose.
- **Where you see it**: the task list is grouped by module, each with its own colour and progress, and you can show one module only; you can also tell the PM "change B03 to …"; the PDF report has a "Module overview", and the traceability table is grouped by module too.
- Older projects with only A01, A02 … still work; with a single module, the screens look as before.

### Sub-agent labels and the split

With sub-agents set, every build turn is split into parts, and each part carries clear labels:

- **Module** (coloured, for example `A Screens & front end`), **role** (front end, back end, data, tests, docs, deploy, review, each with a small icon), **the case IDs it owns** (for example `A01 A02`) and **its wave**.
- **Dependencies and waves**: the planning AI says which part waits for which (for example "write tests" waits for "build the feature"). Parts without dependencies run at the same time; dependent parts start only after wave 1 is done and merged back (wave 2), building right on top of it. If a part they wait for fails, only they are skipped; the rest carry on.
- **Owned files**: each part says which files it owns. When two parts change the same file, the part that owns it is kept; a file changed by a part that doesn't own it is marked "outside its files", and the reviewer looks at it closely.
- When the planning AI doesn't split the work, the system hands out the open case IDs module by module, keeping one module's IDs in the same part where it can.
- **Sub-agent scheduling: pipeline (off by default)**: parts normally run in waves, and wave 2 waits for *all* of wave 1, even when it only needs one part of it, so parts often end up waiting on each other. Pick "Pipeline" under "Sub-agent scheduling" on the launcher, or add `--pipeline`:
  - Each part waits only for the parts it needs, and starts as soon as they're done and merged back.
  - Each part is merged as soon as it finishes, without waiting for the others.
  - The planning AI marks fewer dependencies: a part that only needs to know an interface (function names, the shape of the data) gets the interface written out so both sides work at the same time; for example tests are written from the requirements alongside the feature.
  - One AI runs at most 3 parts at once (change it with `--max-per-ai`); the rest queue, so one account isn't rate-limited.
  - The review still waits until everything is done and merged, and looks once.
- **Is splitting worth it?**: the split table shows how long each part waited and why (which part, the whole wave, or a queue), and a line under it gives the turn's real time, the parts' total work time, and the share spent waiting. Measured with the fake AI (helper #2 is slow, #3 used to wait for #1): waves 4.4s with 40% waiting; pipeline 3.6s with 16% waiting; with fewer dependencies in the plan, 0% waiting (`node scripts/bench-workers.mjs`).
- **Where you see it**: each turn's split table (click a label above it to filter), the file map (show only the files one module touched), the PM chat (ask "who is doing what now?") and the PDF report. How each turn was split is also written to `.collab/SUBTASKS.md`.

### Operations log

The "Operations log" below the dashboard has one action per line: who, which turn, what time, what they did (which command was run, which file was read or changed). You can filter to one AI, to file changes only, or search for things like `npm` or `index.html`. The log is also written to the receipts and survives `--resume`.

### Protected files: it asks before touching them

Some files shouldn't be changed casually by an AI, such as `.env` (where passwords live), keys, the `secrets\` folder or GitHub deployment settings. Whenever a turn **adds, modifies or deletes** one of these, or **deletes more than 5 files at once**, it stops after that turn and the state becomes "Waiting for your approval":

- **✔ Fine, continue**: keep the AI's changes and carry on.
- **↩ Restore these files, then continue**: put changed files back, delete added ones, bring deleted ones back, then carry on; the next turn is reminded "these files were restored, don't touch them again".
- **■ Emergency stop**: stop first. Next time, `--resume` asks you again.

Click a file name to see what changed before deciding. Without the dashboard, creating `APPROVE` (continue) or `REVERT` (restore, then continue) in `.collab` works too.

The list lives in `.collab\PROTECT.txt`, one rule per line, and you can add or remove rules:

```text
.env            ← no / : matches the file name, at any folder depth
*.pem           ← * means any characters
secrets/**      ← with / : matched from the workspace root, ** means any number of folders
```

Changes to this file take effect at the next start, so an AI can't remove the protection halfway through a run.

### Interrupted? Continue

```powershell
node collab.mjs --resume -w .\todo-app
```

It tells you first:

```text
已完成：Claude規劃 → Codex實作(第1輪) → Claude審查(第1輪)
停在：第 6 棒 Codex（實作），被緊急停止
這一棒開始後，工作資料夾到現在的變化：修改 index.html
```

(That is: done so far: Claude plan → Codex build (round 1) → Claude review (round 1); stopped at turn 6, Codex (build), emergency-stopped; changes in the workspace since that turn started: modified index.html.)

Then it restarts the unfinished turn without redoing earlier ones. If the rounds ran out without approval, give it more rounds: `--resume -r 5`.

### Version points: a version after every turn, roll back when needed

Each time an AI finishes a turn that changed files, SoCollab saves the work folder as a version point; before the first turn it also saves a "Before the AIs started" starting point. Think of save points in a game: if something goes wrong, go back to a level and try again.

- **See versions**: press "🕘 Versions" at the top of the dashboard to list every version (which turn, who did it, when it was saved, which files changed). Click a file to see which lines that turn changed.
- **Roll back**: while the task is running, press "🧊 Cool down" so no AI is working, then press "↩ Roll back to this" on a version. Files change back to that version, and files added after it are removed. The current state is saved as a version first, so a wrong rollback can be undone. The next AI is told to look at the files as they are now before carrying on.
- **After the task ends**: list and roll back in the terminal:

  ```powershell
  node collab.mjs history -w .\todo-app
  node collab.mjs history restore 3 -w .\todo-app
  ```

  `3` is the number in the list (a version's short code works too). Then continue with `--resume`, and the AI is told about the rollback too.

Version points live in that project's own `.collab\history.git` and **never touch your own git**: no changes to your branches, no remotes added, nothing pushed online. Only files in the work folder are saved; `.collab`, `.git` and `node_modules` are left out. It needs git on the computer (`node collab.mjs doctor` checks); without git everything still runs, just without version points. Add `--no-versions` if you don't want them.

### Branch graph: commits and branches, like VS Code

Press "🌿 Branches" at the top. One commit per row, newest first:

- The colored lines on the left are branches and the dots are commits; forks and merges are joined by lines, and a hollow dot is a merge commit.
- The small labels before the message: bullet-shaped (pointed on the right) for branch names, pill-shaped for tags, and a filled `HEAD` for where you are now.
- Click a row to open it: the full message, author, time and the files it changed; click a file name for the line-by-line diff (merge commits are compared with their first parent).
- "Uncommitted changes" at the top counts the files in the work folder that aren't committed yet.
- Switch between "Project git" and "SoCollab versions" at the top. If the folder isn't a git project yet, the branch graph says so, and you can look at the version points instead.

The branch graph is **read-only**: it only runs commands that look, like `git log` and `git show`. It never switches branches, commits or pushes, and doesn't even update git's index file. It lists up to the newest 300 commits.

### Do records survive a SoCollab update?

Yes. Each project's records live in that work folder's `.collab`: chats and the receipt for every turn (`journal.jsonl`), the task list and case IDs, modules (`MODULES.md`), the sub-agent split log (`SUBTASKS.md`), briefs, handoff document, the PDF close-out report and version points (`history.git`). Accounts and settings live in `~/.claude-codex-collab`. None of this is tracked by SoCollab's own git, so `git pull` doesn't touch it.

- When a new version opens an old project (for example with `--resume`), SoCollab first backs up the old receipts to `.collab\backups\`, then writes the new format (`.collab\FORMAT.json` records the format and which SoCollab version wrote it). No old line is changed; new ones are only added.
- Older projects without modules get them from their case ID letters (A01, B01…) when you continue them.

What would lose records, so please avoid it:

- **Deleting the whole `socollab` folder and replacing it with a newly downloaded ZIP**: the default work folders (`workspace`, `workspace-2`…) are inside `socollab` and go with it. Move them out first, or keep work folders outside `socollab` with `-w` (for example `-w $HOME\projects\todo-app`).
- **Running `git clean -fdx` inside `socollab`**: it deletes everything git doesn't track, work folders included. `git pull` is all an update needs.
- **Deleting a project's `.collab` folder by hand**: that project's records and version points are gone.

### Skills: AIs pick their own how-to guides

A skill is a how-to guide for a kind of work (a folder with a `SKILL.md`), such as "how to make a PDF" or "which date format to use".

**Off by default**, so the flow stays as before. To use it, pick "On" for "AIs pick their own skills" on the launcher, or add `--skills` (the choice is remembered and survives updates). Once on, SoCollab has each AI look for a fitting one before it works:

1. **The planning turn** checks the project's `.claude/skills`, your `~/.claude/skills` and `~/.codex/skills`, and tags fitting tasks with "(skill: name)".
2. **The AI doing the work** (Claude, Codex or Gemini) gets those guides and follows their method. The task list shows a small 🧩 pill.
3. **When none is at hand but one would really help**, the planner writes what to look for, SoCollab searches only trusted sources, and puts what it finds under "🧩 Skills" on the dashboard for you to decide:

   - Each suggestion shows its source, description, **license** and file count, and is scanned for bundled scripts, going online, deleting files, mentions of keys or `.env`, and running other programs. Green looks safe, yellow is worth a look, red is risky (it needs a second confirmation).
   - It's installed only when you press "Install to this project", into `.claude/skills/name`, recorded in `.collab/skills.json`, and removable from the same window. Skills you added yourself are never removed.

By default the only trusted source is the official [anthropics/skills](https://github.com/anthropics/skills) on GitHub. To add sources you trust, write them in `~/.claude-codex-collab/skill-sources.json`:

```json
["https://github.com/your-account/your-skills"]
```

Only `https://github.com/owner/repo` addresses are accepted. SoCollab downloads a source with git into `~/.claude-codex-collab/skill-cache` to read it, and never runs anything in it.

```powershell
node collab.mjs skill -w .\my-app                  # list skills
node collab.mjs skill search pdf                    # look in trusted sources (search and scan only)
node collab.mjs skill install pdf -w .\my-app       # shows the scan first, installs only if you type y
node collab.mjs skill remove pdf -w .\my-app        # remove one SoCollab installed
```

Good to know: when a skill goes to an AI it's wrapped with a note to follow its method toward the goal and to stop and report if it asks to go online, read secrets or run a bundled script; up to 4,000 characters each. Each skill has its own license, so check it before use (for example, whether commercial use is allowed).

### Quality guard: fixing B doesn't break A (optional)

**Off by default**, so the flow stays as before. To use it, pick "On" for "Quality guard" on the launcher, or add `--guard` (the choice is remembered).

Once on, SoCollab does three things after every build turn. The results go to the reviewing AI and show on each turn's card on the dashboard:

1. **Runs tests**: first the tests of the modules this turn touched, then the whole suite. If none is set, it looks for `package.json` `test`, pytest, `go test` or `cargo test`. **If the tests fail, an APPROVED from the reviewer doesn't count**; the builder gets the failing output to fix, and you can also roll back with Versions.
2. **Flags cross-module changes**: if a turn working on module A changed module B's files, it's flagged so the reviewer checks that B still works and its interface didn't change.
3. **Finds duplicate code**: the same few lines in two places go to the reviewer to decide whether they should become one shared function.

The builder also gets "lean code" rules: reuse first, only what was asked, small changes, no extra packages.

Which files, interface and test command each module owns live in `.collab/MODULES.md`. The planning AI fills them in, and you can edit them:

```text
All tests: npm test
A Screens & front end
  Files: src/ui/**, index.html
  Interface: renderPage(data)
  Test: npm run test:ui
B Back end & API
  Files: src/api/**
```

Good to know: tests run in your workspace with key and password environment variables removed, up to 5 minutes each (change it with `--test-timeout 300`). To keep the checks but not run tests, add `--no-tests`. The checks add a little time to each turn (depending on your tests); they don't make the AIs several times faster, they make them break less.

### Swarm mode: workers by module (optional)

**Off by default**, so the flow stays as before. To use it, pick "On" under "Swarm mode" on the launcher, or add `--swarm` to the command (the choice is remembered).

Once on, the planning AI acts as the "queen", splits the work by module and sends "workers" (sub-agents):

1. **Each worker gets only its own module's files**: a worker's folder holds its module's files plus shared files that belong to no module (such as `README.md`); other modules' files are left out. To use another module, it follows the "Interface:" written in `.collab/MODULES.md`.
2. **Changes to another module aren't put back**: if a worker changes another module's file, the merge stops it, and the split table says "not put back". So the worker on B can't break A on the way.
3. **Checked as it lands**: once a worker is merged back, its module's tests run right away (the "Test:" line); when all are done, the full regression suite runs, and **an APPROVED from the reviewer doesn't count until it passes**.
4. **Conservative numbers**: 2 workers even with no sub-agents set; at most 4 at once and 2 per AI, scheduled as a pipeline (a part starts as soon as the part it waits for is done).

A module with no "Files:" line can't be isolated, so that worker gets the whole folder, and the split table says so. The planning AI is asked to write each module's files, interface and tests first, and you can edit `.collab/MODULES.md` yourself.

Good to know: more workers use more quota; isolation means "files not given, changes not put back", not an operating-system sandbox, so a worker can still run commands in its own folder.

### Security mode (optional)

**Off by default**, so the flow stays as before. To use it, pick "On" under "Security mode" on the launcher, or add `--secure` to the command (the choice is remembered).

Once on, it does the following:

| Protection | How |
|---|---|
| Dangerous commands ask you first | If an AI runs a command on the list (sudo, git push, publishing a package, ssh, running a download straight away, reading key files such as `~/.ssh`…), work stops after that turn and the dashboard says "Needs you"; if it looks fine press Continue, if not press Emergency stop and roll back with Versions. Without the dashboard, delete `.collab/PAUSE` to carry on. |
| Your own list | In `.collab/SECURITY.md`, under "Other commands to ask me first", one per line (for example `` `docker push` ``). |
| Claude is blocked outright | Claude Code gets a deny list, so the commands on it can't run at all. |
| Codex sandbox | Codex builds with `workspace-write`: it can only write to the work folder and has no network by default (so installing packages may fail; its report says so). |
| No paths out of the project | Links (symlinks) an AI makes that point outside the project are removed; links are never put back when helpers are merged anyway. |
| Keys hidden before sending | Key-like strings in tickets, notes and attachments are hidden before they go to an AI. Changed files are always scanned for keys (on or off). |
| New packages flagged | New packages in `package.json`, `requirements.txt`, `pyproject.toml`, `go.mod`, `Cargo.toml`, `Gemfile` or `composer.json` show in the terminal, on the dashboard and in the review. |
| Security check in the review | The reviewing AI gets a security checklist and what was found in the last build; anything unsafe can't pass. |
| Dashboard on this computer only | It always listens on 127.0.0.1 with a pass code in the link; `--lan` is ignored. |

**Limits (please read)**:

- Commands run by Codex and Gemini can only be checked against the list afterwards: work stops and asks you, but the command has already run. Only Claude (deny list) and Codex's folder sandbox stop things beforehand.
- Gemini CLI has no folder sandbox (that needs Docker), so security mode can't stop it writing outside the folder.
- The list matches text, so a command written another way (for example inside a script) may not match.
- New packages are only flagged, not judged; look-alike fake packages are caught by the review and by you.
- This lowers risk; it's not a guarantee. For important projects, use version points and git, and run on a computer you trust.

### Do accounts and settings survive an update?

Yes. SoCollab keeps your things in `.claude-codex-collab` in your home folder, not in the `socollab` program folder, so `git pull`, a new ZIP or downloading the whole `socollab` folder again never makes you set things up again:

| What | Where (`~` is your user folder) |
| --- | --- |
| Accounts (each one's own sign-in) and which one is in use | `~/.claude-codex-collab/accounts/` |
| The launcher's last choices (lead, rounds, sub-agents, permissions, sign-in method…) | `~/.claude-codex-collab/launcher-prefs.json` |
| Models picked for each workspace | `~/.claude-codex-collab/workspace-prefs.json` |
| Models you added | `~/.claude-codex-collab/models.json` (same format as `models.json` in the SoCollab folder; list only what you add) |
| Templates you saved | `~/.claude-codex-collab/templates.json` |
| The launcher's access code | `~/.claude-codex-collab/launcher-token.json` (old tabs keep working after a restart; for a new one: `node collab.mjs ui --new-token`) |
| API keys | Not here: they go into your computer's own safe, and only the last 4 characters are noted here (see "API key mode" below) |

`node collab.mjs where` lists the real locations on your computer and ticks the ones that exist. Claude, Codex and Gemini keep their usual sign-ins themselves (`~/.claude`, `~/.codex`, `~/.gemini`), also outside the `socollab` folder.

- If the model you picked last time isn't in the new version's list, the menu gets an extra "(used last time)" item and stays selected, instead of switching to typing it in.
- Moving computers or restoring a backup: `node collab.mjs account import <folder>`. The folder can be an old `.claude-codex-collab`, its `accounts`, or an old `socollab` folder. It only adds what's missing; accounts and files you already have are never overwritten. On a Mac, accounts moved from another computer may need one more sign-in (Mac keeps sign-ins in the Keychain).
- Don't put `.claude-codex-collab` into a git project or send it to anyone; `.gitignore` blocks it and key files too.

### API key mode (optional, billed by usage)

By default every AI uses the plan account you signed in with (Claude Pro/Max, ChatGPT, Google AI), and SoCollab removes keys such as `ANTHROPIC_API_KEY` and `OPENAI_API_KEY` from the AIs so you don't switch to pay-per-use by accident. If you have no plan and only an API key, you can turn on API key mode yourself:

- **In the launcher**: each AI in the "Accounts" section has a "Sign-in method". Pick "Use an API key", paste the key and press "Save". The box hides what you type, and after saving the page only shows the last 4 characters.
- **With commands**:

  ```powershell
  node collab.mjs account key set claude      # paste the key (hidden); it goes into your computer's safe
  node collab.mjs account key                 # see whether each AI uses its plan or a key
  node collab.mjs account key plan claude     # back to the plan account (the key stays saved)
  node collab.mjs account key remove claude   # delete the key
  node collab.mjs --api-key claude --budget-tokens 300000 "goal"   # use the key just this once, up to 300,000 tokens
  ```

Where keys are kept: on Windows, Windows' own encryption (DPAPI, the same protection Credential Manager uses; only your Windows account can open it), on a Mac the Keychain, and on Linux the system keyring if `secret-tool` is installed, otherwise a local encrypted file only your account can read. The key only goes into the environment of the program that runs that AI. It is never written to the project, `.collab`, logs, reports or PDFs, and never put into the AI's work order; if an AI prints the key, the screen and logs show "[API key …last4]" instead.

With an API key: before work starts the terminal says this run is billed by usage; the default usage limit is 1,000,000 tokens (change it in the launcher or with `--budget-tokens`, 0 = no limit), and SoCollab stops when it's reached. The top of the dashboard shows the tokens used; hover for each AI's usage (Claude also includes the cost it reports).

Good to know: the Windows and Mac safes use tools built into the system. They were tested on Linux with fake keys, not yet on a real Windows PC or Mac.

### The rules file

The first run creates default rules in `.collab\RULES.md` (work only inside the workspace, don't touch `.collab`, don't connect to outside services, don't store passwords…). You can edit it in Notepad:

```powershell
notepad .\todo-app\.collab\RULES.md
```

After you edit it, both AIs reread and confirm it before their next turn. If either replies that it can't follow a rule (no `RULES-ACK`), the program stops to be safe.

### Common options

| Option | What it does |
|---|---|
| `-w .\folder` | The workspace folder both AIs share (default `.\workspace`) |
| `-r 5` | Up to 5 rounds of "build → review" (default 3) |
| `--resume` | Read the receipts and continue from where it stopped |
| `--swap` | Swap roles: Codex plans/reviews, Claude builds |
| `--lead claude --coder claude` | Use the same AI in both seats (two octopuses; `codex` gives two clouds) |
| `--claude-workers 2` | Claude splits into 2 sub-agents while building (0–6) |
| `--codex-workers 1` | Codex splits into 1 sub-agent while building (0–6) |
| `--gemini-workers 1` | Gemini splits into 1 sub-agent while building (0–6; 8 in total across all three at most) |
| `--lead gemini` | Gemini plans and reviews (`--coder gemini` makes it build) |
| `--gemini-model flash` | Pick a Gemini model (`node collab.mjs models` shows the list) |
| `--lang en` | Interface, messages and the PDF report in English, and the AIs are asked to reply in English (`zh` switches back; remembered) |
| `--workers 3` | Older form: the AI that writes the code splits into 3 sub-agents |
| `--perm full` | Permissions: `full` (default), `workspace`, `edits` (edit files only, most conservative) |
| `--spec` | Spec mode (the PM asks in detail first; work starts when you press "Build from the spec") |
| `--prd <file>` | Feed a PRD (md, txt, docx, pdf, pptx, html): the PM turns it into a spec and task list, and work starts after you confirm; with no goal given, the PRD's title is used |
| `--auto-close` | Close out automatically at each milestone instead of waiting for you |
| `--learn` | Learning mode: after each turn the PM explains in plain words what changed and why (can also be switched on the dashboard) |
| `--check-url index.html` | After each build, check this URL or file in a real browser |
| `--auto-switch` | When out of quota, switch account or AI without asking |
| `--claude-model opus` | Set the Claude model (`--claude-sub-model` sets the sub-agents') |
| `--codex-model name` | Set the Codex model (`--codex-sub-model` sets the sub-agents') |
| `--claude-account work` | Which Claude account to use this time (default: the one chosen with `account use`) |
| `--codex-account personal` | Which Codex account to use this time |
| `--timeout 30` | Wait at most 30 minutes per turn (default 20) |
| `--port 7788` | The dashboard's port (switches automatically if taken) |
| `--no-open` | Don't open the browser automatically |
| `--no-dashboard` | No dashboard at all, terminal only |
| `--no-versions` | Don't save version points (by default every turn that changes files saves one) |
| `--lan` | Let phones on the same Wi-Fi see the dashboard (read the risks below first) |
| `doctor` | Health check, no run: `node collab.mjs doctor` (add `-w folder` to check that folder too) |
| `history` | List version points and roll back: `node collab.mjs history -w folder`, `node collab.mjs history restore 3 -w folder` |
| `ui` | Open the launcher: `node collab.mjs ui` (`--port 8000` picks the port) |
| `account` | Manage accounts: `node collab.mjs account` (see "Switching accounts" above) |
| `models` | List available models: `node collab.mjs models` |
| `browser install` | Install the browser used for website testing (asks you first): `node collab.mjs browser install` |

### Watching from a phone (optional, has risks)

```powershell
node collab.mjs --lan -w .\todo-app "..."
```

The terminal prints an extra line "手機（同一個 Wi-Fi）：http://192.168.x.x:7788/?t=..." (phone, same Wi-Fi); open that URL on your phone. Windows may show a firewall prompt; allow Node on "Private networks" or the phone can't connect.

**Risks:** normally the dashboard only listens on `127.0.0.1`, so only your own computer can reach it. With `--lan`, any device on the same network can reach it, guarded only by the token in the URL. Anyone with the full URL can see all of both AIs' output, press emergency stop or pause, **leave notes** (which amounts to giving the AIs instructions, still bound by the rules file), and **approve or restore protected files** on your behalf. The launcher (`ui`) always stays local and has no `--lan`. So: use it only at home or on a network you trust, not in a café or on a company guest network, don't send the URL to anyone, and close the program when done (the token changes on every restart).

---

## Safety notes (please read first)

Letting two AIs edit files in the same folder is like handing your keys to two new colleagues. As you asked, this version has **full permissions by default** (it won't keep stopping to ask), which makes the safety net below even more important:

- **Use a dedicated folder only**: the program refuses your home folder (`C:\Users\you`, `/Users/you`) or a drive root as the workspace. Please don't point it at a folder holding important data.
- **Three permission levels** (the launcher dropdown, or `--perm`):
  - `full` (default): Claude uses `--permission-mode bypassPermissions` and Codex uses `--sandbox danger-full-access`; they can edit files and run commands without stopping to ask. Claude Code's official docs advise using this mode in an isolated environment; on Mac/Linux it **cannot run as root or with sudo**.
  - `workspace`: can edit files and run commands, but Codex can only write inside the workspace (`--sandbox workspace-write`) and Claude keeps its own checks (`acceptEdits`).
  - `edits`: can only edit files, not run commands (most conservative).
- **Rule reading and the PM are always read-only**: Claude gets read-only tools (`dontAsk`) and Codex uses `--sandbox read-only`. The PM never edits files.
- **The safety net that stays with every permission level**: touching protected files (`.env`, keys, cloud account settings, `secrets/`) stops and asks you, with one-click restore; mass deletions stop too; emergency stop is always available; files changed on every turn are scanned for strings that look like keys.
- **The rules file is "agreed", not "locked"**: RULES.md relies on the AIs following it; what actually stops them from overstepping are the permissions and safety net above.
- **Want to be able to undo**: files outside the protected list aren't restored automatically. Run `git init` and commit once in the workspace first, so you can roll back with git if an AI breaks something. The dashboard shows exactly which lines each turn changed.
- **Sub-agents** work in copies inside the system temp folder and only put changed files back into the workspace; the copies are deleted when the run completes or is closed out (they're kept after an emergency stop or an error so you can continue).
- Every turn uses your plan's quota; sub-agents run several at once and use it faster. Rule reading happens only once per AI per run (again only if the rules change).

---

## Files

```
socollab\
├─ start-collab.cmd        Double-click on Windows to open the launcher
├─ collab.mjs              Main program: arguments, turn-taking, rule confirmation, receipts, --resume, emergency stop, protected files
├─ templates.json          Launcher templates (edit freely)
├─ lib\agents.mjs          How claude / codex are called, live output, closing whole process trees; also the fake AI used in automated tests
├─ lib\launch.mjs          Finds claude / codex (PATH and common install places); runs Windows npm shims with node directly
├─ lib\hints.mjs           Install and sign-in instructions tailored to Windows / Mac
├─ lib\dashboard.mjs       Local dashboard (Node's built-in http; no outside websites or CDNs)
├─ lib\launcher.mjs        Launcher (node collab.mjs ui)
├─ lib\journal.mjs         Operation receipts, file snapshots, "which files changed" comparison
├─ lib\diff.mjs            Line-by-line diffs
├─ lib\protect.mjs         Protected-file rules
├─ lib\doctor.mjs          Health check (node collab.mjs doctor)
├─ lib\accounts.mjs        Account switching: one folder per account, sign-in left to claude / codex
├─ lib\account-cli.mjs     The node collab.mjs account command
├─ lib\theme.mjs           Holographic glass style, energy beam, phase particles (shared by launcher and dashboard)
├─ lib\pixel.mjs           Pixel-art octopus and cloud (bitmaps and step animations)
├─ lib\docread.mjs         Turns PRD files into text: docx, pptx, pdf, html, txt (no outside packages)
├─ lib\mdview.mjs          Markdown rendering (tables, code, checklists, Mermaid flowcharts); text is escaped first
├─ lib\pm.mjs              PM: spec questions, chat, milestone explanations, task list
├─ lib\pmui.mjs            The dashboard's PM chat, spec, close-out screen and task list
├─ lib\workers.mjs         Sub-agents: splitting work, waves for dependencies, copying folders, merging back by owned files, the split log
├─ lib\modules.mjs         Case ID modules (A screens, B back end …), guessing modules and roles, sub-agent labels
├─ lib\labels.mjs          The dashboard's labels (module colours, role icons, case IDs), filters and module renaming
├─ lib\versions.mjs        Version points: kept in the project's own .collab\history.git; save, diff, roll back (your .git is never touched)
├─ lib\versions-ui.mjs     The dashboard's "🕘 Versions" window
├─ lib\history-cli.mjs     The node collab.mjs history command (list versions, roll back)
├─ lib\secrets.mjs         Built-in secret rules, scanning, masking
├─ lib\models.mjs          Model list, choosing "one tier lower" for sub-agents
├─ models.json             Claude model names and their tier order (edit freely)
├─ lib\quota.mjs           Detecting "out of quota" messages and roughly when it recovers
├─ lib\sitecheck.mjs       Website checks in a browser (Playwright, look only)
├─ lib\browser-cli.mjs     The node collab.mjs browser command
├─ lib\folders.mjs         Folder picking on the launcher
├─ lib\report-pdf.mjs      PDF close-out report content (sections, traceability table, charts, architecture diagram, sign-off)
├─ lib\archdiagram.mjs     Draws the architecture diagram from the spec's technical architecture (Mermaid, also drawn in the PDF)
├─ lib\preview.mjs         Deploy preview: a read-only local preview server on 127.0.0.1; publishes with your Vercel CLI only when you press the button
├─ lib\pdf.mjs             Hand-written PDF generator (embedded fonts, tables, charts, contents, headers/footers), no outside packages
├─ lib\ttf.mjs             Reads TrueType fonts and keeps only the characters used (for the PDF and demo page)
├─ lib\fontserve.mjs       Serves the Huninn font to the launcher and dashboard
├─ lib\brand.mjs           SoCollab logo and tab icon
├─ lib\smooth.mjs          Smooth motion: sliding tab highlight, panels fading in, text cross-fades, round ring easing, expanding sections, language cross-fade
├─ lib\landing.mjs         GitHub Pages intro page (the dashboard demo is embedded at the top)
├─ lib\attach.mjs          Note attachments: saved in .collab\attachments\, names cleaned, size limited
├─ lib\annotate.mjs        Dashboard diff line comments, note attachments and unread markers
├─ lib\custom-agents.mjs   Custom AIs: reads "name=command", saves agents.json, hands the ticket over
├─ lib\agent-cli.mjs       node collab.mjs agent (register, list and remove custom AIs)
├─ lib\custom-ui.mjs       The launcher's "+ Custom AI" panel
├─ lib\filemap.mjs         File map: scans the folder, finds references, draws the map
├─ lib\icons.mjs           Interface icons (Lucide, ISC license, OK for commercial use); pages swap the emoji on buttons for these icons
├─ third_party\lucide\LICENSE  Full license text for the Lucide icons
├─ fonts\Huninn-Regular.ttf  jf open Huninn (SIL OFL 1.1); fonts\OFL.txt is its license
├─ fonts\SpaceGrotesk-*.ttf, JetBrainsMono-*.ttf  fonts for English text and numbers (SIL OFL 1.1); licenses in fonts\OFL-*.txt
├─ assets\                 SoCollab logo (brand assets, not covered by the MIT license)
├─ dashboard-preview.html  Dashboard demo (replays a demo run as soon as it opens)
├─ docs\index.html         GitHub Pages intro page (en.html is the English one)
├─ docs\demo.html          The same demo, for GitHub Pages (demo-en.html in English; docs\report.pdf is a sample PDF report)
├─ scripts\build-pages.mjs Regenerates docs\ (runs a demo run and takes its report and PDF)
├─ scripts\test-stop.mjs   Tests that "stop" really closes the whole process tree
├─ scripts\contrib-octopus.mjs  Draws the octopus animation at the top of the README (.github\workflows\octopus.yml runs it daily)
├─ CHANGELOG.md            What changed in each version (Chinese)
├─ CHANGELOG.en.md         What changed in each version (English, updated together with the Chinese one)
├─ CONTRIBUTING.md         How to contribute (Chinese; CONTRIBUTING.en.md is English)
├─ CODE_OF_CONDUCT.md      Code of conduct
├─ LICENSE                 MIT license
├─ package.json
├─ README.md               Traditional Chinese README
└─ README.en.md            This English README
```

The workspace gets an extra `.collab\` folder:

```
.collab\
├─ RULES.md         Rules (edit freely)
├─ PROJECT.md       Project instructions (from the launcher)
├─ IMPORTED.md      Imported specs or flowcharts
├─ HANDOFF.md       Handover doc the PM writes at close-out
├─ pm.log           The PM's raw output
├─ LOG.md           Handover log (for people)
├─ journal.jsonl    Operation receipts (for --resume, one entry per line)
├─ turns\           Every turn's full reply and the brief handed to the AI (…-prompt.md)
├─ reports\         Reports saved at the end of each run: the PDF close-out report and a single HTML file (opens offline, can replay)
├─ snapshots\       File lists before each turn (to work out what changed)
├─ blobs\           Contents of small text files (one copy per distinct content, for diffs and restores)
├─ diffs\           Each turn's line-by-line diff
├─ PROTECT.txt      Protected-file list (edit freely)
├─ APPROVE, REVERT  (you create) approve and continue, restore and continue
├─ NOTE.txt         (you create) a note; picked up and deleted by the program
├─ PAUSE            (you create) pause; delete to continue
├─ STOP             (you create) emergency stop
├─ CLOSE            (you create) close out (same as pressing "✔ Close out")
├─ claude.log       Claude's raw output
└─ codex.log        Codex's raw output
```

The actual commands run (the brief is sent via stdin rather than on the command line, so Chinese text and quotes don't break on Windows):

```text
claude -p --output-format stream-json --verbose --tools Read,... --permission-mode dontAsk|acceptEdits|bypassPermissions [--model name] --no-session-persistence --strict-mcp-config
codex exec --json --skip-git-repo-check --ephemeral --sandbox read-only|workspace-write|danger-full-access [-m name] -
```

Advanced: the environment variables `COLLAB_CLAUDE_BIN` and `COLLAB_CODEX_BIN` (or `CLAUDE_BIN`, `CODEX_BIN`) set the full paths of the two tools.

---

## FAQ

- **Not sure what isn't set up**: run `node collab.mjs doctor` first and follow the notes under each ✖.
- **The launcher has no templates, models can only be typed in, and accounts keep saying "Loading…"**: from v0.18.0 to v0.23.0 the launcher hit a script error as soon as it opened, so nothing after it loaded. Update to v0.23.1 or later (`git pull`, then `node collab.mjs ui`); your settings are all still there.
- **A note wasn't received**: notes are only delivered "when the next turn starts". If the run has already ended, the note is refused (the dashboard shows why).
- **It says "Paused" right from the start**: a `.collab\PAUSE` file is left over from last time; delete it and it starts.
- **"Looks like Claude Code isn't signed in"**: run `claude`, sign in following the screen, `/exit`, then continue with `--resume`.
- **"Looks like Codex isn't signed in"**: run `codex login`, then continue with `--resume`.
- **Using another account, but it says not signed in**: each account needs its own sign-in once: `node collab.mjs account login claude account-name`.
- **"claude / codex command not found"**: go back to step 2 and install, then close PowerShell (Terminal on a Mac) completely and reopen it. If it's definitely installed but still not found, set the full path with `COLLAB_CLAUDE_BIN` (see "Installing on a Mac").
- **"Sign in" fails on a Mac**: read the error in the launcher's "Accounts" area, or run the `node … account login …` line shown on the page yourself in Terminal to see the full message.
- **"Close out" freezes with no message**: before v0.25.1, when many files appeared in the folder at once (a virtual environment, for example), building the report froze the whole program. `git pull` to v0.25.1 or later fixes it; the close-out panel shows each step and the terminal prints `[Close 1/4]`…. If it still sits on one step for over 45 seconds, send a screenshot of the panel and the last lines of the terminal.
- **Downloading the PDF report fails**: once the program has ended the dashboard can't generate PDFs any more; get it from the workspace's `.collab\reports\` (saved automatically when the run ends). The PDF needs a Chinese font: if `fonts\Huninn-Regular.ttf` is missing from the tool folder, a Chinese font on your computer is used instead; if none is found, set the environment variable `COLLAB_PDF_FONT` to a `.ttf` or `.ttc` font file.
- **The dashboard won't open**: make sure the URL includes the `?t=...` token; the dashboard also closes when the program ends.
- **Codex complains about the sandbox**: Codex's Windows sandbox needs a fairly recent Windows 11. You can add `--swap` so Codex only does read-only planning/review, or run it inside WSL.
- **Stuck at "Waiting for your approval"**: a protected file was touched; press "Continue" or "Restore" on the dashboard. To stop being asked about some kind of file, delete that line from `.collab\PROTECT.txt`.
- **`.collab` keeps growing**: `blobs\` keeps old versions of small files for diffs and restores. Once the runs are done and you don't need to look back, you can delete `blobs\` and `diffs\` entirely.
- **The launcher says "a run is already in progress"**: only one run at a time; press "Open dashboard" on the page to follow it, or wait for it to finish.
- **Still not approved after 3 rounds**: read the last review comments at the end of `.collab\LOG.md`, then give it more rounds with `--resume -r 5`.

## Another approach

If you'd rather have the two communicate asynchronously through a "message board" (for example crosswalk, which you may already use), both Claude Code and Codex can add it as an MCP tool. This project takes a more direct path: a small program acts as the "host" and calls the two on stage in turn. The dashboard, emergency stop, receipts, rules-first, the operations log (one line per action), per-turn briefs, portable reports, asking a human before sensitive operations, and desktop notifications were inspired by Union MCP's ideas; the code was written from scratch.

---

## References

This version's permissions, models, sub-agents and secret rules follow these official docs and common practices (checked December 2026):

- Claude Code permission modes (`--permission-mode`, the bypassPermissions caution): https://code.claude.com/docs/en/permission-modes
- Claude Code CLI options (`--model`, `-p`, `--output-format`): https://code.claude.com/docs/en/cli-reference
- Claude Code sub-agents (separate contexts, can use a cheaper model, can run in parallel): https://code.claude.com/docs/en/sub-agents
- Codex sandbox and approval settings (read-only, workspace-write, danger-full-access): https://developers.openai.com/codex/agent-approvals-security
- Preventing secret leaks with gitleaks (when to scan, don't bypass with --no-verify, revoke a leaked key first): https://flaviocopes.com/gitleaks/
- Particle mood reference: https://www.3dskill.dev/#collection (feel only; none of its code or assets are used)
- Motion references: 60fps.design, Ripplix, Design Spells, Motion Reference (takayustudio), Zajno Motion (see the v0.7 table above; ideas only)

---

## Contributing

Everyone is welcome to help build SoCollab! Bug reports, ideas, doc fixes and code are all welcome.

- **Report a problem or suggest an idea**: open one in GitHub [Issues](https://github.com/EricChung24/socollab/issues) and pick the "bug report" or "feature request" template.
- **Want to change code**: read [CONTRIBUTING.en.md](CONTRIBUTING.en.md) first (how to run it on your computer, how to test, the branch and PR flow, how to write requirement case IDs).
- **Let's all follow**: the [Code of Conduct](CODE_OF_CONDUCT.md).
- You can develop without an API key: the automated tests use the built-in fake AI and use no quota.
- Issues and PRs in English or Chinese are both fine.

## License

- Code: [MIT License](LICENSE), Copyright (c) 2026 EricChung24. Use, modify and sell it freely, as long as you keep the copyright and license notice.
- **The SoCollab name and logo** (the image files in `assets/`) are the project owner's brand and **are not covered by the MIT license**. If you publish your own version of a fork, please use your own name and logo.
- The font used in the interface and PDF, **jf open Huninn (粉圓)**: Copyright 2025 The Huninn Project Authors (https://github.com/justfont/Huninn), licensed under the [SIL Open Font License 1.1](fonts/OFL.txt) and bundled in `fonts/`. The demo page's `docs/font/huninn.ttf` is a subset keeping only the characters used, under the same license.
- English text font **Space Grotesk** (Copyright 2020 The Space Grotesk Project Authors, https://github.com/floriankarsten/space-grotesk) and number and code font **JetBrains Mono** (Copyright 2020 The JetBrains Mono Project Authors, https://github.com/JetBrains/JetBrainsMono): both under the SIL Open Font License 1.1, with licenses in [fonts/OFL-SpaceGrotesk.txt](fonts/OFL-SpaceGrotesk.txt) and [fonts/OFL-JetBrainsMono.txt](fonts/OFL-JetBrainsMono.txt). The sg-*.ttf and jbm-*.ttf files in `docs/font/` are the same fonts.
- The little octopus and little cloud are original characters drawn for this project, not official Anthropic or OpenAI logos.
- The small icons on buttons, statuses and features come from **[Lucide](https://lucide.dev)** (lucide-static 1.93.0): Copyright (c) 2026 Lucide Icons and Contributors, under the ISC license, free for commercial use; a few of them come from Feather (Copyright (c) 2013-present Cole Bemis, MIT license). The full license is in [third_party/lucide/LICENSE](third_party/lucide/LICENSE), and a copy ships in the pages' CSS. These are only general interface icons: the SoCollab name, logo and pixel characters are unchanged and are not Lucide's.
