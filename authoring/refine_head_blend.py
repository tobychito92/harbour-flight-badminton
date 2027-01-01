"""Apply the exact game mesh head family to original Blender rig source.
Run after refine_head.py with initial v0.3/v0.5 athlete.blend loaded; only 3 meshes replaced.
The other meshes, original armature and original modifiers/materials are retained.
"""
from pathlib import Path
import bpy,json
ROOT=Path(__file__).resolve().parents[1]
src=(ROOT/'src/athlete-data.js').read_text();asset=json.loads(src[src.index('const AthleteAsset=')+len('const AthleteAsset='):src.rindex(';')])
assert asset.get('headRevision',{}).get('version')=='0.6.0'
def B(p):return (p[0],-p[2],p[1])
for m in asset['meshes']:
 name=m['name']
 if name not in ('skin','hair','face details'):continue
 ob=bpy.data.objects[name];old=ob.data;materials=list(old.materials)
 mesh=bpy.data.meshes.new(name+' anatomical v06');mesh.from_pydata([B(m['p'][i:i+3]) for i in range(0,len(m['p']),3)],[],[m['i'][i:i+3] for i in range(0,len(m['i']),3)]);mesh.update()
 for p in mesh.polygons:p.use_smooth=True
 if hasattr(mesh,'normals_split_custom_set_from_vertices'):mesh.normals_split_custom_set_from_vertices([B(m['n'][i:i+3]) for i in range(0,len(m['n']),3)])
 for mat in materials:mesh.materials.append(mat)
 col=mesh.color_attributes.new(name='Club pigments',type='BYTE_COLOR',domain='POINT')
 for v in mesh.vertices:col.data[v.index].color=(*m['c'][v.index*3:v.index*3+3],1)
 ob.data=mesh
 for group in list(ob.vertex_groups):ob.vertex_groups.remove(group)
 [ob.vertex_groups.new(name=n) for n in asset['names']]
 for j in range(len(m['p'])//3):
  for k,v in zip(m['j'][j*4:j*4+4],m['w'][j*4:j*4+4]):
   if v>1e-7:ob.vertex_groups[k].add([j],v,'REPLACE')
 ob['authoring_revision']='v0.6 original anatomical head family'
 print('UPDATED',name,len(mesh.vertices),len(mesh.polygons),'groups',len(ob.vertex_groups),flush=True)
 if old.users==0:bpy.data.meshes.remove(old)
bpy.context.preferences.filepaths.save_version=0;bpy.ops.wm.save_as_mainfile(filepath=str(ROOT/'assets/athlete.blend'),compress=True)
print('HEAD_BLEND_OK',flush=True)

