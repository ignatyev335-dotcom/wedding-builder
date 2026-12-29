from pathlib import Path
import base64,json,sys
root=Path(__file__).resolve().parent
assets=root/'assets'
out=Path(sys.argv[1]).absolute() if len(sys.argv)>1 else root/'dist'
out.mkdir(parents=True,exist_ok=True)
def data(f):
    m={'webp':'image/webp','woff2':'font/woff2'}[f.suffix[1:]]
    return 'data:'+m+';base64,'+base64.b64encode(f.read_bytes()).decode('ascii')
def file(x):return (root/x).read_text('utf-8')
def font(name,x,lang=None):
    rng={'ru':'U+0400-052F,U+2116,U+20BD','en':'U+0000-024F,U+2000-206F','':'U+0000-10FFFF'}[lang or '']
    return '@font-face{font-display:swap;font-family:"'+name+'";src:url("'+data(assets/(x+'.woff2'))+'") format("woff2");font-weight:'+('100 900' if x=='GolosText' else '400')+';unicode-range:'+rng+'}\n'
fonts=font('Golos Text','GolosText')
for lang,ext in [('ru','cyrillic'),('en','latin')]:
    fonts+=font('Oranienbaum','oranienbaum-'+ext,lang)+font('Great Vibes','great-vibes-'+ext+'-400-normal',lang)
licenses='\n'.join(f.read_text('utf-8') for f in assets.glob('*.txt')).replace('*/','* /')
style=fonts+file('theme.css').replace('@SCENES',data(assets/'scenes.webp'))+'\n/*\n'+licenses+'\n*/'
images={x.stem:data(x) for x in assets.glob('*.webp') if x.stem!='scenes'}
for kind in ['Luna','Luna-Studio']:
    editor=file('studio.js') if kind.endswith('Studio') else ''
    html=file('shell.html').replace('/*STYLE*/',style).replace('/*MEDIA*/{}',json.dumps(images)).replace('/*STARS*/',file('stars.js')).replace('/*MAIN*/',file('main.js')).replace('/*STUDIO*/',editor)
    (out/(kind+'.html')).write_text(html,encoding='utf-8')
    print(kind,len(html))

