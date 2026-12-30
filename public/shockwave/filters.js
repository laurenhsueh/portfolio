// Photo filters that run on the graphics chip. Each takes a picture (the whole camera frame, or just the person cut
// out of it) and returns it restyled. The result is one shared canvas, so draw it somewhere before calling again.

const KINDS = { grade: 0, halftone: 1, sketch: 2, chrome: 3, paper: 4, powder: 5, grit: 6 };
const VERTEX = 'attribute vec2 p;varying vec2 v;void main(){v=vec2(p.x,1.-p.y);gl_Position=vec4(p*2.-1.,0.,1.);}';
const CUT = `precision highp float;varying vec2 v;uniform sampler2D tex,mask;uniform vec2 px;uniform vec4 crop,where;uniform float flip;
float m(vec2 q){return texture2D(mask,where.xy+q*where.zw).r;}
void main(){vec2 q=crop.xy+v*crop.zw;if(flip>.5)q.x=1.-q.x;vec2 d=px;
 // Smooth the outline a little, then tighten it, so the edge is clean and has no background fringe.
 float a=m(q)*.28+(m(q+vec2(d.x,0.))+m(q-vec2(d.x,0.))+m(q+vec2(0.,d.y))+m(q-vec2(0.,d.y)))*.12+(m(q+d)+m(q-d)+m(q+vec2(d.x,-d.y))+m(q-vec2(d.x,-d.y)))*.06;
 a=smoothstep(.42,.72,a);gl_FragColor=vec4(texture2D(tex,where.x>.0||where.w<1.?vec2(q.x,q.y*.5):q).rgb*a,a);}`;
