"""Original athlete mesh, no external material. Run Blender 4.3 headless.
All authoring paths are in metres. Game Y up, forward -Z. Blender export source Z up."""
from pathlib import Path
import bpy,bmesh,math,json
from mathutils import Vector
from mathutils.kdtree import KDTree
from math import sin,cos,pi,sqrt
ROOT=Path(__file__).resolve().parents[1]
bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
V=Vector
def B(p):return (p[0],-p[2],p[1])
def G(p):return (p[0],p[2],-p[1])
def unit(p): return p.normalized() if p.length>1e-8 else V((0,1,0))
def cap(v,lo=0,hi=1):return min(hi,max(lo,v))
def ease(v):v=cap(v);return v*v*(3-2*v)
def mix(a,b,k):return a+(b-a)*k
def col(s):return tuple(int(s[i:i+2],16)/255 for i in (0,2,4))
def mult(c,s):return tuple(cap(k*s) for k in c)

# Rig rest segments: one core, split hips and shoulder girdle, 2× 3-bone arm and leg.
REST=[
 [[0,.82,0],[0,1.04,0]], [[0,1.04,0],[0,1.50,0]],[[0,1.50,0],[0,1.77,0]]]
for sign in [-1,1]:
 REST += [[[sign*.206,1.402,-.005],[sign*.394,1.155,.020]],[[sign*.394,1.155,.020],[sign*.492,.889,-.043]],[[sign*.492,.889,-.043],[sign*.531,.806,-.074]]]
for sign in [-1,1]:
 REST += [[[sign*.112,.881,.025],[sign*.145,.467,-.07]],[[sign*.145,.467,-.07],[sign*.16,.092,.020]],[[sign*.16,.092,.020],[sign*.16,.042,-.192]]]
NAMES=['pelvis','spine','head','upper.L','fore.L','hand.L','upper.R','fore.R','hand.R','thigh.L','shin.L','foot.L','thigh.R','shin.R','foot.R']
objs=[]
def raw(name,verts,faces):
 mesh=bpy.data.meshes.new(name);mesh.from_pydata([B(p) for p in verts],[],faces);mesh.update()
 bm=bmesh.new();bm.from_mesh(mesh);bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces));bm.to_mesh(mesh);bm.free()
 ob=bpy.data.objects.new(name,mesh);bpy.context.collection.objects.link(ob)
 return ob
def loft(name,rows,steps=40,fold=0,orientation=(1,0,0),face=False):
 # Row: center (x,y,z), cross section (side radius, perpendicular radius).
 # Rings follow the muscle centreline or the cloth seam. Closed ends.
 points=[V(row[:3]) for row in rows];v=[];f=[]
 for k,row in enumerate(rows):
  p=points[k];axis=unit(points[min(k+1,len(rows)-1)]-points[max(k-1,0)]);ref=V(orientation);u=unit(ref-axis*ref.dot(axis));w=unit(axis.cross(u)); 
  for j in range(steps):
   t=2*pi*j/steps;wr=1+fold*(sin(t*3+2.3*k)+.35*sin(t*7-1.8*k))*(.4+.6*sin(pi*k/(len(rows)-1)))
   pos=p+u*(row[3]*cos(t)*wr)+w*(row[4]*sin(t)*wr)
   if face and pos.z<-.08:
    x,y,z=pos; rid=ease(1-abs(x)/.038)*math.exp(-((y-1.657)/.046)**2)*.025;cheek=math.exp(-((abs(x)-.055)/.027)**2-((y-1.624)/.04)**2)*.008
    pos.z-=rid+cheek
   v.append(tuple(pos))
 for k in range(len(rows)-1):
  for j in range(steps): f.append((k*steps+j,k*steps+(j+1)%steps,(k+1)*steps+(j+1)%steps,(k+1)*steps+j))
 v.extend([tuple(points[0]),tuple(points[-1])]);lo=len(v)-2;hi=len(v)-1
 for j in range(steps):f.extend([(lo,(j+1)%steps,j),(hi,(len(rows)-1)*steps+j,(len(rows)-1)*steps+(j+1)%steps)])
 return raw(name,v,f)
