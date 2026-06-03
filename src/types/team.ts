export type League = 'central' | 'pacific'

export interface Team {
  id: string
  name: string
  shortName: string
  league: League
  color: string
  secondaryColor: string
}
