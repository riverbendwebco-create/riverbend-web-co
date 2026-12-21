/* Front door sequence: the real door panel, cut from the entrance render, swings open on its hinge
   while the camera walks through. Hall render sits behind it and grows with the camera (parallax). */
(function(){
'use strict';
var IM={},ok=0;
['door','hall'].forEach(function(k){var i=new Image();i.onload=function(){ok++};i.src='img/m_'+k+'.webp';IM[k]=i});
/* door panel and its opening in the 1600x1066 entrance render */
var OX0=644,OX1=916,OY0=274,OY1=880,PX=780,PY=577,DEP=1250;
function ready(){return ok>=2}
function endScale(W,H){var b=Math.max(W/1600,H/1066);return 1.14*Math.max(W/((OX1-OX0)*b),H/((OY1-OY0)*b))}
/* o: S camera scale, th door angle (rad), hs hall scale (1 = full frame), hand 0..1 handoff to the full hall, dark interior dim 0..1, warm 0..1 */
function draw(c,W,H,o){
  c.setTransform(1,0,0,1,0,0);
  if(!ready())return;
  var b=Math.max(W/1600,H/1066),s=b*o.S,px=W/2,py=H/2+44*b;
  function X(x){return px+(x-PX)*s}function Y(y){return py+(y-PY)*s}
  c.fillStyle='#000';c.fillRect(0,0,W,H);
  var x0=X(OX0),x1=X(OX1),y0=Y(OY0),y1=Y(OY1);
  /* 1. the hall, seen through the opening */
  c.save();c.beginPath();c.rect(x0,y0,x1-x0,y1-y0);c.clip();
  var hb=Math.max(W/1600,H/1066)*o.hs,hcy=py+(H/2-py)*o.hand;
  c.drawImage(IM.hall,px-800*hb,hcy-533*hb,1600*hb,1066*hb);
  c.fillStyle='rgba(8,6,4,'+(.5*o.dark).toFixed(3)+')';c.fillRect(0,0,W,H);
  /* 2. the door: strips of the real panel, rotated about the right-hand hinge, in perspective */
  var th=o.th,N=30,w=OX1-OX0,ch=Math.cos(th),sh=Math.sin(th);
  if(th>=0){
    var fx=[],ft=[],fb=[];
    for(var i=0;i<=N;i++){
      var u=i/N,xx=OX1-w*u*ch,zz=w*u*sh,f=DEP/(DEP+zz);
      fx.push(X(PX+(xx-PX)*f));ft.push(Y(PY+(OY0-PY)*f));fb.push(Y(PY+(OY1-PY)*f));
    }
    /* soft shadow the open door throws across the floor and wall behind it */
    var xe=fx[N],g=c.createLinearGradient(xe,0,xe-(x1-x0)*.7,0);
    g.addColorStop(0,'rgba(0,0,0,'+(.42*sh).toFixed(3)+')');g.addColorStop(1,'rgba(0,0,0,0)');
    c.fillStyle=g;c.fillRect(x0,y0,Math.max(0,xe-x0),y1-y0);
    for(i=0;i<N;i++){
      var sx=OX1-w*(i+1)/N,sw=w/N+.6;
      var xa=fx[i],xb=fx[i+1],top=(ft[i]+ft[i+1])/2,hh=(fb[i]+fb[i+1])/2-top;
      var l=Math.min(xa,xb),wd=Math.abs(xb-xa)+.7;
      c.drawImage(IM.door,sx,OY0,sw,OY1-OY0,l,top,wd,hh);
      c.fillStyle='rgba(20,12,6,'+Math.min(.75,.05+.6*sh*(.35+i/N*.5)).toFixed(3)+')';c.fillRect(l,top,wd,hh);
    }
  }
  c.restore();
  /* 3. the wall and frame around the opening, with the opening cut out */
  c.save();c.beginPath();c.rect(0,0,W,H);c.rect(x0,y0,x1-x0,y1-y0);c.clip('evenodd');
  c.drawImage(IM.door,X(0),Y(0),1600*s,1066*s);
  c.restore();
  /* exposure: outdoor light gives way to the warmer interior */
  if(o.warm>0){c.fillStyle='rgba(255,176,96,'+(.1*o.warm).toFixed(3)+')';c.fillRect(0,0,W,H)}
}
window.DOORFX={draw:draw,ready:ready,endScale:endScale};
})();