const LOOK = `precision highp float;varying vec2 v;uniform sampler2D tex,round,fine;uniform vec2 size,shift;uniform float kind,mixing,contrast,dim,amount,scale,time,print,lift,sat,square;uniform vec3 dark,light,face;
float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+vec2(1.,1.)),f.x),f.y);}
float luma(vec3 c){return dot(c,vec3(.3,.59,.11));}
vec4 at(vec2 o){return texture2D(tex,v+o/size);}
vec3 color(vec4 t){return t.rgb/max(t.a,.004);}
vec3 punch(vec3 c){return clamp((c-.5)*contrast+.5,0.,1.);}
vec4 soft(sampler2D m,vec2 q,vec2 d){vec4 n=vec4(0.);for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++)n+=texture2D(m,q+vec2(float(x),float(y))*d)*(x==0?2.:1.)*(y==0?2.:1.);return n/16.;}
// Height of the metal: the whole body bulges like a balloon, and folds in the clothes add smaller dents.
float height(vec2 o){vec2 q=v+o/size;float b=soft(round,q,vec2(9.*scale)/size).a;vec4 f=soft(fine,q,vec2(6.*scale)/size);return (1.-(1.-b)*(1.-b))*30.+sqrt(clamp(luma(f.rgb)/max(f.a,.3),0.,1.))*12.*amount;}
// What the metal reflects: a repeating strip of bright sky, a thin dark line, a second highlight, then a long fade from dark to light.
// Idea from Paper's liquid metal shader (Apache 2.0), https://github.com/paper-design/shaders
float studio(float x,float w){x=fract(x);float c=mix(.97,.05,smoothstep(.13-w,.13+w,x));c=mix(c,1.05,smoothstep(.2-w,.2+w,x));c=mix(c,.1,smoothstep(.27-w,.27+w,x));c=mix(c,mix(.1,.92,smoothstep(.27,.95,x)),smoothstep(.27,.4,x));return mix(c,.97,smoothstep(1.-w*1.5,1.,x));}
vec2 hash2(vec2 p){return vec2(hash(p),hash(p+17.3));}
// Creased paper: a sheet of flat facets, each tilted its own way, lit from the upper left. Adds long fibers and fine tooth.
float facet(vec2 q){vec2 c=floor(q);float n1=9.,n2=9.;vec2 t1=vec2(0.),t2=vec2(0.);for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 g=c+vec2(float(x),float(y)),h=hash2(g),d=q-g-h;float e=dot(d,d);if(e<n1){n2=n1;t2=t1;n1=e;t1=hash2(g+5.1)-.5;}else if(e<n2){n2=e;t2=hash2(g+5.1)-.5;}}
 return dot(mix((t1+t2)*.5,t1,smoothstep(0.,.16,sqrt(n2)-sqrt(n1))),vec2(-.7,-.7));}
float sheet(vec2 p){float big=facet(p*.017+noise(p*.02)*.35),small=facet(p*.05+9.),f=noise(vec2(p.x*.16+p.y*.05,p.y*1.3))*.5+noise(vec2(p.x*1.1,p.y*.13-p.x*.04)+40.)*.5,tooth=noise(p*1.5);return 1.+big*.3+small*.13+(f-.5)*.13+(tooth-.5)*.07;}
void main(){
 vec4 t=at(vec2(0.));float a=t.a;vec2 p=v*size;vec3 c=punch(color(t));float l=luma(c);
 vec3 duo=mix(dark,light,smoothstep(.04,.96,l)),o=mix(c,duo,mixing);
 if(kind>.5&&kind<1.5){ // halftone: printed dots, bigger where the photo is darker
  float s=max(3.,amount*scale);vec2 r=square>.5?p/s:vec2(p.x+p.y,p.y-p.x)*.7071/s,cell=floor(r)+.5,ctr=square>.5?cell*s:vec2(cell.x-cell.y,cell.x+cell.y)*.7071*s;
  vec4 q=texture2D(tex,ctr/size);float k=1.-luma(punch(color(q)))*q.a-(1.-q.a);float R=sqrt(clamp(k,0.,1.))*.72;
  o=mix(c,mix(light,dark,smoothstep(R+.07,R-.07,length(r-cell))),mixing);
 }else if(kind>1.5&&kind<2.5){ // sketch: pencil lines on the edges, hatching in the shadows, color washed in
  float d=1.1*scale;vec3 gx=at(vec2(d,0.)).rgb-at(vec2(-d,0.)).rgb,gy=at(vec2(0.,d)).rgb-at(vec2(0.,-d)).rgb;float e=length(gx)+length(gy);e=smoothstep(.13,.6,e*(.8+.5*noise(p/scale*.35+floor(time*8.)*7.)));
  float n=noise(p/scale*.09+3.),h1=smoothstep(.62,.25,abs(fract((p.x*.8+p.y)/scale/5.2+n*.5)-.5)*2.)*step(l,.5),h2=smoothstep(.6,.25,abs(fract((p.x-p.y*.7)/scale/5.8+n*.4)-.5)*2.)*step(l,.25);
  vec3 wash=mix(vec3(l),c,1.6);wash=mix(light,clamp(wash*1.15+.12,0.,1.),amount);vec3 s=wash*(1.-h1*.34)*(1.-h2*.2);s=mix(s,dark,e*.9);o=mix(c,s,mixing);
 }else if(kind>2.5&&kind<3.5){ // chrome: bend a surface out of the photo, then reflect a studio in it
  float d=2.5*scale;vec2 g=vec2(height(vec2(d,0.))-height(vec2(-d,0.)),height(vec2(0.,d))-height(vec2(0.,-d)))/5.;
  vec3 n=normalize(vec3(-g*.62,1.));float rim=pow(1.-n.z,1.5);vec2 q=(p-shift)/scale;
  float x=.42+q.y*.0050-q.x*.0026+n.y*.62+n.x*.34+time*.07+(noise(q*.012+time*.12)-.5)*.5*amount,w=.022+rim*.05;
  vec3 m=vec3(studio(x-.006-rim*.02,w),studio(x,w),studio(x+.007+rim*.024,w)); // colors split slightly at the edges, as in real chrome
  m=mix(m,m*light*1.2,.2);m*=.74+.42*smoothstep(.02,.65,l);m+=pow(rim,1.5)*light*.5;float skip=1.-smoothstep(.72,1.25,length((p-face.xy)/vec2(face.z,face.z*1.3)));float k=mixing*(1.-skip*.93);vec3 tone=mix(c,vec3(l)*mix(vec3(1.),light,.35)*1.08,k*.8);o=mix(tone,clamp(m,0.,1.1)*(.45+.75*smoothstep(0.,.75,l)),k*k*.85+k*.1);
  a=smoothstep(.35,.95,min(a,(at(vec2(1.4*scale,0.)).a+at(vec2(-1.4*scale,0.)).a+at(vec2(0.,1.4*scale)).a+at(vec2(0.,-1.4*scale)).a)*.25+.12)); // trims the leftover fringe evenly on every side
 }else if(kind>3.5&&kind<4.5){ // paper: a photo printed on creased paper, torn out with a fibrous white edge
  vec2 q=(p-shift)/scale;float light1=sheet(q);vec3 f=mix(c,vec3(1.),lift*.38);f=pow(f,vec3(1.-lift*.4));if(sat>1.){ // an old digital camera with its flash on: strong color, blown highlights, cool shadows, a little glow
   vec3 near=(at(vec2(4.*scale,0.))+at(vec2(-4.*scale,0.))+at(vec2(0.,4.*scale))+at(vec2(0.,-4.*scale))).rgb*.25;f=mix(f,smoothstep(-.04,1.02,f),.55);f=max(mix(vec3(luma(f)),f,sat),0.);f*=vec3(1.05,1.,.95);f+=vec3(.0,.018,.06)*(1.-smoothstep(0.,.45,luma(f)));f=1.-(1.-clamp(f,0.,1.))*(1.-pow(near,vec3(2.2))*.32);f+=(hash(floor(p/scale*1.4)+floor(time*12.))-.5)*.05;
  }else f=mix(f,mix(dark,light,smoothstep(0.,1.,luma(f))),.3);
  if(print>.5){vec2 e=vec2(q.x+q.y,q.y-q.x)*.7071/print,k=fract(e)-.5;float R=sqrt(clamp(1.-luma(f),0.,1.))*.62;f=mix(f*1.12+.04,f*.72,smoothstep(R+.12,R-.12,length(k)));}
  o=mix(c,f,mixing)*light1;
  float big=a,wide=0.;for(int i=0;i<16;i++){float e=float(i)*.3927,R=amount*scale*(.5+.7*noise(q*.13+20.)+.35*noise(q*.9));big=max(big,at(vec2(cos(e),sin(e))*R).a);big=max(big,at(vec2(cos(e),sin(e))*R*.5).a);}
  float inside=smoothstep(.45,.6,a);o=mix(vec3(.985,.97,.93)*(.86+.14*noise(q*1.3))*light1,o,inside);a=smoothstep(.4,.6,big);
 }else if(kind>4.5&&kind<5.5){ // powder: soft pink light that breaks into grains, most of all near the edges
  float edge=0.;for(int i=0;i<8;i++){float q=float(i)*.7854;edge+=at(vec2(cos(q),sin(q))*5.*scale).a+at(vec2(cos(q+.39),sin(q+.39))*11.*scale).a;}edge/=16.;
  vec3 soft=(at(vec2(3.*scale,0.))+at(vec2(-3.*scale,0.))+at(vec2(0.,3.*scale))+at(vec2(0.,-3.*scale))).rgb*.25;o=mix(o,1.-(1.-o)*(1.-soft*light*.8),.6*mixing);
  float rim=smoothstep(.98,.5,edge);o+=light*rim*.42*mixing; // light catches the powder around the outline
  vec2 q=(p-shift)/scale/2.1,cell=floor(q),jit=hash2(cell)*.5+.25;float speck=hash(cell+3.7),dotted=smoothstep(.42,.2,length(q-cell-jit));o+=light*dotted*step(.72,speck)*(.1+.35*rim)*(.6+.4*sin(time*2.+speck*40.))*mixing;
  a*=mix(1.,mix(smoothstep(.3,.85,edge),1.,dotted*step(1.-edge,speck)),clamp(amount*3.,0.,1.));
 }else if(kind>5.5){ // grit: hard black and white with film grain
  float g=hash(p+fract(time)*91.);vec3 m=mix(dark,light,smoothstep(.1,.88,l+(g-.5)*amount*.2));o=mix(c,m,mixing);
 }
 gl_FragColor=vec4(o*dim*a,a);}`;

