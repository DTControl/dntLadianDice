"""One-off (v112): rewrite every d6 side list in js/data.js into the standard order [Ult, Left, Middle, Right, Top, Bottom].
Heroes keep the user's net layouts (the old row and top/bottom), with the ultimate moved to Ult.
Pawns and enemies: the best side goes to Ult, the next to Middle, then Right, Left, Top, Bottom (blanks sink)."""
import re, os
R = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
P = os.path.join(R, 'js/data.js')
src = open(P).read()
HERO_ULT = {'Laedina': 'Recruit SGE member', 'Akuma': 'Rage', 'Stinger': 'Retribution', 'Balasar': 'Divine Heal 6', 'Baltus': 'Backline Access 3',
            'Edgar': 'Necromancy', 'Rodrik': 'Tentacle Slam 3', 'Kichiro': 'Rewrite Fate', 'Dundee': 'Chomp 7', 'Gideon': 'Confuse', 'Kalius': 'Poison Vial 4'}
PAWN_ULT = {'Grey': 'Stab 4', 'Blizhard': 'Trash', 'Paleturquoise': 'Encore', 'Coconia': 'Remedy', 'Noir': 'Operate'}
FOE_ULT = {'Luke Simitar': 'Silence 2', 'Aelita Braum': 'Summon', 'Geopolitical': 'Suit', 'Stratosphere': 'Suit', 'Stentor L2': 'Quake 1',
           'Vod Blod': 'Cleave 2', 'Vestia': 'Poison 5 Heavy', 'Bianca': 'Regenerate 3'}
D6 = {  # the two d10s, cut down to d6 (Claude's pick, placeholders): [Ult, Left, Middle, Right, Top, Bottom]
    'Gideon': ['Confuse', 'Empower 1', 'Ranged 2 damage +Evil', 'Ranged 2 damage +Evil', 'Empower 1', 'Blank'],
    'Kalius': ['Poison Vial 4', 'Empower 1', 'Firebolt 1', 'Heal 1', 'Firebolt 1', 'Blank'],
}
SPECIAL = re.compile(r'^(Stealth|Encore|Remedy|Operate|Trash|Rewrite|Seduce|Summon|Suit|Hide|Steal|Recruit|Necromancy)', re.I)
def score(s):
    if s == 'Blank': return -1
    n = re.search(r'(\d+)', s); v = int(n.group(1)) if n else 0
    if SPECIAL.match(s) and not n: return 30
    attack = re.match(r'(Sword|Damage|Ranged|Bow|Hammer|Heavy|Fire|Water|Grab|Crossbow|Stab|Charge|Evil|Bolt|Katana|Backstab|Wave|Bash|Crush|Stun|Steal)', s)
    return v * 10 + (5 if attack else 0)
def std_order(items, ult):
    if ult and ult in items:
        rest = items[:]; rest.remove(ult); best = ult
    else:
        srt = sorted(items, key=score, reverse=True); best = srt[0]; rest = items[:]; rest.remove(best)
    rest = sorted(rest, key=score, reverse=True)  # stable: equal sides keep their order
    mid, right, left, top, bottom = rest
    return [best, left, mid, right, top, bottom]
def hero_order(items, ult):
    u = items.index(ult)
    L = [items[i] for i in (5, 1, 2, 0, 3, 4) if i != u]
    return [ult] + L
def fmt(items): return '[' + ', '.join("'" + s.replace("'", "\\'") + "'" for s in items) + ']'
def split(lst): return re.findall(r"'((?:[^'\\]|\\.)*)'", lst)
out = []
section = None
for line in src.split('\n'):
    if line.startswith('const HERO_ROWS'): section = 'hero'
    elif line.startswith('const PAWN_ROWS'): section = 'pawn'
    elif line.startswith('const MONSTER_DICE'): section = 'foe'
    elif line.startswith('];') or line.startswith('};'): section = None
    if section in ('hero', 'pawn'):
        m = re.match(r"(\s*\['([^']+)',.*?'d(?:6|10)', )(\[[^\]]*\])(.*)", line)
        if m and m.group(3) != '[]':
            name, items = m.group(2), [s.replace("\\'", "'") for s in split(m.group(3))]
            if section == 'hero':
                new = D6.get(name) or hero_order(items, HERO_ULT[name])
                pre = m.group(1).replace("'d10'", "'d6'")
            else:
                new = std_order(items, PAWN_ULT.get(name)); pre = m.group(1)
            line = pre + fmt(new) + m.group(4)
    elif section == 'foe':
        m = re.match(r"(\s*'([^']+)':\s*)(\[[^\]]*\])(.*)", line)
        if m:
            name, items = m.group(2), split(m.group(3))
            ult = FOE_ULT.get(name) or ('Seduce' if 'Seduce' in items else None)
            line = m.group(1) + fmt(std_order(items, ult)) + m.group(4)
    out.append(line)
open(P, 'w').write('\n'.join(out))
