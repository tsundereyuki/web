import type { CubismInternalModel } from "untitled-pixi-live2d-engine/cubism";

/** Where the model is: a point p of its own is drawn at p * scale + (x, y). */
export type Placement = { x: number; y: number; scale: number };
type Size = { width: number; height: number };
type Group = {
  parts: number[];
  firstIndex: number;
  indexCount: number;
  /** In the mask texture: its channel, and the corner of its cell. */
  channel: number;
  cell: [number, number];
  /** From the model's points to the mask texture: scale, then offset. */
  toMask: [number, number, number, number];
};

/** Below this, nothing of a part reaches the screen. */
const OPACITY = 1 / 512;
/** How far off the canvas parts are still drawn, as a share of it. */
const MARGIN = 0.05;
/** The masks share one texture: four channels, each a grid of them. */
const MASK_SIZE = 1536;
const MASK_MARGIN = 0.05;
const MIP_LEVELS = 3;
/** About two frames. */
const UPLOAD_GAP_MS = 32;

/** Texels for each part in the settings texture. */
const ROWS = 4;
const SETTINGS = `
uniform highp sampler2D u_settings;
vec4 setting(int row) { return texelFetch(u_settings, ivec2(a_part, row), 0); }`;

const MASK_VERTEX = `#version 300 es
layout(location = 0) in vec2 a_from;
layout(location = 1) in vec2 a_to;
layout(location = 2) in vec2 a_uv;
layout(location = 3) in uint a_part;
uniform vec4 u_to_mask;
uniform float u_mix;
out vec2 v_uv;
out vec2 v_at;
flat out float v_layer;
${SETTINGS}
void main() {
  vec2 at = mix(a_from, a_to, setting(3).w > 0.5 ? 1.0 : u_mix);
  v_at = at * u_to_mask.xy + u_to_mask.zw;
  gl_Position = vec4(v_at * 2.0 - 1.0, 0.0, 1.0);
  v_uv = vec2(a_uv.x, 1.0 - a_uv.y);
  v_layer = setting(1).w;
}`;
const MASK_FRAGMENT = `#version 300 es
precision highp float;
precision mediump sampler2DArray;
in vec2 v_uv;
in vec2 v_at;
flat in float v_layer;
uniform vec4 u_cell;
uniform vec4 u_channel;
uniform sampler2DArray u_textures;
out vec4 color;
void main() {
  vec2 inside = step(u_cell.xy, v_at) * step(v_at, u_cell.zw);
  float alpha = texture(u_textures, vec3(v_uv, v_layer)).a;
  color = u_channel * alpha * inside.x * inside.y;
}`;

/*
 * Each part's settings, by row: opacity, kind of masking, its channel, whether
 * it adds light; the colour it's multiplied by, its texture; the colour it's
 * screened with, unused; and its way to the mask (see toMask), of which the
 * scale is the same for x and y, so the last place says not to blend it in.
 */
const DRAW_VERTEX = `#version 300 es
layout(location = 0) in vec2 a_from;
layout(location = 1) in vec2 a_to;
layout(location = 2) in vec2 a_uv;
layout(location = 3) in uint a_part;
uniform vec4 u_view;
uniform float u_mix;
out vec2 v_uv;
out vec2 v_mask;
flat out vec4 v_kind;
flat out vec4 v_multiply;
flat out vec3 v_screen;
${SETTINGS}
void main() {
  vec4 mask = setting(3);
  vec2 at = mix(a_from, a_to, mask.w > 0.5 ? 1.0 : u_mix);
  gl_Position = vec4(at * u_view.xy + u_view.zw, 0.0, 1.0);
  v_mask = at * mask.x + mask.yz;
  v_uv = vec2(a_uv.x, 1.0 - a_uv.y);
  v_kind = setting(0);
  v_multiply = setting(1);
  v_screen = setting(2).rgb;
}`;
const DRAW_FRAGMENT = `#version 300 es
precision highp float;
precision mediump sampler2DArray;
in vec2 v_uv;
in vec2 v_mask;
flat in vec4 v_kind;
flat in vec4 v_multiply;
flat in vec3 v_screen;
uniform sampler2DArray u_textures;
uniform mediump sampler2D u_masks;
out vec4 color;
void main() {
  vec4 texel = texture(u_textures, vec3(v_uv, v_multiply.w));
  texel.rgb *= v_multiply.rgb;
  texel.rgb += v_screen * texel.a - texel.rgb * v_screen;
  float shown = v_kind.x;
  if (v_kind.y > 0.5) {
    float mask = 1.0 - textureLod(u_masks, v_mask, 0.0)[int(v_kind.z)];
    shown *= v_kind.y > 1.5 ? 1.0 - mask : mask;
  }
  color = texel * shown;
  // Without alpha of its own, a colour is added to what is under it.
  color.a *= 1.0 - v_kind.w;
}`;