// Water. The ripples come from a simulated surface (see Pool), not drawn circles. The room is mirrored at the far edge of
// the water and the dancer at their feet. Water seen at a low angle mirrors more, so the far side is shinier.
const WATER = `precision highp float;varying vec2 v;uniform sampler2D room,body,waves;uniform vec2 size;uniform vec3 tint;uniform float line,far,lift,time,chop,clear,grid,ahead,rows,loud,fun;
float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*f*(f*(f*6.-15.)+10.);return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+vec2(1.,1.)),f.x),f.y);}
float swell(vec2 q){return noise(q+vec2(time*.35,time*.22))*.6+noise(q*2.1-vec2(time*.5,-time*.3))*.28+noise(q*4.3+vec2(-time*.6,time*.7))*.12;}
vec4 mirror(sampler2D m,vec2 q){return texture2D(m,vec2(clamp(q.x/size.x,.002,.998),clamp((q.y+lift)/size.y,.002,.998)));}
void main(){vec2 p=v*size;float t=clamp((p.y-far)/(size.y-far),0.,1.);if(p.y<far-2.){gl_FragColor=vec4(0.);return;}
 float z=1./(.16+t);vec2 w=vec2((p.x-size.x*.5)*z*.022,z*4.6);float e=.09;
 vec2 n=vec2(swell(w+vec2(e,0.))-swell(w-vec2(e,0.)),swell(w+vec2(0.,e))-swell(w-vec2(0.,e)))*chop*2.4;
 vec2 g=vec2(p.x/size.x,((p.y-line)/.26/grid+ahead)/rows);n+=(texture2D(waves,g).rg-.50196)*3.4;
 float near=.35+t;vec3 R=vec3(0.);vec4 P=vec4(0.);for(int i=0;i<4;i++){float k=(float(i)-1.5)*(1.+t*3.); // smeared a little downward, like a real reflection
  R+=mirror(room,vec2(p.x+n.x*34.*near,far-(p.y-far)*.85+n.y*40.*near+k)).rgb*.25;if(p.y>line-3.)P+=mirror(body,vec2(p.x+n.x*30.*near,2.*line-p.y+n.y*34.*near+k))*.25;}
 vec3 sky=R*mix(vec3(1.),tint*1.4+.25,.5),deep=mix(tint*1.05+.1,tint*.62+.02,smoothstep(0.,.9,t)),bed=mirror(room,p+n*9.).rgb*mix(vec3(1.),tint*1.2+.2,smoothstep(0.,.3,t));
 float shine=clamp(mix(.8,.42,t)-n.y*.55,.06,.96)*clear;vec3 c=mix(mix(bed,deep,smoothstep(0.,.45,t)),sky,shine);
 c=mix(c,P.rgb/max(P.a,.01)*(tint*.7+.42)+tint*.1,P.a*clamp(shine+.12,0.,.8)*clear);
 vec3 h=normalize(vec3(n*1.5,1.));float s=pow(max(dot(h,normalize(vec3(.2,-.46,.86))),0.),70.),s2=pow(max(dot(h,normalize(vec3(-.42,-.3,.86))),0.),130.);c+=(s*.5+s2*.6)*(.55+loud*.9);
 // An oil-like rainbow that slides over the waves, and thin nets of light like the bottom of a pool.
 vec3 oil=.5+.5*cos(6.2832*(w.y*.16+w.x*.22+n.x*1.6+n.y*2.2+time*.045+vec3(0.,.33,.67)));c=mix(c,c*(.55+oil*1.05)+oil*(.1+shine*.2),fun*.72);
 float net=pow(1.-abs(swell(w*1.5+n*.6)-swell(w*1.5+vec2(3.7,1.9)-n*.5)),18.);c+=mix(vec3(1.),oil+.25,fun)*net*(.1+loud*.2)*(.3+t*.7);
 float a=smoothstep(far-1.,far+34.,p.y+noise(vec2(p.x*.03,time*.3))*14.-8.);gl_FragColor=vec4(c*a,a);}`;
