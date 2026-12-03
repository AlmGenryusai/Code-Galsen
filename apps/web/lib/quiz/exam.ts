// Tirage et score de l'examen blanc — fonctions pures
import { EXAM_CONFIG, EXAM_FAMILIES } from './exam-config'
import { TAXONOMY } from './taxonomy'
import type { QuestionV2 } from './types'

function shuffle<T>(arr: T[], rng: () => number): T[] {
  const a = [...arr]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

/** Famille d'une question selon son chapitre, ou null si aucune ne la couvre. */
export function examFamily(chapter: string): string | null {
  const f = EXAM_FAMILIES.find((f) => f.prefixes.some((p) => chapter === p || chapter.startsWith(`${p}-`)))
  return f ? f.id : null
}

/** Quotas ramenés à `count` (plus fort reste) quand count ≠ somme des quotas. */
function scaledQuotas(count: number): Map<string, number> {
  const total = EXAM_FAMILIES.reduce((n, f) => n + f.quota, 0)
  const shares = EXAM_FAMILIES.map((f) => {
    const exact = (count * f.quota) / total
    return { id: f.id, quota: Math.floor(exact), frac: exact - Math.floor(exact) }
  })
  let left = count - shares.reduce((n, s) => n + s.quota, 0)
  for (const s of [...shares].sort((a, b) => b.frac - a.frac)) {
    if (left <= 0) break
    s.quota += 1
    left -= 1
  }
  return new Map(shares.map((s) => [s.id, s.quota]))
}

/**
 * Tire `count` questions par quotas fixes de famille (EXAM_FAMILIES).
 * Famille trop petite → le manque est comblé au hasard dans le reste du pool.
 * Si le pool en contient moins que `count`, on prend tout. Ordre final mélangé.
 */
export function pickExamQuestions(
  pool: QuestionV2[],
  count: number = EXAM_CONFIG.questionCount,
  rng: () => number = Math.random,
): QuestionV2[] {
  if (pool.length <= count) return shuffle(pool, rng)

  const byFamily = new Map<string | null, QuestionV2[]>()
  for (const q of pool) {
    const f = examFamily(q.chapter)
    byFamily.set(f, [...(byFamily.get(f) ?? []), q])
  }

  const quotas = scaledQuotas(count)
  const picked: QuestionV2[] = []
  const rest: QuestionV2[] = []
  for (const [f, qs] of byFamily) {
    const mixed = shuffle(qs, rng)
    const n = f === null ? 0 : (quotas.get(f) ?? 0)
    picked.push(...mixed.slice(0, n))
    rest.push(...mixed.slice(n))
  }
  picked.push(...shuffle(rest, rng).slice(0, count - picked.length))
  return shuffle(picked, rng)
}

export interface ThemeScore {
  theme: string
  correct: number
  total: number
}

/** Score par thème, dans l'ordre de la taxonomie. Thèmes sans question absents. */
export function scoreByTheme(items: { theme: string; correct: boolean }[]): ThemeScore[] {
  const map = new Map<string, ThemeScore>()
  for (const it of items) {
    const s = map.get(it.theme) ?? { theme: it.theme, correct: 0, total: 0 }
    s.total += 1
    if (it.correct) s.correct += 1
    map.set(it.theme, s)
  }
  const rank = (id: string) => {
    const i = TAXONOMY.findIndex((t) => t.id === id)
    return i === -1 ? TAXONOMY.length : i
  }
  return Array.from(map.values()).sort((a, b) => rank(a.theme) - rank(b.theme))
}

/** Nombre de bonnes réponses visé pour `total` questions (arrondi au-dessus). */
export function targetScore(total: number): number {
  return Math.ceil((total * EXAM_CONFIG.passThresholdPct) / 100)
}

/** Navigation de la feuille Correction : index suivant, ou null après la dernière question (retour au débrief). */
export function stepCorrection(index: number, total: number, dir: 1 | -1): number | null {
  const next = index + dir
  if (next >= total) return null
  return Math.max(0, next)
}
