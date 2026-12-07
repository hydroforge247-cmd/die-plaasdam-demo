/* Live background: slow white clouds drifting over a limewash sky (day),
   moonlit clouds and warm festoon glow on the dark dam (night). Half resolution, sin-free hash noise, highp when the GPU has it. */
(function () {
  'use strict';
  const VS = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
  const FS = `
uniform vec2 uRes;uniform float uCss;uniform float uT;uniform float uNight;uniform float uScroll;
float h12(vec2 p){vec3 p3=fract(vec3(p.xyx)*.1031);p3+=dot(p3,p3.yzx+33.33);return fract((p3.x+p3.y)*p3.z);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);vec2 u=f*f*(3.-2.*f);
 return mix(mix(h12(i),h12(i+vec2(1.,0.)),u.x),mix(h12(i+vec2(0.,1.)),h12(i+vec2(1.,1.)),u.x),u.y);}
float fbm(vec2 p){float v=0.,a=.5;mat2 m=mat2(1.6,1.2,-1.2,1.6);for(int i=0;i<5;i++){v+=a*vn(p);p=m*p;a*=.5;}return v;}
void main(){
 vec2 uv=gl_FragCoord.xy/uRes;
 // clouds keep their real size (about 500 css px) on every screen, phone or desktop
 vec2 p=(gl_FragCoord.xy/uRes.y+vec2(0.,uScroll))*uCss/520.;
 // slow clouds: drift with the wind, shapes boil gently through a slow domain warp
 vec2 w=vec2(uT*.016,uT*.003); // about 8 css px a second: calm, but you see it move
 float warp=fbm(p*.55+vec2(uT*.004,-uT*.0025));
 vec2 q=p*.95+w+warp*.55;
 float d=fbm(q);
 float cov=smoothstep(.47,.6,d+.09*(fbm(q*3.3+w)-.5)); // billowed edges, clear sky between
 // sun from the top left: denser cloud between this point and the sun means a shaded belly
 float lit=clamp((fbm(q+vec2(-.045,.075))-d)*7.+.45,0.,1.);
 vec3 paper=vec3(.965,.945,.902);
 vec3 skyw=mix(paper,vec3(.83,.895,.925),.6*smoothstep(-.1,1.,uv.y));
 vec3 cloud=mix(vec3(1.,.997,.99),vec3(.8,.835,.86),lit*.85);
 vec3 day=mix(skyw,cloud,cov*.95);
 day+=vec3(.025,.016,0.)*smoothstep(.2,1.,uv.y)*(1.-uv.x*.6);
 vec3 base=vec3(.059,.118,.114);
 float g=fbm(p*.9+vec2(-uT*.004,uT*.003));
 float bok=smoothstep(.5,.9,g);
 vec3 night=base+vec3(.95,.66,.32)*bok*.04;
 night=mix(night,vec3(.115,.17,.175)+vec3(.05,.06,.06)*(1.-lit),cov*.85); // moonlit cloud, silver where it faces the moon
 night+=vec3(.03,.022,.01)*smoothstep(.0,.9,1.-uv.y);
 vec3 col=mix(day,night,uNight);
 col+=(h12(gl_FragCoord.xy+fract(uT*.37)*97.)-.5)*.022;
 gl_FragColor=vec4(col,1.);
}`;

  function Sky(canvas) {
    const gl = canvas.getContext('webgl', { antialias: false, alpha: false, depth: false, powerPreference: 'low-power', preserveDrawingBuffer: false });
    if (!gl) throw new Error('no webgl');
    const hp = gl.getShaderPrecisionFormat(gl.FRAGMENT_SHADER, gl.HIGH_FLOAT);
    const prec = hp && hp.precision > 0 ? 'highp' : 'mediump';
    const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); return o; };
    const pr = gl.createProgram();
    gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS));
    gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, 'precision ' + prec + ' float;' + FS));
    gl.linkProgram(pr);
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw new Error('link');
    gl.useProgram(pr);
    const b = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, b);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(pr, 'p');
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    const U = n => gl.getUniformLocation(pr, n);
    const uRes = U('uRes'), uCss = U('uCss'), uT = U('uT'), uNight = U('uNight'), uScroll = U('uScroll');
    let scale = 0.5, w = 0, h = 0, lost = false;
    canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); lost = true; document.documentElement.removeAttribute('data-sky'); });
    canvas.addEventListener('webglcontextrestored', () => { location.reload(); });
    function size() {
      const cw = canvas.clientWidth, ch = canvas.clientHeight;
      const nw = Math.max(2, Math.round(cw * scale)), nh = Math.max(2, Math.round(ch * scale));
      if (nw !== w || nh !== h) { w = canvas.width = nw; h = canvas.height = nh; gl.viewport(0, 0, w, h); }
    }
    return {
      setScale(s) { scale = s; w = 0; },
      draw(t, night, scroll) {
        if (lost) return;
        size();
        gl.uniform2f(uRes, w, h); gl.uniform1f(uCss, canvas.clientHeight || 800);
        gl.uniform1f(uT, t % 2000);
        gl.uniform1f(uNight, night);
        gl.uniform1f(uScroll, (scroll % 20000) * 0.00012);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
      }
    };
  }
  window.PlaasSky = Sky;
})();