/** A water surface as a grid of heights. Each spot is pulled toward its neighbors, which is what makes ripples spread and bounce.
    Based on WebGL Water by Evan Wallace (MIT license), https://github.com/evanw/webgl-water */
export class Pool {
  constructor(w) { this.grid = 5; this.ahead = 92; this.n = Math.ceil(w / 5) + 1; this.m = 188; const N = this.n * this.m; this.h = new Float32Array(N); this.s = new Float32Array(N); this.data = new Uint8Array(N * 4); this.owed = 0; }
  // x: across the picture. depth: how far in front of the feet, in picture units. r: radius in grid squares.
  drop(x, depth, r, force) { const { n, m, h } = this, cx = x / 5, cy = depth / 0.26 / 5 + this.ahead; for (let j = Math.max(1, Math.floor(cy - r)); j <= Math.min(m - 2, cy + r); j++) for (let i = Math.max(1, Math.floor(cx - r)); i <= Math.min(n - 2, cx + r); i++) { const d = Math.hypot(i - cx, j - cy) / r; if (d < 1) h[j * n + i] += (0.5 + Math.cos(d * 3.1416) * 0.5) * force; } }
  step(dt, life) {
    const { n, m, h, s, data } = this, calm = Math.exp(-1 / 60 / Math.max(0.05, life)); this.owed = Math.min(0.05, this.owed + dt);
    while (this.owed > 1 / 60) { this.owed -= 1 / 60;
      for (let j = 1; j < m - 1; j++) for (let i = 1, k = j * n + 1; i < n - 1; i++, k++) s[k] = (s[k] + ((h[k - 1] + h[k + 1] + h[k - n] + h[k + n]) * 0.25 - h[k]) * 1.3) * calm;
      for (let k = 0; k < h.length; k++) h[k] = (h[k] + s[k]) * 0.999; }
    for (let j = 1; j < m - 1; j++) for (let i = 1, k = j * n + 1; i < n - 1; i++, k++) { const q = k * 4; data[q] = 128 + Math.max(-127, Math.min(127, (h[k + 1] - h[k - 1]) * 90)); data[q + 1] = 128 + Math.max(-127, Math.min(127, (h[k + n] - h[k - n]) * 90)); data[q + 3] = 255; }
    for (let i = 0; i < n; i++) for (const j of [0, m - 1]) { const q = (j * n + i) * 4; data[q] = data[q + 1] = 128; data[q + 3] = 255; } for (let j = 0; j < m; j++) for (const i of [0, n - 1]) { const q = (j * n + i) * 4; data[q] = data[q + 1] = 128; data[q + 3] = 255; }
  }
}
/** Draws the water over g. o: line (where the feet are), far (where the water starts), lift, tint, chop, clear, loud, time. */
export function water(g, room, body, pool, o, W, H) {
  const w = room.width, h = room.height, p = begin(() => programs.water, w, h); load(0, room, true); load(1, body, true); gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, textures[2]); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, pool.n, pool.m, 0, gl.RGBA, gl.UNSIGNED_BYTE, pool.data);
  ['room', 'body', 'waves'].forEach((n, i) => gl.uniform1i(p.at(n), i)); gl.uniform2f(p.at('size'), W, H); gl.uniform3f(p.at('tint'), ...rgb(o.tint)); gl.uniform1f(p.at('grid'), pool.grid); gl.uniform1f(p.at('ahead'), pool.ahead); gl.uniform1f(p.at('rows'), pool.m);
  for (const n of ['line', 'far', 'lift', 'time', 'chop', 'clear', 'loud', 'fun']) gl.uniform1f(p.at(n), o[n]); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); g.drawImage(canvas, 0, 0, w, h, 0, 0, W, H);
}

