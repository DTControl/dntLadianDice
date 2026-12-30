"""Bundle the game for the preview link: one page with all the code, plus the art in separate script files
(art-1.js, art-2.js, ...) published next to it, so the art can grow past the 16 MB single-page cap.
Usage: python3 tools/make_art.py && python3 tools/build_artifact.py [out_dir]
Publish out_dir/ladiandice.html with the art-N.js files as supporting files (each file must stay under 16 MB)."""
import hashlib, os, sys
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__))) + '/'
OUT = (sys.argv[1] if len(sys.argv) > 1 else R + 'build').rstrip('/') + '/'
os.makedirs(OUT, exist_ok=True)
CHUNK = 5_000_000
css = open(R + 'css/style.css').read()
head = '''<meta charset="utf-8">
<title>LadianDice</title>
<meta name="claude:viewport-fit-sides" content="cover">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Bangers&family=VT323&family=Jacquard+24&family=Pixelify+Sans:wght@400;600;700&family=Cinzel:wght@400;700;900&family=Grenze+Gotisch:wght@400;600;800&family=Inter:wght@400;600;700&family=JetBrains+Mono:wght@400;600;700&display=swap">
'''
out = head + '<style>\n' + css + '\n</style>\n<main id="app"></main>\n'
out += '<script src="https://cdn.jsdelivr.net/npm/three@0.128.0/build/three.min.js"></script>\n<script src="https://cdn.jsdelivr.net/npm/cannon@0.6.2/build/cannon.min.js"></script>\n'
# the art: js/artdata.js is one entry per line; split it into chunks that fill the shared ART_DATA
out += '<script>\nvar ART_DATA = {};\nfunction art(path) { if (typeof artSwap === \'function\') path = artSwap(path); return (path && ART_DATA[path]) || path; }\n</script>\n'
entries = [l for l in open(R + 'js/artdata.js').read().split('\n') if l.startswith("  '")]
chunks, cur, size = [], [], 0
for l in entries:
    if cur and size + len(l) > CHUNK: chunks.append(cur); cur, size = [], 0
    cur.append(l); size += len(l)
if cur: chunks.append(cur)
for f in os.listdir(OUT):
    if f.startswith('art-') and f.endswith('.js'): os.remove(OUT + f)
for i, c in enumerate(chunks, 1):
    body = 'Object.assign(ART_DATA, {\n' + '\n'.join(c) + '\n});\n'
    # the content hash is in the name, so a phone never mixes a new page with old cached art
    name = f'art-{i}-{hashlib.md5(body.encode()).hexdigest()[:8]}.js'
    open(OUT + name, 'w').write(body)
    out += f'<script src="{name}"></script>\n'
for f in ['look', 'data', 'dice', 'faces', 'sfx', 'tray', 'game', 'v190', 'v141', 'v142', 'v143', 'actstart', 'jacha', 'snoopo', 'typhon', 'arena', 'ladtown', 'bot', 'cine', 'v144', 'v145', 'v146', 'v147', 'v148', 'v149', 'v152', 'v153', 'v154', 'v155', 'v156', 'v157', 'v158', 'v159', 'v160', 'v161', 'v162', 'v163', 'v164', 'v165', 'v166', 'v167', 'v168', 'v169', 'v170', 'v171', 'v172', 'v173', 'v174', 'v175', 'v177', 'v178', 'v180', 'v181', 'v182', 'v183', 'v184', 'v185', 'v187', 'v188', 'v189', 'v191', 'v193', 'v194', 'v195', 'v196', 'v197', 'v198', 'v199', 'v201', 'v202']:
    out += '<script>\n' + open(R + 'js/' + f + '.js').read() + '\n</script>\n'
open(OUT + 'ladiandice.html', 'w').write(out)
print('page', len(out), 'art files', [os.path.getsize(OUT + f) for f in sorted(os.listdir(OUT)) if f.startswith('art-')])
