# 沒有標籤、落不進子曲風的 Newtone 新卡 → 照研究稿把藝人寫進 genre-artist-map.json（只在標籤落空時生效）
import json,os
H=os.path.dirname(os.path.abspath(__file__));R=H+'/../../';sub=json.load(open(R+'card-subgenres.json'));P=R+'genre-artist-map.json';raw=open(P).read();m=json.loads(raw)
s=lambda t:{x.strip() for x in t.split('|')}
DUB=s("FROID DUB|Noda & Wolfers|Adrian Sherwood|Exotic Gardens|Nightmares on Wax vs Adrian Sherwood|Scientist|Mystica Tribe & Scopeotaku|Axel Boman, Trensum Tribe|MaL|Burnt Friedman & The Nu Dub Players|Luv Master X|J.A.K.A.M.|King Of Opus|こだま和文|Androo|Petr YAC|Clubroot|Asc|Pitch Black|E B U|Imhotep|Stillhead|The Host|Sepalcure|Ambient Warrior|Brenda Ray|F.S. Blumm|Dip Friso|Five Green Moons|Coyote|Vesu's|Strategy|Haramia Tapes")
AMB=s("Carlos Niño & Friends|The Knob, The Finger & The It|You'll Never Get To Heaven|Jon Iverson|冥丁|Material Things|NICKELMAN & KETA RA|The Purge Of Tomorrow|Michal Turtle|Borngräber & Strüver|Tarotplane")
EXP=s("Demdike Stare|Klein|Moon Wiring Club|eMMplekz|Okokon|Ekoplekz|Moebius/Neumeier/Engler|Technical Drawings|民族M|Children Of Alice")
HOU=s("Route 8|Dan Kye|Subb-an|Project Pablo|HNNY|Uffe|Max Graef")
N=dict(
 electronic=lambda a:'bass' if a in DUB else 'ambient' if a in AMB else 'noise' if a in EXP else 'house' if a in HOU else 'downtempo',
 hiphop=lambda a:{'Pyramid Vritra':'underground/abstract','Jonwayne':'underground/abstract','Ivan Ave':'conscious','Juju Rogers & Bluestaeb':'conscious','Syrup':'conscious','Hidenka X Fumitake Tamura (Bun)':'asia-rap','Aquadab & Mc A':'asia-rap','Do£ Boy / Shepherd':'uk-euro'}.get(a,'underground'),
 soul=lambda a:{'Brian Ellis':'funk','Walter Thomas':'funk','Jesse Rae':'funk','Huw Marc Bennett':'world','El Michels Affair Meets Liam Bailey':'psych-soul','Beluga Stone':'psych-soul','Echo Park':'contemporary','Dawuna':'contemporary','Nourished by Time':'contemporary'}.get(a,'neo-soul'),
 pop=lambda a:{'VIDEOTAPEMUSIC':'jp-pop','Subliminal Calm':'jp-pop','鶴岡龍とマグネティックス':'jp-pop','Campus Christy':'pop-rock','quickly, quickly':'indie-pop','Nightlands':'indie-pop','Jack J':'indie-pop',"Y'KNOW":'synth','Downstairs People':'synth'}.get(a,'art-pop'),
 world=lambda a:{'San Ignacio':'latin','YUIMA ENYA / J.A.K.A.M. / DJ KENSEI':'asia','VIDEOTAPEMUSIC':'asia'}.get(a,'reggae'),
 jazz=lambda a:{'The Lewis Express':'soul-jazz'}.get(a,'contemporary'),
 folk=lambda a:'world-folk' if a=='Huw Marc Bennett' else 'psych-folk',
 rock=lambda a:{'bar italia':'indie-alt','David Lynch':'indie-alt','Torn Hawk':'psych-prog/psych','The Dandelion Set':'psych-prog/psych'}.get(a))
n=0
for b in range(1,11):
    for a in json.load(open(R+f'onboarding-manifest-newtone-b{b:02d}.json'))['albums']:
        if sub.get(a['artist']+'|'+a['album']): continue
        g=(a.get('genres') or a['research']['genres'])[0]
        if a['artist'] in m.setdefault(g,{}): continue
        v=N[g](a['artist'])
        if v: m[g][a['artist']]=v;n+=1
open(P,'w').write(json.dumps(m,ensure_ascii=False,indent=1)+('\n' if raw.endswith('\n') else ''));print('新增',n)
