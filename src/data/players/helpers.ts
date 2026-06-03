import type { Player, Position, HandBat, HandPitch } from '../../types'

export function b(
  id: string, name: string, teamId: string, num: number,
  pos: Position[], hb: HandBat, hp: HandPitch,
  avg: number, avR: number, avL: number,
  obp: number, slg: number, hr: number, rbi: number, hits: number,
  kR: number, bbR: number, risp: number,
  sbA: number, sb: number, sacH: number, sacF: number, dp: number,
): Player {
  return {
    id, name, teamId, number: num, positions: pos, handBat: hb, handPitch: hp, isActive: true,
    batterStats: {
      avg, avgVsRight: avR, avgVsLeft: avL, obp, slg, ops: obp + slg - avg,
      hr, rbi, hits, strikeoutRate: kR, walkRate: bbR,
      runnersInScoringPositionAvg: risp,
      stolenBaseAttempts: sbA, stolenBases: sb,
      stolenBaseRate: sbA > 0 ? sb / sbA : 0,
      sacrificeHits: sacH, sacrificeFlies: sacF, doublePlays: dp,
    },
  }
}

export function p(
  id: string, name: string, teamId: string, num: number,
  pos: Position[], hb: HandBat, hp: HandPitch,
  era: number, baa: number, bavR: number, bavL: number,
  k9: number, bb9: number, hr9: number, ip: number, whip: number, kbb: number,
  sf: number, rf: number, cf: number,
): Player {
  return {
    id, name, teamId, number: num, positions: pos, handBat: hb, handPitch: hp, isActive: true,
    pitcherStats: {
      era, battingAverageAgainst: baa, bavVsRight: bavR, bavVsLeft: bavL,
      strikeoutsPer9: k9, walksPer9: bb9, hrPer9: hr9,
      inningsPitched: ip, whip, kBB: kbb,
      starterFit: sf, reliefFit: rf, closerFit: cf,
    },
    // Two-way players have both; pure pitchers have minimal batter stats
    batterStats: {
      avg: 0.090, avgVsRight: 0.090, avgVsLeft: 0.090, obp: 0.100, slg: 0.100, ops: 0.200,
      hr: 0, rbi: 0, hits: 5, strikeoutRate: 0.50, walkRate: 0.05,
      runnersInScoringPositionAvg: 0.090,
      stolenBaseAttempts: 0, stolenBases: 0, stolenBaseRate: 0,
      sacrificeHits: 3, sacrificeFlies: 0, doublePlays: 0,
    },
  }
}
