"""Turns the saved public product pages into one small list for the demo store. Names, prices and availability are copied as published on Dec 30, 2026."""
import re,json
exec(open('/tmp/work/md/cat.py').read().replace("if __name__=='__main__':","if 0:"))
details()
D={ # short descriptions written for the demo from the facts on each product page
'level-1-leveling-kit-package-same-day-service':'Strut spacers, professional installation and a computerized alignment, done the same day. 2 or 2.5 inches.',
'level-2-front-suspension-package-lifted-struts-same-day-service':'Rough Country N3 loaded struts instead of spacers. Installation and alignment included, same day. 2 to 2.5 inches.',
'level-3-front-suspension-package-with-coilovers-same-day-service':'Rough Country VERTEX adjustable coilovers. Installation and alignment included, same day. Adjusts from 2 to 3 inches.',
'level-1-medium-lift-package-next-day-pickup':'Rough Country 3 or 3.5 inch lift with lifted struts. Installation and alignment included, ready the next day.',
'copy-of-level-1-medium-lift-package-next-day-pickup':'M1 adjustable monotube struts at 3 to 3.5 inches. Installation and alignment included, ready the next day.',
'level-3-medium-lift-package-next-day-pickup-premium-ride':'VERTEX adjustable coilovers at 3 to 3.5 inches. Installation and alignment included, ready the next day.',
'level-1-big-lift-package-lifted-struts-2-day-turnaround':'A 6 to 7.5 inch lift with N3 struts and shocks and rear lift hardware. Installation and alignment included, two day turnaround.',
'level-2-big-lift-package-adjustable-height-2-day-turnaround':'A 6 to 7.5 inch lift with M1 adjustable struts and rear shocks. Installation and alignment included, two day turnaround.',
'level-3-big-lift-package-adjustable-coilovers-2-day-turnaround':'A 6 to 7.5 inch lift with VERTEX coilovers and rear reservoir shocks. Installation and alignment included, two day turnaround.',
'the-goat-super-duty-2-5-leveling-system':'A complete 2.5 inch system for 4x4 Super Duty trucks: ICON dual rate coils, a forged adjustable track bar, stainless brake lines, and ICON shocks front and rear. Pick the level of shock you want.',
'2015-2020-ford-f150-steel-tailgate-step-cover':'Replaces the factory plastic cap with 1/8 inch plate steel. Raw steel or black powder coat, with an optional brushed aluminum overlay.',
'2017-2026-ford-super-duty-steel-tailgate-steel-tailgate-cap':'Replaces a cracked plastic cap with 1/8 inch plate steel. Four bolts, no drilling. Optional black powder coat and aluminum overlay.',
'rear-shock-conversion-mounts-2013-current-ram-2500':'Dual pin brackets that turn the factory stud top rear shock mount into an eyelet mount. Raw steel or black powder coat.',
'ford-f-250-adjustable-shock-extensions':'Bolt on rear shock extensions with Grade 8 hardware. Offered in 2 inch, 4 inch, 6 inch and adjustable.',
'track-bar-ball-joint-delete-kit-2005-2016-ford-f-250-f-350-super-duty-4x4':'Swaps the factory ball joint for a heim joint and a greasable bushing on 1.5 inch DOM tubing. All hardware included.',
'6-universal-dual-wall-hood-stack-6-8-or-10-tall':'A dual wall hood stack in 6, 8 or 10 inch heights, black or gray powder coat, with optional rivets. For off road use only.',
'make-diesels-great-again-octagon-exhaust-tip':'Octagon tip in gray and black with custom color choices and several inlet and outlet sizes.',
'octagon-custom-exhaust-tip-geometrix':'Octagon tip in black with gray inlays. Several inlet and outlet sizes, rivet options, clamp and hardware included.',
'custom-exhaust-tip':'Octagon tip in gray with black overlays. Several inlet and outlet sizes, custom colors and designs.',
'2021-2025-ford-bronco-rough-country-lift-crossmember-overlay':'Covers the crossmember on Broncos with a Rough Country 5 or 7 inch lift. Rivets on. Custom colors and designs.',
'custom-fabricated-lift-blocks':'Cut from 1/4 inch plate steel, raw or powder coated, in custom sizes. Check fitment with the shop before you order.',
'2023-24-ford-super-duty-auto-headlight-brackets':'Moves the auto leveling headlight sensor for trucks leveled up to 2.5 inches. Tell the shop which radius arms you have.',
'2000-2002-dodge-2500-3500-6-suspension-lift':'A 6 inch lift for two wheel drive trucks: lifted knuckles, coil springs, shocks, and third generation brakes and wheel bearings.',
'2020-24-gm-hd-weld-on-traction-bars':'Weld on bars in DOM tubing with Grade 8 hardware and a low profile. Raw or powder coated.',
'2003-2010-dodge-ram-2500-3500-traction-bar-kit':'Quarter inch plate steel brackets and Grade 8 hardware, with DOM tubing as an option.',
'srw-traction-bars':'Bolt on bars that stop wheel hop and axle wrap. No welding. For 2011 to 2019 GM 2500/3500 and 2008 to 2016 F-250/350, single rear wheel, 4x4.',
'2008-16-ford-f-250-350-srw-diy-traction-bars':'The same idea as a weld it yourself kit: cut bars, mounts, bushings and hardware. Needs welding and drilling.',
'1999-2004-ford-f-250-f-350-axle-swap-kit-bolt-on-conversion-to-2005-2016-super':'Puts 2005 to 2016 Super Duty front suspension under a 1999 to 2004 truck. Drill and bolt, no welding.'}
VAR={'the-goat-super-duty-2-5-leveling-system':['Kit level',[['Level 1, 2.0 shocks',1999.99],['Level 2, 2.0 remote reservoir',2434.99],['Level 3, 2.5 piggyback',3636.99],['Level 4, 2.5 adjustable remote reservoir',4345.99],['Level 5, front coilovers',5168.99],['Level 6, adjustable coilovers',5460.99]]],
'level-1-leveling-kit-package-same-day-service':['Height',[['2 inch',0],['2.5 inch',0]]],'level-1-medium-lift-package-next-day-pickup':['Height',[['3 inch',0],['3.5 inch',0]]],
'6-universal-dual-wall-hood-stack-6-8-or-10-tall':['Height',[['6 inch',0],['8 inch',0],['10 inch',0]]]}
MK=[('Ford',r'Ford'),('GM',r'\bGM\b'),('Ram / Dodge',r'Ram\b|Dodge'),('Toyota',r'Toyota'),('Yamaha',r'Yamaha'),('Polaris',r'Polaris')]
MD=['F-150','F-250','F-350','Super Duty','Bronco','Excursion','1500','2500','3500','Tundra','Tacoma','YXZ','RZR']
out=[]
for s in O:
    p=P[s]; n=re.sub(r'\s+',' ',p['n']); n=n.replace('KG1 FORGED','KG1 Forged').replace('KT001VETERAN','KT001 VETERAN'); kind=('install' if 'pack' in p['c'] else 'wheels' if 'wheels' in p['c'] else 'side' if 'atv' in p['c'] else 'parts')
    if kind=='wheels': a=n.split(' '); n=' '.join(a[:3]+[w.title() if not re.search(r'\d',w) else w for w in a[3:]])
    n=re.sub(r'\+ (?=\w)',' + ',re.sub(r'\s*\+\s*','+ ',n)) if kind=='install' else n; n=re.sub(r'  +',' ',n)
    f=[]
    if kind=='install': f=[['Ford',['F-150'],2005,2026],['GM',['1500'],2007,2026],['Ram / Dodge',['1500'],2006,2026],['Toyota',['Tacoma'],2005,2026],['Toyota',['Tundra'],2007,2026]]
    elif s=='srw-traction-bars': f=[['GM',['2500','3500'],2011,2019],['Ford',['F-250','F-350'],2008,2016]]
    elif kind!='wheels':
        mk=[m for m,r in MK if re.search(r,n)]; md=[m for m in MD if m in n]
        if 'Super Duty' in n: md=[m for m in md if m!='Super Duty']+[m for m in('F-250','F-350') if m not in md]
        if re.search(r'/ ?3500|/ ?350\b',n) and '3500' not in md and 'Dodge' in n: md.append('3500')
        if 'F-250/350' in n and 'F-350' not in md: md.append('F-350')
        if '2500HD /3500HD' in n and '3500' not in md: md.append('3500')
        m=re.match(r'(?:HIGH OUTPUT )?.*?(\d{4})(?:-(\d{2,4})|(\+))?',n); m=re.search(r'(\d{4})\s*(?:-\s*(\d{4}|\d{2}|Current)\b|(\+))',n)
        y0=y1=0
        if m and 1990<int(m[1])<2030:
            y0=int(m[1]); y1=2026 if m[3] or m[2]=='Current' else int(m[2]) if len(m[2])==4 else 2000+int(m[2])
        if mk: f=[[mk[0],md,y0,y1]]
    o=dict(s=s,n=n,p=p['p'],k=kind,i=p['i'][:6])
    if p.get('r'): o['r']=p['r']
    if s in D: o['d']=D[s]
    if f: o['f']=f
    if s in VAR: o['v']=VAR[s]
    out.append(o)
out.sort(key=lambda o:(o['s'][:8]!='the-goat',['parts','install','wheels','side'].index(o['k'])))
R='/home/claude/riverbend-web-co/demo/mud-digger-offroad/data/'
import os; os.makedirs(R,exist_ok=True); json.dump(out,open(R+'products.json','w'),separators=(',',':'),ensure_ascii=False)
print(len(out),os.path.getsize(R+'products.json'))
for o in out:
    if o['k'] in('parts','side','install'): print(o['n'],'|',o.get('f'))
