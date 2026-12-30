// Brillo holográfico de las cartas.
// Dibuja solo la luz (fondo negro) en un lienzo que se funde encima de la ilustración con CSS.
// Cada rareza tiene su propio acabado: ventana, diagonales, grabado, dorado, etc.
const ACABADO = { nada: 0, confeti: 1, ventana: 2, diagonal: 3, grabado: 4, satin: 5, relieve: 6, oro: 7, cromo: 8, rgb: 9, rayos: 10, clasica: 11, anillos: 12, reverso: 13, cosmos: 14, hielo: 15 };

function acabadoDe(c, version) { // version: su lugar en c.ver; la 0 es la de siempre
  const v = c.ver[version || 0].id;
  if (/^[nxf]$/.test(v) || (/^[sd]$/.test(v) && c.ver[0].id === 'n')) return 'nada';
  if (c.rareza === 'eb') return { c: 'cosmos', i: 'hielo', h: 'satin', a: 'confeti' }[v] || 'anillos';
  if (/^[rpmao]$/.test(v)) return 'reverso';
  if (/^[cgew]$/.test(v) || (version && v === 'h')) return 'ventana';
  if (c.rareza === 'pro') return / ex$/.test(c.nom) ? 'diagonal' : 'ventana'; // las selladas y la gigante brillan como la de siempre
  if (c.set === 0 && (c.rareza === 'c' || c.rareza === 'r')) return 'confeti';
  return { r: 'ventana', rr: 'diagonal', ur: 'grabado', ir: 'satin', sir: 'relieve', mhr: 'oro', bw: 'cromo', fut: 'cromo', rgb: 'rgb', pik: 'rayos', cla: 'clasica', ene: 'anillos' }[c.rareza] || 'nada';
}

const VERTICE = `#version 300 es
in vec2 p; out vec2 v;
void main(){ v = vec2(p.x*.5+.5, .5-p.y*.5); gl_Position = vec4(p,0.,1.); }`;

