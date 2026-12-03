export const EXAM_CONFIG = {
  questionCount: 40, // confirmé par Alfred le 2026-11-04 (examen du Sénégal)
  timerSeconds: 30, // confirmé par Alfred le 2026-11-06 (20 s trop court avec photo ou double question)
  maxFaults: 5,
  passThresholdPct: 80,
} as const

/**
 * Quotas fixes par famille sur 40 (décision Alfred 2026-12-02, handoff 77) : l'examen pèse
 * plus sur les décisions en situation (priorités, signalisation) que sur la connaissance.
 * Préfixes de chapitre : "t01-c02" = ce chapitre, "t04" = tout le thème.
 */
export const EXAM_FAMILIES: readonly { id: string; prefixes: readonly string[]; quota: number }[] = [
  { id: 'priorites', prefixes: ['t01-c02'], quota: 7 },
  { id: 'signalisation', prefixes: ['t01-c01'], quota: 8 },
  { id: 'circulation', prefixes: ['t01-c03', 't01-c05', 't01-c06'], quota: 6 },
  { id: 'vitesse', prefixes: ['t01-c04'], quota: 2 },
  { id: 'usagers', prefixes: ['t04'], quota: 4 },
  { id: 'conducteur-route', prefixes: ['t02', 't03'], quota: 7 },
  { id: 'vehicule-secours', prefixes: ['t05', 't06', 't07', 't08', 't09', 't10'], quota: 6 },
]
