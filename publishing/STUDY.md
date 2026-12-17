# Enhanced reading edition

The original HTML and illustrations remain in the unmodified baseline archive. The workflow applies the enhanced reading edition after the incremental publisher and the exercise-flow builder. Existing note URLs keep the enhanced edition; each links to its original edition (not listed separately in search). Both editions use the same relative assets.

Each JSON object in `publishing/study/` maps a baseline slug to `{intro, inserts, recap}`. Each insertion must use a unique original heading `match`. `title` is optional; a reviewed erratum can set `correction: true` to display ahead of the original passage. Keep examples original and reproducible. Use Markdown and KaTeX, with single dollars for inline notation and double dollars for display. Do not include private resources, original course files, or links that expose them.

Build a fresh baseline for every test; applying an enhancement twice is not supported. The script fails closed on missing/ambiguous headings, invalid TeX, private link patterns, loss of original body, or incomplete coverage. New chapter JSON under `updates/` still follows the separate incremental publishing workflow.
