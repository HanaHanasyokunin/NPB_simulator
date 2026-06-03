import type { GameState, AtBatResult, GameTeamState, PlayerGameStats, GameSign, Player } from '../types'
import { calculateAtBatProbabilities, rollAtBatResult, calcStealSuccessRate, getFieldingGrade } from './atBat'
import { advanceRunners } from './runners'
import { cloneState, getCurrentTeam, getDefendingTeam } from './gameState'
import { allPlayers } from '../data/players/index'

const playerMap = new Map(allPlayers.map(p => [p.id, p]))

function getPlayer(id: string) {
  const p = playerMap.get(id)
  if (!p) throw new Error(`Player not found: ${id}`)
  return p
}

function resultLabel(type: string, batter: string, pitcher: string): string {
  const labels: Record<string, string> = {
    single: `${batter} 単打`,
    double: `${batter} 二塁打`,
    triple: `${batter} 三塁打`,
    homeRun: `${batter} 本塁打`,
    walk: `${batter} 四球`,
    hitByPitch: `${batter} 死球`,
    strikeout: `${batter} 三振（${pitcher}）`,
    groundOut: `${batter} ゴロアウト`,
    flyOut: `${batter} フライアウト`,
    doublePlay: `${batter} 併殺打`,
    sacrificeHit: `${batter} 犠打`,
    sacrificeFly: `${batter} 犠飛`,
    error: `${batter} エラー出塁`,
    finePlay: `${batter} ファインプレー`,
  }
  return labels[type] ?? type
}

function isHit(type: string) {
  return ['single', 'double', 'triple', 'homeRun'].includes(type)
}
function isWalkOrHBP(type: string) {
  return type === 'walk' || type === 'hitByPitch'
}
function isBatterOut(type: string) {
  return ['strikeout', 'groundOut', 'flyOut', 'sacrificeHit', 'sacrificeFly', 'finePlay'].includes(type)
}

// ── 選手別守備指標テーブル (0.0–1.0, 高いほど守備が優秀) ──────────────────────
// 記載のない選手はポジション平均（atBat.ts の FIELD_GRADE）を使用
const PLAYER_FIELDING_GRADES: Record<string, number> = {
  // ── セ・リーグ ──
  'car_007': 0.99, // 菊池涼介 (2B) - NPB屈指の守備力
  'han_001': 0.97, // 近本光司 (CF)
  'gi_002':  0.96, // 坂本勇人 (SS)
  'gi_003':  0.96, // 吉川尚輝 (2B)
  'han_002': 0.95, // 中野拓夢 (SS→2B)
  'han_008': 0.96, // 梅野隆太郎 (C)
  'car_003': 0.95, // 大島洋平 (CF)
  'swa_002': 0.94, // 山田哲人 (2B)
  'bay_008': 0.94, // 京田陽太 (SS)
  'swa_005': 0.93, // 長岡秀樹 (SS)
  'dra_008': 0.93, // 村松開人 (2B)
  'car_013': 0.94, // 矢野雅哉 (SS)
  // ── パ・リーグ ──
  'lio_001': 0.98, // 源田壮亮 (SS)
  'haw_004': 0.97, // 今宮健太 (SS)
  'haw_007': 0.97, // 甲斐拓也 (C) - 強肩捕手
  'eag_002': 0.97, // 辰己涼介 (CF)
  'fgt_003': 0.96, // 松本剛 (CF/RF)
  'haw_003': 0.95, // 周東佑京 (SS/CF)
  'mar_003': 0.95, // 荻野貴司 (CF)
  'buf_002': 0.94, // 紅林弘太郎 (SS)
  'mar_006': 0.94, // 茶谷健太 (SS)
  'fgt_008': 0.94, // 五十幡亮汰 (CF)
  'fgt_009': 0.93, // 上川畑大悟 (SS)
}

function getPlayerFieldingGrade(playerId: string, position: import('../types').Position): number {
  return PLAYER_FIELDING_GRADES[playerId] ?? getFieldingGrade(position)
}

