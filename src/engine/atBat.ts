import type { Player, AtBatResultType, Runners, GameSign, Position } from '../types'

const LEAGUE_K_RATE = 0.198
const LEAGUE_BB_RATE = 0.082
const LEAGUE_HR_RATE = 0.030
const LEAGUE_AVG = 0.250
function clamp(v: number, min: number, max: number) {
  return Math.max(min, Math.min(max, v))
}

// Position-based fielding grade (0-1): used for error/fine play probability
// 1B は実際のエラー率が低い（ほとんどは送球エラー扱い）
const FIELD_GRADE: Partial<Record<Position, number>> = {
  SS: 0.93, '2B': 0.92, CF: 0.93, C: 0.91,
  '3B': 0.88, '1B': 0.94, LF: 0.86, RF: 0.86, P: 0.80,
}

export function getFieldingGrade(pos: Position): number {
  return FIELD_GRADE[pos] ?? 0.86
}

// Calculate realistic steal success probability
// 選手の盗塁成功率（stolenBaseRate = sb/sbAttempts）と試投数をベースに算出
export function calcStealSuccessRate(
  runner: Player,
  fromBase: 1 | 2,
  pitcherHand: 'L' | 'R',
  runnerCondition: number,
  pitcherPitches = 0,
): number {
  const bs = runner.batterStats
  const sbRate = bs?.stolenBaseRate ?? 0.55
  const sbAttempts = bs?.stolenBaseAttempts ?? 0

  // 試投数が少ないほど保守的な基準値（0.55）に引き戻す
  // 40試投以上で個人成功率を全面採用
  const weight = Math.min(1, sbAttempts / 40)
  const regressed = sbRate * weight + 0.55 * (1 - weight)

  // 3盗はオカルトレベル：右投手でもエリート走者でせいぜい18%
  const basePenalty = fromBase === 2 ? 0.22 : 1.0

  // 左投手は1塁走者を牽制しやすい
  const pitcherAdj = (fromBase === 1 && pitcherHand === 'L') ? 0.80 : 1.0

  // 疲弊した投手はランナーへの注意が散漫になる
  const fatigueAdj = pitcherPitches > 100 ? 1.07
    : pitcherPitches > 80 ? 1.04
    : 1.0

  const condAdj = 1 + runnerCondition * 0.03

  return clamp(regressed * basePenalty * pitcherAdj * fatigueAdj * condAdj, 0.12, 0.82)
}

