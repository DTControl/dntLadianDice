# Area badges

Each folder is named for the die face size in pixels. Each PNG is tightly cropped. Each filename is columns x rows. Use the existing area label as the filename stem. Keep this label for tooltips and screen readers. A blank area uses the ordinary corner ornament. Only an explicit 1x1 area gets a single square.

In the 128 px face artwork, place the 128 folder badge at the existing top-left area text origin (inset + 5 on both axes in js/faces.js). Replace only the text there. Keep the lower-right value, other corners and game logic unchanged. Draw at native dimensions with nearest-neighbor filtering. For independently rendered 44 or 64 px faces use the matching folder and anchor just inside the rim (4 px from each edge at 44, 6 px at 64). Never stretch a row into a square.

The largest badges are 13, 20 and 36 px respectively. Leave at least one display pixel between central art and badge. Check the 3x3 on light and dark dice. The dark backing is intentional. Preview uses illustrative attacks and damage for comparison, not a balance table.