// Liquid. Every blob and strand adds to one smooth field, and the surface is wherever the field is strong enough. Close
// shapes pull together into webs, and thin strands snap into drops on their own.
const LIQUID = `precision highp float;varying vec2 v;uniform vec2 size;uniform vec4 seg[56];uniform vec3 rad[56];uniform float count,k,time,gloss;uniform vec3 ink;
float field(vec2 p){float s=0.;for(int i=0;i<56;i++){if(float(i)>=count)break;vec2 a=seg[i].xy,b=seg[i].zw-a;float t=clamp(dot(p-a,b)/max(dot(b,b),.01),0.,1.);float r=mix(rad[i].x,rad[i].y,t)-rad[i].z*sin(3.1416*t);s+=exp(min(20.,(r-distance(p,a+b*t))/k));}return k*log(max(s,1e-9));}
void main(){vec2 p=v*size;float f=field(p);if(f<-1.5){gl_FragColor=vec4(0.);return;}
 vec2 g=vec2(field(p+vec2(.7,0.))-f,field(p+vec2(0.,.7))-f)/.7;vec3 n=normalize(vec3(-g*exp(-max(f,0.)/5.),.62));
 float lit=dot(n,normalize(vec3(-.45,-.7,.6))),sky=smoothstep(.1,.55,-n.y)*smoothstep(.95,.5,-n.y);vec3 c=ink*(.78+.3*lit);c=mix(c,ink*.18,smoothstep(.2,1.,n.y)*gloss*.75);c+=ink*sky*.22*gloss;
 c+=pow(max(dot(n,normalize(vec3(-.35,-.6,.75))),0.),46.)*gloss*vec3(.95,1.,.85)*.85;float a=smoothstep(-.75,.55,f);gl_FragColor=vec4(clamp(c,0.,1.)*a,a);}`;
