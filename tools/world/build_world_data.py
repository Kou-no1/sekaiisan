#!/usr/bin/env python3
"""
世界遺産ちきゅうぎ：Wikidata の取得結果から、index.html に埋めこむ世界遺産データを作る。

使い方:
  1. GitHub の Actions で「Wikidata から世界遺産データを取得」を実行する（wikidata-raw ブランチができる）
  2. wikidata-raw ブランチの sites.json / inscription.json / danger.json を1つのフォルダに置く
  3. python3 tools/world/build_world_data.py --raw そのフォルダ --html index.html
     → index.html の <script id="world"> の中身が新しいデータに置きかわる

日本語名が Wikidata にない遺産は ja_names.tsv（ユネスコの登録番号<TAB>日本語名）で補う。
新しい遺産が登録されたら、日本語名がない分を ja_names.tsv に足す（実行すると不足分が表示される）。
"""
import json, re, collections, os, sys, argparse
HERE = os.path.dirname(os.path.abspath(__file__))
ap = argparse.ArgumentParser(); ap.add_argument('--raw', required=True); ap.add_argument('--html'); ap.add_argument('--json')
args = ap.parse_args(); RAW = args.raw
CONT = json.load(open(os.path.join(HERE, 'continent.json')))
S = json.load(open(f'{RAW}/sites.json'))['results']['bindings']
I = json.load(open(f'{RAW}/inscription.json'))['results']['bindings']
D = json.load(open(f'{RAW}/danger.json'))['results']['bindings']
v = lambda b, k: b[k]['value'] if k in b else None

ins = collections.defaultdict(list)
for b in I: ins[v(b, 'item')].append((v(b, 'start'), v(b, 'end')))
danger_items = collections.defaultdict(list)
for b in D:
    if v(b, 'dl') == 'World Heritage in Danger': danger_items[v(b, 'item')].append((v(b, 'start'), v(b, 'end')))

# 1) 本体のIDだけ（-001 などの構成資産は除く）を、基本番号ごとにまとめる
groups = collections.defaultdict(dict)   # base -> item -> merged record
for b in S:
    m = re.fullmatch(r'0*(\d+)(bis|ter|quater|rev)?', v(b, 'whs'))
    if not m: continue
    base, it = int(m.group(1)), v(b, 'item')
    r = groups[base].setdefault(it, {'item': it, 'ids': set(), 'b': b})
    r['ids'].add(v(b, 'whs'))

def clean_title(t):
    return re.sub(r'\s*\([^)]*\)$', '', t) if t else t

def score(r):
    b = r['b']; st = ins.get(r['item'], [])
    open_st = any(not e for s, e in st)
    return (10 if open_st else (4 if st else 0)) + min(int(v(b, 'parts') or 0), 50) / 5 + (1 if v(b, 'c') else 0) + (1 if v(b, 'ccs') else 0) + (1 if (v(b, 'nja') or v(b, 'wja')) else 0)

DELISTED = {654, 1156, 1150}          # 登録抹消（アラビアオリックス保護区、ドレスデン・エルベ渓谷、リヴァプール）
MERGED = {133, 161}                   # 他の遺産に統合（バージェス頁岩→カナディアンロッキー、シャンボール城→ロワール渓谷）

sites = []; review = []
for base, items in sorted(groups.items()):
    if base in DELISTED or base in MERGED: continue
    cand = sorted(items.values(), key=score, reverse=True)
    best = cand[0]; b = best['b']
    en = v(b, 'nen') or clean_title(v(b, 'wen'))
    ja = v(b, 'nja') or clean_title(v(b, 'wja'))
    if not ja:   # 同じ遺産（英語名が同じ）の別項目から日本語名を借りる
        for c in cand[1:]:
            if v(c['b'], 'nen') == en and (v(c['b'], 'nja') or v(c['b'], 'wja')):
                ja = v(c['b'], 'nja') or clean_title(v(c['b'], 'wja')); break
    coord = v(b, 'c')
    if not coord:
        for c in cand[1:]:
            if v(c['b'], 'c'): coord = v(c['b'], 'c'); break
    crits = set(x for c in cand for x in (v(c['b'], 'crits') or '').split('|') if x)
    ccs = [x for x in (v(b, 'ccs') or '').split('|') if x]
    cjas = [x for x in (v(b, 'cjas') or '').split('|') if x]
    if not ccs:
        for c in cand[1:]:
            if v(c['b'], 'ccs'): ccs = v(c['b'], 'ccs').split('|'); cjas = (v(c['b'], 'cjas') or '').split('|'); break
    st = [s for c in cand for s in ins.get(c['item'], [])]
    years = [int(s[:4]) for s, e in st if s]
    year = min(years) if years else 0
    nums = [re.search(r'\((\w+)\)', x).group(1).lower() for x in crits if re.search(r'\((\w+)\)', x)]
    roman = {'i':1,'ii':2,'iii':3,'iv':4,'v':5,'vi':6,'vii':7,'viii':8,'ix':9,'x':10}
    ns = [roman[x] for x in nums if x in roman]
    typ = '?' if not ns else ('m' if min(ns) <= 6 and max(ns) >= 7 else ('n' if min(ns) >= 7 else 'c'))
    dz = [x for c in cand for x in danger_items.get(c['item'], [])]
    danger = any(not e for s, e in dz)
    lat = lng = None
    if coord:
        m = re.match(r'Point\(([-\d.eE]+) ([-\d.eE]+)\)', coord)
        if m: lng, lat = float(m.group(1)), float(m.group(2))
    sites.append(dict(base=base, ja=ja, en=en, lat=lat, lng=lng, type=typ, year=year, ccs=ccs, cjas=cjas, danger=danger, item=best['item'], nitems=len(cand)))
    if len(cand) > 1 and len(set(v(c['b'], 'nen') for c in cand)) > 1:
        review.append((base, [(v(c['b'], 'nen'), round(score(c), 1)) for c in cand]))

