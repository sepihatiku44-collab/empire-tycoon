import random
random.seed(7)
def hx(c):return [int(c[i:i+2],16) for i in (1,3,5)]
def col(c,k):return '#%02x%02x%02x'%tuple(max(0,min(255,int(v*k))) for v in hx(c))
def mix(a,b,t):return '#%02x%02x%02x'%tuple(int(x+(y-x)*t) for x,y in zip(hx(a),hx(b)))
out=[]
def poly(pts,c):
    out.append(f'<polygon points="{" ".join(f"{x:.1f},{y:.1f}" for x,y in pts)}" fill="{c}" stroke="{c}" stroke-width="1"/>')
# faceted sky
N=6;G=[[(i*512/N+(random.uniform(-28,28) if 0<i<N else 0), j*512/N+(random.uniform(-28,28) if 0<j<N else 0)) for i in range(N+1)] for j in range(N+1)]
for j in range(N):
    for i in range(N):
        a,b,c,d=G[j][i],G[j][i+1],G[j+1][i+1],G[j+1][i]
        for t in ((a,b,c),(a,c,d)):
            y=sum(p[1] for p in t)/3/512
            poly(t,col(mix('#0f262c','#3f9fb5',y),random.uniform(.9,1.12)))
# isometric helpers
CX,CY,U=256,330,1.0
def P(x,y,z):return (CX+(x-z)*.866*U, CY+(x+z)*.5*U-y*U)
def face(q,c,k=2):
    a,b,cc,d=q;poly((a,b,cc),col(c,1.04));poly((a,cc,d),col(c,.95))
def box(x,z,w,d,y0,h,c):
    x1,z1,y1=x+w,z+d,y0+h
    face([P(x,y1,z1),P(x1,y1,z1),P(x1,y0,z1),P(x,y0,z1)],col(c,.84))
    face([P(x1,y1,z1),P(x1,y1,z),P(x1,y0,z),P(x1,y0,z1)],col(c,.64))
    face([P(x,y1,z),P(x1,y1,z),P(x1,y1,z1),P(x,y1,z1)],col(c,1.08))
    return x1,z1,y1
def windows(x,z,w,d,h,rows,c):
    for r in range(rows):
        y=20+r*(h-34)/rows;hh=(h-34)/rows*.55
        for i in range(2):
            a=x+w*(.16+i*.42);b=a+w*.26
            poly([P(a,y+hh,z+d),P(b,y+hh,z+d),P(b,y,z+d),P(a,y,z+d)],c)
            a=z+d*(.16+i*.42);b=a+d*.26
            poly([P(x+w,y+hh,a),P(x+w,y+hh,b),P(x+w,y,b),P(x+w,y,a)],col(c,.8))
# island
box(-150,-150,300,300,-26,26,'#6fbf5a')
box(-122,-122,244,244,0,6,'#cfd6d3')
def tower(x,z,w,d,h,c,rows,wc):
    box(x,z,w,d,6,h,c)
    for_y=6
    windows(x,z,w,d,h,rows,wc)
#removed
tower(-14,-22,84,84,214,'#ffc52e',6,'#16343c')
# pyramid roof
x,z,w,y=-14,-22,84,220;top=P(x+w/2,y+62,z+w/2)
poly([P(x,y,z+w),P(x+w,y,z+w),top],'#f08a2c');poly([P(x+w,y,z+w),P(x+w,y,z),top],'#c9611c')
tower(-102,32,66,66,80,'#e8603c',2,'#fff1c9')
tower(52,-102,58,58,104,'#3fb6c9',3,'#eafcff')
def tree(x,z,s):
    box(x-3,z-3,6,6,6,10*s,'#8a5a3a')
    y=6+10*s;t=P(x,y+34*s,z);a=P(x-14*s,y,z+14*s);b=P(x+14*s,y,z+14*s);c=P(x+14*s,y,z-14*s)
    poly([a,b,t],'#3f9a55');poly([b,c,t],'#2c7741')
tree(36,96,1.1);tree(94,62,.95);tree(96,100,.8)
body=''.join(out[:N*N*2]);city=''.join(out[N*N*2:])
def svg(scale):return f'<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512">{body}<g transform="translate(256 256) scale({scale}) translate(-256 -270)">{city}</g></svg>'
open('tools/icon.svg','w').write(svg(1.02))