// ── Fielding events ──────────────────────────────────────────────────────────
// ゴロ/フライアウト → エラー、単打/フライ → ファインプレー の確率変換
function applyFieldingEvent(
  resultType: import('../types').AtBatResultType,
  defTeam: GameTeamState,
): import('../types').AtBatResultType {
  const infields  = defTeam.lineup.filter(s => ['SS','2B','3B','1B'].includes(s.position))
  const outfields = defTeam.lineup.filter(s => ['LF','CF','RF'].includes(s.position))

  if (resultType === 'groundOut' || resultType === 'doublePlay') {
    if (infields.length === 0) return resultType
    const fielder = infields[Math.floor(Math.random() * infields.length)]
    const grade = getPlayerFieldingGrade(fielder.playerId, fielder.position)
    // ポジション別エラー発生係数（1B は送球エラーが主なので係数小）
    const coeff = fielder.position === '1B' ? 0.14
      : fielder.position === '3B' ? 0.30
      : 0.25
    if (Math.random() < (1 - grade) * coeff) return 'error'
  }

  if (resultType === 'flyOut') {
    if (outfields.length === 0) return resultType
    const fielder = outfields[Math.floor(Math.random() * outfields.length)]
    const grade = getPlayerFieldingGrade(fielder.playerId, fielder.position)
    const coeff = fielder.position === 'CF' ? 0.18 : 0.22
    if (Math.random() < (1 - grade) * coeff) return 'error'
  }

  if (resultType === 'single') {
    // 内野ファインプレー（ライナー捕球・難しいゴロ）
    if (infields.length > 0) {
      const fielder = infields[Math.floor(Math.random() * infields.length)]
      const grade = getPlayerFieldingGrade(fielder.playerId, fielder.position)
      if (Math.random() < grade * 0.018) return 'finePlay'
    }
    // 外野ファインプレー（ダイビングキャッチ）
    if (outfields.length > 0) {
      const fielder = outfields[Math.floor(Math.random() * outfields.length)]
      const grade = getPlayerFieldingGrade(fielder.playerId, fielder.position)
      if (Math.random() < grade * 0.010) return 'finePlay'
    }
  }

  return resultType
}

function updateStats(
  stats: Record<string, PlayerGameStats>,
  batterId: string,
  pitcherId: string,
  result: AtBatResult,
  rbiCount: number,
): void {
  const bs = stats[batterId] ?? { playerId: batterId, atBats: 0, hits: 0, doubles: 0, triples: 0, homeRuns: 0, rbi: 0, runs: 0, walks: 0, strikeouts: 0, stolenBases: 0, inningsPitched: 0, earnedRuns: 0, pitcherHits: 0, pitcherWalks: 0, pitcherStrikeouts: 0, pitcherOuts: 0 }
  const ps = stats[pitcherId] ?? { ...bs, playerId: pitcherId }

  if (!isWalkOrHBP(result.type) && !['sacrificeHit', 'sacrificeFly'].includes(result.type)) {
    bs.atBats++
  }
  if (isHit(result.type)) {
    bs.hits++
    ps.pitcherHits++
    if (result.type === 'double') bs.doubles++
    if (result.type === 'triple') bs.triples++
    if (result.type === 'homeRun') { bs.homeRuns++; bs.runs++ }
  }
  if (isWalkOrHBP(result.type)) {
    bs.walks++
    ps.pitcherWalks++
  }
  if (result.type === 'strikeout') {
    bs.strikeouts++
    ps.pitcherStrikeouts++
  }
  ps.pitcherOuts = (ps.pitcherOuts ?? 0) + result.outsAdded
  bs.rbi += rbiCount
  ps.earnedRuns += rbiCount

  result.runnersScored.forEach(id => {
    if (stats[id]) stats[id].runs++
  })

  stats[batterId] = bs
  stats[pitcherId] = ps
}

