"""v113 dice standard (user): on every die the WORST side sits on the Right, the second worst on the Bottom.
Swaps sides in js/data.js as little as possible; the Ult never moves. Ties keep what is already in place."""
import re, os, sys
sys.path.insert(0, os.path.dirname(__file__))
R = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
P = os.path.join(R, 'js/data.js')
SPECIAL = re.compile(r'^(Stealth|Encore|Remedy|Operate|Trash|Rewrite|Seduce|Summon|Suit|Hide|Steal|Recruit|Necromancy)', re.I)
def score(s):
    if s == 'Blank': return -1
    n = re.search(r'(\d+)', s); v = int(n.group(1)) if n else 0
    if SPECIAL.match(s) and not n: return 30
    attack = re.match(r'(Sword|Damage|Ranged|Bow|Hammer|Heavy|Fire|Water|Grab|Crossbow|Stab|Charge|Evil|Bolt|Katana|Backstab|Wave|Bash|Crush|Stun|Steal|Spear|Firebolt|Colossus)', s)
    return v * 10 + (5 if attack else 0)
def fix(items):
    a = items[:]
    def put(slot, pref):
        cand = [i for i in pref if i != slot] 
        pool = [slot] + cand
        best = min(pool, key=lambda i: (score(a[i]), pool.index(i)))
        a[slot], a[best] = a[best], a[slot]
    put(3, [5, 4, 1, 2])   # Right = worst (ties: keep the Right, then take from Bottom, Top, Left, Middle)
    put(5, [4, 1, 2])      # Bottom = second worst
    return a
def fmt(items): return '[' + ', '.join("'" + s.replace("'", "\\'") + "'" for s in items) + ']'
def split(lst): return [x.replace("\\'", "'") for x in re.findall(r"'((?:[^'\\]|\\.)*)'", lst)]
out, sec, changed = [], None, []
for line in open(P).read().split('\n'):
    if line.startswith(('const HERO_ROWS', 'const PAWN_ROWS', 'const MONSTER_DICE')): sec = line
    elif line.startswith(('];', '};')): sec = None
    if sec:
        m = re.match(r"(\s*\['([^']+)',.*?'d6', )(\[[^\]]*\])(.*)", line) or re.match(r"(\s*'([^']+)':\s*)(\[[^\]]*\])(.*)", line)
        if m and m.group(3) != '[]':
            it = split(m.group(3)); new = fix(it)
            if new != it: changed.append((m.group(2), it, new)); line = m.group(1) + fmt(new) + m.group(4)
    out.append(line)
open(P, 'w').write('\n'.join(out))
for n, a, b in changed: print(n, '|', a, '->', b)
