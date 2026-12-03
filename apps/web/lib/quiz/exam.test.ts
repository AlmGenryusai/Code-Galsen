import { describe, it, expect } from 'vitest'
import { examFamily, pickExamQuestions, scoreByTheme, targetScore, stepCorrection } from './exam'
import { EXAM_FAMILIES } from './exam-config'
import type { QuestionV2 } from './types'

function qs(theme: string, n: number, chapter = `${theme}-c01`): QuestionV2[] {
  return Array.from({ length: n }, (_, i) => ({
    id: `${chapter}-${i}`,
    theme,
    chapter,
    parts: [{ text: '', options: [], correct: ['A'] }],
    explanation: '',
    legal_ref: null,
    legal_status: 'not_regulatory',
    status: 'draft',
  })) as QuestionV2[]
}

const countBy = (list: QuestionV2[], theme: string) => list.filter((q) => q.theme === theme).length

describe('pickExamQuestions', () => {
  it('pool vide → liste vide', () => {
    expect(pickExamQuestions([], 40)).toEqual([])
  })

  it('pool plus petit que count → tout, sans doublon', () => {
    const pool = [...qs('t01', 9), ...qs('t04', 5)]
    const out = pickExamQuestions(pool, 40)
    expect(out).toHaveLength(14)
    expect(new Set(out.map((q) => q.id)).size).toBe(14)
  })

  it('pool = count → tout', () => {
    expect(pickExamQuestions(qs('t01', 40), 40)).toHaveLength(40)
  })

  it('quotas fixes par famille sur 40', () => {
    const pool = [
      ...qs('t01', 90, 't01-c01'),
      ...qs('t01', 30, 't01-c02'),
      ...qs('t01', 20, 't01-c03'),
      ...qs('t01', 20, 't01-c04'),
      ...qs('t01', 20, 't01-c05'),
      ...qs('t01', 15, 't01-c06'),
      ...qs('t02', 30),
      ...qs('t03', 30),
      ...qs('t04', 30),
      ...qs('t05', 40),
      ...qs('t08', 30),
    ]
    const out = pickExamQuestions(pool, 40)
    expect(out).toHaveLength(40)
    expect(new Set(out.map((q) => q.id)).size).toBe(40)
    const fam = (id: string) => out.filter((q) => examFamily(q.chapter) === id).length
    expect(fam('priorites')).toBe(7)
    expect(fam('signalisation')).toBe(8)
    expect(fam('circulation')).toBe(6)
    expect(fam('vitesse')).toBe(2)
    expect(fam('usagers')).toBe(4)
    expect(fam('conducteur-route')).toBe(7)
    expect(fam('vehicule-secours')).toBe(6)
  })

  it('les quotas font 40', () => {
    expect(EXAM_FAMILIES.reduce((n, f) => n + f.quota, 0)).toBe(40)
  })

  it('famille trop petite → complétée par le reste, sans doublon', () => {
    const pool = [...qs('t01', 2, 't01-c02'), ...qs('t02', 60)]
    const out = pickExamQuestions(pool, 40)
    expect(out).toHaveLength(40)
    expect(new Set(out.map((q) => q.id)).size).toBe(40)
    expect(countBy(out, 't01')).toBe(2)
  })

  it('count ≠ 40 → quotas ramenés à count', () => {
    const pool = [...qs('t01', 50, 't01-c02'), ...qs('t01', 50, 't01-c01'), ...qs('t02', 50)]
    const out = pickExamQuestions(pool, 20)
    expect(out).toHaveLength(20)
    expect(new Set(out.map((q) => q.id)).size).toBe(20)
  })

  it('chapitre hors familles : seulement en complément', () => {
    expect(examFamily('t99-c01')).toBeNull()
    expect(examFamily('t01-c02')).toBe('priorites')
    expect(examFamily('t07-c02')).toBe('vehicule-secours')
  })
})

describe('scoreByTheme', () => {
  it('compte juste/total par thème, ordre taxonomie', () => {
    const out = scoreByTheme([
      { theme: 't04', correct: true },
      { theme: 't01', correct: true },
      { theme: 't01', correct: false },
      { theme: 't04', correct: false },
      { theme: 't04', correct: false },
    ])
    expect(out).toEqual([
      { theme: 't01', correct: 1, total: 2 },
      { theme: 't04', correct: 1, total: 3 },
    ])
  })

  it('aucune réponse → vide', () => {
    expect(scoreByTheme([])).toEqual([])
  })
})

describe('targetScore', () => {
  it('80 % arrondi au-dessus', () => {
    expect(targetScore(40)).toBe(32)
    expect(targetScore(14)).toBe(12)
  })
})

describe('stepCorrection', () => {
  it('Suivant traverse les 40 questions puis ferme', () => {
    let i: number | null = 0
    const seen = [0]
    while ((i = stepCorrection(i, 40, 1)) !== null) seen.push(i)
    expect(seen).toEqual(Array.from({ length: 40 }, (_, k) => k))
  })

  it('Précédent revient jusqu’à 0 sans passer en négatif', () => {
    let i = 39
    for (let k = 0; k < 39; k++) i = stepCorrection(i, 40, -1) as number
    expect(i).toBe(0)
    expect(stepCorrection(0, 40, -1)).toBe(0)
  })
})
