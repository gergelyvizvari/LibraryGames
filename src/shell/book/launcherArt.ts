// Dynamically import all family-v2 launcher assets
const familyAssets = import.meta.glob<{ default: string }>(
  './art/launcher/family-v2/*.webp',
  { eager: true }
)

// Extract game ID from file path (e.g., './art/launcher/family-v2/lights-out.webp' → 'lights-out')
const launcherArtMap: Record<string, string> = {}
for (const [path, module] of Object.entries(familyAssets)) {
  const filename = path.split('/').pop()?.replace('.webp', '') || ''
  if (filename) {
    launcherArtMap[filename] = module.default
  }
}

export function getLauncherArt(id: string, fallback: string | undefined): string | undefined {
  return launcherArtMap[id] || fallback
}