export function calculateAtBatProbabilities(
  batter: Player,
  pitcher: Player,
  runners: Runners,
  batterCondition = 0,
  pitcherCondition = 0,
  pitcherPitches = 0,
  sign: GameSign = 'none',
  outs = 0,
): Record<AtBatResultType, number> {
  const bs = batter.batterStats!
  const ps = pitcher.pitcherStats!

  const pitcherIsRight = pitcher.handPitch === 'R'
  const batterAvgVsHand = pitcherIsRight ? bs.avgVsRight : bs.avgVsLeft
  const bavVsHand = pitcherIsRight ? ps.bavVsRight : ps.bavVsLeft

  const pKRate  = clamp(ps.strikeoutsPer9 / 30, 0.06, 0.44)
  const pBBRate = clamp(ps.walksPer9 / 30, 0.02, 0.18)
  const pHRRate = clamp(ps.hrPer9 / 30, 0.005, 0.09)

  let kRate    = clamp((bs.strikeoutRate + pKRate) / 2, 0.06, 0.44)
  let bbRate   = clamp((bs.walkRate + pBBRate) / 2, 0.025, 0.18)
  const hbpRate = 0.010
  let hrRate   = clamp(
    ((bs.hr / Math.max((bs.hits / Math.max(bs.avg, 0.01)), 300)) + pHRRate) / 2,
    0.005, 0.08,
  )
  // 打率水準を実データに近づけるため +0.08 のベースブースト
  let blendAvg = clamp((batterAvgVsHand + bavVsHand) / 2 + 0.08, 0.14, 0.62)

  // 球数疲労
  const fatigue = pitcherPitches > 120 ? 1.22
    : pitcherPitches > 100 ? 1.12
    : pitcherPitches > 80  ? 1.06
    : 1.0
  if (fatigue > 1.0) {
    blendAvg = clamp(blendAvg * fatigue, 0.14, 0.62)
    bbRate   = clamp(bbRate   * fatigue, 0.025, 0.18)
    kRate    = clamp(kRate    / fatigue, 0.06, 0.44)
  }

  // ── 調子補正（打者と投手を独立して乗算適用） ──────────────────────────────
  // condDelta（差分）方式では同調子同士(例: 不調 vs 不調)で補正ゼロになるバグがあったため廃止
  // 打者: 好調(+2)で+32%, 不調(-1)で-16%, 絶不調(-2)で-32%
  // 投手: 好調(+2)で打者に-32%, 不調(-1)で打者に+16%（いずれも独立）
  // 最大値: 絶好調 vs 絶不調 → 1.32 × 1.32 ≈ ×1.74（+74%）
  const batAdj   = 1 + batterCondition  * 0.16   // 打者調子乗数
  const pitAdj   = 1 - pitcherCondition * 0.16   // 投手調子乗数（逆方向）
  const condMult = batAdj * pitAdj                // 合成乗数

  blendAvg = clamp(blendAvg * condMult, 0.06, 0.70)
  hrRate   = clamp(hrRate   * condMult, 0.004, 0.10)
  // 三振率は逆方向（打者好調→三振減少）
  kRate    = clamp(kRate    * (1 - (condMult - 1) * 0.5), 0.04, 0.44)
  // 四球率は投手調子のみで変動（好調投手はストライク先行）
  bbRate   = clamp(bbRate   * (1 - pitcherCondition * 0.04), 0.018, 0.18)

  // K/HR は AB にカウントされるため nonContactRate ではなく BB+HBP のみ除外
  const hitRate = clamp(blendAvg * (1 - bbRate - hbpRate), 0.06, 0.52)

  const slugFactor  = clamp(bs.slg / Math.max(bs.avg, 0.01), 1.0, 3.0)
  const doubleRate  = clamp(hitRate * (0.18 + (slugFactor - 1.5) * 0.04), 0.01, hitRate * 0.45)
  const tripleRate  = hitRate * 0.022
  const singleRate  = clamp(hitRate - doubleRate - tripleRate, 0.01, 0.45)

  const totalOutRate = clamp(1 - kRate - bbRate - hbpRate - hrRate - hitRate, 0.1, 0.7)
  const hasFirst     = !!runners[1]
  const dpRate       = hasFirst ? clamp(totalOutRate * 0.13, 0, 0.07) : 0
  // 2アウトでは犠打・犠牲フライは記録されない
  const sacHitRate   = outs < 2 ? clamp(totalOutRate * 0.04, 0, 0.025) : 0
  const sacFlyRate   = (runners[3] && outs < 2) ? clamp(totalOutRate * 0.17, 0, 0.09) : 0
  const groundOutRate = clamp(totalOutRate * 0.52 - dpRate - sacHitRate, 0.02, 0.4)
  const flyOutRate    = clamp(totalOutRate * 0.38 - sacFlyRate, 0.02, 0.32)

  const zero: Record<AtBatResultType, number> = {
    single: 0, double: 0, triple: 0, homeRun: 0,
    walk: 0, hitByPitch: 0, strikeout: 0,
    groundOut: 0, flyOut: 0, doublePlay: 0,
    sacrificeHit: 0, sacrificeFly: 0,
    stolenBase: 0, caughtStealing: 0, pitcherChange: 0,
    error: 0, finePlay: 0,
  }

  // バント（スクイズ含む）
  if (sign === 'bunt') {
    // 2アウトでは犠打/スクイズは成立しない → ヒット狙いのバントとして処理
    if (outs >= 2) {
      const buntHit2Out = 0.10
      const fail2 = 1 - buntHit2Out
      return {
        ...zero,
        single: buntHit2Out,
        strikeout: clamp(fail2 * 0.18, 0, 0.12),
        groundOut: clamp(fail2 * 0.62, 0, 0.50),
        flyOut: clamp(fail2 * 0.10, 0, 0.08),
        doublePlay: hasFirst ? clamp(fail2 * 0.10, 0, 0.08) : 0,
      }
    }

    const isSqueezeAttempt = !!runners[3]
    const buntHit = isSqueezeAttempt ? 0.05 : 0.10
    // バント巧者ほど成功率が上がる（犠打数を指標として使用）
    const sacH = batter.batterStats?.sacrificeHits ?? 3
    const buntSkillBonus = Math.min(0.10, sacH / 15 * 0.10)
    const buntSuccess = isSqueezeAttempt
      ? clamp(0.60 + batterCondition * 0.02 + buntSkillBonus, 0.40, 0.78)
      : clamp(0.68 + batterCondition * 0.02 + buntSkillBonus, 0.48, 0.85)
    const fail = 1 - buntSuccess - buntHit
    return {
      ...zero,
      single: buntHit,
      strikeout: clamp(fail * 0.15, 0, 0.08),
      groundOut: clamp(fail * 0.55, 0, 0.35),
      flyOut: clamp(fail * 0.10, 0, 0.08),
      doublePlay: clamp(fail * 0.20, 0, 0.12),
      sacrificeHit: buntSuccess,
    }
  }

  if (sign === 'hitAndRun') {
    kRate = clamp(kRate * 0.35, 0.02, 0.12)
  }

  return {
    ...zero,
    single: singleRate,
    double: doubleRate,
    triple: tripleRate,
    homeRun: hrRate,
    walk: bbRate,
    hitByPitch: hbpRate,
    strikeout: kRate,
    groundOut: sign === 'hitAndRun' ? groundOutRate * 0.7 : groundOutRate,
    flyOut:    sign === 'hitAndRun' ? flyOutRate    * 0.7 : flyOutRate,
    doublePlay: sign === 'hitAndRun' ? 0 : dpRate,
    sacrificeHit: sacHitRate,
    sacrificeFly: sacFlyRate,
  }
}

export function rollAtBatResult(probs: Record<AtBatResultType, number>): AtBatResultType {
  let roll = Math.random()
  for (const [type, prob] of Object.entries(probs) as [AtBatResultType, number][]) {
    roll -= prob
    if (roll <= 0) return type
  }
  return 'groundOut'
}

export function estimatePAs(batter: Player): number {
  const bs = batter.batterStats
  if (!bs) return 400
  return Math.max(bs.hits / Math.max(bs.avg, 0.001), 200)
}

export { LEAGUE_K_RATE, LEAGUE_BB_RATE, LEAGUE_HR_RATE, LEAGUE_AVG }
