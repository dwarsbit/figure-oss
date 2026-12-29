<p align="center">
  <img src="assets/app-icon.svg" alt="Figure app icon" height="80">
</p>

<h1 align="center">Figure</h1>

<p align="center">
  <strong>Draw it once, change it anytime</strong><br>
  Diagrams for your paper, slides and notes, in one file that stays a drawing.
</p>

<p align="center">
  <a href="https://github.com/dwarsbit/figure-oss/actions/workflows/ci.yml"><img src="https://github.com/dwarsbit/figure-oss/actions/workflows/ci.yml/badge.svg" alt="CI"></a>
  <a href="LICENSE"><img src="https://img.shields.io/github/license/dwarsbit/figure-oss?color=B64466" alt="License"></a>
  <a href="https://figure.scholarkit.app"><img src="https://img.shields.io/badge/platform-browser-B64466" alt="Platform: the browser"></a>
</p>

<p align="center">
  <a href="https://scholarkit.app/figure">Website</a> ·
  <a href="https://scholarkit.app/docs/figure/getting-started/">Getting started</a> ·
  <a href="CHANGELOG.md">Changelog</a> ·
  <a href="https://github.com/dwarsbit/polemic-oss">Polemic</a> ·
  <a href="https://github.com/dwarsbit/cursive-oss">Cursive</a>
</p>

<p align="center">
  <img src="assets/readme/editor.png" alt="A study design in Figure: students sign up, are assigned to read on paper or on screen, and take a test" width="800">
</p>

Figure is an app for the diagrams of students and academics: a study design,
a model, a flow chart. Draw with shapes, arrows and text, and take the
picture to your paper, slides or notes.

