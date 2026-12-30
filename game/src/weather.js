// One set of weather tuning shared by the driving physics and 3D presentation.
// Wetness is the road-condition input; rain/wind/haze shape the matching scene.
export const WEATHER_PROFILES = Object.freeze({
  clear: Object.freeze({ wetness: 0, rainRate: 0, wind: 0.35, haze: 0, lightning: false }),
  damp: Object.freeze({ wetness: 0.18, rainRate: 0.12, wind: 0.55, haze: 0.18, lightning: false }),
  rain: Object.freeze({ wetness: 0.52, rainRate: 0.68, wind: 1.0, haze: 0.35, lightning: false }),
  storm: Object.freeze({ wetness: 0.76, rainRate: 1, wind: 1.7, haze: 0.65, lightning: true }),
});

export function weatherProfile(mode) {
  return WEATHER_PROFILES[mode] || WEATHER_PROFILES.clear;
}