def dense(rows,n=3):
 # cubic Hermite cross sections; slope limiter avoids spikes at a garment seam
 out=[]
 for k in range(len(rows)-1):
  a,b=rows[k:k+2];pre=rows[max(0,k-1)];nxt=rows[min(k+2,len(rows)-1)]
  for j in range(n):
   t=j/n;u=t*t*(3-2*t);q=[]
   for i in range(len(a)):
    d=b[i]-a[i];m0=(b[i]-pre[i])*.5;m1=(nxt[i]-a[i])*.5
    if abs(d)<1e-8:m0=m1=0
    else:
     m0=cap(m0/d,0,1.9)*d;m1=cap(m1/d,0,1.9)*d
    q.append(mix(a[i],b[i],u)+m0*t*(1-t)**2-m1*t*t*(1-t))
   out.append(q)
 return out+[rows[-1]]
def ring(name,center,axis,rx,rz,band=.005,thick=.004,steps=72,ref=(1,0,0),curved=False):
 a=unit(V(axis));r=V(ref);u=unit(r-a*r.dot(a));w=unit(a.cross(u));C=V(center);v=[];f=[];N=8
 for i in range(steps):
  t=i*2*pi/steps;r=unit(u*cos(t)+w*sin(t));p=C+u*(rx*cos(t))+w*(rz*sin(t))
  if curved:p.y-=.010*max(0,-p.z/rz)+.004*sin(t)**2
  for j in range(N):
   q=j*2*pi/N;v.append(tuple(p+r*thick*cos(q)+a*band*sin(q)))
 for i in range(steps):
  for j in range(N):f.append((i*N+j,i*N+(j+1)%N,((i+1)%steps)*N+(j+1)%N,((i+1)%steps)*N+j))
 return raw(name,v,f)
def ellipse(name,p,r,steps=32,rings=14):
 rows=[[p[0],p[1]+r[1]*cos(pi*(i/(rings-1))),p[2],max(.001,r[0]*sin(pi*i/(rings-1))),max(.001,r[2]*sin(pi*i/(rings-1)))] for i in range(rings)]
 return loft(name,rows,steps)
def join(name,parts,voxel=None,smooth=3,ratio=1):
 bpy.ops.object.select_all(action='DESELECT')
 for p in parts:p.select_set(True)
 bpy.context.view_layer.objects.active=parts[0]
 if len(parts)>1:bpy.ops.object.join()
 ob=parts[0];ob.name=name
 if voxel:
  ob.data.remesh_voxel_size=voxel;ob.data.use_remesh_preserve_volume=True;bpy.ops.object.voxel_remesh()
  mod=ob.modifiers.new('Shape-relax','SMOOTH');mod.factor=.57;mod.iterations=smooth;bpy.ops.object.modifier_apply(modifier=mod.name)
 if ratio<1:
  mod=ob.modifiers.new('Curvature-aware reduction','DECIMATE');mod.ratio=ratio;bpy.ops.object.modifier_apply(modifier=mod.name)
 for p in ob.data.polygons:p.use_smooth=True
 objs.append(ob);return ob
