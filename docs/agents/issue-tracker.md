# Issue tracker

Issues and specs live in `.scratch/`.

## Conventions

- One directory per feature or maintenance effort.
- Specification in `.scratch/<feature>/spec.md`.
- One issue per `.scratch/<feature>/issues/<NN>-<slug>.md`.
- Number issues sequentially from 01.
- Record triage status using a `Status:` line.
- Record dependencies using a `Blocked by:` line with local issue numbers. Resolve all blockers before starting work.
- Append discussions and completion evidence under `## Comments`.

## Publishing and fetching

Create and read Markdown files directly.
Do not publish issues to external services.

## Wayfinding

Use `.scratch/<effort>/map.md` for the decision map.
Track child tickets individually under `issues/`.
Use claimed and resolved states for wayfinding tickets.
