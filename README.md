# QUERYFLOW

**An interactive 3D course that shows what a SQL query does, row by row.**

![The QUERYFLOW home page](docs/screenshots/home.jpg)

## Table of Contents

- [Overview](#overview)
- [Project Objectives](#project-objectives)
- [Features](#features)
- [Technologies Used](#technologies-used)
- [UI/UX Design](#uiux-design)
- [Project Architecture](#project-architecture)
- [Installation](#installation)
- [Getting Started](#getting-started)
- [Project Structure](#project-structure)
- [Configuration](#configuration)
- [Screenshots & Preview](#screenshots--preview)
- [Video Presentation](#video-presentation)
- [Performance & Optimization](#performance--optimization)
- [Responsive Design](#responsive-design)
- [Security](#security)
- [Future Improvements](#future-improvements)
- [Author](#author)
- [License](#license)

## Overview

QUERYFLOW turns a SQL query into a machine you can watch. A shop page writes a question, a capsule carries it through a glass tube to the database, and the table is read one row at a time. Rows that pass are copied into a result, and the page builds itself from the rows it receives.

Every movement comes from a small SQL engine written for this project. It runs in the browser and records what happened to each row and why, so the scene never shows a scripted answer.

The concept is inspired by the interactive 2D course [Well Structured Queries](https://wellstructuredqueries.com/). QUERYFLOW is an independent implementation in 3D, with its own code, models, data and lesson text.

## Project Objectives

- Make the invisible part of SQL visible: reading, testing, copying, sorting and grouping.
- Explain **why** a row is kept or left out, using its real values.
- Let learners change a query and see the answer change at once.
- Keep a detailed 3D scene comfortable to use on desktops, tablets and phones.
- Remain readable and maintainable, with a clear boundary between SQL logic, scene and interface.

## Features

### Learning

| Feature | Description |
| --- | --- |
| Eight lessons, 26 steps | The round trip, `SELECT`, `WHERE`, `ORDER BY` and `LIMIT`, `NULL`, `DISTINCT`, `GROUP BY` and `HAVING`, and joins |
| Adjustable queries | Sliders and switches change a value in the SQL, and the query runs again |
| Row tracing | Pointing at a row shows its test, such as `129 < 40 ✗`, and draws its path from table to result to page |
| Execution order | The clauses light up in the order the database runs them |
| Sandbox | A SQL editor with two related tables, six examples, readable error messages and a data reset |
| Progress | Visited steps are remembered between sessions |

### 3D experience

- A scroll-driven home page in which scrolling moves both the camera and the query.
- Eight coffee products modelled in code: moka pot, dripper, hand grinder, kettle, mug, glass server, bean tin and milk pitcher.
- Product cards for ordinary rows, and a 3D bar chart when a query returns groups.
- A camera that follows the action and can be turned, panned and zoomed at any time.
- Autoplay, replay, and a light and a dark theme.

### Supported SQL

| Area | Support |
| --- | --- |
| Reading | `SELECT`, `DISTINCT`, `AS`, `FROM`, `WHERE`, `GROUP BY`, `HAVING`, `ORDER BY` (`ASC`, `DESC`, `NULLS FIRST`, `NULLS LAST`), `LIMIT`, `OFFSET` |
| Joins | `JOIN`, `INNER JOIN`, `LEFT JOIN`, table aliases |
| Conditions | `AND`, `OR`, `NOT`, comparisons, `IS [NOT] NULL`, `[NOT] IN`, `[NOT] BETWEEN`, `[NOT] LIKE`, `[NOT] ILIKE`, `CASE` |
| Functions | `COUNT`, `SUM`, `AVG`, `MIN`, `MAX`, `ROUND`, `UPPER`, `LOWER`, `LENGTH`, `COALESCE` |
| Writing | `INSERT`, `UPDATE`, `DELETE`, and several statements separated by `;` |

Comparisons follow SQL's three-valued logic: true, false and `NULL`. Subqueries, window functions, `RIGHT JOIN` and `FULL JOIN` are not supported.

### Controls

| Input | Action |
| --- | --- |
| <kbd>←</kbd> <kbd>→</kbd> | Previous or next step |
| <kbd>R</kbd> | Replay the current query |
| <kbd>P</kbd> | Start or stop autoplay |
| <kbd>F</kbd> or double-click | Show the whole scene |
| <kbd>Ctrl</kbd> + <kbd>K</kbd> | Search the lessons |
| <kbd>Ctrl</kbd> + <kbd>Enter</kbd> | Run the query in the sandbox |
| Drag | Turn the camera |
| <kbd>Shift</kbd> + drag, or right-button drag | Move the camera sideways |
| Wheel or pinch | Zoom |
| Click a row or a card | Keep its path visible |

## Technologies Used

| Technology | Version | Role |
| --- | --- | --- |
| [React](https://react.dev/) | 19.3 | Interface and component model |
| [Vite](https://vite.dev/) | 6.4 | Development server and production build |
| [Three.js](https://threejs.org/) | 0.170 | 3D rendering |
| [React Three Fiber](https://r3f.docs.pmnd.rs/) | 9.8 | Three.js as React components |
| [Drei](https://drei.docs.pmnd.rs/) | 10.7 | Environment lighting, HTML labels and lines |
| [GSAP](https://gsap.com/) with ScrollTrigger | 3.15 | Query timelines, camera moves and scroll animation |
| [Lenis](https://lenis.darkroom.engineering/) | 1.3 | Smooth scrolling on the home page |
| [Zustand](https://zustand.docs.pmnd.rs/) | 5.1 | Application state |
| [Fontsource](https://fontsource.org/) | 5.3 | Self-hosted Schibsted Grotesk and JetBrains Mono |
| Node.js test runner | Built in | Tests for the SQL engine and the lessons |

The project is written in modern JavaScript (ES modules and JSX) and plain CSS.

## UI/UX Design

**Visual language.** The scene is a workbench on blueprint paper. Tables are trays, rows are thick outlined slabs, and each tray rests on a coloured plate that works like a printed shadow. Coral marks the database, blue marks the result, and gold marks a value that has just changed.

**Materials and light.** Brushed steel, brass, enamel, glazed ceramic, wood and glass are lit by one shadow-casting key light, a cool fill and a set of soft boxes for reflections.

**Typography.** Schibsted Grotesk carries the interface. JetBrains Mono carries data and code, with ligatures switched off so that learners see exactly the characters they need to type.

**Layout.** Each lesson keeps three things in view: the scene, a short explanation and the SQL.

**Accessibility**

- Every lesson can be completed with the keyboard, and focus is always visible.
- Each query result is also provided as an HTML table for screen readers.
- The `prefers-reduced-motion` setting skips the query animations and turns off smooth scrolling.
- The first visit follows the system's light or dark preference.
- If WebGL is unavailable, the lesson text, SQL and result table still work.

## Project Architecture

Data moves in one direction, from SQL text to pixels:

```mermaid
flowchart LR
    A[Lesson step or sandbox text] --> B[SQL engine]
    B -->|result and row trace| C[Scene model]
    C --> D[Zustand store]
    D --> E[React interface]
    D --> F[3D scene]
    G[Director: GSAP timeline] -->|progress of each phase| F
    H[Camera rig] --> F
```

| Layer | Location | Responsibility |
| --- | --- | --- |
| SQL engine | `src/sql` | Tokenizes, parses and evaluates SQL. It has no dependency on React or Three.js. |
| Scene model | `src/lib/scene-model.js` | Turns a result into a description of what the scene must act out |
| Store | `src/store` | Holds the route, lesson, theme, progress and current model |
| Director | `src/lib/director.js` | Plays the phases `write`, `query`, `scan`, `copy`, `deliver` and `cards` as values from 0 to 1 |
| Scene | `src/three` | Derives every position from those values, so any moment can be replayed or scrubbed |
| Interface | `src/ui` | Navigation, lesson panels, SQL panel, sandbox and home page |

The same director values are driven by a timeline in the lessons and by the scroll position on the home page.

## Installation

**Requirements**

- [Node.js](https://nodejs.org/) 22 or later, with npm
- A browser with WebGL 2

From the project folder, install the dependencies:

```bash
npm install
```

## Getting Started

Start the development server:

```bash
npm run dev
```

Then open `http://localhost:5227`.

| Command | Purpose |
| --- | --- |
| `npm run dev` | Starts the development server with hot reloading |
| `npm run build` | Creates the production build in `dist/` |
| `npm run preview` | Serves the production build locally |
| `npm test` | Runs the SQL engine and lesson tests |

The development and preview servers share a port, so run one at a time.

## Project Structure

```text
queryflow/
├── docs/screenshots/      Images used in this file
├── public/                Favicon
├── src/
│   ├── data/              Datasets, lessons and sandbox examples
│   ├── lib/               Director, camera rig, layout, textures, router, quality tiers
│   ├── sql/               Tokenizer, parser, evaluator and runner
│   ├── store/             Zustand store
│   ├── styles/            Base, workspace and home styles
│   ├── three/             Scene, models, materials and labels
│   ├── ui/                Interface components
│   ├── App.jsx            Page composition and keyboard shortcuts
│   └── main.jsx           Entry point
├── tests/                 SQL engine and lesson tests
├── index.html
├── package.json
└── vite.config.js
```

## Configuration

QUERYFLOW needs no environment variables, API keys or backend.

| What to change | Where |
| --- | --- |
| Development and preview port | `scripts` in `package.json` |
| Base path and bundle splitting | `vite.config.js` |
| Tables and rows | `src/data/datasets.js` |
| Lessons, steps and sandbox examples | `src/data/lessons.js` |
| Scene colours for both themes | `src/lib/palette.js` |
| Interface colours and spacing | `src/styles/base.css` |
| Rendering quality tiers | `src/lib/quality.js` |

A lesson step is plain data. This one adds a slider that rewrites the query:

```js
{
  id: 'one-test',
  title: 'One test per row',
  tag: 'Filter',
  mode: 'query',
  focus: 'db',
  knob: { key: 'max', label: 'Price below', min: 15, max: 140, step: 5, initial: 40, unit: '$' },
  sql: ({ max }) => `SELECT *\nFROM gear\nWHERE price < ${max};`,
  body: ['`WHERE` puts the same question to each row in turn.'],
}
```

The build uses relative paths and hash-based addresses, so `dist/` can be served from any static host or subfolder.

## Screenshots & Preview

| A lesson | A filter at work |
| --- | --- |
| ![Seven rows copied from the table to the page](docs/screenshots/lesson.jpg) | ![Rows tested by a WHERE clause](docs/screenshots/filter.jpg) |

| Sandbox | A join in the dark theme |
| --- | --- |
| ![The SQL sandbox with two tables](docs/screenshots/sandbox.jpg) | ![An inner join shown in the dark theme](docs/screenshots/join-dark.jpg) |

<p align="center">
  <img src="docs/screenshots/mobile.jpg" alt="A lesson on a phone" width="280">
</p>

## Video Presentation

No video presentation has been published yet.

To see the project in motion, run it locally, open a lesson and press <kbd>P</kbd>. Autoplay moves through the steps and lessons without further input, which also makes it suitable for a screen recording.

## Performance & Optimization

- **Rendering on demand.** Frames are drawn only while something moves. A still lesson makes no draw calls.
- **Adaptive resolution.** The scene starts from one of three quality tiers chosen from the graphics hardware, then lowers its resolution if frames stay slow.
- **No model or texture downloads.** Models, printed text and wood grain are generated in code. Reflections come from a small environment rendered once.
- **Shared resources.** Geometries are cached and materials are reused across objects.
- **Inexpensive glass.** Glass uses reflections and transparency instead of a second render of the scene.
- **Split bundles.** Three.js, React Three Fiber, the animation libraries and the scene are separate files, about 425 kB of JavaScript in total after gzip.

In a development test at 1440 × 900 on integrated Intel UHD Graphics, the median frame time during a sandbox animation was 14 ms.

## Responsive Design

| Screen | Layout |
| --- | --- |
| Wider than 1180 px | Lesson list, scene and lesson panel side by side |
| 901 to 1180 px | The lesson list becomes a drawer |
| Up to 900 px | The scene sits on top, with the lesson below and the step buttons within reach |
| Phones held sideways | Scene on the left, lesson on the right |

The camera calculates its distance from the shape of the canvas, so the whole scene fits in portrait and landscape. On small screens it moves closer to each stage of the query. Touch gestures cover turning, panning and zooming.

## Security

- The application is fully static. It has no server, accounts, cookies or analytics.
- SQL is interpreted by the project's own parser. It never uses `eval` and never reaches a real database.
- Text typed by the user is rendered by React as text, not as HTML.
- Only the theme and lesson progress are stored, in the browser's `localStorage`.
- Fonts and scripts are bundled with the application, so no third-party requests are made at runtime.

## Future Improvements

- Lessons on subqueries, window functions, indexes and transactions
- `RIGHT JOIN`, `FULL JOIN` and set operations in the SQL engine
- Short exercises that check the learner's own query
- Shareable links to sandbox queries
- Interface translations
- Automated browser tests alongside the existing unit tests

## Author

Dhia Eddine Saied - Full Stack Developer and UI/UX Designer

* GitHub: [@dhiasaied](https://github.com/dhiasaied)
* LinkedIn: [saied-dhia](https://www.linkedin.com/in/saied-dhia)
* TikTok: [@devdhia](https://www.tiktok.com/@devdhia)

## License

© Dhia Eddine Saied — All Rights Reserved.