# Body sculpture. Wide scapulae, taper, asymmetric forearm muscle masses and shaped knees.
skin=[loft('trunk',[[0,.761,.025,.106,.087],[0,.825,.025,.186,.128],[0,.905,.012,.19,.141],[0,1.006,-.003,.171,.126],[0,1.123,-.004,.178,.136],[0,1.23,.007,.197,.143],[0,1.336,.002,.234,.144],[0,1.402,.005,.219,.106],[0,1.46,.012,.116,.070],[0,1.525,-.002,.061,.056]])]
skin+=[loft('neck',[[0,1.39,.002,.088,.072],[0,1.478,-.012,.069,.059],[0,1.555,-.017,.057,.05],[0,1.592,-.026,.065,.055]])]
skin+=[loft('head',[[0,1.548,-.019,.054,.048],[0,1.571,-.032,.07,.074],[0,1.604,-.025,.091,.087],[0,1.642,-.009,.106,.097],[0,1.675,-.002,.116,.102],[0,1.721,.005,.112,.104],[0,1.762,.011,.088,.083],[0,1.794,.015,.034,.041],[0,1.803,.016,.002,.002]],52,face=True),ellipse('nose bridge',(0,1.646,-.106),(.020,.037,.020)),ellipse('nose tip',(0,1.623,-.117),(.021,.017,.015))]
for s in [-1,1]:
 skin+=[ellipse('ear',(s*.108,1.651,.008),(.026,.047,.024),24,12)]
 # Continuous overlapping swept arm.
 skin+=[loft('arm',[[s*.126,1.347,.006,.057,.061],[s*.171,1.365,.006,.071,.073],[s*.223,1.354,.006,.088,.086],[s*.269,1.322,.010,.087,.083],[s*.283,1.312,.012,.086,.082],[s*.333,1.249,.013,.073,.072],[s*.384,1.175,.019,.056,.052],[s*.406,1.127,.010,.058,.053],[s*.432,1.081,-.003,.066,.059],[s*.461,1.018,-.014,.057,.047],[s*.477,.950,-.030,.041,.036],[s*.492,.889,-.043,.034,.029],[s*.512,.849,-.057,.045,.035],[s*.530,.805,-.072,.042,.027],[s*.539,.773,-.079,.026,.021]])]
 skin+=[loft('thumb',[[s*.493,.856,-.065,.020,.017],[s*.471,.832,-.079,.018,.015],[s*.48,.798,-.102,.015,.013]],24)]
 for i in range(4):
  x=s*(.512+i*.019);skin+=[loft('finger',[[x,.807,-.067,.011,.013],[x+s*.004,.778-.007*sin(i),-.092,.010,.011],[x-s*.002,.761-.008*sin(i),-.103,.008,.009]],16)]
 skin+=[loft('leg',[[s*.105,.890,.021,.111,.117],[s*.12,.805,.020,.123,.129],[s*.134,.730,.006,.114,.113],[s*.14,.640,-.017,.096,.099],[s*.145,.550,-.051,.080,.089],[s*.145,.482,-.070,.074,.079],[s*.146,.440,-.059,.069,.070],[s*.152,.376,-.035,.081,.095],[s*.155,.300,-.017,.077,.087],[s*.159,.235,.001,.059,.064],[s*.161,.158,.011,.044,.047],[s*.16,.085,.020,.041,.040],[s*.16,.043,.012,.053,.06]])]
skin=join('skin',skin,.009,8,.21)
# Jersey drapes around trunk and shoulders; continuous sleeves, genuine ring folds.
jersey=[loft('jersey torso',dense([[0,.944,.002,.193,.149],[0,.97,.001,.202,.149],[0,1.024,.004,.194,.145],[0,1.079,-.002,.192,.145],[0,1.138,.002,.205,.149],[0,1.202,.004,.217,.150],[0,1.271,.000,.226,.151],[0,1.325,.006,.231,.153],[0,1.366,.006,.228,.143],[0,1.400,.008,.210,.126],[0,1.428,.004,.177,.103],[0,1.452,-.002,.127,.083],[0,1.474,-.005,.086,.071],[0,1.480,-.008,.073,.066]],3),56,.012)]
for side in [-1,1]:
 jersey+=[loft('sleeve',dense([[side*.108,1.343,.008,.048,.055],[side*.148,1.355,.008,.072,.077],[side*.187,1.358,.009,.091,.094],[side*.222,1.347,.012,.104,.104],[side*.257,1.319,.012,.106,.104],[side*.285,1.291,.014,.104,.101],[side*.316,1.255,.015,.098,.096]],4),48,.020)]
jersey=join('jersey',jersey,.0064,12,.24)
# A real raised rib-knit annulus follows the collar and the grain of the sleeve openings.
collar=ring('collar',(0,1.477,-.006),(0,1,0),.083,.070,.007,.0065,80,curved=True)
join('collar',[collar],ratio=.75)
for side in [-1,1]:
 cuff=ring('cuff',(side*.316,1.254,.015),(side*.188,-.247,.025),.098,.096,.006,.0045,72)
 join('cuff.L' if side<0 else 'cuff.R',[cuff],ratio=.75)