const LUZ = `#version 300 es
precision highp float;
in vec2 v; out vec4 o;
uniform vec2 uT; uniform float uTm, uEst, uFza; uniform int uK;

float h1(vec2 p){ vec3 a=fract(vec3(p.xyx)*.1031); a+=dot(a,a.yzx+33.33); return fract((a.x+a.y)*a.z); }
vec2 h2(vec2 p){ vec3 a=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973)); a+=dot(a,a.yzx+33.33); return fract((a.xx+a.yz)*a.zy); }
float vn(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y); }
float fb(vec2 p){ float s=0.,a=.5; for(int i=0;i<4;i++){ s+=a*vn(p); p=p*2.03+17.7; a*=.5; } return s; }
vec3 arco(float t){ vec3 c=.5+.5*cos(6.28318*(t+vec3(0.,.33,.67))); return c*c*(1.7-.7*c); }

// Escarcha: cada grano mira hacia un lado y solo prende cuando la luz le llega de frente
float escarcha(vec2 q, float esc, float dens, float agudo){
  vec2 g=floor(q*esc), f=fract(q*esc)-.5; float s=0.;
  for(int j=-1;j<=1;j++) for(int i=-1;i<=1;i++){
    vec2 c=vec2(i,j), r=h2(g+c);
    if(r.x>dens) continue;
    vec2 e=f-c-(h2(g+c+31.)-.5)*.7, n=(h2(g+c+71.)-.5)*2.6, m=n-uT*1.25;
    float d=length(e), cruz=exp(-abs(e.x)*26.-abs(e.y)*6.)+exp(-abs(e.y)*26.-abs(e.x)*6.);
    s+=exp(-dot(m,m)*agudo)*(smoothstep(.2,0.,d)+.55*cruz);
  }
  return s;
}
// Surco grabado: brilla cuando la luz lo cruza, como el relieve de las cartas de textura
float surco(float ang, vec2 q, float k){
  vec2 l=uT*1.25-q*1.5; float m=length(l)+.001;
  return pow(1.-abs(dot(vec2(cos(ang),sin(ang)),l/m)),k);
}
float ventana(){ vec2 a=smoothstep(vec2(.07,.10),vec2(.085,.112),v)*smoothstep(vec2(.93,.485),vec2(.915,.473),v); return a.x*a.y; }

vec3 cosmos(vec2 q){
  vec3 c=vec3(0.);
  for(int k=0;k<3;k++){
    float e=5.+float(k)*5.5; vec2 g=floor(q*e), f=fract(q*e)-.5, r=h2(g+float(k)*19.);
    float d=length(f-(r-.5)*.55), R=.10+.26*r.y;
    float al=pow(.5+.5*cos(6.28318*(r.x+uT.x*.8+uT.y*.55)),4.);
    c+=arco(r.y*1.7+uT.x*.45)*al*(smoothstep(R,R-.05,d)*.55+smoothstep(.035,0.,abs(d-R))*.6);
  }
  return c;
}

void main(){
  vec2 q=vec2(v.x-.5,(v.y-.5)*1.397);
  vec2 l=q-uT*vec2(.5,.62); float d=length(l);
  float foco=exp(-d*d*2.6), punto=exp(-d*d*11.);
  float inc=length(uT), lim=.35+.65*foco;
  vec3 c=vec3(0.);

  if(uK==1){
    vec2 g=floor(q*15.), f=fract(q*15.)-.5, r=h2(g); float a=r.y*6.28318;
    vec2 e=mat2(cos(a),-sin(a),sin(a),cos(a))*(f-(h2(g+9.)-.5)*.45);
    float pz=r.x<.5?smoothstep(.15,.11,max(abs(e.x),abs(e.y)*1.9)):smoothstep(.13,.09,length(e));
    float al=pow(.5+.5*cos(6.28318*(r.x*2.3+uT.x*.95+uT.y*.7)),7.);
    c=arco(r.y+uT.x*.4)*pz*al*1.5*lim;
    c+=arco(dot(q,vec2(.75,.6))*1.2+uT.x*.55+uT.y*.35)*.27*foco;
    c+=escarcha(q,34.,.2,5.)*.5*lim;
  } else if(uK==2){
    c=cosmos(q*1.05)*.95*lim;
    c+=arco(dot(q,vec2(.8,.6))*1.6+uT.x*.7+uT.y*.4)*.24*foco;
    c+=escarcha(q,30.,.35,4.)*.75;
    c*=ventana();
  } else if(uK==3){
    float a=dot(q,normalize(vec2(1.,.78))), w=fb(q*2.4)*.35;
    float b=a*2.1+w+uT.x*.95+uT.y*.7;
    float ban=smoothstep(.25,1.,.5+.5*sin(a*10.5+uT.x*5.2+uT.y*3.4+w*2.));
    float hilo=.62+.38*sin(a*310.);
    c=arco(b)*(.2+.8*ban)*hilo*lim;
    c+=escarcha(q,26.,.16,4.)*.8*lim;
  } else if(uK==4){
    float n=fb(q*1.7+3.), y=q.y*1.+n*.32;
    float hilo=.5+.5*sin(y*420.), ang=atan(.32*(fb(q*1.7+vec2(.02,0.)+3.)-n)/.02,1.);
    float re=surco(ang,q,2.2);
    c=arco(q.x*.9+n*1.3+uT.x*.8+uT.y*.6)*(.24+.95*re)*(.6+.4*hilo)*lim;
    c+=escarcha(q,30.,.2,4.5)*.75*lim;
  } else if(uK==5){
    float n=fb(q*1.3+11.);
    float vel=smoothstep(.2,1.,.5+.5*sin((q.x*.7+q.y*.5+n*.5)*6.+uT.x*4.6+uT.y*3.2));
    float tela=.92+.08*sin(q.x*520.)*sin(q.y*520.);
    c=arco((q.x*.6+q.y*.45)+n*.7+uT.x*.6+uT.y*.45)*(.2+.62*vel)*tela*lim;
    c+=escarcha(q,24.,.12,4.5)*.7;
  } else if(uK==6){
    float e=.012, n=fb(q*2.1+5.), nx=fb((q+vec2(e,0.))*2.1+5.), ny=fb((q+vec2(0.,e))*2.1+5.);
    float ang=atan(ny-n,nx-n)+1.5708;
    float lin=abs(fract(n*17.)-.5)*2., cur=smoothstep(.35,.95,lin);
    float re=surco(ang,q,2.6);
    c=arco(n*2.2+dot(q,vec2(.5,.4))+uT.x*.9+uT.y*.65)*(.2+1.05*re*cur)*lim;
    c+=arco(q.y*.9-q.x*.5+uT.y*.8)*.24*foco;
    c+=(escarcha(q,32.,.34,3.6)*.9+escarcha(q+3.7,17.,.12,3.4)*1.1);
  } else if(uK==7){
    vec2 z=q-vec2(0.,-.06); float r=length(z), a=atan(z.y,z.x);
    float aro=smoothstep(.1,1.,.5+.5*sin(r*190.)), ray=smoothstep(.1,1.,.5+.5*sin(a*72.));
    float m=step(.5,fract(r*3.1));
    float re=mix(surco(a+1.5708,q,2.)*aro,surco(a,q,2.)*ray,m);
    vec3 au=mix(vec3(1.,.62,.16),vec3(1.,.93,.62),re);
    c=au*(.10+.42*re)*lim+au*punto*.42;
    c+=arco(a*.32+r*2.+uT.x*.8)*re*.2*foco;
    c+=vec3(1.,.9,.6)*(escarcha(q,34.,.3,3.6)*.95+escarcha(q+5.,15.,.1,3.2));
  } else if(uK==8){
    vec2 w=q*1.5+uT*.35; float n=fb(w+fb(w*1.6+uTm*.03)*1.5);
    float me=pow(.5+.5*sin(n*19.+uT.x*3.+uT.y*2.),3.);
    c=mix(vec3(me),arco(n*2.4+uT.x*.7+uT.y*.5),.55)*(.12+.75*me)*lim;
    c+=escarcha(q,28.,.16,4.)*.9;
  } else if(uK==9){
    float b=q.x*2.+q.y*1.2+uT.x*1.3+uT.y*.8, k=fract(b)*3.;
    vec3 pu=vec3(smoothstep(.1,.35,1.-abs(k-.5)),smoothstep(.1,.35,1.-abs(k-1.5)),smoothstep(.1,.35,1.-abs(k-2.5)));
    vec2 f=fract(q*96.)-.5; float pt=smoothstep(.46,.3,length(f));
    c=pu*(.08+.26*pt)*lim+arco(b*.5)*.14*foco;
    c+=escarcha(q,30.,.36,3.4)*1.05;
  } else if(uK==10){
    float zz=abs(fract(q.x*7.)-.5)*.2, y=q.y+zz, k=floor(y*17.), f=fract(y*17.);
    float al=pow(.5+.5*cos(6.28318*(k*.23+uT.x*.8+uT.y*.9)),3.);
    float tr=smoothstep(0.,.08,f)*smoothstep(.62,.5,f);
    c=mix(vec3(1.,.82,.2),arco(k*.17+q.x+uT.x*.7),.6)*tr*al*.3*lim;
    c+=arco(q.y+q.x*.6+uT.y*.7+uT.x*.4)*.3*foco+escarcha(q,28.,.24,4.)*.85;
  } else if(uK==11){
    c=cosmos(q*.8+2.)*.75*lim+arco(dot(q,vec2(.6,.8))*1.3+uT.x*.6+uT.y*.6)*.2*foco;
    vec2 b=min(v,1.-v)*vec2(1.,1.397); float marco=smoothstep(.052,.044,min(b.x,b.y));
    c=mix(c,vec3(1.,.78,.34)*(.15+.9*punto+.35*foco),marco);
    c+=escarcha(q,28.,.2,4.)*.8;
  } else if(uK==12){
    float r=length(q-vec2(0.,-.02)), n=fb(q*2.)*.1;
    float aro=smoothstep(.2,1.,.5+.5*sin((r+n)*34.-uT.x*4.-uT.y*3.));
    c=arco(r*2.4+uT.x*.8+uT.y*.6)*(.1+.45*aro)*lim+escarcha(q,26.,.2,4.)*.8;
  } else if(uK==13){
    // Brilla todo menos el dibujo: vetas que cruzan el marco y grano que prende por zonas
    float n=fb(q*1.9+21.), a=dot(q,normalize(vec2(1.,.55)));
    float vel=smoothstep(.12,1.,.5+.5*sin(a*8.+n*2.4+uT.x*5.+uT.y*3.4));
    c=arco(a*1.5+n*.6+uT.x*.9+uT.y*.6)*(.24+.66*vel)*(.82+.18*sin((q.x-q.y)*260.))*(.5+.5*foco);
    c+=escarcha(q,30.,.32,3.6)*.9;
    c*=1.-.94*ventana();
  } else if(uK==14){
    c=cosmos(q*1.05)*.95*lim+arco(dot(q,vec2(.8,.6))*1.6+uT.x*.7+uT.y*.4)*.24*foco+escarcha(q,30.,.3,4.)*.7;
  } else if(uK==15){
    // Hielo quebrado: placas inclinadas, cada una hacia su lado
    vec2 p=q*6.5, g=floor(p), f=fract(p), id=vec2(0.); float d1=8., d2=8.;
    for(int j=-1;j<=1;j++) for(int i=-1;i<=1;i++){
      vec2 n=vec2(i,j), r=n+h2(g+n+5.)-f; float d=dot(r,r);
      if(d<d1){ d2=d1; d1=d; id=g+n; } else if(d<d2) d2=d;
    }
    vec2 r=h2(id+13.); float al=pow(.5+.5*cos(6.28318*(r.x+uT.x*(.5+r.y)+uT.y*(1.3-r.y))),3.);
    c=arco(r.y+uT.x*.5)*(.12+.8*al)*lim+vec3(.45)*smoothstep(.09,0.,sqrt(d2)-sqrt(d1))*foco+escarcha(q,30.,.2,4.)*.6;
  }
  // Reflejo de plástico, común a todas
  c+=vec3(1.)*(uK==0?punto*.2+foco*.08:punto*.10+foco*.05)*(.5+.5*inc);
  // Estallido al marcarla como obtenida
  if(uEst>0.){
    float r=length(q), an=exp(-pow((r-uEst*1.25)*7.,2.)), ap=1.-uEst;
    c+=arco(r*2.-uEst*2.)*an*1.3*ap+vec3(1.)*an*.7*ap+escarcha(q+uEst*.35,24.,.6,.35)*ap*1.2;
  }
  o=vec4(clamp(c*uFza,0.,1.),1.);
}`;

