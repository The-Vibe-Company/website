import { faceInlay, fragment, vertex } from "./material";

// Reuse one indexed sphere for every part. The vertex shader generates the
// positions from the indices, so there are no model or vertex buffers to fetch.
function sphere() {
  const indices = new Uint16Array(64 * 40 * 6);
  let i = 0;
  for (let row = 0; row < 40; row++) {
    for (let col = 0; col < 64; col++) {
      const a = row * 65 + col;
      indices.set([a, a + 65, a + 1, a + 1, a + 65, a + 66], i);
      i += 6;
    }
  }
  return indices;
}

export function createRenderer(canvas: HTMLCanvasElement) {
  const gl = canvas.getContext("webgl2", { antialias: true, powerPreference: "low-power" });
  if (!gl) return;
  const program = gl.createProgram();
  const buffer = gl.createBuffer();
  const texture = gl.createTexture();
  const dispose = () => {
    gl.useProgram(null);
    gl.deleteBuffer(buffer);
    gl.deleteTexture(texture);
    gl.deleteProgram(program);
    if (!gl.isContextLost()) gl.getExtension("WEBGL_lose_context")?.loseContext();
  };

  try {
    if (!program || !buffer || !texture) throw new Error("Cannot allocate mascot resources");
    for (const [type, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]] as const) {
      const shader = gl.createShader(type);
      if (!shader) throw new Error("Cannot allocate shader");
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      gl.attachShader(program, shader);
      gl.deleteShader(shader);
    }
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error("Cannot link mascot program");
    gl.useProgram(program);
    gl.enable(gl.DEPTH_TEST);
    gl.enable(gl.CULL_FACE);
    gl.frontFace(gl.CW);
    const indices = sphere();
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, indices, gl.STATIC_DRAW);
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, faceInlay());
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);

    const uniform = (name: string) => gl.getUniformLocation(program, name);
    const part = uniform("part");
    const center = uniform("center");
    const radius = uniform("radius");
    const angles = uniform("angles");
    const gaze = uniform("gaze");
    const blink = uniform("blink");
    const draw = () => gl.drawElements(gl.TRIANGLES, indices.length, gl.UNSIGNED_SHORT, 0);

    const render = (x: number, y: number, wave: number, eyelids: number) => {
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.uniform2f(gaze, x, y);
      gl.uniform1f(blink, eyelids);
      gl.uniform1i(part, 0);
      gl.uniform3f(center, 5 * x, 206 + 3 * y, 65);
      gl.uniform3f(radius, 194, 177, 174);
      gl.uniform3f(angles, x * 0.32, y * 0.21, x * 0.07 - 0.04 * wave);
      draw();

      gl.uniform1i(part, 1);
      gl.uniform3f(center, 0, 469, -24);
      gl.uniform3f(radius, 128, 146, 115);
      gl.uniform3f(angles, x * 0.12, 0, 0);
      draw();

      gl.uniform1i(part, 2);
      gl.uniform3f(radius, 41, 96, 43);
      for (const side of [-1, 1]) {
        const lift = side === -1 ? wave : 0;
        const angle = 0.62 + lift * 1.57;
        gl.uniform3f(center, side * (111 + 65 * Math.sin(angle)), 405 + 65 * Math.cos(angle), lift * 38);
        gl.uniform3f(angles, 0, 0, -side * angle);
        draw();
      }

      gl.uniform1i(part, 3);
      gl.uniform3f(angles, 0, 0, 0);
      for (const side of [-1, 1]) {
        gl.uniform3f(radius, 46, 68, 45);
        gl.uniform3f(center, side * 53, 586, -25);
        draw();
        gl.uniform3f(radius, 47, 28, 54);
        gl.uniform3f(center, side * 54, 630, 6);
        draw();
      }
    };

    return { render, dispose };
  } catch {
    dispose();
  }
}
