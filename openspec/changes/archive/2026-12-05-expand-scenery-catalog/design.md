# Design

## Context

The board editor already shares canvas drawings between the palette thumbnails and placed scenery. All instances use the same move, scale, and rotation controls.

## Decisions

- Add variants as catalog entries with their own drawn shapes, dimensions, and category. Use the same drawing for the palette preview and placed instance.
- Keep the existing scenery IDs and demo layout. Filter the palette by its selected category and reuse the established placement and transform interactions.