function crearBrillo(lienzo) {
  let gl = null;
  try { gl = lienzo.getContext('webgl2', { alpha: false, antialias: false, powerPreference: 'low-power' }); } catch (e) { /* sin WebGL */ }
  if (!gl) return null;
  let u = null;
  function prepara() {
    const hace = (t, s) => { const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h); return h; };
    const pr = gl.createProgram();
    gl.attachShader(pr, hace(gl.VERTEX_SHADER, VERTICE));
    gl.attachShader(pr, hace(gl.FRAGMENT_SHADER, LUZ));
    gl.linkProgram(pr);
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) { if (!gl.isContextLost()) console.error(gl.getProgramInfoLog(pr)); return false; }
    gl.useProgram(pr);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const a = gl.getAttribLocation(pr, 'p');
    gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
    u = {}; for (const n of ['uT', 'uTm', 'uEst', 'uFza', 'uK']) u[n] = gl.getUniformLocation(pr, n);
    return true;
  }
  if (!prepara()) return null;
  lienzo.addEventListener('webglcontextlost', e => { e.preventDefault(); u = null; });
  lienzo.addEventListener('webglcontextrestored', prepara);
  return {
    medida(w, h) {
      const e = Math.min(window.devicePixelRatio || 1, 2);
      const W = Math.max(1, Math.round(w * e)), H = Math.max(1, Math.round(h * e));
      if (lienzo.width !== W || lienzo.height !== H) { lienzo.width = W; lienzo.height = H; }
    },
    pinta(tipo, x, y, t, estallido, fuerza) {
      if (!u) return;
      gl.viewport(0, 0, lienzo.width, lienzo.height);
      gl.uniform2f(u.uT, x, y); gl.uniform1f(u.uTm, t); gl.uniform1f(u.uEst, estallido);
      gl.uniform1f(u.uFza, fuerza); gl.uniform1i(u.uK, ACABADO[tipo] || 0);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
  };
}
