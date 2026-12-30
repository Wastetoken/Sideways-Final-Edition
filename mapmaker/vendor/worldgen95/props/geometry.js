// Modified from upstream threejs-worldgen: TS transpiled and geometry-only imports redirected. Apache-2.0.
export const SHAPES = [
    'box',
    'cylinder',
    'cylinder3',
    'cylinder5',
    'cylinder6',
    'cylinder8',
    'sphere',
    'arch',
    'ring',
    'ring8',
    'wire',
    'taper',
    'dome',
    'visor',
    'bevel-box',
    'u-channel',
    'picket',
    'foliage',
    'bin-body',
    'bin-lid'
];
class Builder {
    p = [];
    n = [];
    t = [];
    i = [];
    vertex(x, y, z, nx, ny, nz, u, v) {
        this.p.push(x, y, z);
        this.n.push(nx, ny, nz);
        this.t.push(u, v);
        return this.p.length / 3 - 1;
    }
    tri(a, b, c) {
        this.i.push(a, b, c);
    }
    flatPoly(pts, uvs) {
        if (pts.length < 3) return;
        const ax = pts[1][0] - pts[0][0], ay = pts[1][1] - pts[0][1], az = pts[1][2] - pts[0][2];
        const bx = pts[2][0] - pts[0][0], by = pts[2][1] - pts[0][1], bz = pts[2][2] - pts[0][2];
        let nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx;
        const l = Math.hypot(nx, ny, nz) || 1;
        nx /= l;
        ny /= l;
        nz /= l;
        const base = this.p.length / 3;
        for(let k = 0; k < pts.length; k++){
            const [x, y, z] = pts[k];
            const uv = uvs ? uvs[k] : [
                x + 0.5,
                y
            ];
            this.vertex(x, y, z, nx, ny, nz, uv[0], uv[1]);
        }
        for(let k = 1; k < pts.length - 1; k++)this.tri(base, base + k, base + k + 1);
    }
    build() {
        return {
            position: new Float32Array(this.p),
            normal: new Float32Array(this.n),
            uv: new Float32Array(this.t),
            index: new Uint32Array(this.i)
        };
    }
}
function box() {
    const b = new Builder();
    const faces = [
        [
            [
                1,
                0,
                0
            ],
            [
                0,
                0,
                -1
            ],
            [
                0,
                1,
                0
            ]
        ],
        [
            [
                -1,
                0,
                0
            ],
            [
                0,
                0,
                1
            ],
            [
                0,
                1,
                0
            ]
        ],
        [
            [
                0,
                1,
                0
            ],
            [
                1,
                0,
                0
            ],
            [
                0,
                0,
                -1
            ]
        ],
        [
            [
                0,
                -1,
                0
            ],
            [
                1,
                0,
                0
            ],
            [
                0,
                0,
                1
            ]
        ],
        [
            [
                0,
                0,
                1
            ],
            [
                1,
                0,
                0
            ],
            [
                0,
                1,
                0
            ]
        ],
        [
            [
                0,
                0,
                -1
            ],
            [
                -1,
                0,
                0
            ],
            [
                0,
                1,
                0
            ]
        ]
    ];
    for (const [n, u, v] of faces){
        const k = b.p.length / 3;
        for (const [su, sv] of [
            [
                -1,
                -1
            ],
            [
                1,
                -1
            ],
            [
                1,
                1
            ],
            [
                -1,
                1
            ]
        ]){
            b.vertex(n[0] * 0.5 + u[0] * su * 0.5 + v[0] * sv * 0.5, 0.5 + n[1] * 0.5 + u[1] * su * 0.5 + v[1] * sv * 0.5, n[2] * 0.5 + u[2] * su * 0.5 + v[2] * sv * 0.5, n[0], n[1], n[2], (su + 1) / 2, (sv + 1) / 2);
        }
        b.tri(k, k + 1, k + 2);
        b.tri(k, k + 2, k + 3);
    }
    return b.build();
}
function cylinder(segments, caps = true, inner = 0) {
    const b = new Builder();
    const smooth = segments > 8;
    const side = (r, out)=>{
        for(let s = 0; s < segments; s++){
            const a0 = s / segments * Math.PI * 2, a1 = (s + 1) / segments * Math.PI * 2;
            const am = (a0 + a1) / 2;
            const k = b.p.length / 3;
            for (const [a, y] of [
                [
                    a0,
                    0
                ],
                [
                    a1,
                    0
                ],
                [
                    a1,
                    1
                ],
                [
                    a0,
                    1
                ]
            ]){
                const na = smooth ? a : am;
                b.vertex(Math.sin(a) * r, y, Math.cos(a) * r, Math.sin(na) * out, 0, Math.cos(na) * out, a / (Math.PI * 2), y);
            }
            if (out > 0) {
                b.tri(k, k + 1, k + 2);
                b.tri(k, k + 2, k + 3);
            } else {
                b.tri(k, k + 2, k + 1);
                b.tri(k, k + 3, k + 2);
            }
        }
    };
    side(0.5, 1);
    if (inner > 0) side(inner, -1);
    if (caps) {
        for (const y of [
            0,
            1
        ]){
            const ny = y ? 1 : -1;
            if (inner > 0) {
                for(let s = 0; s < segments; s++){
                    const a0 = s / segments * Math.PI * 2, a1 = (s + 1) / segments * Math.PI * 2;
                    const k = b.p.length / 3;
                    for (const [a, r] of [
                        [
                            a0,
                            inner
                        ],
                        [
                            a1,
                            inner
                        ],
                        [
                            a1,
                            0.5
                        ],
                        [
                            a0,
                            0.5
                        ]
                    ])b.vertex(Math.sin(a) * r, y, Math.cos(a) * r, 0, ny, 0, Math.sin(a) * r + 0.5, Math.cos(a) * r + 0.5);
                    if (y) {
                        b.tri(k, k + 2, k + 1);
                        b.tri(k, k + 3, k + 2);
                    } else {
                        b.tri(k, k + 1, k + 2);
                        b.tri(k, k + 2, k + 3);
                    }
                }
                continue;
            }
            const c = b.vertex(0, y, 0, 0, ny, 0, 0.5, 0.5);
            const ring = [];
            for(let s = 0; s < segments; s++){
                const a = s / segments * Math.PI * 2;
                ring.push(b.vertex(Math.sin(a) * 0.5, y, Math.cos(a) * 0.5, 0, ny, 0, Math.sin(a) * 0.5 + 0.5, Math.cos(a) * 0.5 + 0.5));
            }
            for(let s = 0; s < segments; s++){
                const r0 = ring[s], r1 = ring[(s + 1) % segments];
                if (y) b.tri(c, r0, r1);
                else b.tri(c, r1, r0);
            }
        }
    }
    return b.build();
}
function taper(segments = 16, r0 = 0.5, r1 = 0.34) {
    const b = new Builder();
    const dr = r0 - r1;
    const nl = Math.hypot(1, dr);
    const nh = 1 / nl, nv = dr / nl;
    for(let s = 0; s < segments; s++){
        const a0 = s / segments * Math.PI * 2, a1 = (s + 1) / segments * Math.PI * 2;
        const k = b.p.length / 3;
        for (const [a, y, r] of [
            [
                a0,
                0,
                r0
            ],
            [
                a1,
                0,
                r0
            ],
            [
                a1,
                1,
                r1
            ],
            [
                a0,
                1,
                r1
            ]
        ])b.vertex(Math.sin(a) * r, y, Math.cos(a) * r, Math.sin(a) * nh, nv, Math.cos(a) * nh, a / (Math.PI * 2), y);
        b.tri(k, k + 1, k + 2);
        b.tri(k, k + 2, k + 3);
    }
    for (const [y, r, ny] of [
        [
            0,
            r0,
            -1
        ],
        [
            1,
            r1,
            1
        ]
    ]){
        const c = b.vertex(0, y, 0, 0, ny, 0, 0.5, 0.5);
        const ring = [];
        for(let s = 0; s < segments; s++){
            const a = s / segments * Math.PI * 2;
            ring.push(b.vertex(Math.sin(a) * r, y, Math.cos(a) * r, 0, ny, 0, Math.sin(a) * r + 0.5, Math.cos(a) * r + 0.5));
        }
        for(let s = 0; s < segments; s++){
            const i0 = ring[s], i1 = ring[(s + 1) % segments];
            if (y) b.tri(c, i0, i1);
            else b.tri(c, i1, i0);
        }
    }
    return b.build();
}
function sphere(w = 36, h = 20) {
    const b = new Builder();
    for(let j = 0; j <= h; j++){
        const v = j / h, phi = v * Math.PI;
        for(let i = 0; i <= w; i++){
            const u = i / w, th = u * Math.PI * 2;
            const x = Math.sin(phi) * Math.sin(th), y = Math.cos(phi), z = Math.sin(phi) * Math.cos(th);
            b.vertex(x * 0.5, 0.5 + y * 0.5, z * 0.5, x, y, z, u, v);
        }
    }
    for(let j = 0; j < h; j++)for(let i = 0; i < w; i++){
        const a = j * (w + 1) + i, c = a + w + 1;
        if (j > 0) b.tri(a, c, a + 1);
        if (j < h - 1) b.tri(a + 1, c, c + 1);
    }
    return b.build();
}
function dome(w = 16, h = 8) {
    const b = new Builder();
    for(let j = 0; j <= h; j++){
        const v = j / h, phi = (1 - v) * (Math.PI / 2);
        const cy = Math.sin(phi), cr = Math.cos(phi);
        for(let i = 0; i <= w; i++){
            const u = i / w, th = u * Math.PI * 2;
            const x = cr * Math.sin(th) * 0.5, y = cy, z = cr * Math.cos(th) * 0.5;
            const gx = 4 * x, gy = y, gz = 4 * z;
            const gl = Math.hypot(gx, gy, gz) || 1;
            b.vertex(x, y, z, gx / gl, gy / gl, gz / gl, x + 0.5, z + 0.5);
        }
    }
    for(let j = 0; j < h; j++)for(let i = 0; i < w; i++){
        const a = j * (w + 1) + i, c = a + w + 1;
        if (j > 0) b.tri(a, c, a + 1);
        b.tri(a + 1, c, c + 1);
    }
    const center = b.vertex(0, 0, 0, 0, -1, 0, 0.5, 0.5);
    const ring = [];
    for(let i = 0; i < w; i++){
        const th = i / w * Math.PI * 2;
        ring.push(b.vertex(Math.sin(th) * 0.5, 0, Math.cos(th) * 0.5, 0, -1, 0, Math.sin(th) * 0.5 + 0.5, Math.cos(th) * 0.5 + 0.5));
    }
    for(let i = 0; i < w; i++)b.tri(center, ring[(i + 1) % w], ring[i]);
    return b.build();
}
function arch(segments = 16) {
    const b = new Builder();
    const pt = (s)=>{
        const a = s / segments * Math.PI;
        return [
            Math.cos(a) * 0.5,
            Math.sin(a),
            Math.cos(a),
            Math.sin(a) * 0.5
        ];
    };
    for(let s = 0; s < segments; s++){
        const k = b.p.length / 3;
        for (const [ss, z] of [
            [
                s,
                0.5
            ],
            [
                s + 1,
                0.5
            ],
            [
                s + 1,
                -0.5
            ],
            [
                s,
                -0.5
            ]
        ]){
            const [x, y, nx, ny] = pt(ss);
            const l = Math.hypot(nx, ny);
            b.vertex(x, y, z, nx / l, ny / l, 0, ss / segments, z + 0.5);
        }
        b.tri(k, k + 2, k + 1);
        b.tri(k, k + 3, k + 2);
    }
    for (const z of [
        0.5,
        -0.5
    ]){
        const c = b.vertex(0, 0, z, 0, 0, Math.sign(z), 0.5, 0);
        const ring = [];
        for(let s = 0; s <= segments; s++){
            const [x, y] = pt(s);
            ring.push(b.vertex(x, y, z, 0, 0, Math.sign(z), x + 0.5, y));
        }
        for(let s = 0; s < segments; s++){
            if (z > 0) b.tri(c, ring[s], ring[s + 1]);
            else b.tri(c, ring[s + 1], ring[s]);
        }
    }
    const k = b.p.length / 3;
    for (const [x, z] of [
        [
            -0.5,
            0.5
        ],
        [
            0.5,
            0.5
        ],
        [
            0.5,
            -0.5
        ],
        [
            -0.5,
            -0.5
        ]
    ])b.vertex(x, 0, z, 0, -1, 0, x + 0.5, z + 0.5);
    b.tri(k, k + 2, k + 1);
    b.tri(k, k + 3, k + 2);
    return b.build();
}
function visor(segments = 14) {
    const b = new Builder();
    const aStart = -35 * Math.PI / 180;
    const aEnd = 215 * Math.PI / 180;
    const sinMin = Math.sin(aStart);
    const rOut = 0.5;
    const rIn = 0.435;
    const ringPt = (s, r, sign)=>{
        const a = aStart + s / segments * (aEnd - aStart);
        const ca = Math.cos(a), sa = Math.sin(a);
        return [
            ca * r,
            0.5 + sa * r,
            ca * sign,
            sa * sign
        ];
    };
    const zFront = (s)=>{
        const a = aStart + s / segments * (aEnd - aStart);
        const hFrac = Math.max(0, Math.min(1, (Math.sin(a) - sinMin) / (1 - sinMin)));
        return -0.1 + 0.6 * Math.pow(hFrac, 0.72);
    };
    const zBack = -0.5;
    for(let s = 0; s < segments; s++){
        const [ox0, oy0, onx0, ony0] = ringPt(s, rOut, 1);
        const [ox1, oy1, onx1, ony1] = ringPt(s + 1, rOut, 1);
        const [ix0, iy0, inx0, iny0] = ringPt(s, rIn, -1);
        const [ix1, iy1, inx1, iny1] = ringPt(s + 1, rIn, -1);
        const zf0 = zFront(s), zf1 = zFront(s + 1);
        let k = b.p.length / 3;
        b.vertex(ox0, oy0, zBack, onx0, ony0, 0, s / segments, 0);
        b.vertex(ox1, oy1, zBack, onx1, ony1, 0, (s + 1) / segments, 0);
        b.vertex(ox1, oy1, zf1, onx1, ony1, 0, (s + 1) / segments, 1);
        b.vertex(ox0, oy0, zf0, onx0, ony0, 0, s / segments, 1);
        b.tri(k, k + 1, k + 2);
        b.tri(k, k + 2, k + 3);
        k = b.p.length / 3;
        b.vertex(ix0, iy0, zBack, inx0, iny0, 0, s / segments, 0);
        b.vertex(ix1, iy1, zBack, inx1, iny1, 0, (s + 1) / segments, 0);
        b.vertex(ix1, iy1, zf1, inx1, iny1, 0, (s + 1) / segments, 1);
        b.vertex(ix0, iy0, zf0, inx0, iny0, 0, s / segments, 1);
        b.tri(k, k + 2, k + 1);
        b.tri(k, k + 3, k + 2);
        b.flatPoly([
            [
                ox0,
                oy0,
                zf0
            ],
            [
                ox1,
                oy1,
                zf1
            ],
            [
                ix1,
                iy1,
                zf1
            ],
            [
                ix0,
                iy0,
                zf0
            ]
        ]);
        b.flatPoly([
            [
                ox1,
                oy1,
                zBack
            ],
            [
                ox0,
                oy0,
                zBack
            ],
            [
                ix0,
                iy0,
                zBack
            ],
            [
                ix1,
                iy1,
                zBack
            ]
        ]);
    }
    const [ox0, oy0] = ringPt(0, rOut, 1);
    const [ix0, iy0] = ringPt(0, rIn, -1);
    const zf0 = zFront(0);
    b.flatPoly([
        [
            ox0,
            oy0,
            zBack
        ],
        [
            ox0,
            oy0,
            zf0
        ],
        [
            ix0,
            iy0,
            zf0
        ],
        [
            ix0,
            iy0,
            zBack
        ]
    ]);
    const [oxN, oyN] = ringPt(segments, rOut, 1);
    const [ixN, iyN] = ringPt(segments, rIn, -1);
    const zfN = zFront(segments);
    b.flatPoly([
        [
            oxN,
            oyN,
            zBack
        ],
        [
            ixN,
            iyN,
            zBack
        ],
        [
            ixN,
            iyN,
            zfN
        ],
        [
            oxN,
            oyN,
            zfN
        ]
    ]);
    return b.build();
}
function bevelBox(c = 0.08) {
    const b = new Builder();
    const h = 0.5 - c;
    const y0 = c, y1 = 1 - c;
    b.flatPoly([
        [
            -h,
            y0,
            0.5
        ],
        [
            h,
            y0,
            0.5
        ],
        [
            h,
            y1,
            0.5
        ],
        [
            -h,
            y1,
            0.5
        ]
    ]);
    b.flatPoly([
        [
            h,
            y0,
            -0.5
        ],
        [
            -h,
            y0,
            -0.5
        ],
        [
            -h,
            y1,
            -0.5
        ],
        [
            h,
            y1,
            -0.5
        ]
    ]);
    b.flatPoly([
        [
            0.5,
            y0,
            h
        ],
        [
            0.5,
            y0,
            -h
        ],
        [
            0.5,
            y1,
            -h
        ],
        [
            0.5,
            y1,
            h
        ]
    ]);
    b.flatPoly([
        [
            -0.5,
            y0,
            -h
        ],
        [
            -0.5,
            y0,
            h
        ],
        [
            -0.5,
            y1,
            h
        ],
        [
            -0.5,
            y1,
            -h
        ]
    ]);
    b.flatPoly([
        [
            -h,
            1,
            h
        ],
        [
            h,
            1,
            h
        ],
        [
            h,
            1,
            -h
        ],
        [
            -h,
            1,
            -h
        ]
    ]);
    b.flatPoly([
        [
            -h,
            0,
            -h
        ],
        [
            h,
            0,
            -h
        ],
        [
            h,
            0,
            h
        ],
        [
            -h,
            0,
            h
        ]
    ]);
    b.flatPoly([
        [
            h,
            y0,
            0.5
        ],
        [
            0.5,
            y0,
            h
        ],
        [
            0.5,
            y1,
            h
        ],
        [
            h,
            y1,
            0.5
        ]
    ]);
    b.flatPoly([
        [
            0.5,
            y0,
            -h
        ],
        [
            h,
            y0,
            -0.5
        ],
        [
            h,
            y1,
            -0.5
        ],
        [
            0.5,
            y1,
            -h
        ]
    ]);
    b.flatPoly([
        [
            -h,
            y0,
            -0.5
        ],
        [
            -0.5,
            y0,
            -h
        ],
        [
            -0.5,
            y1,
            -h
        ],
        [
            -h,
            y1,
            -0.5
        ]
    ]);
    b.flatPoly([
        [
            -0.5,
            y0,
            h
        ],
        [
            -h,
            y0,
            0.5
        ],
        [
            -h,
            y1,
            0.5
        ],
        [
            -0.5,
            y1,
            h
        ]
    ]);
    b.flatPoly([
        [
            -h,
            y1,
            0.5
        ],
        [
            h,
            y1,
            0.5
        ],
        [
            h,
            1,
            h
        ],
        [
            -h,
            1,
            h
        ]
    ]);
    b.flatPoly([
        [
            0.5,
            y1,
            h
        ],
        [
            0.5,
            y1,
            -h
        ],
        [
            h,
            1,
            -h
        ],
        [
            h,
            1,
            h
        ]
    ]);
    b.flatPoly([
        [
            h,
            y1,
            -0.5
        ],
        [
            -h,
            y1,
            -0.5
        ],
        [
            -h,
            1,
            -h
        ],
        [
            h,
            1,
            -h
        ]
    ]);
    b.flatPoly([
        [
            -0.5,
            y1,
            -h
        ],
        [
            -0.5,
            y1,
            h
        ],
        [
            -h,
            1,
            h
        ],
        [
            -h,
            1,
            -h
        ]
    ]);
    b.flatPoly([
        [
            -h,
            0,
            h
        ],
        [
            h,
            0,
            h
        ],
        [
            h,
            y0,
            0.5
        ],
        [
            -h,
            y0,
            0.5
        ]
    ]);
    b.flatPoly([
        [
            h,
            0,
            h
        ],
        [
            h,
            0,
            -h
        ],
        [
            0.5,
            y0,
            -h
        ],
        [
            0.5,
            y0,
            h
        ]
    ]);
    b.flatPoly([
        [
            h,
            0,
            -h
        ],
        [
            -h,
            0,
            -h
        ],
        [
            -h,
            y0,
            -0.5
        ],
        [
            h,
            y0,
            -0.5
        ]
    ]);
    b.flatPoly([
        [
            -h,
            0,
            -h
        ],
        [
            -h,
            0,
            h
        ],
        [
            -0.5,
            y0,
            h
        ],
        [
            -0.5,
            y0,
            -h
        ]
    ]);
    for (const sx of [
        -1,
        1
    ]){
        for (const sz of [
            -1,
            1
        ]){
            const top = [
                [
                    sx * h,
                    1,
                    sz * h
                ],
                [
                    sx * h,
                    y1,
                    sz * 0.5
                ],
                [
                    sx * 0.5,
                    y1,
                    sz * h
                ]
            ];
            b.flatPoly(sx * sz > 0 ? top : [
                top[0],
                top[2],
                top[1]
            ]);
            const bot = [
                [
                    sx * h,
                    0,
                    sz * h
                ],
                [
                    sx * 0.5,
                    y0,
                    sz * h
                ],
                [
                    sx * h,
                    y0,
                    sz * 0.5
                ]
            ];
            b.flatPoly(sx * sz > 0 ? bot : [
                bot[0],
                bot[2],
                bot[1]
            ]);
        }
    }
    return b.build();
}
function uChannel() {
    const b = new Builder();
    const profile = [
        [
            -0.5,
            0.5
        ],
        [
            -0.22,
            0.5
        ],
        [
            -0.22,
            -0.28
        ],
        [
            0.22,
            -0.28
        ],
        [
            0.22,
            0.5
        ],
        [
            0.5,
            0.5
        ],
        [
            0.5,
            0.28
        ],
        [
            0.36,
            0.28
        ],
        [
            0.36,
            -0.5
        ],
        [
            -0.36,
            -0.5
        ],
        [
            -0.36,
            0.28
        ],
        [
            -0.5,
            0.28
        ]
    ];
    const n = profile.length;
    for(let i = 0; i < n; i++){
        const [x0, z0] = profile[i], [x1, z1] = profile[(i + 1) % n];
        b.flatPoly([
            [
                x0,
                0,
                z0
            ],
            [
                x1,
                0,
                z1
            ],
            [
                x1,
                1,
                z1
            ],
            [
                x0,
                1,
                z0
            ]
        ]);
    }
    const rects = [
        [
            -0.5,
            0.28,
            -0.22,
            0.5
        ],
        [
            0.22,
            0.28,
            0.5,
            0.5
        ],
        [
            -0.36,
            -0.28,
            -0.22,
            0.28
        ],
        [
            0.22,
            -0.28,
            0.36,
            0.28
        ],
        [
            -0.36,
            -0.5,
            0.36,
            -0.28
        ]
    ];
    for (const [x0, z0, x1, z1] of rects){
        b.flatPoly([
            [
                x0,
                1,
                z1
            ],
            [
                x1,
                1,
                z1
            ],
            [
                x1,
                1,
                z0
            ],
            [
                x0,
                1,
                z0
            ]
        ]);
        b.flatPoly([
            [
                x0,
                0,
                z0
            ],
            [
                x1,
                0,
                z0
            ],
            [
                x1,
                0,
                z1
            ],
            [
                x0,
                0,
                z1
            ]
        ]);
    }
    return b.build();
}
function picket() {
    const b = new Builder();
    const shoulder = 0.88, tipW = 0.22;
    const poly = [
        [
            -0.5,
            0
        ],
        [
            0.5,
            0
        ],
        [
            0.5,
            shoulder
        ],
        [
            tipW,
            1
        ],
        [
            -tipW,
            1
        ],
        [
            -0.5,
            shoulder
        ]
    ];
    b.flatPoly(poly.map(([x, y])=>[
            x,
            y,
            0.5
        ]));
    b.flatPoly([
        ...poly
    ].reverse().map(([x, y])=>[
            x,
            y,
            -0.5
        ]));
    for(let i = 0; i < poly.length; i++){
        const [x0, y0] = poly[i], [x1, y1] = poly[(i + 1) % poly.length];
        b.flatPoly([
            [
                x0,
                y0,
                -0.5
            ],
            [
                x1,
                y1,
                -0.5
            ],
            [
                x1,
                y1,
                0.5
            ],
            [
                x0,
                y0,
                0.5
            ]
        ]);
    }
    return b.build();
}
function foliage(w = 18, h = 12) {
    const verts = [];
    const uvs = [];
    const radii = [];
    let maxR = 0;
    const dirs = [];
    for(let j = 0; j <= h; j++){
        const v = j / h, phi = v * Math.PI;
        for(let i = 0; i <= w; i++){
            const u = i / w, th = u * Math.PI * 2;
            const dx = Math.sin(phi) * Math.sin(th), dy = Math.cos(phi), dz = Math.sin(phi) * Math.cos(th);
            dirs.push([
                dx,
                dy,
                dz
            ]);
            uvs.push([
                u,
                v
            ]);
            const lobe = 1 + 0.13 * Math.sin(dx * 5.2 + dy * 3.7) * Math.cos(dz * 4.8) + 0.09 * Math.cos(dx * 8.5 - dz * 7.1 + dy * 4.3) + 0.06 * Math.sin(dy * 9.3 + dx * 6.4 - dz * 5.9);
            radii.push(lobe);
            if (lobe > maxR) maxR = lobe;
        }
    }
    const scale = 0.495 / maxR;
    for(let k = 0; k < dirs.length; k++){
        const [dx, dy, dz] = dirs[k];
        const r = radii[k] * scale;
        verts.push([
            dx * r,
            0.5 + dy * r,
            dz * r
        ]);
    }
    const idx = [];
    for(let j = 0; j < h; j++)for(let i = 0; i < w; i++){
        const a = j * (w + 1) + i, c = a + w + 1;
        if (j > 0) idx.push(a, c, a + 1);
        if (j < h - 1) idx.push(a + 1, c, c + 1);
    }
    const nx = new Float64Array(verts.length);
    const ny = new Float64Array(verts.length);
    const nz = new Float64Array(verts.length);
    for(let t = 0; t < idx.length; t += 3){
        const a = idx[t], b0 = idx[t + 1], c = idx[t + 2];
        const pa = verts[a], pb = verts[b0], pc = verts[c];
        const e1x = pb[0] - pa[0], e1y = pb[1] - pa[1], e1z = pb[2] - pa[2];
        const e2x = pc[0] - pa[0], e2y = pc[1] - pa[1], e2z = pc[2] - pa[2];
        const fnx = e1y * e2z - e1z * e2y, fny = e1z * e2x - e1x * e2z, fnz = e1x * e2y - e1y * e2x;
        for (const k of [
            a,
            b0,
            c
        ]){
            nx[k] += fnx;
            ny[k] += fny;
            nz[k] += fnz;
        }
    }
    for(let j = 0; j <= h; j++){
        const k0 = j * (w + 1), kw = k0 + w;
        const sx = nx[k0] + nx[kw], sy = ny[k0] + ny[kw], sz = nz[k0] + nz[kw];
        nx[k0] = nx[kw] = sx;
        ny[k0] = ny[kw] = sy;
        nz[k0] = nz[kw] = sz;
    }
    for (const j of [
        0,
        h
    ]){
        let sx = 0, sy = 0, sz = 0;
        for(let i = 0; i <= w; i++){
            const k = j * (w + 1) + i;
            sx += nx[k];
            sy += ny[k];
            sz += nz[k];
        }
        for(let i = 0; i <= w; i++){
            const k = j * (w + 1) + i;
            nx[k] = sx;
            ny[k] = sy;
            nz[k] = sz;
        }
    }
    const b = new Builder();
    for(let k = 0; k < verts.length; k++){
        const l = Math.hypot(nx[k], ny[k], nz[k]) || 1;
        b.vertex(verts[k][0], verts[k][1], verts[k][2], nx[k] / l, ny[k] / l, nz[k] / l, uvs[k][0], uvs[k][1]);
    }
    for(let t = 0; t < idx.length; t += 3)b.tri(idx[t], idx[t + 1], idx[t + 2]);
    return b.build();
}
function sampleRoundedRect(hw, zBack, zFront, rIn, sculpt) {
    const halfD = (zFront - zBack) * 0.5;
    const r = Math.min(rIn, hw * 0.88, halfD * 0.88);
    const ix = Math.max(0, hw - r);
    const zf = zFront - r;
    const zb = zBack + r;
    const pts = [];
    const segHalf = 6;
    const segSide = 10;
    const segBack = 8;
    const segCorner = 6;
    const pushPt = (x, z)=>{
        if (sculpt) {
            const [dx, dz] = sculpt(x, z, hw, zBack, zFront, r);
            x = Math.max(-0.5, Math.min(0.5, x + dx));
            z = Math.max(-0.5, Math.min(0.5, z + dz));
        }
        pts.push([
            x,
            z
        ]);
    };
    for(let i = 0; i < segHalf; i++)pushPt(i / segHalf * ix, zFront);
    for(let i = 0; i < segCorner; i++){
        const a = i / segCorner * (Math.PI * 0.5);
        pushPt(ix + Math.sin(a) * r, zf + Math.cos(a) * r);
    }
    for(let i = 0; i < segSide; i++){
        const t = i / segSide;
        pushPt(hw, zf + (zb - zf) * t);
    }
    for(let i = 0; i < segCorner; i++){
        const a = Math.PI * 0.5 + i / segCorner * (Math.PI * 0.5);
        pushPt(ix + Math.sin(a) * r, zb + Math.cos(a) * r);
    }
    for(let i = 0; i < segBack; i++){
        const t = i / segBack;
        pushPt(ix * (1 - 2 * t), zBack);
    }
    for(let i = 0; i < segCorner; i++){
        const a = Math.PI + i / segCorner * (Math.PI * 0.5);
        pushPt(-ix + Math.sin(a) * r, zb + Math.cos(a) * r);
    }
    for(let i = 0; i < segSide; i++){
        const t = i / segSide;
        pushPt(-hw, zb + (zf - zb) * t);
    }
    for(let i = 0; i < segCorner; i++){
        const a = Math.PI * 1.5 + i / segCorner * (Math.PI * 0.5);
        pushPt(-ix + Math.sin(a) * r, zf + Math.cos(a) * r);
    }
    for(let i = 0; i < segHalf; i++){
        const t = i / segHalf;
        pushPt(-ix * (1 - t), zFront);
    }
    return pts;
}
function loftRoundedShell(rings, splitAt = []) {
    const splitSet = new Set(splitAt);
    const samples = rings.map((rg)=>{
        const xz = sampleRoundedRect(rg.hw, rg.zBack, rg.zFront, rg.r, rg.sculpt);
        return xz.map(([x, z])=>{
            const y = Math.max(0, Math.min(1, rg.y + (rg.yMod ? rg.yMod(x, z) : 0)));
            return [
                x,
                y,
                z
            ];
        });
    });
    const nPer = samples[0].length;
    const b = new Builder();
    const bands = [];
    let start = 0;
    for(let ri = 1; ri < rings.length - 1; ri++){
        if (splitSet.has(ri)) {
            bands.push([
                start,
                ri
            ]);
            start = ri;
        }
    }
    bands.push([
        start,
        rings.length - 1
    ]);
    for (const [r0, r1] of bands){
        const nRows = r1 - r0 + 1;
        const vCount = nRows * (nPer + 1);
        const pos = new Array(vCount);
        const uvs = new Array(vCount);
        const nx = new Float64Array(vCount);
        const ny = new Float64Array(vCount);
        const nz = new Float64Array(vCount);
        for(let row = 0; row < nRows; row++){
            const ringPts = samples[r0 + row];
            const v = rings[r0 + row].y;
            for(let i = 0; i <= nPer; i++){
                const pt = ringPts[i % nPer];
                const idx = row * (nPer + 1) + i;
                pos[idx] = pt;
                uvs[idx] = [
                    i / nPer,
                    v
                ];
            }
        }
        const tris = [];
        for(let row = 0; row < nRows - 1; row++){
            for(let i = 0; i < nPer; i++){
                const a = row * (nPer + 1) + i;
                const b0 = a + 1;
                const c = (row + 1) * (nPer + 1) + i;
                const d = c + 1;
                tris.push([
                    a,
                    b0,
                    d
                ], [
                    a,
                    d,
                    c
                ]);
            }
        }
        for (const [ia, ib, ic] of tris){
            const pa = pos[ia], pb = pos[ib], pc = pos[ic];
            const e1x = pb[0] - pa[0], e1y = pb[1] - pa[1], e1z = pb[2] - pa[2];
            const e2x = pc[0] - pa[0], e2y = pc[1] - pa[1], e2z = pc[2] - pa[2];
            const fnx = e1y * e2z - e1z * e2y;
            const fny = e1z * e2x - e1x * e2z;
            const fnz = e1x * e2y - e1y * e2x;
            for (const k of [
                ia,
                ib,
                ic
            ]){
                nx[k] += fnx;
                ny[k] += fny;
                nz[k] += fnz;
            }
        }
        for(let row = 0; row < nRows; row++){
            const k0 = row * (nPer + 1);
            const kw = k0 + nPer;
            const sx = nx[k0] + nx[kw], sy = ny[k0] + ny[kw], sz = nz[k0] + nz[kw];
            nx[k0] = nx[kw] = sx;
            ny[k0] = ny[kw] = sy;
            nz[k0] = nz[kw] = sz;
        }
        const base = b.p.length / 3;
        for(let k = 0; k < vCount; k++){
            const l = Math.hypot(nx[k], ny[k], nz[k]) || 1;
            b.vertex(pos[k][0], pos[k][1], pos[k][2], nx[k] / l, ny[k] / l, nz[k] / l, uvs[k][0], uvs[k][1]);
        }
        for (const [ia, ib, ic] of tris)b.tri(base + ia, base + ib, base + ic);
    }
    const cap = (ringPts, top)=>{
        const nyVal = top ? 1 : -1;
        let cx = 0, cy = 0, cz = 0;
        for (const [x, y, z] of ringPts){
            cx += x;
            cy += y;
            cz += z;
        }
        cx /= nPer;
        cy /= nPer;
        cz /= nPer;
        const cIdx = b.vertex(cx, cy, cz, 0, nyVal, 0, cx + 0.5, cz + 0.5);
        const rimIdx = [];
        for (const [x, y, z] of ringPts)rimIdx.push(b.vertex(x, y, z, 0, nyVal, 0, x + 0.5, z + 0.5));
        for(let i = 0; i < nPer; i++){
            const i0 = rimIdx[i], i1 = rimIdx[(i + 1) % nPer];
            if (top) b.tri(cIdx, i0, i1);
            else b.tri(cIdx, i1, i0);
        }
    };
    cap(samples[0], false);
    cap(samples[samples.length - 1], true);
    return b.build();
}
const sstep = (e0, e1, x)=>{
    const t = Math.max(0, Math.min(1, (x - e0) / (e1 - e0)));
    return t * t * (3 - 2 * t);
};
function binBody() {
    const gauss = (d, w)=>{
        const u = d / w;
        return Math.exp(-u * u);
    };
    const sculptBody = (y)=>{
        const ribEnv = sstep(0.14, 0.25, y) * (1 - sstep(0.79, 0.89, y));
        const pocketY = sstep(0.45, 0.5, y) * (1 - sstep(0.62, 0.67, y));
        const waistBead = gauss(y - 0.56, 0.032) * 0.0075;
        return (x, z, hw, zBack, zFront, r)=>{
            let dx = 0, dz = 0;
            const zMid = (zFront + zBack) * 0.5;
            const zSpan = Math.max(0.1, (zFront - zBack) * 0.5 - r);
            const xSpan = Math.max(0.1, hw - r);
            if (waistBead > 1e-4) {
                const len = Math.hypot(x, z) || 1;
                dx += x / len * waistBead;
                dz += z / len * waistBead;
            }
            if (Math.abs(x) >= hw - 1e-4 && ribEnv > 1e-4) {
                const zn = (z - zMid) / zSpan;
                const f1 = gauss(zn - 0.42, 0.21);
                const f2 = gauss(zn + 0.42, 0.21);
                const relief = (f1 + f2) * 0.0125 * ribEnv;
                dx += Math.sign(x) * relief;
            }
            if (z >= zFront - 1e-4) {
                const xn = x / xSpan;
                if (pocketY > 1e-4) {
                    const pocketX = 1 - sstep(0.4, 0.66, Math.abs(xn));
                    dz -= 0.026 * pocketY * pocketX;
                }
                if (ribEnv > 1e-4) {
                    const fl = gauss(Math.abs(xn) - 0.7, 0.19);
                    dz += 0.0115 * fl * ribEnv;
                }
            }
            if (z <= zBack + 1e-4 && ribEnv > 1e-4) {
                const xn = x / xSpan;
                const rb = gauss(Math.abs(xn) - 0.48, 0.21);
                dz -= 0.011 * rb * ribEnv;
            }
            return [
                dx,
                dz
            ];
        };
    };
    const bodyRing = (y)=>{
        const t = Math.max(0, Math.min(1, (y - 0.06) / (0.925 - 0.06)));
        const hw = 0.368 + t * (0.456 - 0.368);
        const zFront = 0.355 + t * (0.456 - 0.355);
        const wheelRecess = (1 - sstep(0.14, 0.3, y)) * 0.048;
        const zBack = -(0.328 + t * (0.452 - 0.328)) + wheelRecess;
        const r = 0.144 - t * 0.008;
        return {
            y,
            hw,
            zBack,
            zFront,
            r,
            sculpt: sculptBody(y)
        };
    };
    const rings = [
        {
            y: 0.0,
            hw: 0.32,
            zBack: -0.245,
            zFront: 0.312,
            r: 0.122
        },
        {
            y: 0.025,
            hw: 0.356,
            zBack: -0.272,
            zFront: 0.344,
            r: 0.138
        },
        bodyRing(0.06),
        bodyRing(0.14),
        bodyRing(0.22),
        bodyRing(0.3),
        bodyRing(0.4),
        bodyRing(0.48),
        bodyRing(0.56),
        bodyRing(0.64),
        bodyRing(0.74),
        bodyRing(0.84),
        bodyRing(0.925),
        {
            y: 0.946,
            hw: 0.494,
            zBack: -0.49,
            zFront: 0.496,
            r: 0.142
        },
        {
            y: 0.954,
            hw: 0.5,
            zBack: -0.496,
            zFront: 0.5,
            r: 0.142
        },
        {
            y: 0.992,
            hw: 0.498,
            zBack: -0.494,
            zFront: 0.498,
            r: 0.142
        },
        {
            y: 1.0,
            hw: 0.478,
            zBack: -0.474,
            zFront: 0.478,
            r: 0.138
        }
    ];
    return loftRoundedShell(rings, [
        12,
        15
    ]);
}
function binLid() {
    const gauss = (d, w)=>{
        const u = d / w;
        return Math.exp(-u * u);
    };
    const crownMod = (strength)=>(x, z)=>{
            const slope = -z * 0.055 * strength;
            const flute = (gauss(x - 0.19, 0.065) + gauss(x + 0.19, 0.065)) * (1 - sstep(0.3, 0.42, Math.abs(z))) * 0.045 * strength;
            return slope + flute;
        };
    const rings = [
        {
            y: 0.0,
            hw: 0.486,
            zBack: -0.486,
            zFront: 0.486,
            r: 0.142
        },
        {
            y: 0.05,
            hw: 0.5,
            zBack: -0.498,
            zFront: 0.5,
            r: 0.142
        },
        {
            y: 0.34,
            hw: 0.496,
            zBack: -0.494,
            zFront: 0.496,
            r: 0.142
        },
        {
            y: 0.48,
            hw: 0.474,
            zBack: -0.472,
            zFront: 0.474,
            r: 0.136,
            yMod: crownMod(0.25)
        },
        {
            y: 0.62,
            hw: 0.436,
            zBack: -0.436,
            zFront: 0.436,
            r: 0.126,
            yMod: crownMod(0.6)
        },
        {
            y: 0.78,
            hw: 0.362,
            zBack: -0.372,
            zFront: 0.354,
            r: 0.106,
            yMod: crownMod(0.9)
        },
        {
            y: 0.91,
            hw: 0.255,
            zBack: -0.272,
            zFront: 0.242,
            r: 0.08,
            yMod: crownMod(0.7)
        },
        {
            y: 0.97,
            hw: 0.135,
            zBack: -0.15,
            zFront: 0.125,
            r: 0.045,
            yMod: crownMod(0.25)
        }
    ];
    return loftRoundedShell(rings, [
        1
    ]);
}
const cache = new Map();
export function shapeData(id) {
    let m = cache.get(id);
    if (!m) {
        switch(id){
            case 'box':
                m = box();
                break;
            case 'cylinder':
                m = cylinder(16);
                break;
            case 'cylinder3':
                m = cylinder(3);
                break;
            case 'cylinder5':
                m = cylinder(5);
                break;
            case 'cylinder6':
                m = cylinder(6);
                break;
            case 'cylinder8':
                m = cylinder(8);
                break;
            case 'sphere':
                m = sphere();
                break;
            case 'arch':
                m = arch();
                break;
            case 'ring':
                m = cylinder(16, true, 0.4);
                break;
            case 'ring8':
                m = cylinder(8, true, 0.455);
                break;
            case 'wire':
                m = cylinder(4, false);
                break;
            case 'taper':
                m = taper();
                break;
            case 'dome':
                m = dome();
                break;
            case 'visor':
                m = visor();
                break;
            case 'bevel-box':
                m = bevelBox();
                break;
            case 'u-channel':
                m = uChannel();
                break;
            case 'picket':
                m = picket();
                break;
            case 'foliage':
                m = foliage();
                break;
            case 'bin-body':
                m = binBody();
                break;
            case 'bin-lid':
                m = binLid();
                break;
        }
        cache.set(id, m);
    }
    return m;
}
