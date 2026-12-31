/* What each truck is made of. Names and plain descriptions only: no sizes, ratings or prices.
   move: how far a part slides (x forward, y left, z up, in meters), then when it starts and stops as the amount goes 0 to 1. */
const W=['Wheels','Single wheels in front, dual wheels in back.'];
export const BASE={
 cab:{n:'Cab',t:'Where the driver sits. The upfit is built around it.',move:[.10,0,1.42,.12,.74]},
 hood:{n:'Hood and grille',t:'Covers the engine and carries the headlights.',move:[.72,0,1.10,.08,.72]},
 bumper:{n:'Front bumper',t:'Tow hooks and driving lights sit here.',move:[.62,0,0,.05,.55]},
 engine:{n:'Engine',t:'Sits between the frame rails, behind the radiator.',move:[.12,0,.50,.30,.86]},
 chassis:{n:'Chassis frame',t:'Two steel rails that everything else mounts to.',move:[0,0,0,0,1]},
 drive:{n:'Driveline and axles',t:'Carries power from the transmission to the rear wheels.',move:[0,0,0,0,1]},
 tank:{n:'Fuel tank',t:'Hangs on the driver side of the frame.',move:[0,.62,-.06,.22,.72]},
 batt:{n:'Battery box',t:'Hangs on the passenger side of the frame.',move:[0,-.62,-.06,.22,.72]},
 wf:{n:W[0],t:W[1],g:'wheels',move:[0,.95,0,.16,.62]},wfr:{n:W[0],t:W[1],g:'wheels',move:[0,-.95,0,.16,.62]},
 wr:{n:W[0],t:W[1],g:'wheels',move:[0,.95,0,.18,.64]},wrr:{n:W[0],t:W[1],g:'wheels',move:[0,-.95,0,.18,.64]}};
const L=['Lights','Make the truck easy to see while it works.'];
export const TRUCKS={
 d:{key:'d',short:'Dump',name:'Dump body',series:'D-Series',start:[-42,11],order:['light','cab','hood','body','gate','hoist','hyd','sub','engine','chassis','drive','tank','batt','wheels','mount','plow','bumper'],parts:{
  sub:{n:'Subframe',t:'Joins the dump body to the truck frame.',move:[-.10,0,.52,.22,.80]},
  hoist:{n:'Hoist',t:'Pushes the front of the body up so the load slides out.',move:[-.10,0,.92,.24,.84]},
  body:{n:'Dump body',t:'Floor, sides and cab shield. Carries the load.',move:[-.80,0,1.68,.10,.86]},
  gate:{n:'Tailgate',t:'Closes the back of the body and opens to unload.',move:[-1.75,0,1.68,.10,.90]},
  light:{n:'Warning lights',t:L[1],move:[-.20,0,2.36,.06,.90]},
  hyd:{n:'Hydraulics',t:'Tank, valves and hoses that move the hoist and the plow.',move:[-.05,0,.44,.22,.76]},
  mount:{n:'Plow mount',t:'Holds the plow to the frame and carries the plow lights.',move:[1.0,0,0,.06,.62]},
  plow:{n:'Snowplow',t:'Clears the road ahead.',move:[1.75,0,0,0,.66]}}},
 s:{key:'s',short:'Service',name:'Service body',series:'S-Series',start:[-140,12],order:['rack','light','body','doors','rear','sub','cab','hood','engine','chassis','drive','tank','batt','wheels','bumper'],parts:{
  sub:{n:'Subframe',t:'Joins the service body to the truck frame.',move:[-.10,0,.50,.22,.8]},
  body:{n:'Service body',t:'A rolling shop: shelves and compartments down both sides, a tread plate floor and a tailgate.',move:[-.80,0,1.56,.10,.86]},
  doorsL:{n:'Compartment doors',t:'Tools and parts, each behind its own latched door.',g:'doors',move:[-.80,.55,1.56,.10,.95]},doorsR:{n:'Compartment doors',t:'Tools and parts, each behind its own latched door.',g:'doors',move:[-.80,-.55,1.56,.10,.95]},
  rear:{n:'Rear bumper',t:'A step for the crew, with the hitch receiver below.',move:[-1.15,0,0,.14,.70]},
  rack:{n:'Ladder rack',t:'Carries long material over the cab.',move:[-.60,0,2.10,.05,.90]},
  light:{n:'Work lights',t:'Light the job after dark.',move:[-.60,0,2.42,.04,.92]}}},
 p:{key:'p',short:'Platform',name:'Platform body',series:'P-Series',start:[-40,14],order:['light','head','body','boxes','sub','cab','hood','engine','chassis','drive','tank','batt','wheels','bumper'],parts:{
  sub:{n:'Subframe',t:'Joins the platform to the truck frame.',move:[-.10,0,.46,.22,.8]},
  body:{n:'Platform deck',t:'A flat, open deck with stake pockets along the edge.',move:[-.70,0,1.18,.12,.84]},
  head:{n:'Bulkhead',t:'Stands between the load and the cab.',move:[0,0,1.72,.08,.88]},
  boxL:{n:'Toolboxes',t:'Latched storage under the deck.',g:'boxes',move:[-.05,.62,.10,.22,.80]},boxR:{n:'Toolboxes',t:'Latched storage under the deck.',g:'boxes',move:[-.05,-1.15,.10,.22,.80]},
  light:{n:'Marker lights',t:'Show the height and width of the truck.',move:[-.05,0,2.12,.05,.90]}}},
 t:{key:'t',short:'Tow',name:'Tow body',series:'T-Series',start:[-140,15],order:['light','head','hitch','body','boxes','sub','fend','cab','hood','engine','chassis','drive','tank','batt','wheels','bumper'],parts:{
  sub:{n:'Subframe',t:'Joins the tow body to the truck frame.',move:[-.10,0,.42,.22,.8]},
  body:{n:'Tow body',t:'A tread plate deck with side rails and the hitch set into it.',move:[-.70,0,1.18,.12,.84]},
  head:{n:'Headache rack',t:'Stands between the load and the cab.',move:[0,0,1.72,.08,.88]},
  hitch:{n:'Gooseneck hitch',t:'Couples the trailer over the rear axle.',move:[-.70,0,1.90,.06,.90]},
  fend:{n:'Fenders',t:'Keep road spray off the deck and the load.',move:[-.10,0,.62,.22,.8]},
  boxL:{n:'Side boxes',t:'Latched storage, front and back.',g:'boxes',move:[-.10,1.15,.12,.22,.80]},boxR:{n:'Side boxes',t:'Latched storage, front and back.',g:'boxes',move:[-.10,-1.15,.12,.22,.80]},
  light:{n:'Marker lights',t:'Show the height and width of the truck.',move:[-.05,0,2.12,.05,.90]}}}};
