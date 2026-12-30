// Missions: point-to-point drift licenses per track. None shipped right now
// (the old Interlagos/Spielberg licenses were removed with those tracks).
// The system is intact: add per-track defs below and wire them into
// MISSIONS_BY_TRACK to bring licenses back.
export const MISSION_TRACK = 'sideways';

export const MISSIONS = [];

export function medalFor(m, score) {
  if (!m) return null;
  if (score >= m.gold) return 'gold';
  if (score >= m.silver) return 'silver';
  if (score >= m.bronze) return 'bronze';
  return null;
}

export const MEDAL_EMOJI = { bronze: 'BRONZE', silver: 'SILVER', gold: 'GOLD' };

export const MISSIONS_BY_TRACK = {
};

export function missionsFor(trackId) {
  return MISSIONS_BY_TRACK[trackId] || [];
}
