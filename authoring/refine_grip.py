"""Original swept, continuous racket-grasp hand, exact right wrist seam.
Reads v0.7 athlete data; modifies only distal dominant hand on skin, retaining
all unaffected rest attrs/triangles, rig and mesh groups. No Blender dependency.
Game coordinates meters, 15 bone rig. Grip axis and physical hit plane unchanged.
"""
from pathlib import Path
import sys,json,math
from math import sin,cos,pi,sqrt,exp,atan2,hypot
SRC=Path(sys.argv[1]) if len(sys.argv)>1 else Path(__file__).resolve().parents[1]/'src/athlete-data.js'
def load(p):
 s=p.read_text();return json.loads(s[s.index('const AthleteAsset=')+len('const AthleteAsset='):s.rindex(';')])
asset=load(SRC);assert asset.get('headRevision',{}).get('version')=='0.6.0';assert not asset.get('gripRevision')
old=next(m for m in asset['meshes'] if m['name']=='skin');BONE=8;CUT=-.014
def add(a,b):return tuple(x+y for x,y in zip(a,b))
def sub(a,b):return tuple(x-y for x,y in zip(a,b))
def mul(a,k):return tuple(x*k for x in a)
def dot(a,b):return sum(x*y for x,y in zip(a,b))
def cross(a,b):return (a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0])
def norm(a):return hypot(*a)
def unit(a):
 n=norm(a);return mul(a,1/n) if n>1e-12 else (0,1,0)
def mix(a,b,t):return a+(b-a)*t
def blend(a,b,t):return tuple(mix(x,y,t) for x,y in zip(a,b))
def clamp(x,a=0,b=1):return max(a,min(b,x))
def smooth(x):x=clamp(x);return x*x*(3-2*x)
def gauss(x,c,w):return exp(-((x-c)/w)**2)
def rgb(s):return tuple(int(s[k:k+2],16)/255 for k in (0,2,4))
W,E=asset['rest'][BONE];Y=unit(sub(E,W));Z=unit(cross((1,0,0),Y));X=unit(cross(Y,Z))
def local(p):
 d=sub(p,W);return dot(d,X),dot(d,Y),dot(d,Z)
def world(x,t,z):return add(W,add(add(mul(X,x),mul(Y,t)),mul(Z,z)))
def attr(m,k,i,n):return tuple(m[k][i*n:(i+1)*n])
def wt(m,i):return {k:v for k,v in zip(attr(m,'j',i,4),attr(m,'w',i,4)) if v>0}
def blendwt(a,b,f):
 c={k:(1-f)*a.get(k,0)+f*b.get(k,0) for k in set(a)|set(b)}
 c=sorted(((k,v) for k,v in c.items() if v>1e-10),key=lambda v:(-v[1],v[0]))[:4];s=sum(v for _,v in c)
 c=[(k,v/s) for k,v in c]+[(0,0)]*(4-len(c));return tuple(k for k,v in c),tuple(v for k,v in c)
def dictwt(j,w):return {k:v for k,v in zip(j,w) if v>1e-10}
P=[];N=[];C=[];J=[];WS=[];I=[];locked=set();mapped={};seam={}
def vertex(p,n,c,j,w,lock=False):
 i=len(P);P.append(tuple(p));N.append(tuple(n));C.append(tuple(c));J.append(tuple(j));WS.append(tuple(w))
 if lock:locked.add(i)
 return i
def pos(i):return attr(old,'p',i,3)
def keep(i):
 p=pos(i);return not(p[0]>.40 and local(p)[1]>CUT)
