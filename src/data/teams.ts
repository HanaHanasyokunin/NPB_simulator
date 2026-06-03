import type { Team } from '../types'

export const teams: Team[] = [
  // Central League
  { id: 'hanshin',  name: '阪神タイガース',         shortName: '阪神', league: 'central', color: '#FFD700', secondaryColor: '#000000' },
  { id: 'giants',   name: '読売ジャイアンツ',         shortName: '巨人', league: 'central', color: '#FF6600', secondaryColor: '#000000' },
  { id: 'baystars', name: '横浜DeNAベイスターズ',    shortName: 'De', league: 'central', color: '#0044AA', secondaryColor: '#FFFFFF' },
  { id: 'dragons',  name: '中日ドラゴンズ',          shortName: '中日', league: 'central', color: '#003087', secondaryColor: '#FFFFFF' },
  { id: 'carp',     name: '広島東洋カープ',          shortName: '広島', league: 'central', color: '#CC0000', secondaryColor: '#FFFFFF' },
  { id: 'swallows', name: '東京ヤクルトスワローズ',  shortName: 'ヤク', league: 'central', color: '#004B8D', secondaryColor: '#BE0000' },
  // Pacific League
  { id: 'hawks',    name: '福岡ソフトバンクホークス', shortName: 'SB', league: 'pacific', color: '#FFD700', secondaryColor: '#000000' },
  { id: 'eagles',   name: '東北楽天ゴールデンイーグルス', shortName: '楽天', league: 'pacific', color: '#8B0000', secondaryColor: '#FFFFFF' },
  { id: 'lions',    name: '埼玉西武ライオンズ',       shortName: '西武', league: 'pacific', color: '#003288', secondaryColor: '#FFFFFF' },
  { id: 'fighters', name: '北海道日本ハムファイターズ', shortName: '日ハ', league: 'pacific', color: '#003087', secondaryColor: '#FF0000' },
  { id: 'marines',  name: '千葉ロッテマリーンズ',     shortName: 'ロッテ', league: 'pacific', color: '#000000', secondaryColor: '#8B0000' },
  { id: 'buffaloes',name: 'オリックスバファローズ',   shortName: 'Bs', league: 'pacific', color: '#003087', secondaryColor: '#C0A000' },
]

export const teamMap = new Map(teams.map(t => [t.id, t]))
