"""Writes the Monroe page from page.html.  python page.py preview | live"""
import re,sys,time,os
H=os.path.dirname(os.path.abspath(__file__)); D=os.path.join(H,'../../../demo/monroe-truck-equipment'); s=open(H+'/page.html').read().replace('@V',time.strftime('%m%d%H%M'))
if sys.argv[1]=='preview':
    s=re.sub(r'((?:src|href|srcset)=")(?!https?:|/|#|tel:|data:)([^"]+")',r'\1../\2',s); s=re.sub(r'(show/hero/)',r'../\1',s).replace('../../show','../show'); s=s.replace('<body>','<body data-root="../">'); os.makedirs(D+'/preview',exist_ok=True); open(D+'/preview/index.html','w').write(s)
else: open(D+'/index.html','w').write(s)