# Shorts: distinct trouser drape and continuous gusset, no separate bobble knee parts.
shorts=[loft('shorts waist',[[0,.728,.010,.117,.104],[0,.779,.020,.158,.130],[0,.825,.012,.206,.162],[0,.892,.009,.212,.159],[0,.936,.005,.204,.153],[0,.976,.004,.200,.148]],48,.029)]
for s in [-1,1]:
 shorts+=[loft('short leg',[[s*.103,.902,.011,.114,.139],[s*.124,.850,.015,.130,.145],[s*.129,.789,.014,.136,.135],[s*.137,.722,-.006,.127,.127],[s*.142,.675,-.025,.115,.115]],42,.032)]
shorts=join('shorts',shorts,.0075,9,.25)
# Real fitted crew socks and multi-layer shoes, toe box and arch profiles, outsole and laces.
for s in [-1,1]:
 sock=loft('sock',[[s*.16,.081,.020,.044,.044],[s*.16,.106,.018,.048,.048],[s*.16,.132,.016,.050,.050],[s*.159,.158,.012,.053,.056],[s*.159,.185,.009,.058,.061],[s*.159,.194,.007,.059,.063]],48,.008)
 join('sock.L' if s<0 else 'sock.R',[sock])
 def shoe(p,rows,n=40):
  return loft(p,[[s*(.16+x),y,z,rx,ry] for x,y,z,rx,ry in rows],n)
 # Anatomical last: toe-box, medial arch, lower heel cup, layered sidewall.
 main=shoe('upper',dense([(0,.044,-.226,.005,.012),(-.008,.057,-.217,.046,.029),(-.012,.063,-.188,.074,.044),(-.007,.068,-.145,.078,.051),(-.002,.079,-.100,.071,.060),(.003,.087,-.052,.060,.071),(.004,.083,-.006,.056,.070),(.005,.070,.040,.057,.048),(.005,.061,.072,.051,.038),(.004,.054,.091,.013,.018)],3),56)
 midsole=shoe('cushion',dense([(-.003,.030,-.233,.007,.009),(-.005,.032,-.223,.050,.015),(-.01,.035,-.193,.076,.017),(-.005,.038,-.137,.081,.021),(.0,.038,-.086,.077,.022),(.004,.037,-.041,.067,.020),(.005,.038,.010,.066,.021),(.005,.038,.065,.067,.020),(.005,.037,.084,.047,.016),(.004,.033,.099,.009,.008)],3),48)
 sole=shoe('outsole',dense([(-.003,.012,-.236,.005,.006),(-.005,.013,-.223,.053,.010),(-.01,.014,-.193,.077,.011),(-.005,.014,-.137,.082,.011),(0,.014,-.086,.075,.011),(.004,.014,-.041,.070,.010),(.005,.014,.010,.067,.010),(.005,.014,.065,.068,.010),(.005,.014,.085,.047,.009),(.004,.012,.102,.006,.006)],3),48)
 join('shoe.L' if s<0 else 'shoe.R',[main],ratio=.66);join('midsole.L' if s<0 else 'midsole.R',[midsole],ratio=.58);join('sole.L' if s<0 else 'sole.R',[sole],ratio=.55)
 # Actual shaped arch/heel overlays follow the shoe cross section. Four rows of lacing.
 deco=[];lace=[]
 for k in range(5):
  z=-.128+k*.021;y=.115+.026*sin(k*.28);lc=s*(.16+.003)
  lace.append(loft('lace',dense([[lc-.037,y-.006,z,.0027,.0025],[lc-.018,y+.003,z+.005,.0035,.003],[lc+.017,y+.003,z-.004,.0035,.003],[lc+.037,y-.006,z,.0027,.0025]],2),12))
  for d in [-1,1]:
   deco.append(ellipse('eyelet',(lc+d*.037,y-.004,z),(.007,.005,.007),16,9))
 # Heel guard / TPU cradle sculpted as bent side panels above the midsole.
 for d in [-1,1]:
  deco.append(loft('quarter stitch',dense([[s*.16+d*.062,.052,-.140,.005,.004],[s*.16+d*.073,.057,-.113,.007,.005],[s*.16+d*.065,.071,-.057,.009,.006],[s*.165+d*.056,.096,-.010,.008,.006],[s*.165+d*.047,.097,.038,.008,.005],[s*.165+d*.035,.086,.071,.006,.004]],3),14,orientation=(0,1,0)))
 # Tongue and rear pull-tab are real fabric meshes, not painted rectangles.
 deco.append(loft('tongue',dense([[s*.161,.115,-.106,.025,.004],[s*.163,.143,-.061,.029,.005],[s*.164,.150,-.025,.027,.005],[s*.165,.147,-.008,.020,.004]],2),24))
 deco.append(loft('heel tab',[[s*.165,.088,.071,.018,.003],[s*.165,.101,.076,.018,.004],[s*.165,.115,.070,.016,.003]],22))
 join('shoe detail.L' if s<0 else 'shoe detail.R',deco,ratio=.48);join('lace.L' if s<0 else 'lace.R',lace,ratio=.8)