for i in range(len(old['p'])//3):
 if keep(i):mapped[i]=vertex(pos(i),attr(old,'n',i,3),attr(old,'c',i,3),attr(old,'j',i,4),attr(old,'w',i,4),True)
def edge(i,j):
 key=tuple(sorted((i,j)))
 if key in seam:return seam[key]
 p,q=pos(i),pos(j);t1,t2=local(p)[1],local(q)[1];assert min(p[0],q[0])>.385 and (t1-CUT)*(t2-CUT)<=0,(p,q,t1,t2)
 f=(CUT-t1)/(t2-t1);x,_,z=local(blend(p,q,f));p=world(x,CUT,z)
 jn,ww=blendwt(wt(old,i),wt(old,j),f)
 idx=vertex(p,unit(blend(attr(old,'n',i,3),attr(old,'n',j,3),f)),blend(attr(old,'c',i,3),attr(old,'c',j,3),f),jn,ww)
 seam[key]=idx;return idx
def tri(a,b,c):
 assert len({a,b,c})==3
 area=norm(cross(sub(P[b],P[a]),sub(P[c],P[a])))
 assert area>1e-12,(a,b,c,area)
 I.extend([a,b,c])
for k in range(0,len(old['i']),3):
 poly=[];t=old['i'][k:k+3]
 for a,b in zip(t,t[1:]+t[:1]):
  if keep(a):poly.append(mapped[a])
  if keep(a)!=keep(b):poly.append(edge(a,b))
 if len(poly)>=3:
  for k in range(1,len(poly)-1):tri(poly[0],poly[k],poly[k+1])
# Extract directed seam from actual retained triangles, never assume circular seam order.
ss=set(seam.values());counts={}
for i in range(0,len(I),3):
 a,b,c=I[i:i+3]
 for p,q in [(a,b),(b,c),(c,a)]:
  if p in ss and q in ss:
   key=tuple(sorted((p,q)));counts.setdefault(key,[]).append((p,q))
links={v[0][0]:v[0][1] for v in counts.values() if len(v)==1}
assert len(links)==len(ss) and set(links.values())==ss,(len(links),len(ss))
first=min(ss,key=lambda j:abs(atan2(local(P[j])[2],local(P[j])[0])+1.06))
ring=[first]
while links[ring[-1]]!=first:
 nxt=links[ring[-1]];assert nxt not in ring;ring.append(nxt)
assert len(ring)==len(ss) and len(ring)>18
# Coordinate winding and seam arc fraction are known from actual mesh.
orig=[local(P[i]) for i in ring];signed=sum(a[0]*b[2]-b[0]*a[2] for a,b in zip(orig,orig[1:]+orig[:1]))
assert abs(signed)>.0005
lengths=[norm(sub(P[j],P[i])) for i,j in zip(ring,ring[1:]+ring[:1])];total=sum(lengths);fractions=[];run=0
for l in lengths:fractions.append(run/total);run+=l
NSEAM=len(ring);new_start=len(P);digits=[.048,.069,.091,.113]
# A true concave palm wrap in cross section. Four finger bands retract at web gaps;
# opposing thumb advances diagonally on the opposite side. No disconnected spheres.
def form(t):
 bands=[exp(-((t-c)/w)**4) for c,w in zip(digits,[.0083,.0089,.0092,.0094])]
 k=max(range(4),key=lambda j:bands[j]);digit=bands[k]
 thumb=gauss(t,.105,.020)*(0.78+.22*smooth((t-.083)/.018))
 sf=smooth((t-.011)/.023)*(.15+.85*smooth((.150-t)/.018))
 start=(-1.10-1.63*thumb)*sf;end=(1.07+([1.85,1.97,2.03,1.91][k])*digit)*sf
 assert end-start<2*pi-.13
 return start,end,k,digit,thumb
def profile(t,f):
 start,end,k,digit,thumb=form(t)
 # Fixed contour segments: convex dorsal surface, rounded distal pad,
 # concave grip-contact surface, then opposing thumb edge.
 f=f%1;kind='outer';tip=0
 if f<.46:
  u=f/.46;theta=mix(start,end,u);outer=1
 elif f<.50:
  u=(f-.46)/.04;theta=end+.034*sin(pi*u);outer=.5+.5*cos(pi*u);tip=1
 elif f<.96:
  u=(f-.50)/.46;theta=mix(end,start,u);outer=0;kind='inner'
 else:
  u=(f-.96)/.04;theta=start-.034*sin(pi*u);outer=.5-.5*cos(pi*u);tip=-1
 # Rigid contact clearance at actual handle. Before handle begins, shape joins wrist.
 pressure=.0009*gauss(theta,1.7,.6)*digit
 radiusIn=mix(.006,.02105,smooth((t-.017)/.015))+.00075*cos(theta*2)**2-pressure*.25
 dorsal=gauss(theta,.12,.94);knuckle=gauss(theta,1.09,.45)*digit
 pulp=gauss(theta,end,.35)*digit;thum=gauss(theta,start+.14,.39)*thumb
 top=.33+.67*smooth((.147-t)/.015)
 thick=(.010+.0088*dorsal+.0035*knuckle+.0018*pulp+.0040*thum)*top
 # Physical crease geometry at flexion joints, very fine material pigment.
 crease=.0011*gauss(theta,1.78,.052)*digit+.0009*gauss(theta,2.34,.060)*digit
 nail=gauss(theta,end-.13,.11)*gauss(t,digits[k],.0048)*digit if outer>.8 and t>.037 else 0
 r=radiusIn+outer*(thick-crease+.00065*nail)
 x,z=r*cos(theta),r*sin(theta)
 warm=clamp(.18*digit*gauss(theta,end-.48,.58)+.17*thum)
 color=blend(rgb('bf8b69'),rgb('bd7762'),warm)
 dark=.14*digit*(gauss(theta,1.78,.068)+gauss(theta,2.34,.064))+.11*(1-outer)+.045*(1-digit)*gauss(theta,1.0,.5)
 color=blend(color,rgb('87594e'),clamp(dark,0,.25))
 color=blend(color,rgb('d2a394'),clamp(nail*.72))
 color=tuple(clamp(v*(.98+.035*sin(220*t+theta*5))) for v in color)
 return x,z,color
# At t<.028 continuously interpolate from the actual clipped seam to the new swept hand.
def profile_f(t,i):
 f=fractions[i] if signed>0 else (-fractions[i])%1
 x,z,color=profile(t,f);origX,_,origZ=orig[i]
 transition=smooth((t-CUT)/.041)
 x=mix(origX,x,transition);z=mix(origZ,z,transition)
 color=blend(C[ring[i]],color,smooth((t-CUT)/.051))
 return x,z,color
levels=[-.009,-.002,.006,.013,.019,.025,.029,.033]+[round(.035+i*.00155,6) for i in range(72)]
levels=[t for t in levels if t<.145]+[.1455]
previous=ring;frames=[]
for t in levels:
 current=[]
 for i in range(NSEAM):
  x,z,c=profile_f(t,i);jw,ww=blendwt(dictwt(J[ring[i]],WS[ring[i]]),{BONE:1},smooth((t-CUT)/.037))
  current.append(vertex(world(x,t,z),(0,0,0),c,jw,ww))
 for i in range(NSEAM):
  k=(i+1)%NSEAM
  tri(previous[k],previous[i],current[i]);tri(previous[k],current[i],current[k])
 frames.append({'t':t,'start':current[0],'count':NSEAM})
 previous=current
# Top ring narrows onto dorsal pad; close it without a fan across the handle channel.
tip=vertex(world(.0268,.148,0),(0,0,0),rgb('ba8468'),(BONE,0,0,0),(1,0,0,0))
for i in range(NSEAM):tri(previous[(i+1)%NSEAM],previous[i],tip)
# Normals on new skin and seam from actual skin faces; untouched original values retained exactly.
acc=[[0.,0.,0.] for p in P];edges={}
for k in range(0,len(I),3):
 a,b,c=I[k:k+3];v=cross(sub(P[b],P[a]),sub(P[c],P[a]))
 for i in (a,b,c):
  if i not in locked:
   for j in range(3):acc[i][j]+=v[j]
 for p,q in ((a,b),(b,c),(c,a)):
  key=tuple(sorted((p,q)));edges[key]=edges.get(key,0)+1
assert all(v==2 for v in edges.values()),'skin must be closed manifold'
for i in range(len(P)):
 if i not in locked:N[i]=unit(acc[i])
def flat(data,n):return [round(v,n) for row in data for v in row]
features={}
for n,v in old.get('features',{}).items():
 ids=[mapped[k] for k in range(v['start'],v['start']+v['count']) if k in mapped]
 if ids:features[n]={'start':min(ids),'count':len(ids)}
features['articulated racket hand']=dict(start=new_start,count=len(P)-new_start)
replacement=dict(name='skin',p=flat(P,5),n=flat(N,5),c=flat(C,4),j=[k for row in J for k in row],w=flat(WS,6),i=I,features=features)
# Exact retained numeric data: original mesh uses same rounding and array order.
asset['meshes']=[replacement if m['name']=='skin' else m for m in asset['meshes']]
if 'stitched anatomical face/skull' in features:asset['headRevision']['headStart']=features['stitched anatomical face/skull']['start']
asset['gripRevision']={'version':'0.8.0','handBone':BONE,'cutLocalY':CUT,'seamVertexCount':NSEAM,'removedVertexCount':len(old['p'])//3-len(mapped),'newStart':new_start,'newCount':len(P)-new_start,'crossSections':frames,'digitCenters':digits,'family':'continuous wrist/palm and four curled digital pads, opposing thumb, grip channel, nails and flexion topology','physicalGripLength':.165,'gripMaxRadius':.019,'rigUnchanged':True}
total=sum(len(m['p'])//3 for m in asset['meshes']);assert total<46000,total
SRC.write_text('/* Original authored athlete, v0.8 continuous anatomical racket grip. */\nconst AthleteAsset='+json.dumps(asset,separators=(',',':'))+';\n')
print('GRIP_BUILD', 'seam',NSEAM,'removed',asset['gripRevision']['removedVertexCount'],'new',len(P)-new_start,'total athlete',total,'triangles',sum(len(m['i'])//3 for m in asset['meshes']))
