from pathlib import Path
root=Path(__file__).resolve().parent
source=root/'src'
entry=(source/'stage.html').read_text(encoding='utf-8')
scripts='\n'.join('<script>\n'+(source/(s+'.js')).read_text(encoding='utf-8')+'\n</script>' for s in ['physics','classic-timing','aero','flight-forecast','serve-plan','athlete-data','athlete-packing','footwork','rig','venue-v07','court-material-v08','render','game'])
html=entry.replace('<!--APP-->', scripts)
for filename in ('Harbour-Flight.html','index.html'):
    (root/filename).write_bytes(html.encode('utf-8'))
