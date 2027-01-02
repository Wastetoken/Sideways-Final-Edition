# Drift Recorder

In Free Ride on a built-in circuit, pause at a repeatable start point facing along the road. Open **Drift Recorder** and select **Record here**. Driving resumes automatically. The gold gate is 20 metres wide, centered at that position, perpendicular to the car's initial heading. For comparable laps use the same line, direction, route and setup each time.

The clock starts at 1 km/h. Leave the 30 m start area, travel at least 100 m and cross forward to save a lap and continue recording. A pause freezes recording. **Stop & save**, car reset, quitting to the garage, weather or tune changes, a large position jump or ten minutes without a lap save the current section as a partial run and stop capture. Stop before closing the tab. There is no checkpoint enforcement on open layouts.

## Reading a run

- Scrub or click the trajectory. The arrow shows the nose. Green is active drift, white is travel, red marks contact, a spin or leaving the road.
- Compare overlays a second run in blue. The readout uses its nearest sample within 8 m and 60° of the selected heading. Intersections can have multiple matches.
- Rear placement accumulates the rear axle center on drifting samples across saved runs for the circuit. Bright areas show time spent there. They can include different layouts.
- Highlights ranks by sliding distance in metres multiplied by absolute slip divided by 45°, capped at 90° of slip. The clean lap award excludes partial runs and incidents. Time breaks ties. This metric awards no credits.
- Corners are detected from sustained signed drift, not surveyed geometry. At least 0.25 seconds qualifies. Same-side gaps up to 0.2 seconds merge. A link spans multiple corners separated by at most 0.75 seconds without an incident. A transition records the lowest absolute slip sample between opposite sides. Peak-slip positions within 18 m and 60° of heading on the same side compete for a corner highlight. Clean sections of partial or invalid laps remain eligible.

## Data

IndexedDB holds recordings locally per browser and origin. **Export run** includes the full run and inclusive selected frame range. **Export circuit** includes every saved run for this circuit. Both are JSON with format `sideways.drift.v1`. Back up exports before clearing browser storage. Large collections use browser memory when opened, so archive and delete older runs periodically.

Each run carries its gate, tune, car, fitted parts, weather, physics build, world units per metre, validity, metrics, segment indices and rows. Index divided by hz gives simulation seconds. Coordinates are metres with map X right and Z down, Y up. Heading zero faces negative Z. Positive yaw turns right. Front and rear are axle centers in X/Z. Wheel tread speeds are ordered front left, front right, rear left, rear right. Road state follows the game's center-point scoring mask. Use the original contiguous rows to evaluate lines before choosing clipping positions or training a driver.
