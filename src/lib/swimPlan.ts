// Planned swim sets for one session: the template, with this week's changes applied (SWIM-1).
import type { PlannedSession, SwimBlockType, SwimSetOverride, TemplateSwimSet } from '../db/types'
import { formatSwimTime } from './swimTime'

/** Block types, in the order the type picker offers them. */
export const BLOCK_TYPES: SwimBlockType[] = ['warmup', 'technique', 'speed', 'aerobic', 'anaerobic', 'kick', 'pull', 'cooldown', 'other']

export const BLOCK_LABEL: Record<SwimBlockType, string> = {
  warmup: 'Warm-Up',
  technique: 'Technique',
  speed: 'Speed',
  aerobic: 'Aerobic',
  anaerobic: 'Anaerobic',
  kick: 'Kick',
  pull: 'Pull',
  cooldown: 'Cool-Down',
  other: 'Other',
}

/** A stored section as a block type: older rows said 'main' for an aerobic set; anything unknown is 'other'. */
export function blockType(section: string): SwimBlockType {
  if (section === 'main') return 'aerobic'
  return (BLOCK_TYPES as string[]).includes(section) ? (section as SwimBlockType) : 'other'
}

export function blockLabel(section: string): string {
  return BLOCK_LABEL[blockType(section)]
}

// Before blocks, sets were numbered within each section and shown in this section order.
const LEGACY_ORDER: string[] = ['warmup', 'technique', 'speed', 'main', 'kick', 'cooldown']
const legacyIndex = (section: string) => {
  const i = LEGACY_ORDER.indexOf(section)
  return i === -1 ? LEGACY_ORDER.length : i
}

/**
 * One template's blocks in order. Older templates numbered sets within each section, so their
 * orders repeat; those keep the old section order until the blocks are reordered in the editor.
 */
export function orderBlocks<T extends Pick<TemplateSwimSet, 'section' | 'order'>>(sets: T[]): T[] {
  const legacy = new Set(sets.map((s) => s.order)).size !== sets.length
  return [...sets].sort((a, b) => (legacy ? legacyIndex(a.section) - legacyIndex(b.section) : 0) || a.order - b.order)
}

export const STROKES = ['free', 'breast', 'back', 'fly', 'IM', 'choice'] as const

/** Timed blocks (speed, aerobic, anaerobic) open in Summary entry; the rest open "as planned" (SWIM-4). */
export function isTimedBlock(section: string): boolean {
  const t = blockType(section)
  return t === 'speed' || t === 'aerobic' || t === 'anaerobic'
}

export interface PlannedSwimSet extends TemplateSwimSet {
  /** True when this planned session changes the template set. */
  overridden: boolean
}

export function effectiveSwimSet(set: TemplateSwimSet, override?: SwimSetOverride): PlannedSwimSet {
  const o = override ?? {}
  const has = (k: keyof SwimSetOverride) => o[k] !== undefined && o[k] !== ''
  return {
    ...set,
    section: blockType(set.section),
    reps: has('reps') ? o.reps! : set.reps,
    distanceM: has('distanceM') ? o.distanceM! : set.distanceM,
    description: has('description') ? o.description! : set.description,
    target: has('target') ? o.target : set.target,
    overridden: (['reps', 'distanceM', 'description', 'target'] as const).some(has),
  }
}

/** The template's blocks in order, with overrides applied and blocks left out this week dropped. */
export function plannedSwimSets(
  planned: Pick<PlannedSession, 'templateId' | 'swimOverrides'>,
  sets: TemplateSwimSet[],
): PlannedSwimSet[] {
  return orderBlocks(sets.filter((s) => s.templateId === planned.templateId))
    .filter((s) => !planned.swimOverrides?.[s.id]?.omit)
    .map((s) => effectiveSwimSet(s, planned.swimOverrides?.[s.id]))
}