/** parts: [x1, y1, x2, y2, radius1, radius2, waist]. Draws them onto g as one body of liquid. */
const SEG = new Float32Array(224), RAD = new Float32Array(168);
export function liquid(g, parts, o, W, H, res) {
  if (!parts.length) return; const w = Math.round(W * res), h = Math.round(H * res), p = begin(() => programs.liquid, w, h), n = Math.min(56, parts.length);
  for (let i = 0; i < n; i++) { const q = parts[i]; for (let j = 0; j < 4; j++) SEG[i * 4 + j] = q[j]; for (let j = 0; j < 3; j++) RAD[i * 3 + j] = q[4 + j]; }
  gl.uniform4fv(p.at('seg[0]'), SEG); gl.uniform3fv(p.at('rad[0]'), RAD); gl.uniform2f(p.at('size'), W, H); gl.uniform1f(p.at('count'), n); gl.uniform1f(p.at('k'), o.k ?? 4); gl.uniform1f(p.at('gloss'), o.gloss ?? 1); gl.uniform3f(p.at('ink'), ...rgb(o.ink)); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); g.drawImage(canvas, 0, 0, w, h, 0, 0, W, H);
}
// Glass. A photo of a real shard, blended like light (screen) over the picture behind it. Bright and dark parts of the shard
// act as slopes that bend the picture, and each color bends a little differently.
const GLASS = `precision highp float;varying vec2 v;uniform sampler2D tex,fine;uniform vec2 size,spot,box;uniform float turn,bend;
float h(vec2 q){vec4 a=texture2D(fine,q);return dot(a.rgb,vec3(.33));}
void main(){vec4 m=texture2D(fine,v);if(m.a<.01){gl_FragColor=vec4(0.);return;}vec2 e=vec2(.035,0.);vec2 g=vec2(h(v+e)-h(v-e),h(v+e.yx)-h(v-e.yx));
 float c=cos(turn),s=sin(turn);vec2 d=(v-.5)*box*.86+g*bend+bend*.12,q=(spot+vec2(d.x*c-d.y*s,d.x*s+d.y*c))/size,k=g*bend*.16/size;
 vec3 r=vec3(texture2D(tex,q-k).r,texture2D(tex,q).g,texture2D(tex,q+k).b)*.86+.015;vec3 o=1.-(1.-r)*(1.-m.rgb/m.a*.92);gl_FragColor=vec4(o*m.a,m.a);}`;
export function glass(g, shot, shard, o, w, h) {
  const p = begin(() => programs.glass, w, h); if (o.first) load(0, shot, true); else { gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, textures[0]); } load(2, shard, true); gl.uniform1i(p.at('tex'), 0); gl.uniform1i(p.at('fine'), 2);
  gl.uniform2f(p.at('size'), ...o.size); gl.uniform2f(p.at('spot'), ...o.spot); gl.uniform2f(p.at('box'), ...o.box); gl.uniform1f(p.at('turn'), o.turn); gl.uniform1f(p.at('bend'), o.bend); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); g.drawImage(canvas, 0, 0, w, h, 0, 0, w, h);
}

// Chrome. Reads how thick the metal is, softens it so branches melt together where they meet, works out which way the surface
// faces, and looks up what a dark studio with a few bright lamps would look like reflected there.
const METAL = `precision highp float;varying vec2 v;uniform sampler2D tex,fine;uniform vec2 size;uniform float time,soft,k;uniform vec3 light;
float h(vec2 p){vec2 q=p/size,e=mix(1.,max(1.,2.1*k),soft)/size;float s=texture2D(tex,q).r*.28+(texture2D(tex,q+vec2(e.x,0.)).r+texture2D(tex,q-vec2(e.x,0.)).r+texture2D(tex,q+vec2(0.,e.y)).r+texture2D(tex,q-vec2(0.,e.y)).r)*.12+(texture2D(tex,q+e).r+texture2D(tex,q-e).r+texture2D(tex,q+vec2(e.x,-e.y)).r+texture2D(tex,q+vec2(-e.x,e.y)).r)*.06;
 vec2 f=max(1.2,2.6*k)/size;float b=texture2D(fine,q).r*.28+(texture2D(fine,q+vec2(f.x,0.)).r+texture2D(fine,q-vec2(f.x,0.)).r+texture2D(fine,q+vec2(0.,f.y)).r+texture2D(fine,q-vec2(0.,f.y)).r)*.12+(texture2D(fine,q+f*.8).r+texture2D(fine,q-f*.8).r)*.12;return s*.72+smoothstep(.16,.8,b)*.62;}   // the blurry copy fills in the corners, so joins turn round
void main(){vec2 p=v*size;float m=h(p);if(m<.02){gl_FragColor=vec4(0.);return;}
 float d=mix(1.,max(1.,2.3*k),soft);vec2 g=vec2(h(p+vec2(d,0.))-h(p-vec2(d,0.)),h(p+vec2(0.,d))-h(p-vec2(0.,d)))*.5/d;vec3 n=normalize(vec3(-g*min(k,1.3)*mix(5.2,3.9,soft),.62));
 float wave=sin(p.x*.013+p.y*.009+sin(p.y*.012-p.x*.006+time*.35)*1.4),q=n.y*.95+n.x*.38+wave*.2,w=.03+soft*.13;
 float c=mix(.04,.29,soft)+.1*n.z;                                          // the room: near black when hard, pearl gray when soft
 c+=smoothstep(-.24+w,-.3-w,q)*smoothstep(-.95,-.62,q)*mix(1.,.72,soft);    // a big soft lamp above
 c+=smoothstep(.0-w*.5,.08,q)*smoothstep(.22+w*.5,.13,q)*mix(.6,.34,soft);  // the horizon
 c+=smoothstep(.46-w,.56,q)*smoothstep(.9,.7,q)*.42;                       // light off the floor
 c+=pow(max(dot(n,normalize(vec3(-.42,-.62,.66))),0.),mix(38.,16.,soft))*mix(.95,.62,soft);
 float edge=smoothstep(.42,.12,m);c=mix(c,max(c*.45,.02),edge*.55*(1.-soft));c+=pow(1.-n.z,3.)*mix(.15,.26,soft);
 vec3 o=c*mix(vec3(1.),light*1.12,.34-.24*smoothstep(.6,1.1,c));float a=smoothstep(.04,mix(.12,.3,soft),m)*mix(1.,.93,soft);gl_FragColor=vec4(clamp(o,0.,1.)*a,a);}`;