// ── Auto-substitution helpers ───────────────────────────────────────────────

function selectNextPitcher(team: GameTeamState, inning: number): string | null {
  const available = team.bullpen
    .filter(id => !team.usedPitchers.includes(id))
    .map(id => playerMap.get(id))
    .filter((p): p is Player => !!p && (p.pitcherStats?.starterFit ?? 100) < 70)
  if (available.length === 0) return null
  // 9回以降はクローザー適性優先、それ以外はリリーフ適性優先
  const sorted = inning >= 9
    ? available.sort((a, b) => (b.pitcherStats?.closerFit ?? 0) - (a.pitcherStats?.closerFit ?? 0))
    : available.sort((a, b) => (b.pitcherStats?.reliefFit ?? 0) - (a.pitcherStats?.reliefFit ?? 0))
  return sorted[0].id
}

function applyAutoSubstitutions(state: GameState): GameState {
  if (state.isFinished || state.outs !== 0) return state

  // ホームチーム（自チーム）が守備側の時は自動交代しない（isTop=true は表＝ホームが守備）
  if (state.isTop) return state

  // 裏のイニング開始時のみ：アウェーチームの投手を必要なら交代
  const defTeam = getDefendingTeam(state)
  const pitches = state.pitchCounts[defTeam.currentPitcherId] ?? 0
  const threshold = state.inning >= 7 ? 75 : 95
  if (pitches < threshold) return state

  const nextId = selectNextPitcher(defTeam, state.inning)
  if (!nextId) return state

  const oldPitcher = playerMap.get(defTeam.currentPitcherId)
  const newPitcher = playerMap.get(nextId)

  const newTeam: GameTeamState = {
    ...defTeam,
    currentPitcherId: nextId,
    bullpen: defTeam.bullpen.filter(id => id !== nextId),
    usedPitchers: [...defTeam.usedPitchers, nextId],
  }
  const subLog: import('../types').GameLog = {
    inning: state.inning,
    isTop: state.isTop,
    outs: 0,
    result: {
      type: 'pitcherChange',
      batterId: getCurrentTeam(state).lineup[getCurrentTeam(state).batterIndex].playerId,
      pitcherId: defTeam.currentPitcherId,
      runnersScored: [],
      newRunners: state.runners,
      outsAdded: 0,
      log: `[投手交代] ${oldPitcher?.name ?? '?'} → ${newPitcher?.name ?? '?'}（${pitches}球）`,
    },
    scoreBefore: state.score,
  }
  const updated = state.isTop
    ? { ...state, homeTeam: newTeam }
    : { ...state, awayTeam: newTeam }
  return { ...updated, logs: [...updated.logs, subLog] }
}

// ── Stolen base ─────────────────────────────────────────────────────────────

