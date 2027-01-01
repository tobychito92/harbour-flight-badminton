"""Blender source sync gate for v0.8, NOT executed until separate CPU lease.
1. blender -b assets/athlete.blend -t 2 --python authoring/verify_grip_blend.py -- --snapshot evidence/v0.8.0/blend-before.json
2. blender -b assets/athlete.blend -t 2 --python authoring/refine_grip_blend.py
3. blender -b assets/athlete.blend -t 2 --python authoring/verify_grip_blend.py -- --verify evidence/v0.8.0/blend-before.json
"""
from pathlib import Path
import bpy,json,hashlib,sys,math,argparse
ROOT=Path(__file__).resolve().parents[1]
args=argparse.ArgumentParser();args.add_argument('--snapshot');args.add_argument('--verify');a=args.parse_args(sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else [])
assert (a.snapshot is None)!=(a.verify is None)
s=(ROOT/'src/athlete-data.js').read_text();asset=json.loads(s[s.index('const AthleteAsset=')+len('const AthleteAsset='):s.rindex(';')]);assert asset.get('gripRevision',{}).get('version')=='0.8.0'
def B(p):return (p[0],-p[2],p[1])
def digest(x):return hashlib.sha256(json.dumps(x,separators=(',',':'),sort_keys=True).encode()).hexdigest()
def normdiff(x,y):return math.dist(tuple(x),tuple(y))
def groups(ob,v):return sorted((ob.vertex_groups[g.group].name,round(g.weight,7)) for g in v.groups if g.weight>1e-7)
def untouched():
 result={}
 for m in asset['meshes']:
  n=m['name'];ob=bpy.data.objects[n];d=ob.data
  if n=='skin':continue
  colors={x.name: [tuple(item.color) for item in x.data] for x in d.color_attributes}
  result[n]=digest({'p':[tuple(v.co) for v in d.vertices],'poly':[tuple(p.vertices) for p in d.polygons],'weights':[groups(ob,v) for v in d.vertices],'colors':colors,'materials':[mat.name if mat else None for mat in d.materials],'transform':[tuple(row) for row in ob.matrix_local],'modifiers':[(mod.name,mod.type,mod.object.name if mod.type=='ARMATURE' and mod.object else None) for mod in ob.modifiers]})
 skin=bpy.data.objects['skin'];mods=[(m.name,m.object.name) for m in skin.modifiers if m.type=='ARMATURE' and m.object]
 assert len(mods)==1;arm=bpy.data.objects[mods[0][1]]
 result['skin-bind']=digest({'mod':mods,'materials':[x.name for x in skin.data.materials],'transform':[tuple(row) for row in skin.matrix_local]})
 result['armature']=digest([{'name':b.name,'parent':b.parent.name if b.parent else None,'head':tuple(b.head_local),'tail':tuple(b.tail_local),'matrix':[tuple(row) for row in b.matrix_local]} for b in arm.data.bones])
 return result
def check_skin():
 ob=bpy.data.objects['skin'];d=ob.data;skin=next(m for m in asset['meshes'] if m['name']=='skin')
 assert len(d.vertices)==len(skin['p'])//3 and len(d.polygons)==len(skin['i'])//3
 assert [tuple(p.vertices) for p in d.polygons]==[tuple(skin['i'][i:i+3]) for i in range(0,len(skin['i']),3)]
 assert [g.name for g in ob.vertex_groups]==asset['names']
 pos=weights=colors=norms=0.
 col=d.color_attributes['Club pigments'];assert col.domain=='POINT' and len(col.data)==len(d.vertices)
 for i,v in enumerate(d.vertices):
  pos=max(pos,normdiff(v.co,B(skin['p'][3*i:3*i+3])))
  cur=dict(groups(ob,v));exp={asset['names'][k]:w for k,w in zip(skin['j'][i*4:i*4+4],skin['w'][i*4:i*4+4]) if w>1e-7}
  assert set(cur)==set(exp),(i,cur,exp)
  for k,w in exp.items():weights=max(weights,abs(w-cur[k]))
  colors=max(colors,max(abs(col.data[i].color[k]-skin['c'][i*3+k]) for k in range(3)))
 assert hasattr(d,'corner_normals'),"Blender corner custom normals not accessible"
 for i,n in enumerate(d.corner_normals):
  vi=d.loops[i].vertex_index;norms=max(norms,normdiff(n.vector,B(skin['n'][vi*3:vi*3+3])))
 assert pos<2e-6 and weights<2e-6 and colors<.009 and norms<.05,(pos,weights,colors,norms)
 return {'skinVertices':len(d.vertices),'skinTriangles':len(d.polygons),'posMaxAbsDistance':pos,'weightMaxAbs':weights,'linearColorMaxAbs':colors,'normalMaxAbsDistance':norms}
if a.snapshot:
 result={'unchangedFingerprints':untouched(),'baselineSkinCount':len(bpy.data.objects['skin'].data.vertices)}
 Path(a.snapshot).write_text(json.dumps(result,indent=2));print('BLEND_BASELINE_SNAPSHOT',result['baselineSkinCount'])
else:
 prior=json.loads(Path(a.verify).read_text());assert untouched()==prior['unchangedFingerprints'],'unchanged mesh or rig changed'
 result={'unchangedMaterialMeshes':19,'unchangedBindingRig':True,'skin':check_skin(),'result':'PASS'}
 out=Path(a.verify).with_name('blend-verify.json');out.write_text(json.dumps(result,indent=2));print('BLEND_GRIP_VERIFY_OK',result)