It runs in the browser, at
[figure.scholarkit.app](https://figure.scholarkit.app), and is one of
[the Scholarkit apps](#the-scholarkit-apps).

## Features

- **Draw**: more than 30 shapes, arrows and text. Click a dot beside a shape to
  add the next one with its arrow. Arrows find their way around shapes, and
  everything lines up as you move it.
- **Tables and lanes**: click a cell and type. Rows and columns move, grow and
  shrink, and the steps in a lane come along with it.
- **UML and databases**: classes, lifelines, database tables with keys, and the
  lines that relate them.
- **Tidy up**: one click lays out what your arrows connect, top to bottom or left
  to right, with arrows around the shapes in their way.
- **Templates**: a participant flow (CONSORT 2025), the literature selection of a
  review (PRISMA 2020), mediation, moderation, a path model, a causal diagram, a
  concept map, a logic model, a procedure in lanes, a class diagram, a sequence
  diagram and a database model.
- **Pictures in a diagram**: photos, graphs and scans, with a crop, labels in three
  ways, letters and captions.
- **Formulas**: LaTeX in the text of a shape or an arrow, set by MathJax. Small
  letters and Greek ones without it.
- **Draw from text**: paste a method and the assistant makes a first diagram of
  it, marks the numbers that aren't in the text, and changes the drawing when
  you ask. It needs a Scholarkit account on Plus or Pro.
- **One file**: a diagram is saved as `name.figure.svg`, a picture in every
  program that opens again in Figure to change it.
- **Open .drawio files**: with their shapes, arrows, text, pictures and
  colors, and a list of what looks different. Your file stays as it is.
- **Save to your computer**: in Chrome and Edge, **Save** writes to the same
  file each time. Other browsers download it.
- **Save to a project**: with a Scholarkit account, a diagram goes to a page in
  Cursive, to the figures of a paper in Polemic, or to a binder. Open it from
  there and change it.
- **Tabs**: several diagrams at once, kept in your browser until you close
  them.
- **Pictures**: download a diagram as PNG, SVG or PDF. The PDF stays sharp at
  every size.
- **Light and dark**: a drawing has its own colors for dark mode.

## The Scholarkit apps

Figure is one of eleven open-source apps for students and academics.

| App                                         | What it's for                                                   | Source code                                              |
| ------------------------------------------- | --------------------------------------------------------------- | -------------------------------------------------------- |
| [Binder](https://scholarkit.app/binder)     | Collect, read and understand your sources                       | [binder-oss](https://github.com/dwarsbit/binder-oss)     |
| [Polemic](https://scholarkit.app/polemic)   | Write, compile and revise your paper in LaTeX                   | [polemic-oss](https://github.com/dwarsbit/polemic-oss)   |
| [Cursive](https://scholarkit.app/cursive)   | Turn your notes into talks, tutorials and sites                 | [cursive-oss](https://github.com/dwarsbit/cursive-oss)   |
| [Waypoint](https://scholarkit.app/waypoint) | Plan your courses, keep up and know what to review              | [waypoint-oss](https://github.com/dwarsbit/waypoint-oss) |
| [Primer](https://scholarkit.app/primer)     | Practice for your exams and keep what you learn on cards        | [primer-oss](https://github.com/dwarsbit/primer-oss)     |
| [Rapport](https://scholarkit.app/rapport)   | Turn an interview recording into a checked transcript           | [rapport-oss](https://github.com/dwarsbit/rapport-oss)   |
| [Automata](https://scholarkit.app/automata) | Build and test automata, parse with grammars and draw L-systems | [automata-oss](https://github.com/dwarsbit/automata-oss) |
| [Figure](https://scholarkit.app/figure)     | Draw diagrams for your paper, slides and notes                  | [figure-oss](https://github.com/dwarsbit/figure-oss)     |
| [Logic](https://scholarkit.app/logic)       | Make truth tables and write proofs that are checked as you go   | [logic-oss](https://github.com/dwarsbit/logic-oss)       |
| [Formula](https://scholarkit.app/formula)   | Solve equations, plot functions and check your own steps        | [formula-oss](https://github.com/dwarsbit/formula-oss)   |
| [Chart](https://scholarkit.app/chart)       | Make charts from your data, with the numbers behind them        | [chart-oss](https://github.com/dwarsbit/chart-oss)       |

## Develop

Figure is a React app in `src/`, around the diagram editor in
`packages/diagrams`, which Cursive and Polemic use too. The editor is React
and SVG, without a diagram library.

This repository mirrors Figure's folder in the Scholarkit monorepo, where
it is developed, and is updated with every change there. Pull requests are
welcome here: an accepted one is applied in Scholarkit and comes back with
the next update. [CONTRIBUTING.md](CONTRIBUTING.md) says how.

### Requirements

- Node.js 26 or later and pnpm

### Run

```bash
pnpm install
pnpm dev          # at http://localhost:1500
```

### Check

CI runs the same checks on every change.

```bash
pnpm lint
pnpm typecheck
pnpm test
pnpm build
```

### Build

```bash
pnpm build        # the browser app, into dist-web
```

### More

- `packages/diagrams`: the editor, and the pictures and PDFs it makes
  ([README](packages/diagrams/README.md)). Its file format is in
  [docs/format.md](packages/diagrams/docs/format.md)
- `src/App.tsx`: the header, the tabs and the editors
- `src/lib/shelf.ts` and `src/lib/storage.ts`: the open diagrams, and how the
  browser keeps them
- `src/lib/computer.ts` and `src/lib/save.ts`: files on the computer
- `src/lib/assistant.ts`: the assistant, for drawing from text
- `src/lib/projects.ts` and `src/components/Projects.tsx`: diagrams in the
  projects of an account, with the dialogs of `packages/project-files`
  ([README](packages/project-files/README.md))
- `docker/web`: the image of the browser build, which Scholarkit's
  **Figure web image** workflow pushes to
  `ghcr.io/dwarsbit/scholarkit-figure-web`
- [Releasing](docs/releasing.md): how a version is tagged and published
- [Content style](CONTENT.md): the rules for all public text, from the
  Polemic design system. Change them there first.
- [Interface languages](packages/i18n/README.md): every message goes
  through `t()`; `pnpm i18n` updates the catalogs in `src/locales`

## License

[GPL-3.0](LICENSE). Diagrams use the fonts
[DM Sans](https://fonts.google.com/specimen/DM+Sans),
[STIX Two Text](https://fonts.google.com/specimen/STIX+Two+Text),
[JetBrains Mono](https://fonts.google.com/specimen/JetBrains+Mono),
[Arimo](https://fonts.google.com/specimen/Arimo) and
[Noto Sans Math](https://fonts.google.com/noto/specimen/Noto+Sans+Math), all
under the SIL Open Font License. Formulas are set by
[MathJax](https://www.mathjax.org) (Apache License 2.0), with letters from its
version of
[New Computer Modern](https://www.npmjs.com/package/@mathjax/mathjax-newcm-font).
