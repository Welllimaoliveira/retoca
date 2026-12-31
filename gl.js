// Motor de imagem em WebGL: cada efeito é um "pass" que lê texturas e escreve numa tela.
const GL = (() => {
  const cv = document.createElement('canvas');
  const gl = cv.getContext('webgl', { preserveDrawingBuffer: true, antialias: false });
  if (!gl) return null;
  const VS = 'attribute vec2 p;varying vec2 v;void main(){v=p*.5+.5;gl_Position=vec4(p,0.,1.);}';
  const VM = 'attribute vec2 p;attribute vec2 q;varying vec2 v;void main(){v=q;gl_Position=vec4(p,0.,1.);}';
  const HEAD = `precision highp float;varying vec2 v;uniform sampler2D t;
    float lum(vec3 c){return dot(c,vec3(.299,.587,.114));}
    vec3 un(vec4 c){return c.rgb/max(c.a,.001);}
    vec3 soft(vec3 b,vec3 s){return mix(2.*b*s+b*b*(1.-2.*s),2.*b*(1.-s)+sqrt(b)*(2.*s-1.),step(.5,s));}
    float rnd(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}`;
  const FS = {
    copy: 'void main(){gl_FragColor=texture2D(t,v);}',
    blur: `uniform vec2 d;void main(){vec4 s=vec4(0.);float n=0.;for(int i=-8;i<=8;i++){float f=float(i);float w=exp(-f*f/24.);s+=texture2D(t,v+d*f)*w;n+=w;}gl_FragColor=s/n;}`,
    // Desfoque que respeita bordas: alisa a pele sem borrar olhos, óculos e cabelo.
    bilateral: `uniform vec2 d;void main(){vec4 c=texture2D(t,v);vec3 s=vec3(0.);float n=0.;for(int i=-8;i<=8;i++){float f=float(i);vec3 k=texture2D(t,v+d*f).rgb;vec3 e=k-c.rgb;float w=exp(-f*f/30.-dot(e,e)*55.);s+=k*w;n+=w;}gl_FragColor=vec4(s/n,c.a);}`,
    adjust: `uniform sampler2D b,B;uniform vec2 px;uniform float exposure,bright,contrast,high,shadow,sat,vib,temp,tint,sharp,clarity,fade,vig,grain,bw,k,seed;uniform vec3 st,ht;
      void main(){vec4 c=texture2D(t,v);vec3 o=un(c),r=o;
      r+=(o-un(texture2D(b,v)))*sharp*2.2;r+=(o-un(texture2D(B,v)))*clarity*.7;
      r*=exp2(exposure*1.2);r=max(r,0.);r=pow(r,vec3(exp2(-bright*.8)));
      float l=lum(r);r+=r*shadow*.9*(1.-smoothstep(0.,.55,l));r+=high*.28*smoothstep(.45,1.,l);
      r=(r-.5)*(1.+contrast*.65)+.5;
      r*=vec3(1.+temp*.16+tint*.05,1.-tint*.1,1.-temp*.16+tint*.05);
      l=lum(r);float mx=max(r.r,max(r.g,r.b)),mn=min(r.r,min(r.g,r.b));
      r=mix(vec3(l),r,1.+sat+vib*(1.-clamp(mx-mn,0.,1.)));r=mix(r,vec3(l),bw);
      r+=st*(1.-smoothstep(0.,.7,l))+ht*smoothstep(.3,1.,l);
      r=mix(r,r*.78+.13,fade);
      float q=length((v-.5)*1.42);r*=1.-vig*smoothstep(.35,1.05,q);
      r+=(rnd(floor(v/px/1.6)+seed)-.5)*grain*.28;
      gl_FragColor=vec4(clamp(mix(o,r,k),0.,1.)*c.a,c.a);}`,
    skin: `uniform sampler2D s,b,L,m,n;uniform float smooth_,even,oil,glow,warm,dark,teeth,eyes,lines;
      void main(){vec4 c=texture2D(t,v);vec3 o=un(c),r=o,sm=un(texture2D(s,v)),bl=un(texture2D(b,v)),lg=un(texture2D(L,v));
      vec4 M=texture2D(m,v),N=texture2D(n,v);float sk=M.r;
      r=mix(r,sm+(o-bl)*.32,sk*smooth_*.92);
      r=mix(r,vec3(lum(r))+(lg-lum(lg)),sk*even*.7);
      float d=max(lum(r)-lum(lg)-.03,0.);r-=d*oil*sk*.85;
      d=max(lum(lg)-lum(r)-.01,0.);r+=d*N.g*lines*.85;
      r=mix(r,pow(max(r,0.),vec3(exp2(-glow*.6))),sk);
      r*=1.+sk*warm*vec3(.09,.01,-.09);
      d=max(lum(lg)-lum(r),0.);r+=N.r*dark*(d*.8+.045);
      float l=lum(r);float y=M.g*smoothstep(.16,.4,l)*teeth;r=mix(r,pow(max(mix(r,vec3(l),.72),0.),vec3(.72)),y);
      float e=M.b*eyes;r=mix(r,pow(max((r-.45)*1.18+.47+(o-bl)*1.3,0.),vec3(.84)),e);
      gl_FragColor=vec4(clamp(r,0.,1.)*c.a,c.a);}`,
    makeup: `uniform sampler2D m1,m2,m3,m4;uniform vec3 lipC,blushC,shadeC,browC,irisC;uniform float lip,gloss,blush,shade,liner,contour,lite,brow,iris,lash,freck,lipline,glit;
      void main(){vec4 c=texture2D(t,v);vec3 r=un(c);vec3 a=texture2D(m1,v).rgb,b=texture2D(m2,v).rgb,d=texture2D(m3,v).rgb,e=texture2D(m4,v).rgb;
      r=mix(r,r*vec3(.7,.5,.4),e.g*freck*.85);
      r=mix(r,soft(clamp(r,0.,1.),blushC),a.g*blush);
      r=mix(r,r*vec3(.72,.62,.55),b.g*contour*.75);
      r=mix(r,1.-(1.-r)*(1.-vec3(.42,.38,.32)*lum(r)),b.b*lite);
      r=mix(r,mix(r*(shadeC*.8+.2),shadeC*(.35+lum(r)*.9),.45),a.b*shade*.85);
      float l=lum(r);vec3 p=lipC*(.42+l*1.15);p+=smoothstep(.45,.8,l)*gloss*.5;r=mix(r,p,a.r*lip*.8);r=mix(r,lipC*(.2+l*.6),e.b*lipline*.75);
      l=lum(r);r=mix(r,irisC*(.25+l*1.7),d.g*iris*.7);
      r=mix(r,r*browC*1.3,d.r*brow*.85);r=mix(r,vec3(.05,.035,.04),b.r*liner*.92);r=mix(r,vec3(.04,.028,.03),e.r*lash*.95);r+=vec3(1.,.9,.76)*d.b*glit*.75;
      gl_FragColor=vec4(clamp(r,0.,1.)*c.a,c.a);}`,
    // Afina o contorno de uma máscara de baixa resolução usando as cores da foto.
    refine: `uniform sampler2D m;uniform vec2 d;void main(){vec3 c=texture2D(t,v).rgb;float s=0.,n=0.;for(int y=-4;y<=4;y++)for(int x=-4;x<=4;x++){vec2 q=v+vec2(float(x),float(y))*d;vec3 e=texture2D(t,q).rgb-c;float w=exp(-dot(e,e)*70.-float(x*x+y*y)/18.);s+=texture2D(m,q).r*w;n+=w;}s=smoothstep(.22,.78,s/n);gl_FragColor=vec4(s,s,s,1.);}`,
    // Tira o ruído e recupera os detalhes, sem halos nas bordas fortes.
    hd: `uniform sampler2D s,b;uniform float sharp,noise;void main(){vec4 c=texture2D(t,v);vec3 o=un(c),m=un(texture2D(s,v)),d=mix(o,m,.6)-un(texture2D(b,v));gl_FragColor=vec4(clamp(mix(o,m,noise)+clamp(d*2.4,-.14,.14)*sharp,0.,1.)*c.a,c.a);}`,
    cut: 'uniform sampler2D m;void main(){gl_FragColor=texture2D(t,v)*texture2D(m,v).r;}',
    // Pessoa deformada (l) sobre o fundo reconstruído (c); fora da área alterada (w) fica a foto original.
    body: 'uniform sampler2D c,l,w;void main(){vec4 L=texture2D(l,v);gl_FragColor=mix(texture2D(t,v),texture2D(c,v)*(1.-L.a)+L,texture2D(w,v).r);}',
    hold: 'uniform sampler2D m;void main(){gl_FragColor=vec4(un(texture2D(t,v)),1.)*(1.-texture2D(m,v).r*.985);}',
    bg: `uniform sampler2D m,g;uniform float mode;void main(){vec4 c=texture2D(t,v),h=texture2D(g,v);float k=texture2D(m,v).r;
      if(mode<.5)h=vec4(un(h),1.)*c.a;else if(mode>1.5)h=vec4(0.);gl_FragColor=mix(h,c,k);}`,
    hair: `uniform sampler2D m;uniform vec3 col;uniform float k,shine;void main(){vec4 c=texture2D(t,v);vec3 r=un(c);float l=lum(r),g=lum(col);
      float x=clamp(l+(g-.22)*.55*(.35+l),0.,1.);vec3 h=col/max(g,.04)*x;h=mix(h,vec3(x),smoothstep(.6,1.,x)*.6);h+=smoothstep(.3,.7,l)*shine*.25;r*=1.+shine*.25*texture2D(m,v).r*l;
      gl_FragColor=vec4(clamp(mix(r,h,texture2D(m,v).r*k),0.,1.)*c.a,c.a);}`,
  };
  const progs = {}, quad = gl.createBuffer(), mv = gl.createBuffer(), mi = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, quad);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  let meshN = 0;
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);

  function prog(name, vs = VS) {
    const key = name + (vs === VM ? '#' : '');
    if (progs[key]) return progs[key];
    const p = gl.createProgram();
    for (const [type, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, HEAD + FS[name]]]) {
      const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw Error(name + ': ' + gl.getShaderInfoLog(s));
      gl.attachShader(p, s);
    }
    gl.bindAttribLocation(p, 0, 'p'); gl.bindAttribLocation(p, 1, 'q'); gl.linkProgram(p);
    const u = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
    for (let i = 0; i < n; i++) { const a = gl.getActiveUniform(p, i); u[a.name] = [gl.getUniformLocation(p, a.name), a.type]; }
    return progs[key] = { p, u };
  }
  function blank() {
    const x = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, x);
    for (const [a, b] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, a, b);
    return x;
  }
  function tex(src, old) {
    const x = old || { tex: blank() }; x.w = src.width; x.h = src.height;
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, x.tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src);
    return x;
  }
  function fbo(w, h) {
    w = Math.max(1, Math.round(w)); h = Math.max(1, Math.round(h));
    gl.activeTexture(gl.TEXTURE0);
    const x = { tex: blank(), fb: gl.createFramebuffer(), w, h };
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    gl.bindFramebuffer(gl.FRAMEBUFFER, x.fb);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, x.tex, 0);
    return x;
  }
  const free = (...xs) => xs.forEach(x => { if (x) { gl.deleteTexture(x.tex); x.fb && gl.deleteFramebuffer(x.fb); } });
  function setup(P, tx, un, out) {
    if (out.fb) gl.bindFramebuffer(gl.FRAMEBUFFER, out.fb);
    else { gl.bindFramebuffer(gl.FRAMEBUFFER, null); if (cv.width !== out.w || cv.height !== out.h) { cv.width = out.w; cv.height = out.h; } }
    gl.viewport(0, 0, out.w, out.h); gl.useProgram(P.p);
    let i = 0;
    for (const k in tx) if (P.u[k]) { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, tx[k].tex); gl.uniform1i(P.u[k][0], i++); }
    for (const k in P.u) {
      const [loc, ty] = P.u[k]; if (ty === gl.SAMPLER_2D) continue; const x = un[k];
      if (ty === gl.FLOAT) gl.uniform1f(loc, x || 0); else if (ty === gl.FLOAT_VEC2) gl.uniform2fv(loc, x || [0, 0]); else gl.uniform3fv(loc, x || [0, 0, 0]);
    }
  }
  function pass(name, tx, un, out) {
    setup(prog(name), tx, un || {}, out);
    gl.bindBuffer(gl.ARRAY_BUFFER, quad); gl.enableVertexAttribArray(0); gl.disableVertexAttribArray(1);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    return out;
  }
  // Desfoca com raio em pixels da imagem; raios grandes rodam numa cópia menor.
  function blur(src, radius, name = 'blur') {
    const q = name === 'blur' ? Math.min(1, 10 / Math.max(radius, 1)) : 1;
    const w = src.w * q, h = src.h * q, s = radius / 8;
    const a = fbo(w, h), b = fbo(w, h);
    pass(name, { t: src }, { d: [s / src.w, 0] }, a); pass(name, { t: a }, { d: [0, s / src.h] }, b);
    free(a); return b;
  }
  // Deforma a imagem por uma malha n×n; field guarda de onde vem cada vértice (em pixels).
  function mesh(src, field, n, out) {
    if (meshN !== n) {
      const ix = new Uint16Array((n - 1) * (n - 1) * 6); let o = 0;
      for (let y = 0; y < n - 1; y++) for (let x = 0; x < n - 1; x++) { const i = y * n + x; ix.set([i, i + 1, i + n, i + 1, i + n + 1, i + n], o); o += 6; }
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, mi); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, ix, gl.STATIC_DRAW); meshN = n;
    }
    const d = new Float32Array(n * n * 4);
    for (let y = 0, i = 0; y < n; y++) for (let x = 0; x < n; x++, i++) {
      const u = x / (n - 1), w = y / (n - 1);
      d[i * 4] = u * 2 - 1; d[i * 4 + 1] = 1 - w * 2; d[i * 4 + 2] = u + field[i * 2] / src.w; d[i * 4 + 3] = 1 - (w + field[i * 2 + 1] / src.h);
    }
    setup(prog('copy', VM), { t: src }, {}, out);
    gl.bindBuffer(gl.ARRAY_BUFFER, mv); gl.bufferData(gl.ARRAY_BUFFER, d, gl.DYNAMIC_DRAW);
    gl.enableVertexAttribArray(0); gl.enableVertexAttribArray(1);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 16, 0); gl.vertexAttribPointer(1, 2, gl.FLOAT, false, 16, 8);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, mi); gl.drawElements(gl.TRIANGLES, (n - 1) * (n - 1) * 6, gl.UNSIGNED_SHORT, 0);
    gl.disableVertexAttribArray(1);
  }
  return { cv, gl, tex, fbo, free, pass, blur, mesh, max: gl.getParameter(gl.MAX_TEXTURE_SIZE), names: Object.keys(FS), prog };
})();