print('sites', len(sites))
print('no ja', sum(1 for s in sites if not s['ja']), 'no coord', sum(1 for s in sites if s['lat'] is None), 'type ?', sum(1 for s in sites if s['type'] == '?'), 'no year', sum(1 for s in sites if not s['year']), 'no country', sum(1 for s in sites if not s['ccs']), 'danger', sum(1 for s in sites if s['danger']))
print('types', collections.Counter(s['type'] for s in sites))
print('JP', sum(1 for s in sites if 'JP' in s['ccs']))
st1 = sites
TR = {int(l.split('\t')[0]): l.split('\t')[1] for l in open(os.path.join(HERE, 'ja_names.tsv'), encoding='utf-8').read().strip().split('\n')}

EXCLUDE = {1582}   # 2025年にパナマ・ビエホ（790）へ統合
YEAR_FIX = {156:1981, 84:1979, 87:1979, 162:1981, 204:1982, 252:1983, 262:2016, 438:1987, 482:1988, 509:1989, 658:1993, 761:2003,
            778:1996, 791:1996, 811:1997, 948:1999, 1055:2001, 1137:2004, 1270:2008, 1317:2010, 1453:2014, 1455:2015, 1513:2016,
            1618:2021, 1744:2025, 1746:2025, 1748:2025}
NAME_FIX = {307: ('自由の女神像', 'Statue of Liberty'), 17: ('オモ川下流域', 'Lower Valley of the Omo'),
            707: ('ラサのポタラ宮の歴史的遺跡群', 'Historic Ensemble of the Potala Palace, Lhasa'),
            1504: ('ステチュツィ－中世の墓碑群', 'Stećci Medieval Tombstone Graveyards'),
            31: ('アウシュヴィッツ・ビルケナウ強制絶滅収容所', 'Auschwitz Birkenau German Nazi Concentration and Extermination Camp (1940-1945)'),
            1715: ('グディニャの中心市街（モダニズム建築の町）', 'Modernist Centre of Gdynia')}
COORD_FIX = {509:(-17.9243,25.8572), 554:(27.75,-114.25), 596:(46.135,24.522), 678:(16.4698,107.5786), 944:(27.04,88.26), 946:(43.3373,17.815),
             1121:(5.0,-75.6), 1223:(2.1944,102.2486), 1372:(29.636,52.525), 1567:(50.85,2.88), 1586:(-1.931,30.06), 1732:(21.155,106.715),
             1752:(62.14,25.77), 1755:(42.871,2.556), 1759:(48.2,100.6), 1760:(44.45,50.7), 1762:(43.3,13.0), 1770:(36.4447,50.5861), 1810:(33.3241,35.5313)}
COUNTRY_FIX = {148: ['XJ'], 1411: ['UA']}
OBSOLETE = {'SU', 'YU', 'CS', 'DD'}
SHORT = {'CN':'中国','US':'アメリカ','KR':'韓国','KP':'北朝鮮','GB':'イギリス','RU':'ロシア','NL':'オランダ','XJ':'エルサレム（ヨルダンが申請）',
         'CD':'コンゴ民主共和国','CG':'コンゴ共和国','CF':'中央アフリカ','DO':'ドミニカ共和国','VA':'バチカン','PS':'パレスチナ','GL':'グリーンランド（デンマーク）',
         'AE':'アラブ首長国連邦','SA':'サウジアラビア','LA':'ラオス','MK':'北マケドニア','TZ':'タンザニア','SY':'シリア','IR':'イラン','VN':'ベトナム',
         'MD':'モルドバ','GN':'ギニア','TG':'トーゴ','ZM':'ザンビア','NO':'ノルウェー','TH':'タイ','GW':'ギニアビサウ','ML':'マリ','BO':'ボリビア','VE':'ベネズエラ','KH':'カンボジア','MN':'モンゴル','KZ':'カザフスタン','CZ':'チェコ'}

