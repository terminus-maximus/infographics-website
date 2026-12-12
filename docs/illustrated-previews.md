# Responsive artwork for illustrated guides

The homepage, Guild Raid tiles and hero directory use small, local WebPs. Keep the complete source, the infographic link, the existing artwork checks and the sharing image independent of these copies.

`src/lib/displayPreviews.ts` builds a key from the selected original bytes, recipe version, quality and width. The static route `src/pages/design/scaled/[key].webp.ts` uses Sharp for each needed size. It never enlarges an image or accepts a resize parameter from a visitor. If a selected image changes, its new key automatically selects a new display file. Bump the recipe version for a change to resizing or encoding options.

## Matching output across builders

Use the ordinary UTC build. Compare the deployed display images under `/design/scaled/` with that build using SHA-256. Some encoders produced small differences for identical inputs during the December 12 rollout. The verified copies for those keys are in `public/design/scaled/`. Their digests are in `src/lib/displayPreviews.retained.json`. The build checks the digest for each selected retained key and excludes that file from generation. A missing or changed file fails the build. A changed source uses a different key, so it cannot silently inherit an obsolete copy.

For an unexpected difference, check the release ID, source, crop, dimensions, alpha and rendered page first. Once the local output is reviewed, keep its exact WebP at the same relative path under `public/` and add its filename stem and SHA-256 to the retained map. Rerun ordinary checks, including the actual public files after deployment. Never substitute a new digest merely to make a mismatch disappear. Preserve the original downloads and any independently frozen artwork.
