/* Architectural film layer. One camera (fitted to the finished-house photo), one house model.
   Draws, in order as the visitor scrolls: survey, plan, dimensions, 3D wireframe,
   site work, concrete slab, timber framing. Coordinates are meters.
   x runs along the right-hand facade, z along the left-hand facade, y is up. */
(function(){
'use strict';
var G={W:9.6556,D:12.4711,Hb:2.9966,tb:.3964,Hu:5.1394,Hr:5.6537,ob:.7514,ro:1.1751};
var CAM={x:-8.82989,y:1.7,z:-5.81172,yaw:.913203,pitch:.087278,f:1285.385};
var cy=Math.cos(CAM.yaw),sy=Math.sin(CAM.yaw),cp=Math.cos(CAM.pitch),sp=Math.sin(CAM.pitch);
var R=[[cy,0,-sy],[-sp*sy,cp,-sp*cy],[cp*sy,sp,cp*cy]];
function P(x,y,z){
  var X=x-CAM.x,Y=y-CAM.y,Z=z-CAM.z;
  var a=R[0][0]*X+R[0][1]*Y+R[0][2]*Z,b=R[1][0]*X+R[1][1]*Y+R[1][2]*Z,c=R[2][0]*X+R[2][1]*Y+R[2][2]*Z;
  return [800+CAM.f*a/c,533-CAM.f*b/c,c];
}
var W=G.W,D=G.D;
/* openings measured from the finished photo (wall coordinates) */
var OPEN={
  L:{ // facade x=0, ranges in z, y
    win:[[5.55,3.04,7.01,5.21],[.99,3.03,2.89,5.38]],
    glass:[[5.59,.05,6.78,2.41],[.81,.05,3.01,2.44]]},
  R:{ // facade z=0, ranges in x, y
    win:[[3.32,3.34,5.59,5.11],[9.6,3.42,10.32,5.27]],
    glass:[[3.01,.05,5.39,2.54]]}
};
var CHIM=[.9,1.8,2.2,3.1]; // x0,x1,z0,z1

var cl=function(x){return x<0?0:x>1?1:x};
var sg=function(t,a,b){return cl((t-a)/(b-a))};
var ez=function(p){return p<.5?2*p*p:1-Math.pow(-2*p+2,2)/2};
var ez3=function(p){return 1-Math.pow(1-p,3)};
var lp=function(a,b,p){return a+(b-a)*p};

/* ---------- concrete noise ---------- */
var noise=null;
function mkNoise(){
  var c=document.createElement('canvas');c.width=c.height=160;var x=c.getContext('2d');
  var d=x.createImageData(160,160);
  for(var i=0;i<d.data.length;i+=4){var v=150+Math.random()*60|0;d.data[i]=d.data[i+1]=v;d.data[i+2]=v-4;d.data[i+3]=255}
  x.putImageData(d,0,0);
  for(var k=0;k<90;k++){x.fillStyle='rgba(60,60,56,'+(Math.random()*.25)+')';x.beginPath();x.arc(Math.random()*160,Math.random()*160,Math.random()*1.8+.3,0,6.3);x.fill()}
  return c;
}

/* ---------- drawing helpers ---------- */
var C,ST;
function pt(p){return P(p[0],p[1],p[2])}
function lerp3(a,b,p){return [lp(a[0],b[0],p),lp(a[1],b[1],p),lp(a[2],b[2],p)]}
function line(a,b,p){
  if(p<=0)return;
  var A=pt(a),B=pt(lerp3(a,b,p));
  C.beginPath();C.moveTo(A[0],A[1]);C.lineTo(B[0],B[1]);C.stroke();
}
function poly(pts,close,p){
  // draw a polyline progressively by 3D length
  var n=pts.length,tot=0,ls=[];
  for(var i=0;i<n-1+(close?1:0);i++){var a=pts[i],b=pts[(i+1)%n];var l=Math.hypot(b[0]-a[0],b[1]-a[1],b[2]-a[2]);ls.push(l);tot+=l}
  var want=tot*p,acc=0;
  for(i=0;i<ls.length;i++){
    var a2=pts[i],b2=pts[(i+1)%n];
    if(want<=acc)break;
    var q=Math.min(1,(want-acc)/ls[i]);line(a2,b2,q);acc+=ls[i];
  }
}
function fillPoly(pts,style,a){
  C.save();C.globalAlpha=a==null?1:a;C.fillStyle=style;C.beginPath();
  pts.forEach(function(p,i){var q=pt(p);if(i)C.lineTo(q[0],q[1]);else C.moveTo(q[0],q[1])});
  C.closePath();C.fill();C.restore();
}
function pathPoly(pts){C.beginPath();pts.forEach(function(p,i){var q=pt(p);if(i)C.lineTo(q[0],q[1]);else C.moveTo(q[0],q[1])});C.closePath()}
function rectXY(x0,x1,y0,y1,z){return [[x0,y0,z],[x1,y0,z],[x1,y1,z],[x0,y1,z]]}   // facade z=const
function rectZY(z0,z1,y0,y1,x){return [[x,y0,z0],[x,y0,z1],[x,y1,z1],[x,y1,z0]]}   // facade x=const
function box(x0,x1,y0,y1,z0,z1){return {
  b:[[x0,y0,z0],[x1,y0,z0],[x1,y0,z1],[x0,y0,z1]],
  t:[[x0,y1,z0],[x1,y1,z0],[x1,y1,z1],[x0,y1,z1]]}}
function label(txt,x,y,al,size,col){
  C.save();C.globalAlpha=al;C.font='500 '+(size||15)+'px Manrope,Arial,sans-serif';C.textAlign='center';C.textBaseline='middle';
  C.lineWidth=4;C.strokeStyle='rgba(0,0,0,.5)';C.lineJoin='round';C.strokeText(txt,x,y);C.fillStyle=col||'#fff';C.fillText(txt,x,y);C.restore();
}
function tick(p,al){var q=pt(p);C.save();C.globalAlpha=al;C.beginPath();C.moveTo(q[0]-5,q[1]+5);C.lineTo(q[0]+5,q[1]-5);C.stroke();C.restore()}

var INK='#f3efe6',SOFT='rgba(243,239,230,';
function ink(w,a){C.shadowColor='rgba(10,20,35,.9)';C.shadowBlur=4;C.strokeStyle=SOFT+a+')';C.lineWidth=w*1.35;C.lineCap='round';C.lineJoin='round';C.setLineDash([])}

/* ---------- 1. survey ---------- */
function survey(t){
  var p=ez(sg(t,.95,2.0));if(p<=0)return;
  var e=1.5,q=[[-e,0,-e],[-e,0,W+e],[D+e,0,W+e],[D+e,0,-e]];
  var fade=1-sg(t,3.3,4.4)*.6;
  ink(1.3,.85*fade);C.setLineDash([14,9]);
  poly(q,true,p);C.setLineDash([]);
  // laser reference lines through the pad corners
  ink(.8,.32*fade*p);
  line([-e-6,0,-e],[D+e+7,0,-e],p);line([-e,0,-e-6],[-e,0,W+e+5],p);
  line([D+e,0,-e-5],[D+e,0,W+e+5],p);line([-e-5,0,W+e],[D+e+6,0,W+e],p);
  // stakes
  var names=['P1','P2','P3','P4'];
  q.forEach(function(c,i){
    var k=sg(p,i*.2,i*.2+.4);if(k<=0)return;
    ink(1.6,.95*fade);line([c[0],0,c[2]],[c[0],.55*k,c[2]],1);
    var g=pt([c[0],0,c[2]]);C.save();C.globalAlpha=.9*fade*k;C.strokeStyle=INK;C.lineWidth=1.2;
    C.beginPath();C.ellipse(g[0],g[1],13,5,0,0,6.3);C.stroke();C.beginPath();C.moveTo(g[0]-18,g[1]);C.lineTo(g[0]+18,g[1]);C.moveTo(g[0],g[1]-7);C.lineTo(g[0],g[1]+7);C.stroke();C.restore();
    var top=pt([c[0],.55,c[2]]);label(names[i],top[0],top[1]-16,.9*fade*k,14);
  });
}

/* ---------- 2. plan ---------- */
var IW=[ // interior walls, plan view segments [x0,z0,x1,z1]
  [4.6,0,4.6,3.7],[4.6,3.7,7.7,3.7],[7.7,3.7,7.7,W],[0,5.3,4.6,5.3],[4.6,5.3,4.6,W],[9.6,3.7,D,3.7]
];
function plan(t){
  var p=ez(sg(t,1.7,3.1));if(p<=0)return;
  var vis=1-sg(t,5.1,6.2)*.75;
  var t0=.28,i=t0;
  // exterior poche
  var outer=[[0,0,0],[D,0,0],[D,0,W],[0,0,W]];
  var inner=[[t0,0,t0],[D-t0,0,t0],[D-t0,0,W-t0],[t0,0,W-t0]];
  var pOut=sg(p,0,.45);
  ink(1.6,.95*vis);poly(outer,true,pOut);
  ink(1.1,.7*vis);poly(inner,true,pOut);
  var pf=sg(p,.35,.75);
  if(pf>0){C.save();C.globalAlpha=.12*pf*vis;C.fillStyle=INK;C.beginPath();
    outer.forEach(function(a,k){var q=pt(a);k?C.lineTo(q[0],q[1]):C.moveTo(q[0],q[1])});C.closePath();
    inner.slice().reverse().forEach(function(a,k){var q=pt(a);k?C.lineTo(q[0],q[1]):C.moveTo(q[0],q[1])});C.closePath();C.fill('evenodd');C.restore()}
  // interior walls
  IW.forEach(function(w,k){
    var a=sg(p,.4+k*.05,.7+k*.05);if(a<=0)return;
    var dx=w[2]-w[0],dz=w[3]-w[1],l=Math.hypot(dx,dz),nx=-dz/l*.07,nz=dx/l*.07;
    ink(1.2,.85*vis);
    line([w[0]+nx,0,w[1]+nz],[w[2]+nx,0,w[3]+nz],a);line([w[0]-nx,0,w[1]-nz],[w[2]-nx,0,w[3]-nz],a);
  });
  // openings on the perimeter (ground floor)
  var po=sg(p,.7,1);
  if(po>0){
    ink(1.3,.95*vis*po);
    OPEN.L.glass.forEach(function(o){line([0,0,o[0]],[0,0,o[2]],1);
      ink(.8,.9*vis*po);line([.14,0,o[0]],[.14,0,o[2]],1);line([-.14,0,o[0]],[-.14,0,o[2]],1);ink(1.3,.95*vis*po)});
    OPEN.R.glass.forEach(function(o){line([o[0],0,0],[o[2],0,0],1);
      ink(.8,.9*vis*po);line([o[0],0,.14],[o[2],0,.14],1);line([o[0],0,-.14],[o[2],0,-.14],1);ink(1.3,.95*vis*po)});
    // door swing at the entry (left facade)
    var o=OPEN.L.glass[0],rad=(o[2]-o[0]);
    ink(.9,.8*vis*po);var arc=[],n=14;for(var k=0;k<=n;k++){var a2=k/n*Math.PI/2;arc.push([Math.sin(a2)*rad,0,o[0]+(1-Math.cos(a2))*rad*0+Math.cos(a2)*0+0])}
    // swing: hinge at (0,o[0]), door from (0,o[2]) rotating into the house
    arc=[];for(k=0;k<=n;k++){var th=k/n*Math.PI/2;arc.push([Math.sin(th)*rad,0,o[0]+Math.cos(th)*rad])}
    poly(arc,false,1);line([0,0,o[0]],[rad,0,o[0]],1);
  }
  // stair run (plan symbol)
  var ps=sg(p,.7,1);
  if(ps>0){ink(.9,.75*vis*ps);for(var s=0;s<9;s++){line([.7+s*.42,0,3.75],[.7+s*.42,0,5.25],1)};line([.7,0,3.75],[4.4,0,3.75],1);line([.7,0,5.25],[4.4,0,5.25],1)}
  // room names
  var pn=sg(p,.78,1);
  if(pn>0){
    [['Entry',2.3,1.6],['Kitchen',6.1,2.0],['Living',9.2,6.3],['Study',2.3,7.3],['Dining',6.1,6.7]].forEach(function(r){
      var q=pt([r[1],0,r[2]]);label(r[0],q[0],q[1],.85*pn*vis,16)});
  }
  // dimensions
  var pd=ez(sg(t,2.2,3.4));
  if(pd>0){
    var dv=vis*pd;ink(1,.9*dv);
    var o1=-2.1;
    line([0,0,-.35],[0,0,o1-.3],1);line([D,0,-.35],[D,0,o1-.3],1);line([0,0,o1],[D,0,o1],1);
    tick([0,0,o1],.9*dv);tick([D,0,o1],.9*dv);
    var m=pt([D/2,0,o1]);label('40′-11″',m[0]+4,m[1]+20,dv,16);
    var o2=-2.1;
    line([-.35,0,0],[o2-.3,0,0],1);line([-.35,0,W],[o2-.3,0,W],1);line([o2,0,0],[o2,0,W],1);
    tick([o2,0,0],.9*dv);tick([o2,0,W],.9*dv);
    var m2=pt([o2,0,W/2]);label('31′-8″',m2[0]-6,m2[1]+20,dv,16);
    // opening widths
    ink(.8,.75*dv);var o3=-1.0;
    var g=OPEN.R.glass[0];line([g[0],0,o3],[g[2],0,o3],1);tick([g[0],0,o3],.8*dv);tick([g[2],0,o3],.8*dv);
    var m3=pt([(g[0]+g[2])/2,0,o3]);label('7′-10″',m3[0],m3[1]+15,.85*dv,13);
    var g2=OPEN.L.glass[1];line([o3,0,g2[0]],[o3,0,g2[2]],1);tick([o3,0,g2[0]],.8*dv);tick([o3,0,g2[2]],.8*dv);
    var m4=pt([o3,0,(g2[0]+g2[2])/2]);label('7′-3″',m4[0]-2,m4[1]+15,.85*dv,13);
  }
}

/* ---------- 3. wireframe ---------- */
function winRect(face,o,al){
  var pts=face==='L'?rectZY(o[0],o[2],o[1],o[3],0):rectXY(o[0],o[2],o[1],o[3],0);
  ink(1.1,al);poly(pts,true,1);
}
function wire(t){
  var base=sg(t,3.1,3.35);if(base<=0)return;
  var fade=1-sg(t,7.1,8.4);if(fade<=0)return;
  var hold=1-sg(t,5.0,7.0)*.55;
  var A=fade*hold;
  var p1=ez(sg(t,3.1,4.0)),p2=ez(sg(t,3.9,4.5)),p3=ez(sg(t,4.3,4.95)),p4=ez(sg(t,4.8,5.5)),p5=ez(sg(t,5.2,5.9)),p6=ez(sg(t,5.6,6.1));
  var Hg=G.Hb-G.tb,ob=G.ob,ro=G.ro;
  var cs=[[0,0],[D,0],[D,W],[0,W]];
  // translucent faces
  function face(pts,a){fillPoly(pts,'#f3efe6',a)}
  if(p1>0){
    var h1=Hg*p1;
    face(rectXY(0,D,0,h1,0),.05*A);face(rectZY(0,W,0,h1,0),.05*A);
    ink(1.25,.95*A);
    cs.forEach(function(c,i){line([c[0],0,c[1]],[c[0],h1,c[1]],1)});
    ink(1.1,.9*A);poly(cs.map(function(c){return[c[0],h1,c[1]]}),true,1);
    // intermediate wall studs in wireframe language
    ink(.7,.35*A);
    var n=Math.round(D/1.2);for(var i=1;i<n;i++){line([D*i/n,0,0],[D*i/n,h1,0],1)}
    n=Math.round(W/1.2);for(i=1;i<n;i++){line([0,0,W*i/n],[0,h1,W*i/n],1)}
  }
  if(p2>0){
    ink(1.4,.95*A);
    var s0=[[-ob,Hg,-ob],[D+ob,Hg,-ob],[D+ob,Hg,W+ob],[-ob,Hg,W+ob]],s1=s0.map(function(a){return[a[0],G.Hb,a[2]]});
    poly(s0,true,p2);poly(s1,true,p2);
    ink(1,.9*A);s0.forEach(function(a,i){line(a,s1[i],p2)});
    face(rectXY(-ob,D+ob,Hg,G.Hb,-ob),.1*A*p2);face(rectZY(-ob,W+ob,Hg,G.Hb,-ob),.1*A*p2);
  }
  if(p3>0){
    var h3=lp(G.Hb,G.Hu,p3);
    face(rectXY(0,D,G.Hb,h3,0),.045*A);face(rectZY(0,W,G.Hb,h3,0),.045*A);
    ink(1.25,.95*A);cs.forEach(function(c){line([c[0],G.Hb,c[1]],[c[0],h3,c[1]],1)});
    ink(1.1,.9*A);poly(cs.map(function(c){return[c[0],h3,c[1]]}),true,1);
    ink(.7,.35*A);
    var n2=Math.round(D/1.2);for(var j=1;j<n2;j++){line([D*j/n2,G.Hb,0],[D*j/n2,h3,0],1)}
    n2=Math.round(W/1.2);for(j=1;j<n2;j++){line([0,G.Hb,W*j/n2],[0,h3,W*j/n2],1)}
  }
  if(p4>0){
    var r0=[[-ro,G.Hu,-ro],[D+ro,G.Hu,-ro],[D+ro,G.Hu,W+ro],[-ro,G.Hu,W+ro]],r1=r0.map(function(a){return[a[0],G.Hr,a[2]]});
    ink(1.5,.95*A);poly(r0,true,p4);poly(r1,true,p4);
    ink(1.1,.9*A);r0.forEach(function(a,i){line(a,r1[i],p4)});
    ink(.7,.4*A);
    var nn=18;for(var k=1;k<nn;k++){line([-ro+(D+2*ro)*k/nn,G.Hu,-ro],[-ro+(D+2*ro)*k/nn,G.Hu,W+ro],p4)}
    face(rectXY(-ro,D+ro,G.Hu,G.Hr,-ro),.08*A*p4);face(rectZY(-ro,W+ro,G.Hu,G.Hr,-ro),.08*A*p4);
  }
  if(p5>0){
    var a5=.95*A*p5;
    OPEN.L.win.forEach(function(o){winRect('L',o,a5)});OPEN.R.win.forEach(function(o){winRect('R',o,a5)});
    OPEN.L.glass.forEach(function(o){winRect('L',o,a5)});OPEN.R.glass.forEach(function(o){winRect('R',o,a5)});
    // mullions
    ink(.9,.8*A*p5);
    var b=OPEN.L.win[1];line([0,b[1],(b[0]+b[2])/2],[0,b[3],(b[0]+b[2])/2],1);
    b=OPEN.L.glass[1];line([0,b[1],(b[0]+b[2])/2],[0,b[3],(b[0]+b[2])/2],1);
    b=OPEN.R.glass[0];line([(b[0]+b[2])/2,b[1],0],[(b[0]+b[2])/2,b[3],0],1);
  }
  if(p6>0){
    ink(1.2,.95*A);var c=CHIM,top=G.Hr+1.15*p6;
    [[c[0],c[2]],[c[1],c[2]],[c[1],c[3]],[c[0],c[3]]].forEach(function(q){line([q[0],G.Hr,q[1]],[q[0],top,q[1]],1)});
    poly([[c[0],top,c[2]],[c[1],top,c[2]],[c[1],top,c[3]],[c[0],top,c[3]]],true,1);
  }
  // structural callouts
  var pc=sg(t,4.5,5.2)*(1-sg(t,6.4,7.0));
  if(pc>0){
    var a=pt([D,G.Hu,0]),b2=pt([D*.55,G.Hr,-ro]);
    label('Roof',pt([D*.8,G.Hr,-ro])[0],pt([D*.8,G.Hr,-ro])[1]-22,.9*pc,15);
    label('Upper floor',pt([D+ob,G.Hb-.2,0])[0]+8,pt([D+ob,G.Hb-.2,0])[1]-22,.9*pc,15);
    label('Ground floor',pt([D,.8,0])[0]+16,pt([D,.8,0])[1]-8,.9*pc,15);
  }
}

/* ---------- 4. excavation ---------- */
function concreteFill(pts,bright){
  if(!noise)noise=mkNoise();
  C.save();pathPoly(pts);C.clip();
  C.fillStyle=C.createPattern(noise,'repeat');C.fillRect(0,0,1600,1066);
  C.globalCompositeOperation='multiply';C.fillStyle='rgba(120,110,98,'+(bright||.5)+')';C.fillRect(0,0,1600,1066);
  C.restore();
}
var SLAB=.4,TR=.7;
function ringPts(m){return [[-m,0,-m],[D+m,0,-m],[D+m,0,W+m],[-m,0,W+m]]}
function evenOdd(o,i,fill,al){
  C.save();C.globalAlpha=al;C.beginPath();
  o.forEach(function(a,k){var q=pt(a);k?C.lineTo(q[0],q[1]):C.moveTo(q[0],q[1])});C.closePath();
  i.forEach(function(a,k){var q=pt(a);k?C.lineTo(q[0],q[1]):C.moveTo(q[0],q[1])});C.closePath();
  C.fillStyle=fill;C.fill('evenodd');C.restore();
}
/* ---------- 4. site work: trench ring and graded pad ---------- */
function dig(t){
  var p=ez(sg(t,5.2,6.2)),back=1-sg(t,6.6,7.2);if(p<=0||back<=0)return;
  var A=back;
  fillPoly(ringPts(TR*p+.05),'#6b563f',.55*A*p);
  evenOdd(ringPts(TR*p+.05),ringPts(.05),'#3f2e20',.8*A);
  ink(1,.8*A);poly(ringPts(TR*p+.05),true,1);poly(ringPts(.05),true,1);
}
/* ---------- 5. concrete slab and foundation walls ---------- */
function foundation(t){
  var back=1-sg(t,8.6,9.3);if(back<=0)return;
  var pr=ez(sg(t,5.9,7.0));if(pr<=0)return;
  var h=SLAB*pr,m=.22;
  C.save();C.globalAlpha=back;
  // two visible sides (x=-m facade and z=-m facade), then the top
  var s1=[[-m,0,-m],[-m,0,W+m],[-m,h,W+m],[-m,h,-m]];
  var s2=[[-m,0,-m],[D+m,0,-m],[D+m,h,-m],[-m,h,-m]];
  var top=[[-m,h,-m],[D+m,h,-m],[D+m,h,W+m],[-m,h,W+m]];
  concreteFill(s1,.62);concreteFill(s2,.52);concreteFill(top,.34);
  C.strokeStyle='rgba(40,38,34,.55)';C.lineWidth=1.1;
  [s1,s2,top].forEach(function(f){pathPoly(f);C.stroke()});
  // anchor bolts
  if(pr>.8){C.fillStyle='rgba(60,60,60,.8)';for(var x=.6;x<D;x+=1.6){var q=pt([x,h,.12]);C.fillRect(q[0]-1.5,q[1]-6,3,6)}}
  C.restore();
}

/* ---------- 6. timber framing ---------- */
var WOOD=['#b9783a','#dba66a'];
function stud(a,b,w,al,dark){
  var A=pt(a),B=pt(b);var z=(A[2]+B[2])/2;var wd=Math.max(1.6,Math.min(8,CAM.f*w/z));
  C.save();C.globalAlpha=al;C.lineCap='butt';
  C.strokeStyle=dark?'#8c5a2c':'#d29a5a';C.lineWidth=wd;C.beginPath();C.moveTo(A[0],A[1]);C.lineTo(B[0],B[1]);C.stroke();
  C.strokeStyle='rgba(250,222,170,.55)';C.lineWidth=Math.max(.8,wd*.28);C.beginPath();C.moveTo(A[0]-wd*.18,A[1]);C.lineTo(B[0]-wd*.18,B[1]);C.stroke();
  C.restore();
}
function wallFrame(face,y0,y1,p,al,open){
  var len=face==='x'?D:W,n=Math.round(len/.6);
  var h=lp(y0,y1,p);
  function at(u,y){return face==='x'?[u,y,0]:[0,y,u]}
  // bottom and top plates
  stud(at(0,y0+.04),at(len*Math.min(1,p*1.4),y0+.04),.1,al,true);
  for(var i=0;i<=n;i++){
    var u=len*i/n,skip=false;
    (open||[]).forEach(function(o){if(u>o[0]&&u<o[2]&&true)skip=true});
    var inOpen=(open||[]).some(function(o){return u>o[0]&&u<o[2]});
    if(inOpen){ // jack studs at the opening: handled below, here only above header
      var o=(open||[]).filter(function(o){return u>o[0]&&u<o[2]})[0];
      if(o[3]<y1-.05)stud(at(u,o[3]),at(u,h),.09,al);
      if(o[1]>y0+.1)stud(at(u,y0),at(u,Math.min(h,o[1])),.09,al);
      continue;
    }
    stud(at(u,y0),at(u,h),.09,al);
  }
  (open||[]).forEach(function(o){
    if(h<o[3])return;
    stud(at(o[0],y0),at(o[0],o[3]),.1,al);stud(at(o[2],y0),at(o[2],o[3]),.1,al);
    stud(at(o[0]-.05,o[3]),at(o[2]+.05,o[3]),.14,al,true);
  });
  if(p>.9)stud(at(0,y1),at(len,y1),.1,al,true);
}
function framing(t){
  var ap=1-sg(t,8.8,9.5);if(ap<=0)return;
  var g1=ez(sg(t,7.2,8.0)),fl=ez(sg(t,7.9,8.3)),g2=ez(sg(t,8.2,8.8)),rf=ez(sg(t,8.5,9.2));
  var Hg=G.Hb-G.tb,y0=.45;
  var openLx=OPEN.L.glass.map(function(o){return [o[0],o[1],o[2],o[3]]});
  var openRx=OPEN.R.glass.map(function(o){return [o[0],o[1],o[2],o[3]]});
  var wL=[],wR=[];
  OPEN.L.glass.forEach(function(o){wL.push([o[0],Math.max(o[1],y0),o[2],o[3]])});
  OPEN.R.glass.forEach(function(o){wR.push([o[0],Math.max(o[1],y0),o[2],o[3]])});
  var uL=[],uR=[];
  OPEN.L.win.forEach(function(o){uL.push([o[0],o[1],o[2],o[3]])});
  OPEN.R.win.forEach(function(o){uR.push([o[0],o[1],o[2],o[3]])});
  C.save();
  // far faces first (seen through the frame)
  if(g1>0){
    var far=ap*.75;
    // far x=D facade and z=W facade, drawn as plain stud rows
    for(var x=0;x<=D;x+=.6)stud([x,y0,W],[x,lp(y0,Hg,g1),W],.09,far*.8);
    for(var z=0;z<=W;z+=.6)stud([D,y0,z],[D,lp(y0,Hg,g1),z],.09,far*.8);
    stud([0,y0,W],[D,y0,W],.1,far,true);stud([D,y0,0],[D,y0,W],.1,far,true);
    wallFrame('z',y0,Hg,g1,ap,wL);wallFrame('x',y0,Hg,g1,ap,wR);
    if(g1>.9){stud([0,Hg,0],[D,Hg,0],.1,ap,true);stud([0,Hg,0],[0,Hg,W],.1,ap,true)}
  }
  if(fl>0){
    // floor joists and rim boards
    for(var z2=0;z2<=W;z2+=.6)stud([-ob(),Hg-.18,z2*fl],[D+ob(),Hg-.18,z2*fl],.07,ap*.7);
    stud([-ob(),Hg,-ob()],[lp(-ob(),D+ob(),fl),Hg,-ob()],.2,ap,true);stud([-ob(),Hg,-ob()],[-ob(),Hg,lp(-ob(),W+ob(),fl)],.2,ap,true);
    stud([-ob(),G.Hb,-ob()],[lp(-ob(),D+ob(),fl),G.Hb,-ob()],.12,ap,true);stud([-ob(),G.Hb,-ob()],[-ob(),G.Hb,lp(-ob(),W+ob(),fl)],.12,ap,true);
  }
  if(g2>0){
    for(var x2=0;x2<=D;x2+=.6)stud([x2,G.Hb,W],[x2,lp(G.Hb,G.Hu,g2),W],.09,ap*.6);
    for(var z3=0;z3<=W;z3+=.6)stud([D,G.Hb,z3],[D,lp(G.Hb,G.Hu,g2),z3],.09,ap*.6);
    wallFrame('z',G.Hb,G.Hu,g2,ap,uL);wallFrame('x',G.Hb,G.Hu,g2,ap,uR);
  }
  if(rf>0){
    // roof joists with overhang
    for(var x3=-G.ro;x3<=D+G.ro;x3+=.6)stud([x3,G.Hu+.05,-G.ro],[x3,G.Hu+.05,lp(-G.ro,W+G.ro,rf)],.07,ap);
    stud([-G.ro,G.Hu+.05,-G.ro],[lp(-G.ro,D+G.ro,rf),G.Hu+.05,-G.ro],.16,ap,true);
    stud([-G.ro,G.Hu+.05,-G.ro],[-G.ro,G.Hu+.05,lp(-G.ro,W+G.ro,rf)],.16,ap,true);
  }
  C.restore();
  function ob(){return G.ob}
}



/* ---------- 6b. timber frame: every stud, plate, joist and rafter is its own flying piece ---------- */
var FRP=null;
function buildFrame(){
  var rnd=mulberry(23),out=[],cdir=[-.67,.12,-.73];
  var WOODS=[[216,160,98],[196,138,78],[226,176,112],[184,126,70]];
  function fly(o){
    var a=rnd()*6.283,e=(rnd()-.3)*1.5;
    var d=[Math.cos(a)*Math.cos(e),Math.sin(e)*.9+.4,Math.sin(a)*Math.cos(e)];
    var tc=rnd()*1.1;d=[d[0]+cdir[0]*tc,d[1]+cdir[1]*tc,d[2]+cdir[2]*tc];
    var L=Math.hypot(d[0],d[1],d[2]),mag=11+rnd()*20;
    o.off=[d[0]/L*mag,d[1]/L*mag,d[2]/L*mag];
    o.arc=[(rnd()-.5)*5,(rnd()-.5)*3,(rnd()-.5)*5];
    o.r0=[(rnd()-.5)*5,(rnd()-.5)*5,(rnd()-.5)*5];
  }
  function mk(cx,cy,cz,hx,hy,hz,t0,dur){
    var w=WOODS[(rnd()*WOODS.length)|0],j=.92+rnd()*.16;
    var o={face:'L',c:[cx,cy,cz],h:[hx,hy,hz],kind:'lumber',t0:t0,dur:dur,id:out.length,
      col:[Math.min(255,w[0]*j)|0,Math.min(255,w[1]*j)|0,Math.min(255,w[2]*j)|0]};
    fly(o);out.push(o);return o;
  }
  var y0=.4,Hg=G.Hb-G.tb,TH=.14,SW=.065,PLT=.05;
  /* one wall: u runs along the wall, d is how far the wall sits from its outer plane */
  function wall(f,len,yb,yt,ops,tb,far){
    var dd=TH/2+(far?0:0),sgn=far?-1:1;
    function box(u0,u1,ya,yb2,t0,dur,d2){
      var uc=(u0+u1)/2,yc=(ya+yb2)/2,hu=(u1-u0)/2,hy=(yb2-ya)/2,dep=(d2==null?dd:d2);
      if(f==='L'){var x=far?D-dep:dep;return mk(x,yc,uc,TH/2,hy,hu,t0,dur)}
      var z=far?W-dep:dep;return mk(uc,yc,z,hu,hy,TH/2,t0,dur);
    }
    var gap=.0;
    /* bottom plate and double top plate */
    for(var u=0;u<len-.01;u+=2.4){var u1=Math.min(len,u+2.4);box(u,u1,yb,yb+PLT*2,tb+u/len*.5+rnd()*.15,.5)}
    for(u=0;u<len-.01;u+=2.4){u1=Math.min(len,u+2.4);box(u,u1,yt-PLT*4,yt,tb+.4+u/len*.5+rnd()*.15,.5)}
    var sy0=yb+PLT*2,sy1=yt-PLT*4;
    function inOp(uu){for(var i=0;i<ops.length;i++){if(uu>ops[i][0]-.03&&uu<ops[i][2]+.03)return ops[i]}return null}
    for(u=SW/2;u<len;u+=.4){
      var op=inOp(u);
      if(op){
        /* cripples above the header and under the sill */
        if(op[3]+.2<sy1-.1)box(u-SW/2,u+SW/2,op[3]+.2,sy1,tb+.25+u/len*.5+rnd()*.2,.5);
        if(op[1]>sy0+.5)box(u-SW/2,u+SW/2,sy0,op[1]-.1,tb+.2+u/len*.5+rnd()*.2,.5);
      }else box(u-SW/2,u+SW/2,sy0,sy1,tb+.1+u/len*.55+rnd()*.2,.5);
    }
    ops.forEach(function(o){
      var ts=tb+.15+(o[0]/len)*.5;
      box(o[0]-SW*2,o[0]-SW,sy0,sy1,ts,.5);box(o[2]+SW,o[2]+SW*2,sy0,sy1,ts+.05,.5);
      box(o[0]-SW,o[2]+SW,o[3],o[3]+.2,ts+.1,.5);
      if(o[1]>sy0+.5)box(o[0]-SW,o[2]+SW,o[1]-.1,o[1],ts+.1,.5);
    });
  }
  var LO=OPEN.L.win.concat(OPEN.L.glass).map(function(o){return [o[0],Math.max(o[1],y0),o[2],o[3]]});
  var RO=OPEN.R.win.concat(OPEN.R.glass).map(function(o){return [o[0],Math.max(o[1],y0),o[2],o[3]]});
  var UL=OPEN.L.win.slice(),UR=OPEN.R.win.slice();
  /* ground floor walls, then the upper floor */
  wall('L',W,y0,Hg,LO.filter(function(o){return o[3]<=Hg}),7.0,false);wall('R',D,y0,Hg,RO.filter(function(o){return o[3]<=Hg}),7.05,false);
  wall('L',W,y0,Hg,[],7.1,true);wall('R',D,y0,Hg,[],7.15,true);
  var upL=UL.filter(function(o){return o[1]>=G.Hb-.2}),upR=UR.filter(function(o){return o[1]>=G.Hb-.2});
  wall('L',W,G.Hb,G.Hu,upL,7.75,false);wall('R',D,G.Hb,G.Hu,upR,7.8,false);
  wall('L',W,G.Hb,G.Hu,[],7.85,true);wall('R',D,G.Hb,G.Hu,[],7.9,true);
  /* interior partition studs on the ground floor */
  IW.forEach(function(w,k){
    var vx=Math.abs(w[2]-w[0])<.01,len=Math.hypot(w[2]-w[0],w[3]-w[1]),n=Math.max(2,Math.round(len/.45));
    for(var i=0;i<=n;i++){
      var p=i/n,x=lp(w[0],w[2],p),z=lp(w[1],w[3],p),ts=7.4+k*.05+p*.3+rnd()*.15;
      mk(x,(y0+PLT*2+Hg-PLT*4)/2,z,vx?.04:SW/2,(Hg-PLT*6-y0)/2,vx?SW/2:.04,ts,.5);
    }
    mk((w[0]+w[2])/2,Hg-PLT*2,(w[1]+w[3])/2,vx?.05:len/2,PLT*2,vx?len/2:.05,7.5+k*.05,.5);
  });
  /* floor joists across the short span, two beams under them */
  for(var x=.2;x<D;x+=.45){
    mk(x,Hg+.1,W*.25,.032,.1,W*.25-.02,7.55+x/D*.3+rnd()*.1,.5);
    mk(x,Hg+.1,W*.75,.032,.1,W*.25-.02,7.6+x/D*.3+rnd()*.1,.5);
  }
  for(var k2=0;k2<3;k2++){mk(D*(k2+.5)/3,Hg-.1,W/2,D/6-.02,.13,.07,7.45+k2*.1,.55)}
  mk(D/2,Hg,-.04,D/2,.12,.045,7.6,.5);mk(-.04,Hg,W/2,.045,.12,W/2,7.65,.5);
  /* roof rafters with overhang, ridge beam and edge boards */
  for(x=-G.ro;x<=D+G.ro;x+=.6){
    var tr=8.0+((x+G.ro)/(D+2*G.ro))*.25+rnd()*.08;
    mk(x,G.Hu+.12,(-G.ro+W/2)/2,.035,.11,(W/2+G.ro)/2-.02,tr,.5);
    mk(x,G.Hu+.12,(W/2+W+G.ro)/2,.035,.11,(W/2+G.ro)/2-.02,tr+.04,.5);
  }
  mk(D/2,G.Hu+.28,W/2,D/2+G.ro,.09,.06,8.2,.5);
  mk(D/2,G.Hu+.12,-G.ro,D/2+G.ro,.13,.04,8.15,.5);mk(-G.ro,G.Hu+.12,W/2,.04,.13,W/2+G.ro,8.2,.5);
  return out;
}

/* ---------- 7. exterior assembly: hundreds of individual pieces fly in through real 3D space ---------- */
var IMGD={},PCS=null;
function loadImg(k,src){var im=new Image();im.onload=function(){var c=document.createElement('canvas');c.width=im.naturalWidth;c.height=im.naturalHeight;var x=c.getContext('2d');x.drawImage(im,0,0);try{IMGD[k]={d:x.getImageData(0,0,c.width,c.height).data,w:c.width,h:c.height};PCS=null}catch(e){}};im.src=src}
loadImg('house','img/m_house.webp');loadImg('wrap','img/m_wrap.webp');
function samp(k,x,y){
  var m=IMGD[k];if(!m)return [150,140,125];
  var cx=Math.round(x*m.w/1600),cy=Math.round(y*m.h/1066),r=0,g=0,b=0,n=0;
  for(var dy=-4;dy<=4;dy+=2)for(var dx=-4;dx<=4;dx+=2){
    var X=Math.max(0,Math.min(m.w-1,cx+dx)),Y=Math.max(0,Math.min(m.h-1,cy+dy)),i=(Y*m.w+X)*4;r+=m.d[i];g+=m.d[i+1];b+=m.d[i+2];n++;
  }
  return [r/n,g/n,b/n];
}
function mulberry(a){return function(){a|=0;a=a+0x6D2B79F5|0;var t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
var CAMP=[CAM.x,CAM.y,CAM.z];
function overlapsOpen(face,u0,u1,y0,y1,pad){
  var lists=face==='L'?[OPEN.L.win,OPEN.L.glass]:[OPEN.R.win,OPEN.R.glass];
  for(var a=0;a<lists.length;a++)for(var i=0;i<lists[a].length;i++){var o=lists[a][i];
    if(u1>o[0]-pad&&u0<o[2]+pad&&y1>o[1]-pad&&y0<o[3]+pad)return true}
  return false;
}
function buildPieces(){
  var rnd=mulberry(11),out=[];
  var cdir=[-.67,.12,-.73];
  function mk(face,u,y,hw,hh,th,off,kind,key,t0,dur,col){
    var c=face==='L'?[-off-th/2,y,u]:[u,y,-off-th/2];
    var h=face==='L'?[th/2,hh,hw]:[hw,hh,th/2];
    var a=rnd()*6.283,e=(rnd()-.35)*1.4;
    var d=[Math.cos(a)*Math.cos(e),Math.sin(e)*.9+.35,Math.sin(a)*Math.cos(e)];
    var tc=rnd()*.9;d=[d[0]+cdir[0]*tc,d[1]+cdir[1]*tc,d[2]+cdir[2]*tc];
    var L=Math.hypot(d[0],d[1],d[2]);var mag=11+rnd()*20;
    var o={face:face,c:c,h:h,kind:kind,t0:t0,dur:dur,
      off:[d[0]/L*mag,d[1]/L*mag,d[2]/L*mag],
      arc:[(rnd()-.5)*5,(rnd()-.5)*3,(rnd()-.5)*5],
      r0:[(rnd()-.5)*5,(rnd()-.5)*5,(rnd()-.5)*5],id:out.length};
    if(col)o.col=col;else if(kind==='sheath'){var jj=.95+rnd()*.08;o.col=[214*jj|0,208*jj|0,194*jj|0]}else{
      var q=P(c[0],c[1],c[2]);var s=samp(key,q[0],q[1]);var j=.9+rnd()*.2;
      o.col=[Math.min(255,s[0]*j)|0,Math.min(255,s[1]*j)|0,Math.min(255,s[2]*j)|0];
    }
    out.push(o);return o;
  }
  var Hg=G.Hb-G.tb,y0=.4,faces=[['L',W],['R',D]];
  faces.forEach(function(F){
    var f=F[0],len=F[1],i,u,y;
    /* sheathing panels */
    for(u=0;u<len;u+=1.2){
      [[y0,Hg],[G.Hb,G.Hu]].forEach(function(r){
        var uu=Math.min(len,u+1.2);
        if(overlapsOpen(f,u,uu,r[0],r[1],-.05))return;
        mk(f,(u+uu)/2,(r[0]+r[1])/2,(uu-u)/2-.01,(r[1]-r[0])/2-.01,.03,0,'sheath','wrap',9.8+rnd()*.7+u/len*.15,.55+rnd()*.15);
      });
    }
    /* stone courses on the ground floor */
    var row=0;
    for(y=y0;y<Hg-.1;y+=.22,row++){
      u=0;
      while(u<len){
        var w=.36+rnd()*.26;if(u+w>len)w=len-u;
        if(w>.12&&!overlapsOpen(f,u,u+w,y,y+.22,.03)){
          var st=mk(f,u+w/2,y+.11,w/2-.012,.1,.11,.03,'stone','house',10.2+row*.075+rnd()*.5,.5+rnd()*.25);
        }
        u+=w;
      }
    }
    /* white oak boards on the upper floor, cut around the windows */
    for(u=.05;u<len-.05;u+=.15){
      var segs=[[G.Hb+.02,G.Hu-.02]];
      var lists=f==='L'?[OPEN.L.win,OPEN.L.glass]:[OPEN.R.win,OPEN.R.glass];
      lists.forEach(function(l){l.forEach(function(o){
        if(u+.07>o[0]-.03&&u-.07<o[2]+.03){
          var n2=[];segs.forEach(function(s){
            if(o[3]<s[0]||o[1]>s[1]){n2.push(s);return}
            if(o[1]-.03>s[0]+.1)n2.push([s[0],o[1]-.03]);
            if(o[3]+.03<s[1]-.1)n2.push([o[3]+.03,s[1]]);
          });segs=n2;
        }
      })});
      segs.forEach(function(s){
        mk(f,u,(s[0]+s[1])/2,.068,(s[1]-s[0])/2,.045,.03,'oak','house',10.3+(u/len)*.9+rnd()*.35,.5+rnd()*.2);
      });
    }
    /* concrete floor band */
    var bl=len+2*G.ob;
    for(u=-G.ob;u<len+G.ob;u+=2.4){
      var uu2=Math.min(len+G.ob,u+2.4);
      var p=mk(f,(u+uu2)/2,G.Hb-G.tb/2,(uu2-u)/2-.01,G.tb/2,.12,G.ob,'band','house',10.9+rnd()*.5,.55);
    }
    /* windows and doors: black frames fly in, then the glass slides and locks */
    var lists2=f==='L'?[OPEN.L.win,OPEN.L.glass]:[OPEN.R.win,OPEN.R.glass];
    lists2.forEach(function(l){l.forEach(function(o){
      var cu=(o[0]+o[2])/2,cy=(o[1]+o[3])/2,ww=(o[2]-o[0])/2,hh=(o[3]-o[1])/2,tt=10.9+rnd()*.6;
      var fcol=[22,24,26];
      mk(f,cu,cy,ww-.03,hh-.03,.012,.005,'glass','house',tt+.35,.6,null);
      mk(f,cu,o[1]+.03,ww,.035,.09,.03,'frame','house',tt,.55,fcol);
      mk(f,cu,o[3]-.03,ww,.035,.09,.03,'frame','house',tt+.05,.55,fcol);
      mk(f,o[0]+.03,cy,.035,hh,.09,.03,'frame','house',tt+.1,.55,fcol);
      mk(f,o[2]-.03,cy,.035,hh,.09,.03,'frame','house',tt+.15,.55,fcol);
      if(ww>.9)mk(f,cu,cy,.02,hh,.07,.03,'frame','house',tt+.2,.55,fcol);
    })});
    /* roof edge: fascia boards descend from above */
    var rl=len+2*G.ro;
    for(u=-G.ro;u<len+G.ro;u+=1.3){
      var uu3=Math.min(len+G.ro,u+1.3);
      mk(f,(u+uu3)/2,(G.Hu+G.Hr)/2+.02,(uu3-u)/2-.012,(G.Hr-G.Hu)/2,.09,G.ro,'roof','house',11.0+rnd()*.55,.55);
    }
  });
  /* pieces arriving from above get a higher start */
  out.forEach(function(o){if(o.kind==='roof'){o.off[1]=Math.abs(o.off[1])+9}});
  return out;
}
function eul(a,b,c){
  var ca=Math.cos(a),sa=Math.sin(a),cb=Math.cos(b),sb=Math.sin(b),cc=Math.cos(c),sc=Math.sin(c);
  return [[cb*cc,-cb*sc,sb],[ca*sc+sa*sb*cc,ca*cc-sa*sb*sc,-sa*cb],[sa*sc-ca*sb*cc,sa*cc+ca*sb*sc,ca*cb]];
}
var BF=[[0,2,6,4,[-1,0,0]],[1,3,7,5,[1,0,0]],[0,1,5,4,[0,-1,0]],[2,3,7,6,[0,1,0]],[0,1,3,2,[0,0,-1]],[4,5,7,6,[0,0,1]]];
var LDIR=[-.35,.85,-.4];
/* real board photos (see tools/homes/textures.py) laid along each lumber and oak piece, at six light levels */
var WTX=null;(function(){var im=new Image();im.onload=function(){var a=[];for(var i=0;i<6;i++){var c=document.createElement('canvas');c.width=960;c.height=560;var x=c.getContext('2d'),k=.45+.55*i/5;x.drawImage(im,0,0);
  x.fillStyle='rgba(58,30,14,'+(1-k).toFixed(2)+')';x.fillRect(0,0,960,560);x.fillStyle='rgba(255,170,84,.10)';x.fillRect(0,0,960,560); /* golden hour */
  for(var b=0;b<14;b++){x.fillStyle='rgba(255,240,210,'+(.32*k).toFixed(2)+')';x.fillRect(0,b*40,960,4);x.fillStyle='rgba(44,22,10,.5)';x.fillRect(0,b*40+36,960,4)}a.push(c)}WTX=a};im.src='/demo/wausau-homes-preview/img/mat_wood.webp'})();
function grain(o,a,b,d,m,al){
  var ux=b[0]-a[0],uy=b[1]-a[1],vx=d[0]-a[0],vy=d[1]-a[1],lu=Math.hypot(ux,uy),lv=Math.hypot(vx,vy),x0=a[0],y0=a[1],k;
  if(lv>lu){k=ux;ux=vx;vx=k;k=uy;uy=vy;vy=k;k=lu;lu=lv;lv=k}
  if(lv<1.2||lu<5||lu<lv*1.6)return;
  var tl=Math.min(960,Math.max(60,lu/lv*40)),sx=(960-tl)*((o.id*37%97)/97);
  C.save();C.globalAlpha=al;C.transform(ux/tl,uy/tl,vx/40,vy/40,x0,y0);C.drawImage(WTX[Math.max(0,Math.min(5,Math.round((m-.5)/.62*5)))],sx,(o.id*5%14)*40,tl,40,0,0,tl,40);C.restore()}
function drawBox(o,pos,M,col,alpha,sh,stroke){
  var wd=WTX&&alpha>.35&&col===o.col?(o.kind==='lumber'?1:o.kind==='oak'?.26:0):0;
  var h=o.h,pts=[],i,k;
  for(i=0;i<8;i++){
    var lx=(i&1?1:-1)*h[0],ly=(i&2?1:-1)*h[1],lz=(i&4?1:-1)*h[2];
    var x=pos[0]+M[0][0]*lx+M[0][1]*ly+M[0][2]*lz,y=pos[1]+M[1][0]*lx+M[1][1]*ly+M[1][2]*lz,z=pos[2]+M[2][0]*lx+M[2][1]*ly+M[2][2]*lz;
    var q=P(x,y,z);if(q[2]<.5)return false;pts.push(q);
  }
  var nf=o.face==='L'?[-1,0,0]:[0,0,-1];
  var nfl=.78+.3*(nf[0]*LDIR[0]+nf[1]*LDIR[1]+nf[2]*LDIR[2]);
  for(k=0;k<6;k++){
    var f=BF[k],nl=f[4];
    var n=[M[0][0]*nl[0]+M[0][1]*nl[1]+M[0][2]*nl[2],M[1][0]*nl[0]+M[1][1]*nl[1]+M[1][2]*nl[2],M[2][0]*nl[0]+M[2][1]*nl[1]+M[2][2]*nl[2]];
    var fc=[pos[0]+(M[0][0]*nl[0]*h[0]+M[0][1]*nl[1]*h[1]+M[0][2]*nl[2]*h[2]),pos[1]+(M[1][0]*nl[0]*h[0]+M[1][1]*nl[1]*h[1]+M[1][2]*nl[2]*h[2]),pos[2]+(M[2][0]*nl[0]*h[0]+M[2][1]*nl[1]*h[1]+M[2][2]*nl[2]*h[2])];
    if(n[0]*(CAMP[0]-fc[0])+n[1]*(CAMP[1]-fc[1])+n[2]*(CAMP[2]-fc[2])<=0)continue;
    var m=(.78+.3*(n[0]*LDIR[0]+n[1]*LDIR[1]+n[2]*LDIR[2]))/nfl;m=Math.max(.45,Math.min(1.18,m));
    var r=Math.min(255,col[0]*m*sh)|0,g=Math.min(255,col[1]*m*sh)|0,b=Math.min(255,col[2]*m*sh)|0;
    C.beginPath();for(var j=0;j<4;j++){var q2=pts[f[j]];j?C.lineTo(q2[0],q2[1]):C.moveTo(q2[0],q2[1])}C.closePath();
    C.fillStyle='rgba('+r+','+g+','+b+','+alpha+')';C.fill();
    if(wd)grain(o,pts[f[0]],pts[f[1]],pts[f[3]],m,alpha*wd);
    if(stroke){C.strokeStyle='rgba(0,0,0,'+(.3*alpha)+')';C.lineWidth=.8;C.stroke()}
  }
  return true;
}
function assemble(t){
  if(t<9.7||t>12.8)return;
  if(!IMGD.house||!IMGD.wrap)return;
  if(!PCS)PCS=buildPieces();
  var fade=1-sg(t,12.1,12.7);if(fade<=0)return;
  drawList(PCS,t,fade);
}
function frameAsm(t){
  if(t<6.9||t>9.6)return;
  if(!FRP)FRP=buildFrame();
  var fade=1-sg(t,8.95,9.5);if(fade<=0)return;
  drawList(FRP,t,fade);
}
function drawList(PL,t,fade){
  var list=[],dust=[];
  for(var i=0;i<PL.length;i++){
    var o=PL[i],u=(t-o.t0)/o.dur;if(u<=0)continue;if(u>1)u=1;
    list.push(o);o.u=u;
  }
  list.sort(function(a,b){return (b.u<1?1:0)-(a.u<1?1:0)||a.id-b.id});
  /* flying pieces last so they stay in front of everything already installed */
  C.save();
  C.shadowBlur=0;C.shadowColor='transparent';
  list.forEach(function(o){
    var u=o.u,e=1-Math.pow(1-u,3),er=Math.min(1,u*1.18),er2=1-Math.pow(1-er,3);
    var pa=Math.sin(Math.PI*u)*(1-u)*.9;
    var pos=[o.c[0]+o.off[0]*(1-e)+o.arc[0]*pa,o.c[1]+o.off[1]*(1-e)+o.arc[1]*pa,o.c[2]+o.off[2]*(1-e)+o.arc[2]*pa];
    var k=1-er2,M=eul(o.r0[0]*k,o.r0[1]*k,o.r0[2]*k);
    var fly=u<.92;
    /* motion blur on fast pieces only: ghost copies along the path */
    if(fly&&u<.8){
      for(var g=2;g>=1;g--){
        var ug=Math.max(0,u-g*.05),eg=1-Math.pow(1-ug,3),erg=1-Math.pow(1-Math.min(1,ug*1.18),3),pg=Math.sin(Math.PI*ug)*(1-ug)*.9,kg=1-erg;
        var pg3=[o.c[0]+o.off[0]*(1-eg)+o.arc[0]*pg,o.c[1]+o.off[1]*(1-eg)+o.arc[1]*pg,o.c[2]+o.off[2]*(1-eg)+o.arc[2]*pg];
        drawBox(o,pg3,eul(o.r0[0]*kg,o.r0[1]*kg,o.r0[2]*kg),o.col,.16*fade/g,1,false);
      }
    }
    if(!fly&&o.kind!=='glass'){
      /* contact shadow as the piece seats */
      C.save();C.translate(2.2,3);drawBox(o,pos,M,[0,0,0],.2*fade*sg(u,.8,1),1,false);C.restore();
    }
    var shade=fly?1.04:1;
    var a=(o.kind==='glass'?.9:1)*fade;
    var stroke=!fly&&(o.kind==='stone'||o.kind==='oak');
    drawBox(o,pos,M,o.col,a,shade,stroke);
    if(o.kind==='stone'&&o.id%9===0){var dt=t-(o.t0+o.dur);if(dt>0&&dt<.25){
      var q=P(o.c[0],o.c[1]-.1,o.c[2]);var rr=(6+dt*70)*(1000/(q[2]*60+400));
      C.fillStyle='rgba(205,195,178,'+(.2*(1-dt/.25)*fade).toFixed(3)+')';C.beginPath();C.arc(q[0],q[1],rr,0,6.3);C.fill()}}
  });
  C.restore();
}

/* ---------- public ---------- */
var ctx;
function draw(c,t){
  C=c;C.clearRect(0,0,1600,1066);C.save();
  if(t<.9||t>12.8){C.restore();return}
  survey(t);dig(t);foundation(t);plan(t);wire(t);frameAsm(t);assemble(t);
  C.restore();
}
window.HDC={draw:draw,P:P,G:G,dbg:function(){return [PCS&&PCS.length,Object.keys(IMGD)]}};
})();