/** "12 × 50 m breast", "300 m free"; a set with no distance (timed, like vertical kick): "4 reps". */
export function formatVolume(set: Pick<TemplateSwimSet, 'reps' | 'distanceM' | 'stroke'>): string {
  const stroke = set.stroke ? ` ${set.stroke}` : ''
  if (!set.distanceM) return `${set.reps} rep${set.reps === 1 ? '' : 's'}${stroke}`
  return set.reps > 1 ? `${set.reps} × ${set.distanceM} m${stroke}` : `${set.distanceM} m${stroke}`
}

/** "12 × 50 m breast · 20 s rest · RPE 6–7" */
export function formatSwimSet(set: Pick<TemplateSwimSet, 'reps' | 'distanceM' | 'stroke' | 'restS' | 'intervalS' | 'target'>): string {
  const parts = [formatVolume(set)]
  if (set.intervalS) parts.push(`@ ${formatSwimTime(set.intervalS)}`)
  else if (set.restS) parts.push(`${set.restS} s rest`)
  if (set.target) parts.push(set.target)
  return parts.join(' · ')
}

export function totalDistance(sets: Array<Pick<TemplateSwimSet, 'reps' | 'distanceM'>>): number {
  return sets.reduce((sum, s) => sum + s.reps * s.distanceM, 0)
}

/** Key lines for a session card (DASH-3): the timed blocks, then the other block types in order. */
export function swimLines(
  planned: Pick<PlannedSession, 'templateId' | 'swimOverrides'>,
  sets: TemplateSwimSet[],
): string[] {
  const list = plannedSwimSets(planned, sets)
  if (list.length === 0) return []
  const lines = list.filter((s) => isTimedBlock(s.section)).map((s) => `${blockLabel(s.section)}: ${formatVolume(s)}`)
  const others = [...new Set(list.filter((s) => !isTimedBlock(s.section)).map((s) => blockLabel(s.section).toLowerCase()))]
  if (others.length) lines.push(`+ ${others.join(', ')}`)
  lines.push(`≈ ${totalDistance(list).toLocaleString('en-GB')} m`)
  return lines
}

/**
 * A set's name, from the wording convention "Name · equipment or start · cue": the first part,
 * plus fins or no fins when that's the second ("UDK · no fins"), since that changes the counts.
 */
export function swimSetName(description: string): string {
  const [name = '', second = ''] = description.split(' · ').map((p) => p.trim())
  return /^(no )?fins$/i.test(second) ? `${name} · ${second}` : name
}

/** Race-pace sets ("Race-pace 25s · …") record the reps held on target before the first miss. */
export function isRacePace(description: string): boolean {
  return /^race[- ]?pace/i.test(description.trim())
}

/** Race-pace lives: a miss sits out the next rep; the third miss ends the set. */
export const RACE_PACE_LIVES = 3

export interface RacePaceResult {
  /** Reps on target. */
  made: number
  /** Reps swum (made + missed); sat-out reps don't count. */
  swum: number
  /** The rep the third miss ended the set on. */
  stoppedAt?: number
}

/**
 * A race-pace set of `reps` from the reps missed: 14, 16, 18 of 20 → reps 15 and 17 sat out, the
 * set stops at 18, so 16 swum and 13 made. Misses past the last life or the set are ignored.
 */
export function racePaceResult(reps: number, misses: number[]): RacePaceResult {
  const sorted = [...new Set(misses)].filter((m) => m >= 1 && m <= reps).sort((a, b) => a - b).slice(0, RACE_PACE_LIVES)
  const stoppedAt = sorted.length === RACE_PACE_LIVES ? sorted[RACE_PACE_LIVES - 1] : undefined
  const end = stoppedAt ?? reps
  const satOut = sorted.slice(0, RACE_PACE_LIVES - 1).filter((m) => m + 1 <= end).length
  const swum = end - satOut
  return { made: swum - sorted.length, swum, stoppedAt }
}

/** Kick sets and UDK count kicks; everything else counts strokes. */
export function countsKicks(name: string): boolean {
  return /\b(udk|kick)/i.test(name)
}
