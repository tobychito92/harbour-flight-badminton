from pathlib import Path
root=Path(__file__).resolve().parent
source=root/'src'
entry=(source/'stage.html').read_text()
scripts='\n'.join('<script>\n'+(source/(s+'.js')).read_text()+'\n</script>' for s in ['physics','render','game'])
(root/'Harbour-Flight.html').write_text(entry.replace('<!--APP-->', scripts))

(root/'index.html').write_bytes((root/'Harbour-Flight.html').read_bytes())