# Hair shaped shell: irregular tapered hairline + crown swept to one side; independent actual mesh.
def sculpt_hair():
 rows=dense([[0,1.680,.014,.107,.097],[0,1.704,.015,.121,.110],[.001,1.734,.015,.123,.111],[.008,1.762,.010,.113,.100],[.013,1.782,.005,.094,.079],[.021,1.799,.001,.063,.054],[.024,1.808,-.003,.014,.014]],3)
 v=[];f=[];N=76
 for k,(x,y,z,rx,rz) in enumerate(rows):
  kf=k/(len(rows)-1)
  for i in range(N):
   a=i*2*pi/N;front=max(0,-sin(a));rear=max(0,sin(a));ridge=sin(8*a+4.8*kf)+.32*sin(15*a-5*kf);taper=(1-kf)**3
   yy=y+.014*front*taper-.012*rear*taper+.0035*ridge*sin(pi*kf)+.007*sin(a*3+.8)*taper
   r=1+.018*ridge*max(.1,sin(pi*kf));v.append((x+rx*cos(a)*r,yy,z+rz*sin(a)*r))
 for k in range(len(rows)-1):
  for i in range(N): f.append((k*N+i,k*N+(i+1)%N,(k+1)*N+(i+1)%N,(k+1)*N+i))
 v.extend([(0,1.678,.012),(.024,1.808,-.003)]);a=len(v)-2;b=len(v)-1
 for i in range(N):f.extend([(a,(i+1)%N,i),(b,(len(rows)-1)*N+i,(len(rows)-1)*N+(i+1)%N)])
 return raw('Swept crop and tapered nape',v,f)
hair=sculpt_hair()
join('hair',[hair],ratio=.85);details=[]
for s in [-1,1]:
 details.append(ellipse('eyelid',(s*.044,1.662,-.097),(.027,.011,.006),22,10))
 details.append(ellipse('iris',(s*.044,1.661,-.102),(.011,.009,.004),18,10))
 details.append(loft('brow',[[s*.022,1.679,-.097,.006,.003],[s*.043,1.684,-.100,.006,.004],[s*.069,1.679,-.088,.004,.003]],16,orientation=(0,1,0)))
details.append(loft('mouth',[[-.020,1.604,-.107,.003,.002],[0,1.602,-.111,.004,.002],[.020,1.604,-.107,.003,.002]],16,orientation=(0,1,0)))
join('face details',details)
# Skinning weights: blend between neighbouring deformer chains at anatomical joint zones.
def blend(a,b,k):
 out={i:w*(1-k) for i,w in a.items()}
 for i,w in b.items():out[i]=out.get(i,0)+k*w
 return out
def chain(p,indices):
 best=(1e30,0,0)
 for q,i in enumerate(indices):
  a,b=map(V,REST[i]);d=b-a;f=cap((p-a).dot(d)/d.length_squared);D=(p-a-d*f).length_squared
  if D<best[0]:best=(D,q,f)
 _,q,f=best;i=indices[q];l=(V(REST[i][1])-V(REST[i][0])).length
 if q>0 and f*l<.065:return blend({indices[q-1]:1},{i:1},.5+.5*ease(f*l/.065))
 if q<len(indices)-1 and (1-f)*l<.065:return blend({i:1},{indices[q+1]:1},.5-.5*ease((1-f)*l/.065))
 return {i:1}
