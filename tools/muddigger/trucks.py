# What makes each truck its own (read by body.py). Meters. All five are our own designs: no maker's badge, grille or lamp drawing is copied.
# side: how far the skin sits in at each height.  arch: (squareness, half width, height).  dx: how much further back the rear axle sits.  hood: raised shapes on the skin, x forward, k = distance from the middle
import numpy as np
_s=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((np.asarray(x,float)-a)/(b-a),0,1))
LOWER=[(.545,.090),(.57,.064),(.62,.040),(.70,.024)]
BRANDS=dict(
 ford=dict(dx=0.,nz=6.2,drop=(.098,2.1),arch=(2.35,.512,.512),bulge=.034,mold=None,lean=.030,tow=1,marks=1,
  side=LOWER+[(.775,.020),(.812,.004),(.98,.0),(1.12,.0),(1.225,.002),(1.262,.020),(1.33,.022),(1.40,.028),(1.46,.040),(1.505,.058)],
  hood=lambda x,k:.034*_s(.50,.45,k-.05*np.clip(x,0,1))*_s(.86,.66,x)-.016*_s(.23,.18,k)*_s(.72,.55,x)*_s(-.40,-.28,x)),
 ram=dict(dx=.105,nz=4.0,drop=(.120,1.7),arch=(2.0,.520,.520),bulge=.046,mold='paint',lean=.052,tow=1,marks=1,
  side=LOWER+[(.80,.016),(.92,.009),(1.05,.003),(1.16,.0),(1.225,.004),(1.285,.017),(1.33,.018),(1.40,.024),(1.46,.038),(1.505,.058)],
  hood=lambda x,k:.052*_s(.60,.44,k-.03*np.clip(x,0,1))*_s(.92,.74,x)+.012*_s(.26,.20,k)*_s(.80,.60,x)*_s(-.42,-.25,x)),
 chevy=dict(dx=.02,nz=6.8,drop=(.082,2.3),arch=(3.3,.520,.500),bulge=.040,mold=None,lean=.018,tow=1,marks=1,
  side=LOWER+[(.76,.026),(.83,.010),(.93,.010),(1.05,.014),(1.165,.016),(1.225,.0),(1.272,.0),(1.315,.020),(1.40,.026),(1.46,.040),(1.505,.058)],
  hood=lambda x,k:.030*_s(.52,.46,k-.10*np.clip(x,0,1))*_s(.84,.70,x)+.030*_s(.27,.225,k)*_s(.40,.355,x)*_s(-.42,-.20,x)),
 gmc=dict(dx=.02,nz=7.6,drop=(.070,2.5),arch=(3.0,.516,.502),bulge=.030,mold='plastic',lean=.012,tow=1,marks=1,
  side=LOWER+[(.78,.018),(.87,.004),(1.00,.0),(1.15,.0),(1.300,.004),(1.338,.021),(1.40,.027),(1.46,.040),(1.505,.058)],
  hood=lambda x,k:.040*_s(.62,.57,k-.04*np.clip(x,0,1))*_s(.40,.20,k)*0+.026*np.exp(-((k-.40-.06*np.clip(x,0,1))/.050)**2)*_s(.86,.66,x)+.012*_s(.40,.30,k)*_s(.80,.62,x)),
 toyota=dict(dx=.245,k=.955,nz=3.7,drop=(.128,1.8),arch=(2.2,.526,.522),bulge=.044,mold='plastic',lean=.040,tow=0,marks=0,
  side=LOWER+[(.79,.016),(.88,.012),(1.00,.015),(1.10,.010),(1.195,.0),(1.24,.004),(1.300,.021),(1.40,.027),(1.46,.040),(1.505,.058)],
  hood=lambda x,k:.030*_s(.56,.44,k-.10*np.clip(x,0,1))*_s(.86,.60,x)+.036*_s(.30,.25,k-.05*np.clip(x,0,1))*_s(.32,.27,x)*_s(-.44,-.05,x)))
