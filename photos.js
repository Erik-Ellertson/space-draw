/* Realistic pictures for the animals, balls, shapes and everyday things: photos of real animals and plants with the background cut away,
   and balls, wooden blocks and toys drawn from 3D models made for this app (photos/, credits: README). */
(function(){
const SD=window.SD_STAMPS,RL=window.SD_REAL,ST=SD.kit.ST;if(!RL)return;
/* id: [e, face x, face y, face size, colour of the face's lines]
   e: half of the picture's longest side in stamp radii. The face is measured in halves of the longest side, from the middle of the picture. */
const L={
 // photos
 cat:[1.55,0,-.3,.42],dog:[1.6,-.36,-.66,.3],bunny:[1.55,-.6,-.29,.28],bear:[1.75,.75,-.32,.24,'#fff'],panda:[1.5,.58,-.02,.36],pig:[1.6,-.68,.08,.28],mouse:[1.6,-.5,-.12,.34],lion:[1.8,-.53,-.05,.3],monkey:[1.65,.06,-.72,.26],
 koala:[1.55,0,-.64,.32],frog:[1.6,-.55,-.42,.22],owl:[1.6,.13,-.54,.32,'#fff'],penguin:[1.65,.42,-.8,.22,'#fff'],fish:[1.6,-.55,.18,.26],turtle:[1.65,-.23,.2,.42,'#fff'],octopus:[1.65,0,-.6,.34],chick:[1.5,-.5,-.4,.28],
 pumpkin:[1.2,0,.1,.62],flower:[1.4,0,-.12,.38,'#fff'],s_tree:[1.55,0,0,.42,'#fff'],
 // balls
 soccer:[1,0,0,.8],basketball:[1,0,0,.8],baseball:[1,0,0,.8],tennis:[1,0,0,.8],beachball:[1,0,0,.8],bowling:[1,0,0,.8,'#fff'],football:[1.4,0,0,.5,'#fff'],volleyball:[1,0,0,.8],eightball:[1,0,.12,.76,'#fff'],golf:[1,0,0,.8],
 // blocks
 s_circle:[1.08,-.06,.04,.72],s_square:[1.1,-.08,.07,.7],s_triangle:[1.25,-.1,.28,.42],s_rect:[1.3,-.06,.06,.5],s_penta:[1.2,-.07,.08,.6],s_hexa:[1.15,-.06,.05,.62],s_octa:[1.12,-.07,.05,.68],s_oval:[1.25,-.06,.03,.52],s_diamond:[1.25,-.05,.03,.42],
 s_trap:[1.25,-.07,.1,.44],s_para:[1.3,-.05,.06,.42],s_half:[1.25,-.05,.08,.42],s_crescent:[1.15,-.5,.05,.3],s_plus:[1.15,-.08,.06,.42],s_arrow:[1.3,.22,.04,.32,'#fff'],s_star6:[1.2,-.05,.04,.46],star:[1.25,-.05,.1,.42],heart:[1.2,0,-.12,.6],s_spiral:[1.15,0,0,.6],
 s_cube:[1.25,-.38,.22,.38],s_pyramid:[1.3,-.18,.28,.36],s_tube:[1.2,0,.12,.5],s_cone:[1.25,0,.36,.4],
 // things
 s_cloud:[1.45,0,.12,.36],s_drop:[1.25,0,.36,.42],s_bolt:[1.25,-.04,0,.3],s_snow:[1.2,0,0,.4],s_rainbow:[1.35,0,-.28,.3],s_house:[1.35,.2,.1,.36],s_balloon:[1.7,0,-.4,.4],s_gift:[1.3,-.1,.4,.42],s_crown:[1.25,0,.36,.4],s_boat:[1.45,.22,.02,.28],s_gem:[1.2,0,-.02,.42],rocket:[1.65,0,.06,.26],satellite:[1.8,-.02,.06,.24]};
/* Where the animals' own eyes and mouths are, so a face lands right on them. Same measure as above:
   [left eye, right eye: [x, y, radius]], mouth [x, y, half its width, turn], and the eye that is on the far side of the head, if any (0 left, 1 right):
   that one floats beside the head, the way a cubist would paint it. */
const HEAD={
 cat:[[[-.208,-.335,.067],[.148,-.315,.067]],[-.018,-.05,.104,.05]],dog:[[[-.83,-1,.042],[-.557,-.845,.042]],[-.758,-.597,.097,.4],0],bunny:[[[-1.02,-.42,.059],[-.645,-.352,.059]],[-.904,-.05,.062,.35],0],
 bear:[[[.746,-.329,.028],[.911,-.326,.025]],[.823,-.067,.059,.08]],panda:[[[.56,.046,.058],[.822,-.006,.052]],[.691,.404,.105,.12]],pig:[[[-.846,-.031,.035],[-.478,.008,.035]],[-.705,.35,.102,.03]],
 mouse:[[[-.798,-.169,.045],[-.475,-.121,.081]],[-.737,.225,.096,-.15]],lion:[[[-.569,-.182,.035],[-.395,-.162,.033]],[-.492,.06,.087,.1]],monkey:[[[-.033,-.856,.038],[.148,-.853,.038]],[.049,-.645,.086,0]],
 koala:[[[-.149,-.667,.04],[.33,-.64,.04]],[.055,-.483,.071,-.1],1],frog:[[[-.79,-.6,.087],[-.51,-.435,.087]],[-.592,-.306,.154,.2],0],owl:[[[.03,-.567,.058],[.306,-.562,.058]],[.16,-.415,.065,0]],
 chick:[[[-.9,-.43,.046],[-.558,-.383,.046]],[-.712,-.245,.092,-.17],0],penguin:[[[.435,-.879,.034],[.67,-.97,.034]],[.653,-.862,.094,-.04],1],fish:[[[-.9,.14,.081],[-.556,.214,.081]],[-.687,.338,.069,.55],0],
 turtle:[[[.281,-.393,.02],[.214,-.458,.02]],[.289,-.469,.03,-2.38]],octopus:[[[.39,-.631,.048],[.64,-.9,.048]],[.191,-.456,.075,-.35],1]};
// the face of a stamp at x,y: the middle of eyes and mouth, how far they reach, and all of it in canvas pixels
function head([E,m,air],x,y,u,ink){
 const d=Math.hypot(E[1][0]-E[0][0],E[1][1]-E[0][1]),P=[...E.map(q=>[q[0],q[1],Math.max(q[2]*1.25,d*.19)*3.6]),[m[0],m[1],m[2]*2.4]],lo=i=>Math.min(...P.map(p=>p[i]-p[2])),hi=i=>Math.max(...P.map(p=>p[i]+p[2])),a=(lo(0)+hi(0))/2,b=(lo(1)+hi(1))/2;
 return{f:[x+a*u,y+b*u,Math.max(hi(0)-lo(0),hi(1)-lo(1))/2*u],L:{e:E.map(q=>[(q[0]-a)*u,(q[1]-b)*u,q[2]*u]),m:[(m[0]-a)*u,(m[1]-b)*u,m[2]*u,m[3]],air},ink}}
for(const id in L){const[e,fx,fy,fr,ink]=L[id],s=ST[id];if(!s)continue;
 RL.addPhoto(id,{e,dir:'photos/',fit:true});
 const d0=s.draw;s.draw=(c,x,y,r,...a)=>SD.kit.real()&&RL.photo(c,id,x,y,r)?HEAD[id]?head(HEAD[id],x,y,e*r,ink):{f:[x+fx*e*r,y+fy*e*r,fr*e*r],ink}:d0(c,x,y,r,...a)}
})();