export function tryStolenBase(state: GameState): GameState {
  if (state.isFinished) return state
  // 盗塁可能な走者を探す（1塁優先）
  const fromBase = state.runners[1] ? 1 : state.runners[2] ? 2 : null
  if (!fromBase) return state

  const runnerId = state.runners[fromBase]!
  const runner = playerMap.get(runnerId)
  const cond = state.playerConditions?.[runnerId] ?? 0
  const defTeam = getDefendingTeam(state)
  const pitcher = playerMap.get(defTeam.currentPitcherId)
  const pitcherPitches = state.pitchCounts?.[defTeam.currentPitcherId] ?? 0
  const rate = calcStealSuccessRate(
    runner ?? { id: '', name: '', teamId: '', number: 0, positions: [], handBat: 'R', handPitch: 'R', isActive: true },
    fromBase as 1 | 2,
    pitcher?.handPitch ?? 'R',
    cond,
    pitcherPitches,
  )

  const snapshot = cloneState(state)
  const newHistory = [...state.history, snapshot]
  const offTeam = getCurrentTeam(state)

  if (Math.random() < rate) {
    // 盗塁成功
    const newRunners = { ...state.runners }
    delete newRunners[fromBase as 1 | 2]
    newRunners[(fromBase + 1) as 2 | 3] = runnerId
    const newStats = { ...state.playerStats }
    if (newStats[runnerId]) newStats[runnerId] = { ...newStats[runnerId], stolenBases: (newStats[runnerId].stolenBases ?? 0) + 1 }
    const log: import('../types').GameLog = {
      inning: state.inning, isTop: state.isTop, outs: state.outs,
      result: { type: 'stolenBase', batterId: offTeam.lineup[offTeam.batterIndex].playerId, pitcherId: defTeam.currentPitcherId, runnersScored: [], newRunners, outsAdded: 0, log: `${runner?.name ?? '?'} 盗塁成功` },
      scoreBefore: state.score,
    }
    return { ...state, runners: newRunners, playerStats: newStats, logs: [...state.logs, log], history: newHistory }
  } else {
    // 盗塁死
    const newRunners = { ...state.runners }
    delete newRunners[fromBase as 1 | 2]
    const newOuts = state.outs + 1
    let newInning = state.inning, newIsTop = state.isTop
    let finalOuts = newOuts, finalRunners = newRunners
    if (newOuts >= 3) {
      finalOuts = 0; finalRunners = {}
      if (!state.isTop) { newInning++; newIsTop = true } else { newIsTop = false }
    }
    let isFinished = false, winner: GameState['winner'] = null
    if (newInning > 9) { isFinished = true }
    if (isFinished) winner = state.score.home > state.score.away ? 'home' : state.score.away > state.score.home ? 'away' : 'draw'
    const log: import('../types').GameLog = {
      inning: state.inning, isTop: state.isTop, outs: state.outs,
      result: { type: 'caughtStealing', batterId: offTeam.lineup[offTeam.batterIndex].playerId, pitcherId: defTeam.currentPitcherId, runnersScored: [], newRunners: finalRunners, outsAdded: 1, log: `${runner?.name ?? '?'} 盗塁死` },
      scoreBefore: state.score,
    }
    return { ...state, outs: finalOuts, runners: finalRunners, inning: newInning, isTop: newIsTop, logs: [...state.logs, log], history: newHistory, isFinished, winner }
  }
}