function createProgram(
  gl: WebGL2RenderingContext,
  vertex: string,
  fragment: string,
) {
  const program = gl.createProgram();
  for (const [type, source] of [
    [gl.VERTEX_SHADER, vertex],
    [gl.FRAGMENT_SHADER, fragment],
  ] as const) {
    const shader = gl.createShader(type)!;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS) && !gl.isContextLost())
    throw new Error(
      `The model's shader failed: ${gl.getProgramInfoLog(program)}`,
    );
  return program;
}

/**
 * Draws the model in place of the engine, which takes a draw call, and up to
 * four uploads, for each of her 400 visible parts: too slow for phones. Here
 * everything that differs between parts is in a texture the shaders look it up
 * in, so all parts in a row that blend alike are one call, about 25 in all.
 *
 * Posing her is the other slow half, and can't be made faster, only rarer. So
 * the graphics card moves her from each pose to the next: step() after every
 * pose, and draw() as often as the screen can show it.
 */
export function createRenderer(
  gl: WebGL2RenderingContext,
  {
    coreModel,
    pixelsPerUnit,
    originalWidth,
    originalHeight,
  }: CubismInternalModel,
) {
  const count = coreModel.getDrawableCount();
  const indexCounts = Uint32Array.from({ length: count }, (_, part) =>
    coreModel.getDrawableVertexIndexCount(part),
  );
  const maskCounts = coreModel.getDrawableMaskCounts();
  const maskParts = coreModel.getDrawableMasks();

  // Every part's points one after the other.
  const firstPoint = new Uint32Array(count);
  let pointCount = 0;
  for (let part = 0; part < count; part++) {
    firstPoint[part] = pointCount;
    pointCount += coreModel.getDrawableVertexCount(part);
  }
  const points = new Float32Array(pointCount * 2);
  const uvs = new Float32Array(pointCount * 2);
  const owners = new Uint16Array(pointCount);
  const partIndices: Uint32Array[] = [];
  for (let part = 0; part < count; part++) {
    const first = firstPoint[part];
    owners.fill(part, first, first + coreModel.getDrawableVertexCount(part));
    partIndices.push(
      indexCounts[part]
        ? Uint32Array.from(
            coreModel.getDrawableVertexIndices(part),
            (index) => index + first,
          )
        : new Uint32Array(),
    );
    if (indexCounts[part])
      uvs.set(coreModel.getDrawableVertexUvs(part), first * 2);
  }

  // Parts with the same masks share one drawing of them. Those triangles never
  // change, so they go first in the index buffer.
  const groups: Group[] = [];
  const groupOf: (Group | undefined)[] = [];
  const byMasks = new Map<string, Group>();
  const maskIndices: number[] = [];
  for (let part = 0; part < count; part++) {
    if (!maskCounts[part]) continue;
    const masks = Array.from(maskParts[part].subarray(0, maskCounts[part]));
    const key = masks.sort((a, b) => a - b).join();
    let group = byMasks.get(key);
    if (!group) {
      const firstIndex = maskIndices.length;
      for (const mask of masks)
        for (const index of partIndices[mask] ?? []) maskIndices.push(index);
      group = {
        parts: [],
        firstIndex,
        indexCount: maskIndices.length - firstIndex,
        channel: 0,
        cell: [0, 0],
        toMask: [0, 0, 0, 0],
      };
      byMasks.set(key, group);
      groups.push(group);
    }
    group.parts.push(part);
    groupOf[part] = group;
  }
  const allParts = indexCounts.reduce((sum, own) => sum + own, 0);
  const indices = new Uint32Array(maskIndices.length + allParts);
  indices.set(maskIndices);

  const maskProgram = createProgram(gl, MASK_VERTEX, MASK_FRAGMENT);
  const drawProgram = createProgram(gl, DRAW_VERTEX, DRAW_FRAGMENT);
  for (const program of [maskProgram, drawProgram]) {
    gl.useProgram(program);
    ["u_textures", "u_settings", "u_masks"].forEach((name, unit) =>
      gl.uniform1i(gl.getUniformLocation(program, name), unit),
    );
  }
  const uniform = (program: WebGLProgram, name: string) =>
    gl.getUniformLocation(program, name);
  const maskUniforms = {
    mix: uniform(maskProgram, "u_mix"),
    toMask: uniform(maskProgram, "u_to_mask"),
    cell: uniform(maskProgram, "u_cell"),
    channel: uniform(maskProgram, "u_channel"),
  };
  const drawUniforms = {
    mix: uniform(drawProgram, "u_mix"),
    view: uniform(drawProgram, "u_view"),
  };

  const buffer = (target: number, data: ArrayBufferView, usage: number) => {
    const created = gl.createBuffer();
    gl.bindBuffer(target, created);
    gl.bufferData(target, data, usage);
    return created;
  };
  const indexBuffer = gl.createBuffer();
  const uvBuffer = buffer(gl.ARRAY_BUFFER, uvs, gl.STATIC_DRAW);
  const ownerBuffer = buffer(gl.ARRAY_BUFFER, owners, gl.STATIC_DRAW);
  // The last two poses, taking turns to be the newest.
  const poses = [0, 1].map(() =>
    buffer(gl.ARRAY_BUFFER, points, gl.DYNAMIC_DRAW),
  );
  const geometries = [0, 1].map((newest) => {
    const geometry = gl.createVertexArray();
    gl.bindVertexArray(geometry);
    for (const [location, source] of [
      [0, poses[1 - newest]],
      [1, poses[newest]],
      [2, uvBuffer],
    ] as const) {
      gl.bindBuffer(gl.ARRAY_BUFFER, source);
      gl.enableVertexAttribArray(location);
      gl.vertexAttribPointer(location, 2, gl.FLOAT, false, 0, 0);
    }
    gl.bindBuffer(gl.ARRAY_BUFFER, ownerBuffer);
    gl.enableVertexAttribArray(3);
    gl.vertexAttribIPointer(3, 1, gl.UNSIGNED_SHORT, 0, 0);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, indexBuffer);
    return geometry;
  });
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, indices, gl.DYNAMIC_DRAW);

  const texture = (unit: number, target: number, filter: number) => {
    const created = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(target, created);
    gl.texParameteri(target, gl.TEXTURE_MIN_FILTER, filter);
    gl.texParameteri(target, gl.TEXTURE_MAG_FILTER, filter);
    gl.texParameteri(target, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(target, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return created;
  };
  const settings = new Float32Array(count * ROWS * 4);
  texture(1, gl.TEXTURE_2D, gl.NEAREST);
  gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA32F, count, ROWS);
  const masks = texture(2, gl.TEXTURE_2D, gl.LINEAR);
  gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, MASK_SIZE, MASK_SIZE);
  const maskTarget = gl.createFramebuffer();
  gl.bindFramebuffer(gl.FRAMEBUFFER, maskTarget);
  gl.framebufferTexture2D(
    gl.FRAMEBUFFER,
    gl.COLOR_ATTACHMENT0,
    gl.TEXTURE_2D,
    masks,
    0,
  );
  gl.enable(gl.BLEND);

  const shown = new Uint8Array(count);
  const shownBefore = new Uint8Array(count);
  const bounds = new Float32Array(count * 4);
  const boundsBefore = new Float32Array(count * 4);
  const channels = [0, 1, 2, 3].map((channel) =>
    Float32Array.from({ length: 4 }, (_, i) => +(i === channel)),
  );
  let masking: Group[] = [];
  let cellSize = 1;
  let drawn: number[] = [];
  let runs: { multiplies: boolean; firstIndex: number; indexCount: number }[] =
    [];
  let newest = 0;

  /** The canvas's edges in the model's own points, with y pointing up. */
  const edges = ({ x, y, scale }: Placement, { width, height }: Size) => {
    const toX = (at: number) =>
      ((at - x) / scale - originalWidth / 2) / pixelsPerUnit;
    const toY = (at: number) =>
      (originalHeight / 2 - (at - y) / scale) / pixelsPerUnit;
    return {
      left: toX(-width * MARGIN),
      right: toX(width * (1 + MARGIN)),
      top: toY(-height * MARGIN),
      bottom: toY(height * (1 + MARGIN)),
    };
  };

  /** Finds the parts that can be seen, and the box around each. */
  const findShown = (view: ReturnType<typeof edges>) => {
    shownBefore.set(shown);
    boundsBefore.set(bounds);
    for (let part = 0; part < count; part++) {
      shown[part] = 0;
      if (
        !indexCounts[part] ||
        !coreModel.getDrawableDynamicFlagIsVisible(part) ||
        coreModel.getDrawableOpacity(part) < OPACITY
      )
        continue;
      let [minX, minY, maxX, maxY] = [Infinity, Infinity, -Infinity, -Infinity];
      const first = firstPoint[part] * 2;
      const end = first + coreModel.getDrawableVertexCount(part) * 2;
      for (let i = first; i < end; i += 2) {
        const x = points[i];
        const y = points[i + 1];
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
      if (
        maxX < view.left ||
        minX > view.right ||
        maxY < view.bottom ||
        minY > view.top
      )
        continue;
      shown[part] = 1;
      bounds[part * 4] = minX;
      bounds[part * 4 + 1] = minY;
      bounds[part * 4 + 2] = maxX;
      bounds[part * 4 + 3] = maxY;
    }
  };

  /** Gives every mask in use a place in the mask texture. */
  const placeMasks = () => {
    masking = groups.filter(({ parts }) => parts.some((part) => shown[part]));
    const side = Math.max(1, Math.ceil(Math.sqrt(masking.length / 4)));
    cellSize = 1 / side;
    masking.forEach((group, index) => {
      let [minX, minY, maxX, maxY] = [Infinity, Infinity, -Infinity, -Infinity];
      for (const part of group.parts) {
        if (!shown[part]) continue;
        // Where it's coming from too, as it is drawn in between.
        for (const box of shownBefore[part]
          ? [bounds, boundsBefore]
          : [bounds]) {
          minX = Math.min(minX, box[part * 4]);
          minY = Math.min(minY, box[part * 4 + 1]);
          maxX = Math.max(maxX, box[part * 4 + 2]);
          maxY = Math.max(maxY, box[part * 4 + 3]);
        }
      }
      const place = index >> 2;
      group.channel = index & 3;
      group.cell = [
        (place % side) * cellSize,
        Math.floor(place / side) * cellSize,
      ];
      const size = Math.max(maxX - minX, maxY - minY) * (1 + MASK_MARGIN * 2);
      const scale = cellSize / (size || 1);
      group.toMask = [
        scale,
        scale,
        group.cell[0] + cellSize / 2 - ((minX + maxX) / 2) * scale,
        group.cell[1] + cellSize / 2 - ((minY + maxY) / 2) * scale,
      ];
    });
  };

  const setSettings = () => {
    for (let part = 0; part < count; part++) {
      const group = shown[part] ? groupOf[part] : undefined;
      const multiply = coreModel.getMultiplyColor(part);
      const screen = coreModel.getScreenColor(part);
      const inverted = coreModel.getDrawableInvertedMaskBit(part);
      const rows = [
        coreModel.getDrawableOpacity(part),
        group ? (inverted ? 2 : 1) : 0,
        group?.channel ?? 0,
        +(coreModel.getDrawableBlendMode(part) === 1),
        multiply.r,
        multiply.g,
        multiply.b,
        coreModel.getDrawableTextureIndex(part),
        screen.r,
        screen.g,
        screen.b,
        0,
        group?.toMask[0] ?? 0,
        group?.toMask[2] ?? 0,
        group?.toMask[3] ?? 0,
        // Parts that weren't shown have no pose to come from. Masks may not be
        // shown themselves, but always move.
        +(shown[part] && !shownBefore[part]),
      ];
      for (let i = 0; i < rows.length; i++)
        settings[((i >> 2) * count + part) * 4 + (i & 3)] = rows[i];
    }
    gl.activeTexture(gl.TEXTURE1);
    gl.texSubImage2D(
      gl.TEXTURE_2D,
      0,
      0,
      0,
      count,
      ROWS,
      gl.RGBA,
      gl.FLOAT,
      settings,
    );
  };

  /** Puts the triangles in the order they are drawn, if that has changed. */
  const order = () => {
    const orders = coreModel.getDrawableRenderOrders();
    const sorted: number[] = [];
    for (let part = 0; part < count; part++) sorted[orders[part]] = part;
    const next = sorted.filter((part) => shown[part]);
    if (
      next.length === drawn.length &&
      next.every((part, index) => part === drawn[index])
    )
      return;
    drawn = next;
    runs = [];
    let at = maskIndices.length;
    for (const part of drawn) {
      const multiplies = coreModel.getDrawableBlendMode(part) === 2;
      let run = runs.at(-1);
      if (run?.multiplies !== multiplies)
        runs.push((run = { multiplies, firstIndex: at, indexCount: 0 }));
      indices.set(partIndices[part], at);
      at += indexCounts[part];
      run!.indexCount += indexCounts[part];
    }
    gl.bufferSubData(
      gl.ELEMENT_ARRAY_BUFFER,
      maskIndices.length * 4,
      indices,
      maskIndices.length,
      at - maskIndices.length,
    );
  };

  return {
    /**
     * Hands over the textures one by one: all at once, they freeze the page.
     * They end up at most `largest` pixels wide. The graphics card shrinks them:
     * Safari darkens see-through edges if the images are shrunk before, which
     * draws a line around every part.
     */
    async upload(images: ImageBitmap[], largest: number) {
      const size = Math.min(images[0].width, largest);
      texture(0, gl.TEXTURE_2D_ARRAY, gl.LINEAR);
      gl.texParameteri(
        gl.TEXTURE_2D_ARRAY,
        gl.TEXTURE_MIN_FILTER,
        gl.LINEAR_MIPMAP_LINEAR,
      );
      gl.texStorage3D(
        gl.TEXTURE_2D_ARRAY,
        MIP_LEVELS,
        gl.RGBA8,
        size,
        size,
        images.length,
      );
      const layers = gl.getParameter(gl.TEXTURE_BINDING_2D_ARRAY);
      const whole = texture(0, gl.TEXTURE_2D, gl.LINEAR);
      const from = gl.createFramebuffer();
      const to = gl.createFramebuffer();
      for (const [layer, image] of images.entries()) {
        const { width, height } = image;
        gl.activeTexture(gl.TEXTURE0);
        gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
        gl.texImage2D(
          gl.TEXTURE_2D,
          0,
          gl.RGBA,
          gl.RGBA,
          gl.UNSIGNED_BYTE,
          image,
        );
        // It would count for the settings as well.
        gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
        image.close();
        gl.bindFramebuffer(gl.READ_FRAMEBUFFER, from);
        gl.framebufferTexture2D(
          gl.READ_FRAMEBUFFER,
          gl.COLOR_ATTACHMENT0,
          gl.TEXTURE_2D,
          whole,
          0,
        );
        gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, to);
        gl.framebufferTextureLayer(
          gl.DRAW_FRAMEBUFFER,
          gl.COLOR_ATTACHMENT0,
          layers,
          0,
          layer,
        );
        gl.blitFramebuffer(
          0,
          0,
          width,
          height,
          0,
          0,
          size,
          size,
          gl.COLOR_BUFFER_BIT,
          gl.LINEAR,
        );
        await new Promise((resolve) => setTimeout(resolve, UPLOAD_GAP_MS));
      }
      gl.deleteFramebuffer(from);
      gl.deleteFramebuffer(to);
      gl.deleteTexture(whole);
      gl.activeTexture(gl.TEXTURE0);
      gl.generateMipmap(gl.TEXTURE_2D_ARRAY);
    },

    /** Takes the model's new pose, to be drawn on its way there from the last. */
    step(placement: Placement, size: Size) {
      newest = 1 - newest;
      for (let part = 0; part < count; part++)
        points.set(coreModel.getDrawableVertices(part), firstPoint[part] * 2);
      gl.bindVertexArray(geometries[newest]);
      gl.bindBuffer(gl.ARRAY_BUFFER, poses[newest]);
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, points);
      findShown(edges(placement, size));
      placeMasks();
      setSettings();
      order();
    },

    /** Draws the model `mix` of the way from its last pose to the new one. */
    draw({ x, y, scale }: Placement, { width, height }: Size, mix: number) {
      gl.bindVertexArray(geometries[newest]);

      gl.bindFramebuffer(gl.FRAMEBUFFER, maskTarget);
      gl.viewport(0, 0, MASK_SIZE, MASK_SIZE);
      // Kept inside out, as the engine does: what is left uncovered.
      gl.clearColor(1, 1, 1, 1);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.useProgram(maskProgram);
      gl.blendFunc(gl.ZERO, gl.ONE_MINUS_SRC_COLOR);
      gl.uniform1f(maskUniforms.mix, mix);
      for (const { toMask, cell, channel, firstIndex, indexCount } of masking) {
        gl.uniform4fv(maskUniforms.toMask, toMask);
        gl.uniform4f(
          maskUniforms.cell,
          cell[0],
          cell[1],
          cell[0] + cellSize,
          cell[1] + cellSize,
        );
        gl.uniform4fv(maskUniforms.channel, channels[channel]);
        gl.drawElements(
          gl.TRIANGLES,
          indexCount,
          gl.UNSIGNED_INT,
          firstIndex * 4,
        );
      }

      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.useProgram(drawProgram);
      gl.uniform1f(drawUniforms.mix, mix);
      gl.uniform4f(
        drawUniforms.view,
        (2 * scale * pixelsPerUnit) / width,
        (2 * scale * pixelsPerUnit) / height,
        (2 * (x + (originalWidth / 2) * scale)) / width - 1,
        1 - (2 * (y + (originalHeight / 2) * scale)) / height,
      );
      for (const { multiplies, firstIndex, indexCount } of runs) {
        if (multiplies)
          gl.blendFuncSeparate(
            gl.DST_COLOR,
            gl.ONE_MINUS_SRC_ALPHA,
            gl.ZERO,
            gl.ONE,
          );
        else gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
        gl.drawElements(
          gl.TRIANGLES,
          indexCount,
          gl.UNSIGNED_INT,
          firstIndex * 4,
        );
      }
    },
  };
}
