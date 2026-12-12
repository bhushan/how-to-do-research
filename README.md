# How to Do Research: Research Quest

**Live slides: https://bhushan.github.io/how-to-do-research/**

A one hour talk for college students on how to do research: the seven steps of a research project, every major kind of research, and a plan to start in four weeks. The slides use plain words and everyday examples, so a 7 year old could follow them. The theme is a video game: a HUD with level and XP, a level up screen for each of the 7 steps, a bonus world for the kinds of research, and a boss level quiz.

## What's inside

| Part | Slides |
| --- | --- |
| Tutorial | What research is, Googling vs research, the map, our side quest |
| Levels 1 to 7 | Wonder, Ask, Read, Guess, Test, Understand, Share |
| Bonus world | Kinds of research: basic, applied, action, quantitative, qualitative, mixed, exploratory, descriptive, correlational, explanatory, experimental, quasi-experimental, observational, survey, case study, ethnography, historical, cross-sectional, longitudinal, lab, field, simulation, primary, secondary, systematic review, meta-analysis, theoretical, empirical, design and development |
| Choose your character | One research question for each engineering branch |
| Boss level | A quiz: name that research type |
| Final level | Beginner traps, your loadout of tools, a 30 day quest, recap, Q and A |

58 slides, 60 minutes planned. Every slide has speaker notes with timings.

## Present it

Open the live page, press `F` for full screen, and use these keys:

| Key | Action |
| --- | --- |
| Right, Space, Enter, PageDown | Next slide (or next quiz answer) |
| Left, PageUp | Back |
| N | Speaker notes, with planned timings |
| T | Start or pause the talk clock |
| Home, End | First or last slide |

A clicker works too. The page works with no internet: fonts, pictures and the QR code are all inside one HTML file.

## Edit and build

```sh
python3 build.py                              # writes dist/index.html
python3 -m unittest discover -s tests -v      # checks timing, dashes, QR code, offline
open dist/index.html
```

- `src/slides.html`: every slide and its speaker notes (`data-time` is the planned seconds).
- `src/style.css`, `src/app.js`, `src/head.html`: look and navigation.
- `assets/`: fonts, the QR code (`qr.svg`, `qr.png`) and the wordmark.

To change the QR link, regenerate both files with `qrencode` and update the URL in the test and the last slide.

## Deploy

The GitHub Actions workflow is manual. Run it from the Actions tab, or:

```sh
gh workflow run deploy.yml --ref main
```

It builds the page, runs the tests and publishes `dist/` to GitHub Pages.

Copyright (c) 2026 Alfred Scholar. All rights reserved.
