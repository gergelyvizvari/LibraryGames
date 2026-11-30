# Writes src/kit/voiceClips.ts from scripts/voice/manifest.<locale>.json (shown text → file).
# A shown text starting with "~" is a pattern line and goes to VOICE_LIKE.
import json
out=['/**',
' * Recorded voice lines: the exact text (as the game shows it) → its file in public/voice/<locale>/. Made with',
' * ElevenLabs in the monster\'s own voice; see scripts/voice (build_map.py writes this file).',
' */']
clips={};like={}
for loc in ['hu','en']:
    m=json.load(open(f'scripts/voice/manifest.{loc}.json'))
    clips[loc]={k:v for k,v in m.items() if not k.startswith('~')}
    like[loc]={k[1:]:v for k,v in m.items() if k.startswith('~')}
def obj(d):
    return '{\n'+''.join(f'  {l}: {{\n'+''.join(f'    {json.dumps(k,ensure_ascii=False)}: {json.dumps(v)},\n' for k,v in d[l].items())+'  },\n' for l in d)+'}'
out.append('export const VOICE_CLIPS: Record<string, Record<string, string>> = '+obj(clips))
out.append('')
out.append('/** Lines with many versions, said with one general recording: the shown text with {placeholders} → file. */')
out.append('export const VOICE_LIKE: Record<string, Record<string, string>> = '+obj(like))
open('src/kit/voiceClips.ts','w').write('\n'.join(out)+'\n')
