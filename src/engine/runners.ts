import type { Runners, AtBatResultType } from '../types'

function rand(p: number) { return Math.random() < p }

export function advanceRunners(
  runners: Runners,
  result: AtBatResultType,
  batterId: string,
): { newRunners: Runners; scored: string[] } {
  const scored: string[] = []
  let newRunners: Runners = {}

  switch (result) {
    case 'homeRun':
      if (runners[1]) scored.push(runners[1])
      if (runners[2]) scored.push(runners[2])
      if (runners[3]) scored.push(runners[3])
      scored.push(batterId)
      break

    case 'triple':
      if (runners[1]) scored.push(runners[1])
      if (runners[2]) scored.push(runners[2])
      if (runners[3]) scored.push(runners[3])
      newRunners = { 3: batterId }
      break

    case 'double':
      if (runners[3]) scored.push(runners[3])
      if (runners[2]) scored.push(runners[2])
      if (runners[1]) {
        if (rand(0.70)) scored.push(runners[1])
        else newRunners[3] = runners[1]
      }
      newRunners[2] = batterId
      break

    case 'single':
      if (runners[3]) scored.push(runners[3])
      if (runners[2]) {
        if (rand(0.80)) scored.push(runners[2])
        else newRunners[3] = runners[2]
      }
      if (runners[1]) {
        // Try to advance to 3rd if no runner there
        if (!newRunners[3] && rand(0.25)) newRunners[3] = runners[1]
        else newRunners[2] = runners[1]
      }
      newRunners[1] = batterId
      break

    case 'walk':
    case 'hitByPitch':
      // Force advance
      if (runners[1] && runners[2] && runners[3]) {
        scored.push(runners[3])
        newRunners = { 1: batterId, 2: runners[1], 3: runners[2] }
      } else if (runners[1] && runners[2]) {
        newRunners = { 1: batterId, 2: runners[1], 3: runners[2] }
      } else if (runners[1]) {
        newRunners = { 1: batterId, 2: runners[1] }
        if (runners[3]) newRunners[3] = runners[3]
      } else {
        newRunners = { 1: batterId }
        if (runners[2]) newRunners[2] = runners[2]
        if (runners[3]) newRunners[3] = runners[3]
      }
      break

    case 'sacrificeHit':
      // バント：全走者1塁進塁、3塁走者は生還
      if (runners[3]) scored.push(runners[3])
      if (runners[2]) newRunners[3] = runners[2]
      if (runners[1]) newRunners[2] = runners[1]
      break

    case 'sacrificeFly':
      // Fly out; runner on 3rd scores
      if (runners[3]) scored.push(runners[3])
      if (runners[1]) newRunners[1] = runners[1]
      if (runners[2]) newRunners[2] = runners[2]
      break

    case 'doublePlay':
      // Runner on 1st out + batter out; other runners advance
      if (runners[2]) newRunners[3] = runners[2]
      if (runners[3]) scored.push(runners[3])
      break

    case 'groundOut':
      // Runners hold (occasionally advance 1 base if <2 outs, handled by caller)
      newRunners = { ...runners }
      break

    case 'flyOut':
    case 'strikeout':
    case 'finePlay':   // ファインプレー：走者動かず
      newRunners = { ...runners }
      break

    case 'error':
      // エラー出塁：単打と同様に走者進塁（ヒットではない）
      if (runners[3]) scored.push(runners[3])
      if (runners[2]) {
        if (rand(0.70)) scored.push(runners[2])
        else newRunners[3] = runners[2]
      }
      if (runners[1]) newRunners[2] = runners[1]
      newRunners[1] = batterId
      break
  }

  return { newRunners, scored }
}