/** Core function: simulate exactly one plate appearance and return the new GameState */
export function stepAtBat(state: GameState, sign: GameSign = 'none'): GameState {
  if (state.isFinished) return state

  // イニング開始時に自動投手交代を適用
  const stateAfterSub = applyAutoSubstitutions(state)

  const s = stateAfterSub

  // Snapshot history before this PA
  const snapshot = cloneState(s)
  const newHistory = [...s.history, snapshot]

  const offTeam = getCurrentTeam(s)
  const defTeam = getDefendingTeam(s)

  const batter = getPlayer(offTeam.lineup[offTeam.batterIndex].playerId)
  const pitcher = getPlayer(defTeam.currentPitcherId)

  const batterCondition = s.playerConditions?.[batter.id] ?? 0
  const pitcherCondition = s.playerConditions?.[pitcher.id] ?? 0
  const pitcherPitches = s.pitchCounts?.[pitcher.id] ?? 0
  const probs = calculateAtBatProbabilities(batter, pitcher, s.runners, batterCondition, pitcherCondition, pitcherPitches, sign, s.outs)
  const rawResult = rollAtBatResult(probs)
  // 守備イベント（エラー/ファインプレー）を確率的に適用
  const resultType = applyFieldingEvent(rawResult, defTeam)

  const { newRunners, scored } = advanceRunners(s.runners, resultType, batter.id)

  const outsAdded = resultType === 'doublePlay' ? 2
    : isBatterOut(resultType) ? 1
    : 0

  const result: AtBatResult = {
    type: resultType,
    batterId: batter.id,
    pitcherId: pitcher.id,
    runnersScored: scored,
    newRunners,
    outsAdded,
    log: resultLabel(resultType, batter.name, pitcher.name),
  }

  // Build new score
  const newScore = { ...s.score }
  const rbiCount = scored.length
  if (s.isTop) newScore.away += scored.length
  else newScore.home += scored.length

  // Advance batter index
  const newBatterIndex = (offTeam.batterIndex + 1) % 9

  // Update outs
  const newOuts = s.outs + outsAdded

  // Update inning scores
  const newInningScores = s.inningScores.map(is => {
    if (is.inning !== s.inning) return is
    if (s.isTop) return { ...is, away: (is.away ?? 0) + scored.length }
    return { ...is, home: (is.home ?? 0) + scored.length }
  })

  const log: import('../types').GameLog = {
    inning: s.inning,
    isTop: s.isTop,
    outs: s.outs,
    result,
    scoreBefore: { ...s.score },
  }

  // Estimate pitch count for this at-bat
  const pitchesThisAB: Record<string, number> = {
    strikeout: 6, walk: 5, hitByPitch: 3,
    homeRun: 4, single: 4, double: 4, triple: 4,
    groundOut: 4, flyOut: 4, doublePlay: 4,
    sacrificeHit: 3, sacrificeFly: 4,
  }
  const newPitchCounts = { ...s.pitchCounts }
  newPitchCounts[pitcher.id] = (newPitchCounts[pitcher.id] ?? 0) + (pitchesThisAB[resultType] ?? 4)

  // Clone stats and update
  const newPlayerStats = { ...s.playerStats }
  for (const [k, v] of Object.entries(newPlayerStats)) {
    newPlayerStats[k] = { ...v }
  }
  updateStats(newPlayerStats, batter.id, pitcher.id, result, rbiCount)

  // Update offensive team state
  const newOffTeam: GameTeamState = {
    ...offTeam,
    batterIndex: newBatterIndex,
  }

  let newInning = s.inning
  let newIsTop = s.isTop
  let newRunnersState = newOuts >= 3 ? {} : newRunners
  let newOutsState = newOuts >= 3 ? 0 : newOuts

  if (newOuts >= 3) {
    // Half-inning over
    if (!s.isTop) {
      newInning++
      newIsTop = true
    } else {
      newIsTop = false
    }
  }

  // Assign updated teams
  let newHomeTeam = s.homeTeam
  let newAwayTeam = s.awayTeam
  if (s.isTop) {
    newAwayTeam = newOffTeam
  } else {
    newHomeTeam = newOffTeam
  }

  // Check game over
  let isFinished = false
  let winner: GameState['winner'] = null

  // サヨナラ: 9回以降の裏でホームチームがリードを奪った
  if (!s.isTop && s.inning >= 9 && scored.length > 0 && newScore.home > newScore.away) {
    isFinished = true
  }
  // 9回以降の表終了時: 後攻がすでにリードなら裏の攻撃は不要
  if (s.isTop && newOuts >= 3 && s.inning >= 9 && newScore.home > newScore.away) {
    isFinished = true
  }
  // 通常終了: 9回裏終了（newInning が 10 になる）
  if (newInning > 9) {
    isFinished = true
  }

  if (isFinished) {
    if (newScore.home > newScore.away) winner = 'home'
    else if (newScore.away > newScore.home) winner = 'away'
    else winner = 'draw'
  }

  return {
    ...s,
    inning: newInning,
    isTop: newIsTop,
    outs: newOutsState,
    runners: newRunnersState,
    score: newScore,
    inningScores: newInningScores,
    homeTeam: newHomeTeam,
    awayTeam: newAwayTeam,
    logs: [...s.logs, log],
    playerStats: newPlayerStats,
    pitchCounts: newPitchCounts,
    history: newHistory,
    isFinished,
    winner,
  }
}

/** Simulate until the inning changes */
export function stepInning(state: GameState): GameState {
  if (state.isFinished) return state
  const startInning = state.inning
  const startIsTop = state.isTop
  let s = state
  while (!s.isFinished && s.inning === startInning && s.isTop === startIsTop) {
    s = stepAtBat(s)
  }
  return s
}