let melt = null;
export function chromework(g, map, o, W, H, res) {
  const w = Math.round(W * res), h = Math.round(H * res), near = Math.max(0.45, o.k ?? 1), p = begin(() => programs.metal, w, h); load(0, map, true); gl.uniform1i(p.at('tex'), 0);
  melt ??= [0, 1].map(() => document.createElement('canvas').getContext('2d')); let from = map; melt.forEach((q, i) => { const c = q.canvas, x = Math.round(W / Math.max(1, [1.4, 2.4][i] * near)), y = Math.round(H / Math.max(1, [1.4, 2.4][i] * near)); if (c.width !== x || c.height !== y) { c.width = x; c.height = y; } q.globalCompositeOperation = 'copy'; q.imageSmoothingQuality = 'high'; q.drawImage(from, 0, 0, x, y); from = c; });
  load(2, from, true); gl.uniform1i(p.at('fine'), 2); gl.uniform1f(p.at('soft'), o.soft ?? 0); gl.uniform1f(p.at('k'), near);
  gl.uniform2f(p.at('size'), W, H); gl.uniform1f(p.at('time'), o.time); gl.uniform3f(p.at('light'), ...rgb(o.light)); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); g.drawImage(canvas, 0, 0, w, h, 0, 0, W, H);
}

const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
let gl, canvas, programs, textures;
function setUp() {
  canvas = document.createElement('canvas'); gl = canvas.getContext('webgl', { premultipliedAlpha: true, preserveDrawingBuffer: true, antialias: false });
  canvas.addEventListener('webglcontextlost', () => { gl = null; }); if (!gl) throw new Error('This browser has graphics acceleration turned off, which the filters need.');
  const build = (text) => { const q = gl.createProgram(); for (const [type, code] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, text]]) { const s = gl.createShader(type); gl.shaderSource(s, code); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); gl.attachShader(q, s); } gl.bindAttribLocation(q, 0, 'p'); gl.linkProgram(q); const seen = {}; return { q, at: (n) => seen[n] ??= gl.getUniformLocation(q, n) }; };
  programs = { cut: build(CUT), look: build(LOOK), water: build(WATER), liquid: build(LIQUID), glass: build(GLASS), metal: build(METAL) }; gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  textures = [0, 1, 2].map(() => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); for (const [k, x] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, x); return t; });
}
function begin(p, w, h) { if (!gl) setUp(); if (canvas.width < w || canvas.height < h) { canvas.width = Math.max(canvas.width, w); canvas.height = Math.max(canvas.height, h); } gl.viewport(0, canvas.height - h, w, h); gl.disable(gl.BLEND); gl.useProgram(p().q); return p(); }
function load(slot, source, alpha) { gl.activeTexture(gl.TEXTURE0 + slot); gl.bindTexture(gl.TEXTURE_2D, textures[slot]); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, alpha); if (source.data) { gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.texImage2D(gl.TEXTURE_2D, 0, gl.LUMINANCE, source.width, source.height, 0, gl.LUMINANCE, gl.UNSIGNED_BYTE, source.data); } else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source); }

