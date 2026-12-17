<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/socollab-logo-light.png">
    <img src="assets/socollab-logo.png" alt="SoCollab" width="420">
  </picture>
</p>

<p align="center"><a href="README.md">繁體中文</a> | <b>English</b></p>

<p align="center"><b>SoCollab: let Claude Code, Codex and Gemini finish the job together</b><br>
A terminal-AI collaboration tool: one plans and reviews, the other writes the code, and they keep going until the work passes review. The interface comes in Traditional Chinese and English.<br>
<a href="#how-to-use-it-quick-start">How to use</a> ・ <a href="https://ericchung24.github.io/socollab/">Live demo</a> ・ <a href="#contributing">Contributing</a> ・ <a href="LICENSE">MIT License</a></p>

# SoCollab

One command gets terminal AIs (**Claude Code**, **OpenAI Codex** and **Google Gemini CLI**) working toward the same goal, and a **browser dashboard** shows you what each of them is doing in real time.

**See it first:** [Live demo](https://ericchung24.github.io/socollab/) (a replay of a real recorded demo run; nothing to install, works on a phone too; you can download a sample PDF close-out report from the top right).

> The app's interface, messages and PDF report can be switched to English with the 中／EN button at the top right (or `--lang en`); your choice is remembered. Some screenshots and quoted button names below are from the Chinese interface.

## How to use it (quick start)

Pick your computer and follow the steps. Neither needs **`npm install`**: this project has no dependencies.

- [Mac: first-time install](#mac-quick-start)
- [Windows: first-time install](#windows-quick-start)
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

Each item gets ✔, ⚠ or ✖, and a ✖ shows "→ how to fix" under it. When everything is ✔, go on. The check doesn't call any AI, so it uses no quota.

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

To update to the latest version, run `git pull` inside the `socollab` folder. If you get stuck, see [Installing on a Mac](#installing-on-a-mac) and [FAQ](#faq) below.

<a id="windows-quick-start"></a>
### Windows: first-time install (6 steps)

> Open Start → search for **PowerShell** → open it. Each step is explained in more detail in [First-time install (Windows PowerShell)](#windows-detailed-install) below.

1. **Install Node.js 20 or later**: `winget install OpenJS.NodeJS.LTS` (or download it from https://nodejs.org), then close PowerShell and open it again.
2. **Install the AI tools**:
   ```powershell
   npm i -g @anthropic-ai/claude-code
   npm i -g @openai/codex
   npm i -g @google/gemini-cli   # only if you want Gemini
   ```
   If you see "running scripts is disabled on this system", use `npm.cmd` instead of `npm`.
3. **Sign in**: type `claude` (then `/exit` once signed in), then `codex login`.
4. **Download SoCollab**: on the [GitHub page](https://github.com/EricChung24/socollab) press **Code → Download ZIP** and unzip it, or run `git clone https://github.com/EricChung24/socollab.git`, then `cd` into the folder.
5. **Health check**: `node collab.mjs doctor`; you want everything ✔.
6. **Start**: double-click **`start-collab.cmd`** in the folder, or type `node collab.mjs ui`.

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

## What's new in this version (v0.13)

- **A calmer dashboard**: the main view keeps only who is working, how far along it is, whether you need to do anything, and the main buttons. PM chat, gauges, turns, log and report sit in tabs below, and a tab shows a small dot when something new arrives.
- **"Tell the PM"**: a button beside the status line jumps straight to the PM chat so you can change direction.
- **Rarely used switches moved into "⋯ More"**: motion, sound, volume and the HTML replay live there, so the top bar keeps only the main buttons.
- **Better type**: Space Grotesk for English text, JetBrains Mono for numbers and code (fixed-width digits, so changing numbers don't wobble), Huninn kept for Chinese. All three are OFL fonts with their licenses bundled, and the PDF report uses the same set.
- **A full visual pass**: a tighter palette, one set of radii and shadows, more space between sections, and a deeper, quieter starfield.
- **Automatic alignment check**: add `#align` (or `#overlap-align=8`) to the URL to find blocks that are off by a few pixels.
- Fix: the replay clock no longer shows a negative time at the start.
- v0.12.1 fix: the pixel characters had a few semi-transparent square "glow" blocks behind them. On the dark background they looked like a dark box around the character, with an extra dark block between the legs (most visible on the octopus in the top left of the launcher, where it looked like a broken image). They are gone; the characters now have a soft glow instead.
- v0.13.0: setting sub-agents now always splits the work. Every build turn is split into exactly that many parts that run at the same time (with 1 sub-agent, the main agent does a part too, so there are always 2 parts). If the AI doesn't write a split, SoCollab splits by the task list and fills any spare parts with a self-check, a test list, usage notes and edge cases. Each turn card now has a split table: who does each part, what it covers, which files it changed, how far along it is and how long it took, plus how many files were merged back and whether anything clashed.
- v0.12.2: the AI's reply in each turn card is now shown as formatted Markdown (bold, headings, tables and code are easy to read). "Source" in the top right switches back to the raw text. Links the AI writes to files on your computer (like `C:/…/style.css:15`) show as a small "style.css:15" tag, with the full path on hover.

## v0.11.1 fixes

| Change | In plain words |
|---|---|
| **Sub-agents split off on screen** | When a main agent hands out work, its body pops off a smaller copy of itself, like a cell dividing, and the copy flies down to its slot. The layout slides open quickly to make room (no jump), with sound. When the sub-agent is done, the copy flies back into the main agent and the layout folds back. Where you are looking stays put during the animation; scroll or press a key and the page is yours again. |
| **Close-out is a stamp now** | No more confetti. A stamp presses down and leaves a red "CLOSED / CASE CLOSED" mark with the date; the ink spreads a little, the screen gives a small shake and you hear a short thud. The mark stays in the top right, and the PDF report's cover carries the same stamp. All drawn by code, no images. |
| **The bottom bar is no longer cut off** | In short windows (about 600–760 px tall) the stop bar gets thinner with smaller buttons so all of it fits. After a task ends, the grey "Ended" button that looked selected is gone; one line says "Task ended. Every AI is closed; no need to stop anything." |

## What was added in v0.11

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

## v0.10 features

| Feature | In plain words |
|---|---|
| **Cute sounds and a transmission sound** | When work or a message passes between the AIs (a hand-off, the PM passing on a request, your note, sub-agents being sent out), you hear a short beep-boop **transmission sound**. Sub-agents splitting off go "pop pop", coming back goes "gulp", a ticked task goes "ding", a PM reply goes "bip-boop", approval gets a little fanfare, and pause, stop and out-of-quota each have their own sound. All sounds are made live in the browser (Web Audio): no sound files, and all original. The **🔊 Sound** switch and volume slider at the top right are saved like the language. Browsers only allow sound after you click the page once; the demo's own replay stays silent until you press play or "Restart"; and in a background tab only the important sounds play (approved, waiting for you, stopped, error). |
| **Neat type** | Every screen uses one set of font sizes and line heights, with the same heading weights. Counters, times and percentages use **same-width digits**, so they don't wobble as they change. The dashboard header is tidied into two rows: actions on the left; language, motion and sound on the right. Checked in English and Chinese, on desktop and phone: no squeezed text, no half-cut words, no odd line breaks. |
| **Nothing covered** | Pop-up notices now sit **inside the bottom stop bar** instead of over the content, and the page leaves room for that bar, so the very bottom is always visible. In English the round gauges use smaller text that stays inside the ring; the close-out stamp is see-through and shorter. Launcher dropdowns never cut their text off. |
| **Overlap check (for developers)** | Add `#overlap` to the address (e.g. `…/en.html#overlap`, or `#overlap=33` to wait for the replay to finish). The page scrolls itself top to bottom and lists any text, button or field covered by something else, plus cut-off text (dropdowns included), in a box at the bottom left. It never runs otherwise and sends nothing anywhere. |

## Added in v0.9

| Feature | In plain words |
|---|---|
| **English mode is all English** | In English, the screens, terminal messages, errors, the health check, the PDF report, the PM chat, the built-in rules (`RULES.md`), the protection list (`PROTECT.txt`), hand-off files and the instructions given to the AIs are **written in English to begin with**, not half-translated. Templates have English versions too. Only what you type yourself (goal, PRD, project instructions) stays in your language. An automated check (`npm run test:english`) does a whole run in English and scans the terminal, files, PDF and screens; a single Chinese character fails it. |
| **Rules switch language** | When you switch to English, `RULES.md` and `PROTECT.txt` are replaced with the English versions if they are still the built-in Chinese ones. **Files you edited are never overwritten**; the terminal tells you it kept your version, and you can delete the file and start again to get the built-in English one. |
| **Animated dashboard gauges** | A new row of live gauges: an overall progress ring (the inner ring is rounds), a mini ring for each requirement (A01…), usage and live-activity bars for each AI (sub-agents as small squares), counters for turns, rounds, working time, files changed, lines changed and checks passed (they count up), a live activity sparkline, and a phase timeline (rules → plan → build → review → done) with a moving marker. Animation uses only transform and opacity, and stops when you turn Motion off or your system asks for reduced motion. |
| **Layout pass** | The header, character cards, PM chat, task list, notifications and the bottom button bar were rearranged: consistent spacing and nothing overlapping. On phones the cards are smaller, the toolbar scrolls sideways, and notifications don't cover content. |
| **The screen stays still** | When a new turn, banner or list item appears, the part you are reading stays where it is. AI output and the PM chat only follow new lines while you are at the bottom; if you scroll up to read, they stay put and a "↓ New messages" button appears. Gauges have fixed sizes, so updates don't push the content below. |
| **Demo in both languages** | [Chinese demo](https://ericchung24.github.io/socollab/), [English demo](https://ericchung24.github.io/socollab/en.html) (recorded from a whole run in English); 🌐 jumps to the other one. There is also a [launcher preview](https://ericchung24.github.io/socollab/launcher.html) to see the launcher before installing (Start doesn't really run anything there). |

## v0.8.1 fixes

| What changed | In plain words |
|---|---|
| **Replay follows the clock** | Before, a replay started with the task list already fully checked, and the PM's close-out note and the "out of quota" banner already showing. Now they appear when they actually happened: the list shows up when the planning turn hands it over, and items get checked when the review checks them. |
| **English interface filled in** | Chinese left in English mode is now translated: the round counter in the middle, the analysis sentences, chart labels, the hint text inside input boxes, and the note status. |
| **A failing button no longer closes everything** | Before, if a button's handler failed on the dashboard or launcher, the whole program closed (and the working AIs stopped with it). Now it just returns an error message and the run carries on. The dashboard also only accepts 127.0.0.1 or localhost in the address (unless you use `--lan`). |
| **Launcher port** | `node collab.mjs ui --port 8000` (it still picks another port if that one is taken). |

## What's new in this version (v0.8)

| Feature | In plain words |
|---|---|
| **Gemini joins** | Besides Claude Code and Codex, you can now use Google's **Gemini CLI**. All three AIs can plan/review or build, and all can split into sub-agents. When one runs out of quota, whichever of the other two still has quota takes over (the PM too). Gemini's character is an original **purple little star** drawn for this project (not Google's logo). Install checks, sign-in, multiple accounts, model choice, stop and cool-down work the same as for the other two. Options: `--lead gemini`, `--coder gemini`, `--gemini-workers 2`, `--gemini-model`, `--gemini-account`. |
| **English interface** | The launcher and dashboard have a **🌐 English / 🌐 繁中** switch at the top right. Your choice is saved (in `~/.claude-codex-collab/settings.json`) and used next time. In English, terminal messages, the health check and the PDF close-out report are in English too, and the AIs and the PM are asked to reply in English. Option: `--lang en` or `--lang zh`. (From v0.9 English mode is entirely English; see above.) |
| **More models** | The model lists now include more mainstream models (14 Claude, 7 Codex, 14 Gemini), and you can also type a full model name. Sub-agents still use one tier lower than their main agent automatically. Run `node collab.mjs models` to see the list. |
| **Old branding removed** | The leftover "Claude × Codex" label at the top left, in the PDF and in the docs is gone; it's all SoCollab now. |

> **Note on Gemini:** Gemini CLI needs a paid Google AI plan (for example Google AI Pro / Ultra, or your company's Gemini Code Assist). From June 18, 2026, Google moved free-tier and Google One users to Antigravity CLI, so those accounts may not work in Gemini CLI. `node collab.mjs doctor` reminds you.

## v0.7 additions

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

## What v0.6 added

| Feature | In plain words |
|---|---|
| **Feed it a PRD** | The launcher has a "📄 PRD" box: paste the content, pick a file or drag one in (Markdown, text, Word `.docx`, PDF, PowerPoint `.pptx`, web pages). Files are turned into text on your computer only and are not uploaded anywhere. With a PRD, spec mode turns on automatically: the PM reads it all, writes a spec and a task list, and only asks about what the PRD leaves unclear or contradicts. Work starts only after you confirm and press "▶ Build from the spec". The PRD is saved as `.collab/PRD.md`, and every later turn can see it (where it differs from the spec, the spec wins). Command line: `node collab.mjs --prd requirements.docx`; with no goal given, the PRD's title is used. |
| **Formatted Markdown** | "📄 Documents" at the dashboard's top right shows the PRD, spec, project instructions, imported material, collaboration rules, handover doc and handover log in formatted form (headings, lists, checklists, tables, code, quotes, Mermaid flowcharts), with one click to switch to the raw text or copy it. The PM's answers, the spec preview and milestone summaries use the same renderer. Code in documents never runs, and links only accept http, https and mailto. |
| **Pixel-art characters** | The orange octopus and the little cloud were redrawn as original pixel art (not official logos): square cells, a handful of colors; legs paddle, the cloud breathes, both blink, and they sleep with eyes closed while cooling down. Splitting, transforming, flying back and particles all became step-by-step pixel animations too. |
| **Stop and cool-down really stop** | When you press stop or cool-down, the programs the AI started on its own (for example codex.exe or the command it was running) are closed too, so the screen doesn't hang at "in progress". |

## What v0.5 added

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
| **Look** | A holographic-glass dashboard whose particle effects change with the phase (see "Look and motion" below). |

There are also three safety designs:

- **Dashboard**: one page in your browser shows everything. The left and right cards are Claude and Codex; the one that's working lights up, the arrow in the middle points to whose turn it is and shows the round. Below is a timeline of every turn; open one to see that turn's full output and which files it changed (green = added, yellow = modified, red = deleted).
- **Emergency stop**: the big red button at the bottom of the dashboard. Press it and both AIs are shut down immediately.
- **Interjecting and pausing**: want to add something halfway ("make the title blue")? Type it in the dashboard and the next turn will get it. Want to look before continuing? Press "Pause" and it stops after the current turn finishes.
- **Operation receipts**: every turn's start and finish is recorded in `.collab\journal.jsonl` (start time, end time, exit code, changed files). Crashes, closed windows and stops don't lose it. Next time, `--resume` first tells you where it stopped, then continues after the last completed turn without redoing finished work.

It uses your own plans' quota: Claude uses the Claude account you signed in with (Pro/Max) and Codex uses the ChatGPT account you signed in with. **No API key is needed.** The program removes `ANTHROPIC_API_KEY`, `OPENAI_API_KEY` and `CODEX_API_KEY` from the child processes so you don't accidentally switch to pay-per-use billing. Please use it only for your own work.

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

It checks item by item: Node version, whether `claude` and `codex` are installed and signed in, whether they use a plan sign-in (not an API key), whether the dashboard port is free, and whether the workspace folder is writable (it warns about OneDrive folders, overly long paths and nearly full disks). Each item gets ✔, ⚠ or ✖, and problems have a "→ how to fix" line under them. When everything is ✔ you're ready. The health check never calls an AI and uses no quota.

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
4. Press **Health check** first, and when everything is ✔ press **Start**. The page jumps to this run's dashboard.

If the folder has an unfinished run from last time, the launcher shows an extra "Continue last run" button. Goals you use often can be saved with "Save as template"; they go into `templates.json`, which you can also edit in Notepad.

Like the dashboard, the launcher only listens on `127.0.0.1`, its URL carries an access token, and only one run can go at a time. Keep that black window open; press Ctrl+C to close it (a run in progress is emergency-stopped too).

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
- The health check (`doctor`) checks whether the currently selected account is signed in. The dashboard's two cards also show which account this run uses.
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

The launcher and dashboard use a dark **holographic glass** style: frosted-glass cards, thin glowing edges, corner brackets, faint scanlines and a grid, with the round count as a ring gauge. Each side has an original animated **pixel-art** character (not official logos; drawn in `lib/pixel.mjs`, 24×24 cells each):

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
| `--lan` | Let phones on the same Wi-Fi see the dashboard (read the risks below first) |
| `doctor` | Health check, no run: `node collab.mjs doctor` (add `-w folder` to check that folder too) |
| `ui` | Open the launcher: `node collab.mjs ui` |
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
├─ lib\workers.mjs         Sub-agents: splitting work, copying folders, merging back
├─ lib\secrets.mjs         Built-in secret rules, scanning, masking
├─ lib\models.mjs          Model list, choosing "one tier lower" for sub-agents
├─ models.json             Claude model names and their tier order (edit freely)
├─ lib\quota.mjs           Detecting "out of quota" messages and roughly when it recovers
├─ lib\sitecheck.mjs       Website checks in a browser (Playwright, look only)
├─ lib\browser-cli.mjs     The node collab.mjs browser command
├─ lib\folders.mjs         Folder picking on the launcher
├─ lib\report-pdf.mjs      PDF close-out report content (sections, traceability table, charts, sign-off)
├─ lib\pdf.mjs             Hand-written PDF generator (embedded fonts, tables, charts, contents, headers/footers), no outside packages
├─ lib\ttf.mjs             Reads TrueType fonts and keeps only the characters used (for the PDF and demo page)
├─ lib\fontserve.mjs       Serves the Huninn font to the launcher and dashboard
├─ lib\brand.mjs           SoCollab logo and tab icon
├─ fonts\Huninn-Regular.ttf  jf open Huninn (SIL OFL 1.1); fonts\OFL.txt is its license
├─ fonts\SpaceGrotesk-*.ttf, JetBrainsMono-*.ttf  fonts for English text and numbers (SIL OFL 1.1); licenses in fonts\OFL-*.txt
├─ assets\                 SoCollab logo (brand assets, not covered by the MIT license)
├─ dashboard-preview.html  Dashboard demo (replays a demo run as soon as it opens)
├─ docs\index.html         The same demo, for GitHub Pages (docs\report.pdf is a sample PDF report)
├─ scripts\build-pages.mjs Regenerates docs\ (runs a demo run and takes its report and PDF)
├─ scripts\test-stop.mjs   Tests that "stop" really closes the whole process tree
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
- **A note wasn't received**: notes are only delivered "when the next turn starts". If the run has already ended, the note is refused (the dashboard shows why).
- **It says "Paused" right from the start**: a `.collab\PAUSE` file is left over from last time; delete it and it starts.
- **"Looks like Claude Code isn't signed in"**: run `claude`, sign in following the screen, `/exit`, then continue with `--resume`.
- **"Looks like Codex isn't signed in"**: run `codex login`, then continue with `--resume`.
- **Using another account, but it says not signed in**: each account needs its own sign-in once: `node collab.mjs account login claude account-name`.
- **"claude / codex command not found"**: go back to step 2 and install, then close PowerShell (Terminal on a Mac) completely and reopen it. If it's definitely installed but still not found, set the full path with `COLLAB_CLAUDE_BIN` (see "Installing on a Mac").
- **"Sign in" fails on a Mac**: read the error in the launcher's "Accounts" area, or run the `node … account login …` line shown on the page yourself in Terminal to see the full message.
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