# 国コード → 日本語名（1か国だけの行から集める）
cname = {}
for b in S:
    ccs = [c for c in (v(b, 'ccs') or '').split('|') if c]; cjas = [c for c in (v(b, 'cjas') or '').split('|') if c]
    if len(ccs) == 1 and len(cjas) == 1: cname.setdefault(ccs[0], cjas[0])
cname.update(SHORT)

# 構成資産（-001 など）の座標
comp = collections.defaultdict(list)
for b in S:
    m = re.match(r'0*(\d+)\D*-(\d+)', v(b, 'whs'))
    if m and v(b, 'c'):
        mm = re.match(r'Point\(([-\d.eE]+) ([-\d.eE]+)\)', v(b, 'c'))
        if mm: comp[int(m.group(1))].append((int(m.group(2)), float(mm.group(2)), float(mm.group(1))))

out = []; missing_cname = set()
for x in st1:
    b = x['base']
    if b in EXCLUDE: continue
    ja, en = x['ja'], x['en']; tr = 0
    if b in NAME_FIX: ja, en = NAME_FIX[b]
    if not ja:
        if b not in TR: print('日本語名がありません（ja_names.tsv に追加してください）:', b, en); ja, tr = en, 1
        else: ja, tr = TR[b], 1
    if not en: en = ja
    lat, lng = x['lat'], x['lng']
    if lat is None:
        if comp.get(b): _, lat, lng = sorted(comp[b])[0]
        elif b in COORD_FIX: lat, lng = COORD_FIX[b]
    year = YEAR_FIX.get(b, x['year'])
    ccs = [c for c in x['ccs'] if c not in OBSOLETE]
    if not ccs and 'オランダ' in ''.join(x['cjas']): ccs = ['NL']
    if b in COUNTRY_FIX: ccs = COUNTRY_FIX[b]
    if 'GL' in ccs and 'DK' in ccs: ccs = [c for c in ccs if c != 'DK']
    for c in ccs:
        if c not in cname: missing_cname.add(c)
    def region(c):
        if c == 'XJ': return 'AS'
        if c == 'RU': return 'EU' if (lng or 0) < 60 else 'AS'
        return CONT.get(c, '')
    regs = []
    for c in ccs:
        r = region(c)
        if r and r not in regs: regs.append(r)
    ja = re.sub(r'\s+', ' ', ja.replace('－', '－')).strip()
    out.append(dict(b=b, ja=ja, en=en, lat=round(lat, 4) if lat is not None else None, lng=round(lng, 4) if lng is not None else None,
                    t=x['type'], y=year, cc=ccs, r=regs, d=1 if x['danger'] else 0, tr=tr))
print('sites', len(out), 'no coord', [o['b'] for o in out if o['lat'] is None], 'no region', [(o['b'], o['cc']) for o in out if not o['r']], 'missing cname', missing_cname, 'no year', [o['b'] for o in out if not o['y']])
print('JP', sum(1 for o in out if 'JP' in o['cc']), 'types', collections.Counter(o['t'] for o in out), 'regions', collections.Counter(o['r'][0] for o in out if o['r']))
print('danger', sum(o['d'] for o in out), 'translated', sum(o['tr'] for o in out))
codes = sorted({c for o in out for c in o['cc']})
cidx = {c: i for i, c in enumerate(codes)}
data = {'c': [[c, cname.get(c, c)] for c in codes],
        's': [[o['b'], o['ja'], o['en'], o['lat'], o['lng'], o['t'], o['y'], [cidx[c] for c in o['cc']], o['r'], o['d'], o['tr']] for o in out]}
s = json.dumps(data, ensure_ascii=False, separators=(',', ':'))
print('bytes', len(s.encode()))

if args.json: open(args.json, 'w', encoding='utf-8').write(s)
if args.html:
    h = open(args.html, encoding='utf-8').read()
    a = h.index('<script id="world" type="application/json">') + len('<script id="world" type="application/json">')
    b = h.index('</script>', a)
    open(args.html, 'w', encoding='utf-8').write(h[:a] + s + h[b:])
    print('updated', args.html)