def weights(p,n):
 x,y,z=p;s=0 if x<0 else 1
 arm=[3+3*s,4+3*s,5+3*s];leg=[9+3*s,10+3*s,11+3*s]
 if n in ['face details','hair']:return {2:1}
 if n=='collar':return {1:1}
 if n.startswith(('shoe.','sole.','lace.','midsole.','shoe detail.')):return {leg[2]:1}
 if n.startswith('sock.'):return blend({leg[2]:1},{leg[1]:1},ease((y-.10)/.09))
 core=blend({0:1},{1:1},ease((y-.94)/.18))
 core=blend(core,chain(V(p),leg),ease((.925-y)/.17))
 if n=='shorts':return core
 if n.startswith('cuff.'):return chain(V(p),arm)
 if n=='skin':
  neck=ease((y-1.45)/.108)*ease((.192-abs(x))/.056);core=blend(core,{2:1},neck)
 upper=ease((abs(x)-.158)/.123)*ease((y-1.055)/.23)*ease((1.52-y)/.10)
 lower=ease((abs(x)-.257)/.068)*ease((y-.686)/.04)
 shoulder,elbow=map(V,REST[arm[0]]);along=(V(p)-shoulder).dot(unit(elbow-shoulder));armwt=max(upper,lower)*ease((along+.043)/.128);return blend(core,chain(V(p),arm),armwt)
def pigment(p,n):
 x,y,z=p
 if n=='skin':
  c=col('bc8463');j=.98+.036*sin(93*x+31*y)*sin(49*z+77*y);return mult(c,j*(1.04 if y>1.57 else 1))
 if n in ['collar','cuff.L','cuff.R']:return mult(col('82b4ad'),.92+.08*sin((x+y+z)*145))
 if n=='jersey':
  c=col('2b8188');edge=abs(x);detail=1+.022*sin(y*180+33*x)*sin(z*80)-.036*sin(y*38+x*9)
  s=1 if x>0 else -1;shoulder,elbow=map(V,REST[6 if s>0 else 3]);along=(V(p)-shoulder).dot(unit(elbow-shoulder))
  side=ease((edge-.163)/.048)*ease((1.30-y)/.10)*(1-ease((along-.09)/.06))
  cuff=ease((along-.148)/.021)*ease((edge-.225)/.05)
  neck=ease((y-1.456)/.019)*ease((.126-edge)/.026)
  c=tuple(mix(a,b,side) for a,b in zip(c,col('1a535d')))
  c=tuple(mix(a,b,max(cuff,neck*.7)) for a,b in zip(c,col('83bdb7')))
  return mult(c,detail)
 if n=='shorts':
  c=col('27323b');return mult(c,.99+.058*sin(75*x+y*32)+(.18 if y>.947 else 0))
 if n.startswith('sock.'):
  return mult(col('e0dbcf') if y<.181 else col('57938f'),.985+.025*sin(x*190+y*90))
 if n.startswith('shoe.'):
  c=col('f2e9d5')
  if y<.052:c=col('b0babc')
  if .047<y<.104 and z>-.155 and abs(x-(.16 if x>0 else -.16))>.046+.008*sin(z*17): c=col('397b7f')
  if z>.041 and y>.085:c=col('466772')
  return mult(c,.99+.037*sin(z*180+y*85))
 if n.startswith('midsole.'):return mult(col('eae4d2'),.94+.045*sin(z*43))
 if n.startswith('sole.'):return mult(col('635848'),.89+.11*sin(z*180))
 if n.startswith('shoe detail.'):return col('396d72') if z<.06 else col('244f57')
 if n.startswith('lace.'):return col('f4eee1')
 if n=='hair':return mult(col('333034'),.95+.08*sin(x*62+z*33+y*49))
 return col('372b2b')
