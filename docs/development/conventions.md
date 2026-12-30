## Contribution Notes

Code style:

- Python is formatted with Black and checked with Flake8 and Ruff.
- Flake8 uses an 88-character line length and excludes migrations.
- Frontend formatting uses Prettier with single quotes, semicolons, trailing
  commas, and a 100-character print width.
- Vue component filenames should be PascalCase where practical.
- Composables should start with `use`, for example `useDashboardLogic.ts`.

Change management:

- Keep backend, frontend, and infrastructure commits focused.
- Do not modify already-created migration files unless the change intentionally
  includes a new migration path.
- Preserve top-level deploy roots: `src/` for backend and `pages/` for frontend.
- Keep feature-specific frontend code inside its feature folder; `shared` should
  stay cross-cutting.
- Use public feature entrypoints and configured aliases instead of deep imports
  across feature boundaries.

Pull requests should include:

- Concise summary of the change.
- Affected areas: backend, frontend, infrastructure, docs, or security.
- Linked issues when available.
- Screenshots for UI changes.
- Exact local checks run.