/** Simulate the entire game */
export function simulateGame(state: GameState): GameState {
  let s = state
  while (!s.isFinished) {
    s = stepAtBat(s)
  }
  return s
}

/** Intentional walk: batter goes directly to 1st base without pitching */
export function tryIntentionalWalk(state: GameState): GameState {
  if (state.isFinished) return state

  const s = state
  const snapshot = cloneState(s)
  const newHistory = [...s.history, snapshot]
  const offTeam = getCurrentTeam(s)
  const defTeam = getDefendingTeam(s)

  const batter = getPlayer(offTeam.lineup[offTeam.batterIndex].playerId)
  const pitcher = getPlayer(defTeam.currentPitcherId)

  const { newRunners, scored } = advanceRunners(s.runners, 'walk', batter.id)
  const rbiCount = scored.length

  const newScore = { ...s.score }
  if (s.isTop) newScore.away += rbiCount
  else newScore.home += rbiCount

  const newInningScores = s.inningScores.map(is => {
    if (is.inning !== s.inning) return is
    if (s.isTop) return { ...is, away: (is.away ?? 0) + rbiCount }
    return { ...is, home: (is.home ?? 0) + rbiCount }
  })

  const result: AtBatResult = {
    type: 'walk',
    batterId: batter.id,
    pitcherId: pitcher.id,
    runnersScored: scored,
    newRunners,
    outsAdded: 0,
    log: `${batter.name} 敬遠`,
  }

  const log: import('../types').GameLog = {
    inning: s.inning, isTop: s.isTop, outs: s.outs,
    result,
    scoreBefore: { ...s.score },
  }

  // 敬遠は1球カウント
  const newPitchCounts = { ...s.pitchCounts }
  newPitchCounts[pitcher.id] = (newPitchCounts[pitcher.id] ?? 0) + 1

  const newPlayerStats = { ...s.playerStats }
  for (const [k, v] of Object.entries(newPlayerStats)) newPlayerStats[k] = { ...v }
  updateStats(newPlayerStats, batter.id, pitcher.id, result, rbiCount)

  const newBatterIndex = (offTeam.batterIndex + 1) % 9
  const newOffTeam = { ...offTeam, batterIndex: newBatterIndex }
  let newHomeTeam = s.homeTeam
  let newAwayTeam = s.awayTeam
  if (s.isTop) newAwayTeam = newOffTeam
  else newHomeTeam = newOffTeam

  let isFinished = false
  let winner: GameState['winner'] = null
  if (!s.isTop && s.inning >= 9 && rbiCount > 0 && newScore.home > newScore.away) {
    isFinished = true
  }
  if (isFinished) {
    winner = newScore.home > newScore.away ? 'home' : newScore.away > newScore.home ? 'away' : 'draw'
  }

  return {
    ...s,
    runners: newRunners,
    score: newScore,
    inningScores: newInningScores,
    homeTeam: newHomeTeam,
    awayTeam: newAwayTeam,
    logs: [...s.logs, log],
    playerStats: newPlayerStats,
    pitchCounts: newPitchCounts,
    history: newHistory,
    isFinished,
    winner,
  }
}

/** Rewind to the previous plate appearance */
export function rewindOneAtBat(state: GameState): GameState {
  if (state.history.length === 0) return state
  const prev = state.history[state.history.length - 1]
  return {
    ...prev,
    history: state.history.slice(0, -1),
  } as GameState
}

/** Rewind to start of current half-inning */
export function rewindToInningStart(state: GameState): GameState {
  const targetInning = state.inning
  const targetIsTop = state.isTop
  let s = state
  while (
    s.history.length > 0 &&
    s.history[s.history.length - 1].inning === targetInning &&
    s.history[s.history.length - 1].isTop === targetIsTop
  ) {
    s = rewindOneAtBat(s)
  }
  return s
}
