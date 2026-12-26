# Project memory

## Product intent & audience

- Interactive platform for citizens and municipal authorities in Igli, Beni Abbes, to report and track stray and dangerous animals.
- Core features: map-based reporting (Leaflet.js), report submission forms, report tracking/status views; citizen + authority roles. Also includes a heatmap view.

## Brand personality & voice

- Civic utility tool: clear, trustworthy, action-oriented.
- Bilingual context: UI copy in Arabic; assistant responses to the user are in Arabic.

## Visual design & UX direction

- Map-first interface (Leaflet.js) as the primary screen; marker clustering groups reports, heatmap layer visualizes density.
- Built with React + Vite, Tailwind CSS classes, Lucide React icons; `@/` path alias for modules.
- Cluster marker styling is maintained in the app's main stylesheet (inlined) rather than imported from the leaflet.markercluster package, due to broken package exports.

## Decisions, constraints & rationale

- Stack: Vite + React, Supabase backend, Leaflet.js maps.
- Do not import CSS from `leaflet.markercluster` package (its dist CSS files don't resolve through the export map); inline needed cluster styles in the app stylesheet instead.
- Newer installed versions of `leaflet.markercluster` and `leaflet.heat` export classes/factories directly and do not self-register with Leaflet like older versions. Importing them expecting side-effect registration crashes the map on first render (blank page). Use the exported classes/factories directly.
- A blank preview with no server errors indicates a browser runtime error; check map plugin registration first.
- Keep build and type-check passing; the red Vite overlay must not reappear — verify build + tsc after map-related changes.

## Open questions & assumptions

- Assumed Supabase handles auth/data storage; concrete role model for authorities vs. citizens not yet specified.
- Exact data schema for reports (categories, severity, status lifecycle) not yet pinned down.