/** Cuts the person out. source: camera frame. mask: { data, width, height }, or null when the clip carries its own mask in its lower half. */
export function cutOut(g, source, mask, w, h, crop, flip) {
  const p = begin(() => programs.cut, w, h); load(0, source, false); if (mask) load(1, mask, false); else { gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, textures[0]); }
  gl.uniform1i(p.at('tex'), 0); gl.uniform1i(p.at('mask'), 1); gl.uniform4f(p.at('crop'), ...crop); gl.uniform1f(p.at('flip'), flip ? 1 : 0); gl.uniform4f(p.at('where'), 0, mask ? 0 : 0.5, 1, mask ? 1 : 0.5);
  gl.uniform2f(p.at('px'), 1.6 / (mask ? mask.width : 288), 1.6 / (mask ? mask.height : 360)); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); g.drawImage(canvas, 0, 0, w, h, 0, 0, w, h);
}
// Small copies of a picture, which blur it: one a bit soft (creases), one very soft (the roundness of the whole body).
let small; function shrink(source) { small ??= [2, 4, 8, 16].map(() => document.createElement('canvas').getContext('2d')); let from = source; const out = small.map((g, i) => { const c = g.canvas, w = Math.max(4, Math.round(source.width / 2 ** (i + 1))), h = Math.max(4, Math.round(source.height / 2 ** (i + 1))); if (c.width !== w || c.height !== h) { c.width = w; c.height = h; } else g.clearRect(0, 0, w, h); g.drawImage(from, 0, 0, w, h); return from = c; }); return [out[2], out[3]]; }
/** Restyles a canvas and draws it onto g at x, y, wide, tall. */
export function look(g, source, kind, o, x, y, wide, tall) {
  const w = source.width, h = source.height, p = begin(() => programs.look, w, h); load(0, source, true); if (kind === 'chrome') { const [fine, round] = shrink(source); load(1, round, true); load(2, fine, true); } gl.uniform1i(p.at('tex'), 0); gl.uniform1i(p.at('round'), 1); gl.uniform1i(p.at('fine'), 2); gl.uniform2f(p.at('shift'), ...(o.shift ?? [0, 0])); gl.uniform2f(p.at('size'), w, h); gl.uniform1f(p.at('kind'), KINDS[kind]);
  for (const [n, d] of [['mixing', 1], ['contrast', 1], ['dim', 1], ['amount', 0.5], ['scale', 1], ['time', 0], ['print', 0], ['lift', 0], ['sat', 1], ['square', 0]]) gl.uniform1f(p.at(n), o[n] ?? d);
  gl.uniform3f(p.at('face'), ...(o.face ?? [-999, -999, 1])); gl.uniform3f(p.at('dark'), ...rgb(o.dark ?? '#000000')); gl.uniform3f(p.at('light'), ...rgb(o.light ?? '#ffffff')); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); g.drawImage(canvas, 0, 0, w, h, x, y, wide, tall);
}

/** One camera frame, split in two: the whole scene, and just the person. */
export class Take {
  constructor(w, h, res) { this.res = res; this.w = w; this.h = h; for (const n of ['scene', 'body']) { const c = this[n] = document.createElement('canvas'); c.width = Math.round(w * res); c.height = Math.round(h * res); this[n + 'G'] = c.getContext('2d'); } }
  // packed: the clip carries its cutout in its lower half
  put(source, sw, sh, mask, flip = false, packed = false) {
    const crop = cover(sw, sh, this.w, this.h), { width: w, height: h } = this.scene, g = this.sceneG;
    g.save(); if (flip) { g.translate(w, 0); g.scale(-1, 1); } g.drawImage(source, crop[0] * sw, crop[1] * sh, crop[2] * sw, crop[3] * sh, 0, 0, w, h); g.restore();
    this.outline = packed ? undefined : { mask, crop, flip };
    this.bodyG.clearRect(0, 0, w, h); if (mask || packed) cutOut(this.bodyG, source, packed ? null : mask, w, h, crop, flip);
  }
  /** Which squares of an n by m grid the dancer covers, straight from the tracker's data. Much faster than reading the picture back. Null when there is no such data. */
  covers(n, m) {
    if (!this.outline) return null; const { mask: k, crop: [l, t, a, b], flip } = this.outline, on = new Uint8Array(n * m); if (!k) return on;
    for (let y = 0, i = 0; y < m; y++) { const row = Math.min(k.height - 1, Math.floor((t + (y + 0.5) / m * b) * k.height)) * k.width; for (let x = 0; x < n; x++, i++) { const f = (x + 0.5) / n; on[i] = k.data[row + Math.min(k.width - 1, Math.floor((l + (flip ? 1 - f : f) * a) * k.width))] > 120 ? 1 : 0; } }
    return on;
  }
}
/** The part of the camera picture that fills the poster, as fractions: left, top, width, height. */
export function cover(sw, sh, w, h) { const s = Math.max(w / sw, h / sh), a = w / s / sw, b = h / s / sh; return [(1 - a) / 2, (1 - b) / 2, a, b]; }
