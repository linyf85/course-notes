# Incremental course-notes publishing

The existing archive is shipped as `course-notes.zip`. Keep it unchanged when adding a chapter. The GitHub Actions workflow extracts the baseline and layers new, reviewed entries on top of it.

1. Choose an unused ASCII slug (lowercase letters, digits and hyphens, at most 72 characters). A new file `updates/<slug>.json` holds:
   `{"title":"07 章节名","subject":"数学物理方法","body":"完整的 Markdown"}`
2. Use Markdown headings, lists and tables, inline LaTeX with single dollar signs, and display LaTeX between double-dollar lines. Images are optional. For each reviewed local image, place JPEG, PNG or WebP at `updates/assets/<slug>-01.jpg` (or its actual extension), without EXIF/other unnecessary metadata. Refer to it by basename in Markdown, e.g. `![图注与公开出处](chapter-example-01.jpg)`. Review publication rights and visible text first. Do not add unapproved material, private links or identifying data, including in alt text or Git history.
3. Commit all images with the JSON in one change, or commit images first and the JSON last. Do not replace existing archive pages or body files. The renderer checks paths, privacy patterns, image signatures, collisions, grammar and formula rendering before deployment.
4. Wait for **Publish course notes** on the repository's Actions tab. The note becomes available at `https://linyf85.github.io/course-notes/<slug>.html`. Check the site, then report only verified additions.

This site and all branches of the repository are public. The publishing step doesn't use a browser session or local machine. If a build fails, fix the new entry and retry; the currently deployed site stays readable.

## Course-note quality gate

Use a knowledge-centered structure: chapter question and conceptual map, related theories and their connections, complete assumptions/derivations/proofs, examples and common mistakes, academic and intuitive explanations for difficult points, and a short mind map. Review the source page by page privately for completeness, but do not use page numbers to organize the actual note. Source page references belong after thematic passages. New notes with page-by-page headings fail rendering; the historic revision sources are reorganized into curated thematic groups with exact page coverage before publication.
