import { execSync } from 'node:child_process'

// Identifiant de build : versionne le cache du service worker (public/sw.js?v=…).
// Déterministe (commit) : la config est évaluée dans plusieurs processus pendant le build.
function commitId() {
  const sha = process.env.CF_PAGES_COMMIT_SHA || process.env.VERCEL_GIT_COMMIT_SHA
  if (sha) return sha
  try {
    return execSync('git rev-parse HEAD').toString().trim()
  } catch {
    return 'dev'
  }
}

const BUILD_ID = commitId()

/** @type {import('next').NextConfig} */
const config = {
  // Site 100 % statique (Cloudflare Pages) : aucune route serveur, l'activation passe par Supabase.
  output: 'export',
  reactStrictMode: true,
  generateBuildId: () => BUILD_ID,
  env: { NEXT_PUBLIC_BUILD_ID: BUILD_ID },
}

export default config