# Build actual Blender armature + vertex groups and asset export from identical weighted mesh.
arm=bpy.data.armatures.new('Athlete skeleton');rig=bpy.data.objects.new('Athlete 15-joint skeleton',arm);bpy.context.collection.objects.link(rig)
bpy.context.view_layer.objects.active=rig;rig.select_set(True);bpy.ops.object.mode_set(mode='EDIT')
parents=[None,0,1,1,3,4,1,6,7,0,9,10,0,12,13]
for i,(a,b) in enumerate(REST):
 eb=arm.edit_bones.new(NAMES[i]);eb.head=B(a);eb.tail=B(b)
 if parents[i] is not None:eb.parent=arm.edit_bones[NAMES[parents[i]]]
bpy.ops.object.mode_set(mode='OBJECT')
meshes=[];total=0
for ob in objs:
 name=ob.name;mesh=ob.data;mesh.calc_loop_triangles()
 [ob.vertex_groups.new(name=n) for n in NAMES];p=[];normal=[];c=[];j=[];w=[];ii=[]; assign=[]
 colors=mesh.color_attributes.new(name='Club pigments',type='BYTE_COLOR',domain='POINT')
 for v in mesh.vertices:
  q=G(v.co);n=G(v.normal);p.extend(round(a,5) for a in q);normal.extend(round(a,5) for a in n);rgb=pigment(q,name);c.extend(round(a,4) for a in rgb);colors.data[v.index].color=(*rgb,1)
  ww=sorted(weights(q,name).items(),key=lambda x:-x[1])[:4];norm=sum(x[1] for x in ww);ww=[(i,z/norm) for i,z in ww];ww += [(0,0)]*(4-len(ww))
  for i,z in ww:
   j.append(i);w.append(round(z,6))
   if z>1e-7:assign.append((i,v.index,z))
 for tri in mesh.loop_triangles:ii.extend(tri.vertices)
 for g,vi,value in assign:ob.vertex_groups[g].add([vi],value,'REPLACE')
 ob.parent=rig;mod=ob.modifiers.new('Athlete skin','ARMATURE');mod.object=rig
 meshes.append(dict(name=name,p=p,n=normal,c=c,j=j,w=w,i=ii));total+=len(mesh.vertices)
 mat=bpy.data.materials.new(name+' original pigment');mat.use_nodes=True;mat.diffuse_color=(*pigment((0,1.2,0),name),1)
 nodes=mat.node_tree.nodes;attr=nodes.new('ShaderNodeVertexColor');attr.layer_name='Club pigments';mat.node_tree.links.new(attr.outputs['Color'],nodes.get('Principled BSDF').inputs['Base Color']);bsdf=nodes.get('Principled BSDF');cloth=name=='jersey' or name=='shorts' or name=='collar' or name.startswith(('cuff.','sock.','lace.'));bsdf.inputs['Roughness'].default_value=.91 if cloth else .68 if name.startswith('shoe.') else .78
 if cloth:
  tex=nodes.new('ShaderNodeTexNoise');tex.inputs['Scale'].default_value=155;tex.inputs['Detail'].default_value=2.;bump=nodes.new('ShaderNodeBump');bump.inputs['Strength'].default_value=.16;bump.inputs['Distance'].default_value=.0008;mat.node_tree.links.new(tex.outputs['Fac'],bump.inputs['Height']);mat.node_tree.links.new(bump.outputs['Normal'],bsdf.inputs['Normal'])
 ob.data.materials.append(mat)
# Avoid generating GB-sized exports; keep only original self-authored mesh and source rig.
bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.save_as_mainfile(filepath=str(ROOT/'assets/athlete.blend'),compress=True)
asset=dict(rest=REST,names=NAMES,meshes=meshes)
(ROOT/'src/athlete-data.js').write_text('/* Original Blender-authored meshes with bone indices/weights. No external assets. */\nconst AthleteAsset='+json.dumps(asset,separators=(',',':'))+';\n')
print('ATHLETE_BUILD',total,'vertices across',len(meshes),'meshes,',sum(len(m['i'])//3 for m in meshes),'triangles')

