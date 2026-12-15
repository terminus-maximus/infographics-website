# Homepage feature measurement

Dan approved the first four-feature baseline on December 4, 2026: Incursion MoW Guide, Boss Meta Guide, Machine Spirit Resurgent, Lysander LRE Guide. Preserve the existing stacked large WebP panels, gold titles and short white descriptions. This baseline does not authorize a compact grid, a fifth feature, or automatic copywriting. The actual deployment timestamp and verified release belong in Ada/Jorge's private run records; December 4 is a partial cutover day.

`src/lib/homepageMeasurement.mjs` runs only on the homepage. Existing header and News tracking remain unchanged. No account configuration, GA4 consent behavior, session attribution, persistent storage or visitor identity is added.

| Event | Meaning |
| --- | --- |
| `home_layout_view` | This homepage document was visible and its feature set rendered. It is **not** an impression of every feature. |
| `home_feature_view` | At least 50% of one feature panel's area intersected the viewport continuously for 1,000 ms while the document was visible. Once per feature per document. This geometric signal does not prove attention or reading. |
| `nav_click` with `nav_location=home_features` | Deliberate title/description, image or CTA click for one feature. Existing header/News events are not duplicated. |
| `nav_click` with `nav_location=home_directory` | Click in a normal guide-directory section below the features. |

All these events include `home_measurement_version=1`, `home_view_id` (random, document-scoped, never persisted), `home_layout=stacked-webp-v1`, `feature_set_id` (16-character build-time hash of the ordered content definition), and actual `feature_count`. The layout event also includes ordered `feature_ids` and `impression_supported` (1 or 0).

Feature views/clicks carry stable `feature_id`, one-based `feature_position`, and `destination` pathname. Clicks also carry `link_area` (`heading`, `image`, `cta`), normalized `link_text`, `nav_section=featured`, and `feature_viewed=1` only after this document emitted its qualified impression. Directory clicks carry their section and destination but no feature identity/position. Internal links have no UTM parameters.

A click before the dwell threshold stays an unexposed click; it does not manufacture an impression. Browsers without IntersectionObserver still emit navigation and layout events with `impression_supported=0`. Missing or throwing analytics never prevents navigation. Backgrounding or leaving the viewport cancels the dwell timer. BFCache restoration retains the same document ID and already-counted exposures; it is not a new layout view. A full reload creates a new document ID. Analytics blocking and delivery loss remain possible; a queued event is not a warehouse receipt.

## Ada's baseline

Start at the exact verified deployment on December 4, and keep the incomplete cutover day separate from full reporting days in America/Los_Angeles. Validate raw exports and model reconciliation before drawing conclusions. The semantic event view does not yet flatten these new fields; use bounded raw GA4 `event_params` joined to canonical production, observed-start, non-QA sessions. No warehouse migration is part of this rollout. Exclude the documented `test / (none) / qa` test traffic.

- Measure each slot's reach as qualified feature-view document IDs / eligible supported layout-view document IDs for the same feature set and device cohort.
- Measure view-to-click as unique qualified exposed document/feature pairs with a later matching feature click / unique qualified exposed pairs. Join by the canonical browser, `home_view_id`, feature identity, position and set; enforce timestamp order. Count repeat clicks once for this rate and report earlier/unmatched clicks separately. Never use raw click-event totals as the numerator or page views as feature impressions.
- Observe homepage-entry continuation to another guide, guide-directory/header access, and useful downstream guide interactions. Split device and session source when sample size permits.
- Validate required parameter coverage, one layout per document, unique qualified feature impressions, valid positions, count/set agreement, and matching later clicks before interpreting rates. Save aggregates only.
- Record future feature removals, ordering, caption/artwork changes and layout revisions. The feature-set hash changes automatically. Four-to-three after Survival retirement is a new content cohort, not a controlled feature-count experiment.

The earlier November 26–December 2 navigation baseline remains historical context: 1,150/1,525 homepage landings continued (75.4%). That uninstrumented two-feature period cannot provide slot CTR or establish that four causes a change.

## Illustrated layout

The December 12 design approval includes an illustrated opening and illustrated guide cards. The new layout is identified by `illustrated-v1`. Ordered feature definitions remain in `src/pages/index.astro`. The first record leads, the remaining records are the measured guide cards and the beginner guide occupies a separate directory slot. Count and position are always derived from the marked feature elements. Review the art map when rotating a feature. Keep descriptive copy, destinations, label, art and any deep link current. Omit unknown infographic links.

Retain measurement version 1 and its visibility and click rules. Opening a full-size infographic goes through the dedicated existing image event only. Split this layout from the previous layout at verified deployment even when a guide ID is continuous.

## Illustrated follow-up

The revised directory and ranking links use `home_layout=illustrated-v2`. Split the data again at the verified release and keep earlier feature sets and layouts intact. The eligibility rule remains version 1. The public feature identities stay in their original order. The Top 10 links target the rankings fragment when published and use the hero directory when unavailable. Check the HTML and browser landing for the fragment because the navigation event stores only the path.

The first-week tile has `data-home-directory=first_week`. Its separate `home_directory_view` event carries the common document fields, `directory_id=first_week`, destination path, `visible_fraction=0.5` and `visible_msec=1000`. The qualification and deduplication rules are identical to those used for features. Its `nav_click` has `nav_location=home_directory`, `nav_section=first_week`, `directory_id=first_week` and `directory_viewed` of 0 or 1. It never contributes to the promotional count or positions. Other beginner cards remain under `new_player`. Keep header, News, directory and full-resolution artwork actions separate. Earlier first-week exposures are unavailable.

## Global guide search

For a normalized nonempty query with an available index, `guide_search_view` carries only `search_version=1`, a fresh page-local `search_state_id` and `result_count`. Settle once after 450 ms with a visible document and an open dialog, or immediately before a selection. Empty browsing, intermediate compositions and index failures do not qualify. The selection reuses the header’s existing `nav_click`, with `nav_section=search`, controlled `destination_type`, destination path and the matching state ID and version when one exists. Result types are `boss_teams`, `boss_replays`, `raid_season`, `hero`, `event` and `guide`. Search clicks omit link text. No query string, search text, query fingerprint or persistent identifier is generated by this instrument.

Count each valid browser and state once. Divide zero-result states and states with a matching selection by all settled states, respectively. Separate selections with no matching state, including empty browsing. Report the selected categories without reconstructing user input. Neither search measure is available before rollout.

## Game Update 1.45

The illustrated-v3 opening has four promotions in order. The lead is Game Update 1.45 (`game-update-1-45`). The next row features Reszan HRE Missions (`reszan-hre`), Grimaldus (`grimaldus`) and Reszan Moradus (`reszan`). The first-week guide remains separate directory navigation in the row heading. Compare first-week reach separately from the earlier tile treatment. Artwork opens retain their own event and never count as guide clicks.

Keep the version 1 visibility rule and use the new feature set and layout when comparing results. The actual cutover is the verified deployment time. Arrow and artwork links use the accessible title when their visible text is empty.
