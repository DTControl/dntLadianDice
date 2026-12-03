"""Bundle the game into one self-contained HTML file (all art inlined via js/artdata.js) for the preview link.
Usage: python3 tools/make_art.py && python3 tools/build_artifact.py [out.html]   (keep the result under 16 MB)"""
import os, sys
R=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))+'/'
css=open(R+'css/style.css').read()
head='''<title>LadianDice</title>
<meta name="claude:viewport-fit-sides" content="cover">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Bangers&family=VT323&family=Jacquard+24&family=Pixelify+Sans:wght@400;600;700&family=Cinzel:wght@400;700;900&family=Grenze+Gotisch:wght@400;600;800&family=Inter:wght@400;600;700&family=JetBrains+Mono:wght@400;600;700&display=swap">
'''
out=head+'<style>\n'+css+'\n</style>\n<main id="app"></main>\n'
out+='<script src="https://cdn.jsdelivr.net/npm/three@0.128.0/build/three.min.js"></script>\n<script src="https://cdn.jsdelivr.net/npm/cannon@0.6.2/build/cannon.min.js"></script>\n'
for f in ['artdata','look','data','dice','sfx','tray','game','bot','cine']:
    s=open(R+'js/'+f+'.js').read()
    out+='<script>\n'+s+'\n</script>\n'
open(sys.argv[1] if len(sys.argv) > 1 else R+'ladiandice.html','w').write(out)
print(len(out))
