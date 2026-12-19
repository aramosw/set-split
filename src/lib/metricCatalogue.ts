// The derived test metrics the user can choose (TEST-6): swim metrics are tied to a stroke and lift
// metrics to a lift test; each names the tests it needs, so the Plan tab can say which are missing.
// The values are worked out in testMetrics.ts.
import type { SessionTemplate, TemplateTest, TestMetricDef } from '../db/types'

export type MetricDef = TestMetricDef
export type MetricKind = MetricDef['kind']

/** The kinds on offer, in the order the Add Metric select lists them; `lift` kinds take a lift, not a stroke. */
export const METRIC_KINDS: Array<{ kind: MetricKind; name: string; lift?: boolean }> = [
  { kind: 'aerobicIndex', name: '200 ÷ 50 Pace Ratio' },
  { kind: 'css', name: 'CSS' },
  { kind: 'cssShort', name: 'CSS (200 + 100)' },
  { kind: 'e1rm', name: 'e1RM (Lift)', lift: true },
  { kind: 'maxReps', name: 'Max Reps (Lift)', lift: true },
]

export const isLiftMetric = (kind: MetricKind): boolean => kind === 'e1rm' || kind === 'maxReps'

export const METRIC_STROKES = ['free', 'breast', 'back', 'fly', 'IM'] as const

/** What the app showed before metrics could be chosen: CSS and the breaststroke 200 ÷ 50 pace ratio. */
export const DEFAULT_METRICS: MetricDef[] = [
  { id: 'css-free', kind: 'css', stroke: 'free' },
  { id: 'aerobicIndex-breast', kind: 'aerobicIndex', stroke: 'breast' },
]

const slug = (text: string) => text.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')

/** "css-free"; for a lift metric, "e1rm-back-squat". */
export const metricId = (kind: MetricKind, strokeOrLift: string): string =>
  `${kind}-${isLiftMetric(kind) ? slug(strokeOrLift) : strokeOrLift}`

/** The same lift, whatever the capitals or spacing: "Pull-Up" and "pull-up". */
export const sameLift = (a: string, b: string): boolean => slug(a) === slug(b)

/** "free" → "Free"; "IM" stays. */
export function strokeName(stroke: string): string {
  return stroke === 'IM' ? 'IM' : stroke.charAt(0).toUpperCase() + stroke.slice(1)
}

/** "CSS" for freestyle, "Breast CSS" otherwise; "CSS (200 + 100)"; "Free 200 ÷ 50 Pace Ratio"; "Back Squat e1RM". */
export function metricLabel(def: Pick<MetricDef, 'kind' | 'stroke' | 'lift'>): string {
  if (def.kind === 'e1rm') return `${def.lift ?? 'Lift'} e1RM`
  if (def.kind === 'maxReps') return `${def.lift ?? 'Lift'} Max Reps`
  const prefix = def.stroke === 'free' ? '' : `${strokeName(def.stroke)} `
  if (def.kind === 'css') return `${prefix}CSS`
  if (def.kind === 'cssShort') return `${prefix}CSS (200 + 100)`
  // Stored as 'aerobicIndex', its first name; the ratio says what it is.
  return `${strokeName(def.stroke)} 200 ÷ 50 Pace Ratio`
}

/** A swim (distance and stroke) or a lift (by name) that a metric is worked out from. */
export interface MetricNeed {
  distanceM?: number
  stroke?: string
  lift?: string
  /** "200 Free", or the lift's name, as a test is named. */
  label: string
}

/** A swim need, which can be added to a test session from the Plan tab. */
export type SwimNeed = MetricNeed & { distanceM: number; stroke: string }

const need = (distanceM: number, stroke: string): SwimNeed => ({ distanceM, stroke, label: `${distanceM} ${strokeName(stroke)}` })

/**
 * The tests a metric is worked out from, in the order its formula takes them.
 * - CSS = 200 / (T400 − T200).
 * - CSS (200 + 100) = 100 / (T200 − T100): runs faster than the 400 + 200 CSS, so the two stay apart.
 * - 200 ÷ 50 pace ratio = (T200 ÷ 4) ÷ best 50.
 * - e1RM and max reps: the lift test of that name.
 */
export function metricNeeds(def: Pick<MetricDef, 'kind' | 'stroke' | 'lift'>): MetricNeed[] {
  if (isLiftMetric(def.kind)) return [{ lift: def.lift ?? '', label: def.lift ?? 'Lift' }]
  if (def.kind === 'css') return [need(400, def.stroke), need(200, def.stroke)]
  if (def.kind === 'cssShort') return [need(200, def.stroke), need(100, def.stroke)]
  return [need(200, def.stroke), need(50, def.stroke)]
}

export const isSwimNeed = (n: MetricNeed): n is SwimNeed => n.lift === undefined

/** Whether a test is what a metric needs: a swim of the same stroke and distance, or the lift of that name. */
export function meetsNeed(test: TemplateTest, n: MetricNeed): boolean {
  if (n.lift !== undefined) return test.kind === 'lift' && sameLift(test.label, n.lift)
  return test.kind === 'swim' && test.stroke === n.stroke && test.distanceM === n.distanceM
}

/**
 * The lift tests a lift metric can be chosen for, by name, from test sessions not archived. e1RM
 * needs a loaded lift: a bodyweight lift's added load alone says nothing about its 1RM.
 */
export function liftChoices(kind: MetricKind, templates: SessionTemplate[], tests: TemplateTest[]): string[] {
  const live = new Set(templates.filter((t) => t.kind === 'test' && !t.archived).map((t) => t.id))
  const names: string[] = []
  for (const t of [...tests].sort((a, b) => a.order - b.order)) {
    if (t.kind !== 'lift' || !live.has(t.templateId) || (kind === 'e1rm' && t.bodyweight)) continue
    if (!names.some((n) => sameLift(n, t.label))) names.push(t.label)
  }
  return names
}

export interface MetricCoverage {
  def: MetricDef
  needs: Array<{ need: MetricNeed; sessions: SessionTemplate[] }>
  /** True when every test it needs is in some test session. */
  covered: boolean
}

/** For each metric, the test sessions (not archived) holding each test it needs; none means it's missing. */
export function metricCoverage(defs: MetricDef[], templates: SessionTemplate[], tests: TemplateTest[]): MetricCoverage[] {
  const sessions = templates.filter((t) => t.kind === 'test' && !t.archived)
  return defs.map((def) => {
    const needs = metricNeeds(def).map((n) => ({
      need: n,
      sessions: sessions.filter((s) => tests.some((t) => t.templateId === s.id && meetsNeed(t, n))),
    }))
    return { def, needs, covered: needs.every((n) => n.sessions.length > 0) }
  })
}
