import {gradeRoad} from './roadGrade.js';
import * as regionKit from "./regions.js";
import * as groundSurface95 from "./ground-surfaces95.js";
import * as worldgen95 from "./worldgen95.js";
import * as architecture from "./architecture.js?v=95";
import * as touring from './touring.js';
import {locate} from "./crossings.js?v=95";
import {
  CanvasTexture as is,
  DataTexture as Qo,
  RGBAFormat as Mn,
  LinearMipmapLinearFilter as gn,
  LinearFilter as mn,
  Texture as Bi,
  RepeatWrapping as cn,
  SRGBColorSpace as Ar,
  WebGLRenderer as qd,
  Scene as Aa,
  Color as Da,
  Fog as ka,
  HemisphereLight as Ws,
  DirectionalLight as ac,
  MeshStandardMaterial as xs,
  BufferGeometry as To,
  BufferAttribute as lo,
  Mesh as Yo,
  SphereGeometry as us,
  MeshBasicMaterial as Lo,
  PerspectiveCamera as nc,
  OrbitControls as af,
  Raycaster as Cc,
  Vector3 as X,
  ShaderMaterial as ys,
} from "./vendor/engine.js";
import * as geo from "./geography.js?v=95";
import * as studio from "./studio.js?v=95";
var e = Object.create,
  t = Object.defineProperty,
  n = Object.getOwnPropertyDescriptor,
  r = Object.getOwnPropertyNames,
  i = Object.getPrototypeOf,
  a = Object.prototype.hasOwnProperty,
  o = (e, t) => () => (
    t || (e((t = { exports: {} }).exports, t, t.exports), (e = null)),
    t.exports
  ),
  s = (e, i, o, s) => {
    if ((i && typeof i == `object`) || typeof i == `function`)
      for (var c = r(i), l = 0, u = c.length, d; l < u; l++)
        ((d = c[l]),
          !a.call(e, d) &&
            d !== o &&
            t(e, d, {
              get: ((e) => i[e]).bind(null, d),
              enumerable: !(s = n(i, d)) || s.enumerable,
            }));
    return e;
  },
  c = (n, r, o) => (
    (o = n == null ? {} : e(i(n))),
    s(
      r || !n || !n.__esModule || !a.call(n, `default`)
        ? t(o, `default`, { value: n, enumerable: !0 })
        : o,
      n,
    )
  );
(function () {
  let e = document.createElement(`link`).relList;
  if (e && e.supports && e.supports(`modulepreload`)) return;
  for (let e of document.querySelectorAll(`link[rel="modulepreload"]`)) n(e);
  new MutationObserver((e) => {
    for (let t of e)
      if (t.type === `childList`)
        for (let e of t.addedNodes)
          e.tagName === `LINK` && e.rel === `modulepreload` && n(e);
  }).observe(document, { childList: !0, subtree: !0 });
  function t(e) {
    let t = {};
    return (
      e.integrity && (t.integrity = e.integrity),
      e.referrerPolicy && (t.referrerPolicy = e.referrerPolicy),
      (t.credentials =
        e.crossOrigin === `use-credentials`
          ? `include`
          : e.crossOrigin === `anonymous`
            ? `omit`
            : `same-origin`),
      t
    );
  }
  function n(e) {
    if (e.ep) return;
    e.ep = !0;
    let n = t(e);
    fetch(e.href, n);
  }
})();
var l = c(
    o((e, t, n) => {
      (function (n, r) {
        typeof e == `object` && t !== void 0
          ? r(e)
          : typeof define == `function` && define.amd
            ? define([`exports`], r)
            : ((n = typeof globalThis < `u` ? globalThis : n || self),
              r((n.leaflet = {})));
      })(n, function (e) {
        var t = `1.9.4`;
        function n(e) {
          for (var t, n = 1, r = arguments.length, i; n < r; n++)
            for (t in ((i = arguments[n]), i)) e[t] = i[t];
          return e;
        }
        var r =
          Object.create ||
          (function () {
            function e() {}
            return function (t) {
              return ((e.prototype = t), new e());
            };
          })();
        function i(e, t) {
          var n = Array.prototype.slice;
          if (e.bind) return e.bind.apply(e, n.call(arguments, 1));
          var r = n.call(arguments, 2);
          return function () {
            return e.apply(
              t,
              r.length ? r.concat(n.call(arguments)) : arguments,
            );
          };
        }
        var a = 0;
        function o(e) {
          return (`_leaflet_id` in e || (e._leaflet_id = ++a), e._leaflet_id);
        }
        function s(e, t, n) {
          var r,
            i,
            a,
            o = function () {
              ((r = !1), (i &&= (a.apply(n, i), !1)));
            };
          return (
            (a = function () {
              r
                ? (i = arguments)
                : (e.apply(n, arguments), setTimeout(o, t), (r = !0));
            }),
            a
          );
        }
        function c(e, t, n) {
          var r = t[1],
            i = t[0],
            a = r - i;
          return e === r && n ? e : ((((e - i) % a) + a) % a) + i;
        }
        function l() {
          return !1;
        }
        function u(e, t) {
          if (t === !1) return e;
          var n = 10 ** (t === void 0 ? 6 : t);
          return Math.round(e * n) / n;
        }
        function d(e) {
          return e.trim ? e.trim() : e.replace(/^\s+|\s+$/g, ``);
        }
        function f(e) {
          return d(e).split(/\s+/);
        }
        function p(e, t) {
          for (var n in (Object.prototype.hasOwnProperty.call(e, `options`) ||
            (e.options = e.options ? r(e.options) : {}),
          t))
            e.options[n] = t[n];
          return e.options;
        }
        function m(e, t, n) {
          var r = [];
          for (var i in e)
            r.push(
              encodeURIComponent(n ? i.toUpperCase() : i) +
                `=` +
                encodeURIComponent(e[i]),
            );
          return (!t || t.indexOf(`?`) === -1 ? `?` : `&`) + r.join(`&`);
        }
        var h = /\{ *([\w_ -]+) *\}/g;
        function g(e, t) {
          return e.replace(h, function (e, n) {
            var r = t[n];
            if (r === void 0)
              throw Error(`No value provided for variable ` + e);
            return (typeof r == `function` && (r = r(t)), r);
          });
        }
        var _ =
          Array.isArray ||
          function (e) {
            return Object.prototype.toString.call(e) === `[object Array]`;
          };
        function v(e, t) {
          for (var n = 0; n < e.length; n++) if (e[n] === t) return n;
          return -1;
        }
        var y = `data:image/gif;base64,R0lGODlhAQABAAD/ACwAAAAAAQABAAACADs=`;
        function b(e) {
          return window[`webkit` + e] || window[`moz` + e] || window[`ms` + e];
        }
        var x = 0;
        function S(e) {
          var t = +new Date(),
            n = Math.max(0, 16 - (t - x));
          return ((x = t + n), window.setTimeout(e, n));
        }
        var C = window.requestAnimationFrame || b(`RequestAnimationFrame`) || S,
          w =
            window.cancelAnimationFrame ||
            b(`CancelAnimationFrame`) ||
            b(`CancelRequestAnimationFrame`) ||
            function (e) {
              window.clearTimeout(e);
            };
        function T(e, t, n) {
          if (n && C === S) e.call(t);
          else return C.call(window, i(e, t));
        }
        function E(e) {
          e && w.call(window, e);
        }
        var D = {
          __proto__: null,
          extend: n,
          create: r,
          bind: i,
          get lastId() {
            return a;
          },
          stamp: o,
          throttle: s,
          wrapNum: c,
          falseFn: l,
          formatNum: u,
          trim: d,
          splitWords: f,
          setOptions: p,
          getParamString: m,
          template: g,
          isArray: _,
          indexOf: v,
          emptyImageUrl: y,
          requestFn: C,
          cancelFn: w,
          requestAnimFrame: T,
          cancelAnimFrame: E,
        };
        function O() {}
        ((O.extend = function (e) {
          var t = function () {
              (p(this),
                this.initialize && this.initialize.apply(this, arguments),
                this.callInitHooks());
            },
            i = (t.__super__ = this.prototype),
            a = r(i);
          for (var o in ((a.constructor = t), (t.prototype = a), this))
            Object.prototype.hasOwnProperty.call(this, o) &&
              o !== `prototype` &&
              o !== `__super__` &&
              (t[o] = this[o]);
          return (
            e.statics && n(t, e.statics),
            e.includes &&
              (k(e.includes), n.apply(null, [a].concat(e.includes))),
            n(a, e),
            delete a.statics,
            delete a.includes,
            a.options &&
              ((a.options = i.options ? r(i.options) : {}),
              n(a.options, e.options)),
            (a._initHooks = []),
            (a.callInitHooks = function () {
              if (!this._initHooksCalled) {
                (i.callInitHooks && i.callInitHooks.call(this),
                  (this._initHooksCalled = !0));
                for (var e = 0, t = a._initHooks.length; e < t; e++)
                  a._initHooks[e].call(this);
              }
            }),
            t
          );
        }),
          (O.include = function (e) {
            var t = this.prototype.options;
            return (
              n(this.prototype, e),
              e.options &&
                ((this.prototype.options = t), this.mergeOptions(e.options)),
              this
            );
          }),
          (O.mergeOptions = function (e) {
            return (n(this.prototype.options, e), this);
          }),
          (O.addInitHook = function (e) {
            var t = Array.prototype.slice.call(arguments, 1),
              n =
                typeof e == `function`
                  ? e
                  : function () {
                      this[e].apply(this, t);
                    };
            return (
              (this.prototype._initHooks = this.prototype._initHooks || []),
              this.prototype._initHooks.push(n),
              this
            );
          }));
        function k(e) {
          if (typeof L < `u` && L && L.Mixin) {
            e = _(e) ? e : [e];
            for (var t = 0; t < e.length; t++)
              e[t] === L.Mixin.Events &&
                console.warn(
                  `Deprecated include of L.Mixin.Events: this property will be removed in future releases, please inherit from L.Evented instead.`,
                  Error().stack,
                );
          }
        }
        var A = {
          on: function (e, t, n) {
            if (typeof e == `object`) for (var r in e) this._on(r, e[r], t);
            else {
              e = f(e);
              for (var i = 0, a = e.length; i < a; i++) this._on(e[i], t, n);
            }
            return this;
          },
          off: function (e, t, n) {
            if (!arguments.length) delete this._events;
            else if (typeof e == `object`)
              for (var r in e) this._off(r, e[r], t);
            else {
              e = f(e);
              for (
                var i = arguments.length === 1, a = 0, o = e.length;
                a < o;
                a++
              )
                i ? this._off(e[a]) : this._off(e[a], t, n);
            }
            return this;
          },
          _on: function (e, t, n, r) {
            if (typeof t != `function`)
              console.warn(`wrong listener type: ` + typeof t);
            else if (this._listens(e, t, n) === !1) {
              n === this && (n = void 0);
              var i = { fn: t, ctx: n };
              (r && (i.once = !0),
                (this._events = this._events || {}),
                (this._events[e] = this._events[e] || []),
                this._events[e].push(i));
            }
          },
          _off: function (e, t, n) {
            var r, i, a;
            if (this._events && ((r = this._events[e]), r)) {
              if (arguments.length === 1) {
                if (this._firingCount)
                  for (i = 0, a = r.length; i < a; i++) r[i].fn = l;
                delete this._events[e];
              } else if (typeof t != `function`)
                console.warn(`wrong listener type: ` + typeof t);
              else {
                var o = this._listens(e, t, n);
                if (o !== !1) {
                  var s = r[o];
                  (this._firingCount &&
                    ((s.fn = l), (this._events[e] = r = r.slice())),
                    r.splice(o, 1));
                }
              }
            }
          },
          fire: function (e, t, r) {
            if (!this.listens(e, r)) return this;
            var i = n({}, t, {
              type: e,
              target: this,
              sourceTarget: (t && t.sourceTarget) || this,
            });
            if (this._events) {
              var a = this._events[e];
              if (a) {
                this._firingCount = this._firingCount + 1 || 1;
                for (var o = 0, s = a.length; o < s; o++) {
                  var c = a[o],
                    l = c.fn;
                  (c.once && this.off(e, l, c.ctx), l.call(c.ctx || this, i));
                }
                this._firingCount--;
              }
            }
            return (r && this._propagateEvent(i), this);
          },
          listens: function (e, t, n, r) {
            typeof e != `string` &&
              console.warn(`"string" type argument expected`);
            var i = t;
            typeof t != `function` && ((r = !!t), (i = void 0), (n = void 0));
            var a = this._events && this._events[e];
            if (a && a.length && this._listens(e, i, n) !== !1) return !0;
            if (r) {
              for (var o in this._eventParents)
                if (this._eventParents[o].listens(e, t, n, r)) return !0;
            }
            return !1;
          },
          _listens: function (e, t, n) {
            if (!this._events) return !1;
            var r = this._events[e] || [];
            if (!t) return !!r.length;
            n === this && (n = void 0);
            for (var i = 0, a = r.length; i < a; i++)
              if (r[i].fn === t && r[i].ctx === n) return i;
            return !1;
          },
          once: function (e, t, n) {
            if (typeof e == `object`) for (var r in e) this._on(r, e[r], t, !0);
            else {
              e = f(e);
              for (var i = 0, a = e.length; i < a; i++)
                this._on(e[i], t, n, !0);
            }
            return this;
          },
          addEventParent: function (e) {
            return (
              (this._eventParents = this._eventParents || {}),
              (this._eventParents[o(e)] = e),
              this
            );
          },
          removeEventParent: function (e) {
            return (
              this._eventParents && delete this._eventParents[o(e)],
              this
            );
          },
          _propagateEvent: function (e) {
            for (var t in this._eventParents)
              this._eventParents[t].fire(
                e.type,
                n({ layer: e.target, propagatedFrom: e.target }, e),
                !0,
              );
          },
        };
        ((A.addEventListener = A.on),
          (A.removeEventListener = A.clearAllEventListeners = A.off),
          (A.addOneTimeEventListener = A.once),
          (A.fireEvent = A.fire),
          (A.hasEventListeners = A.listens));
        var j = O.extend(A);
        function M(e, t, n) {
          ((this.x = n ? Math.round(e) : e), (this.y = n ? Math.round(t) : t));
        }
        var N =
          Math.trunc ||
          function (e) {
            return e > 0 ? Math.floor(e) : Math.ceil(e);
          };
        M.prototype = {
          clone: function () {
            return new M(this.x, this.y);
          },
          add: function (e) {
            return this.clone()._add(P(e));
          },
          _add: function (e) {
            return ((this.x += e.x), (this.y += e.y), this);
          },
          subtract: function (e) {
            return this.clone()._subtract(P(e));
          },
          _subtract: function (e) {
            return ((this.x -= e.x), (this.y -= e.y), this);
          },
          divideBy: function (e) {
            return this.clone()._divideBy(e);
          },
          _divideBy: function (e) {
            return ((this.x /= e), (this.y /= e), this);
          },
          multiplyBy: function (e) {
            return this.clone()._multiplyBy(e);
          },
          _multiplyBy: function (e) {
            return ((this.x *= e), (this.y *= e), this);
          },
          scaleBy: function (e) {
            return new M(this.x * e.x, this.y * e.y);
          },
          unscaleBy: function (e) {
            return new M(this.x / e.x, this.y / e.y);
          },
          round: function () {
            return this.clone()._round();
          },
          _round: function () {
            return (
              (this.x = Math.round(this.x)),
              (this.y = Math.round(this.y)),
              this
            );
          },
          floor: function () {
            return this.clone()._floor();
          },
          _floor: function () {
            return (
              (this.x = Math.floor(this.x)),
              (this.y = Math.floor(this.y)),
              this
            );
          },
          ceil: function () {
            return this.clone()._ceil();
          },
          _ceil: function () {
            return (
              (this.x = Math.ceil(this.x)),
              (this.y = Math.ceil(this.y)),
              this
            );
          },
          trunc: function () {
            return this.clone()._trunc();
          },
          _trunc: function () {
            return ((this.x = N(this.x)), (this.y = N(this.y)), this);
          },
          distanceTo: function (e) {
            e = P(e);
            var t = e.x - this.x,
              n = e.y - this.y;
            return Math.sqrt(t * t + n * n);
          },
          equals: function (e) {
            return ((e = P(e)), e.x === this.x && e.y === this.y);
          },
          contains: function (e) {
            return (
              (e = P(e)),
              Math.abs(e.x) <= Math.abs(this.x) &&
                Math.abs(e.y) <= Math.abs(this.y)
            );
          },
          toString: function () {
            return `Point(` + u(this.x) + `, ` + u(this.y) + `)`;
          },
        };
        function P(e, t, n) {
          return e instanceof M
            ? e
            : _(e)
              ? new M(e[0], e[1])
              : e == null
                ? e
                : typeof e == `object` && `x` in e && `y` in e
                  ? new M(e.x, e.y)
                  : new M(e, t, n);
        }
        function F(e, t) {
          if (e)
            for (var n = t ? [e, t] : e, r = 0, i = n.length; r < i; r++)
              this.extend(n[r]);
        }
        F.prototype = {
          extend: function (e) {
            var t, n;
            if (!e) return this;
            if (e instanceof M || typeof e[0] == `number` || `x` in e)
              t = n = P(e);
            else if (((e = I(e)), (t = e.min), (n = e.max), !t || !n))
              return this;
            return (
              !this.min && !this.max
                ? ((this.min = t.clone()), (this.max = n.clone()))
                : ((this.min.x = Math.min(t.x, this.min.x)),
                  (this.max.x = Math.max(n.x, this.max.x)),
                  (this.min.y = Math.min(t.y, this.min.y)),
                  (this.max.y = Math.max(n.y, this.max.y))),
              this
            );
          },
          getCenter: function (e) {
            return P(
              (this.min.x + this.max.x) / 2,
              (this.min.y + this.max.y) / 2,
              e,
            );
          },
          getBottomLeft: function () {
            return P(this.min.x, this.max.y);
          },
          getTopRight: function () {
            return P(this.max.x, this.min.y);
          },
          getTopLeft: function () {
            return this.min;
          },
          getBottomRight: function () {
            return this.max;
          },
          getSize: function () {
            return this.max.subtract(this.min);
          },
          contains: function (e) {
            var t, n;
            return (
              (e = typeof e[0] == `number` || e instanceof M ? P(e) : I(e)),
              e instanceof F ? ((t = e.min), (n = e.max)) : (t = n = e),
              t.x >= this.min.x &&
                n.x <= this.max.x &&
                t.y >= this.min.y &&
                n.y <= this.max.y
            );
          },
          intersects: function (e) {
            e = I(e);
            var t = this.min,
              n = this.max,
              r = e.min,
              i = e.max,
              a = i.x >= t.x && r.x <= n.x,
              o = i.y >= t.y && r.y <= n.y;
            return a && o;
          },
          overlaps: function (e) {
            e = I(e);
            var t = this.min,
              n = this.max,
              r = e.min,
              i = e.max,
              a = i.x > t.x && r.x < n.x,
              o = i.y > t.y && r.y < n.y;
            return a && o;
          },
          isValid: function () {
            return !!(this.min && this.max);
          },
          pad: function (e) {
            var t = this.min,
              n = this.max,
              r = Math.abs(t.x - n.x) * e,
              i = Math.abs(t.y - n.y) * e;
            return I(P(t.x - r, t.y - i), P(n.x + r, n.y + i));
          },
          equals: function (e) {
            return e
              ? ((e = I(e)),
                this.min.equals(e.getTopLeft()) &&
                  this.max.equals(e.getBottomRight()))
              : !1;
          },
        };
        function I(e, t) {
          return !e || e instanceof F ? e : new F(e, t);
        }
        function R(e, t) {
          if (e)
            for (var n = t ? [e, t] : e, r = 0, i = n.length; r < i; r++)
              this.extend(n[r]);
        }
        R.prototype = {
          extend: function (e) {
            var t = this._southWest,
              n = this._northEast,
              r,
              i;
            if (e instanceof B) ((r = e), (i = e));
            else if (e instanceof R) {
              if (((r = e._southWest), (i = e._northEast), !r || !i))
                return this;
            } else return e ? this.extend(V(e) || z(e)) : this;
            return (
              !t && !n
                ? ((this._southWest = new B(r.lat, r.lng)),
                  (this._northEast = new B(i.lat, i.lng)))
                : ((t.lat = Math.min(r.lat, t.lat)),
                  (t.lng = Math.min(r.lng, t.lng)),
                  (n.lat = Math.max(i.lat, n.lat)),
                  (n.lng = Math.max(i.lng, n.lng))),
              this
            );
          },
          pad: function (e) {
            var t = this._southWest,
              n = this._northEast,
              r = Math.abs(t.lat - n.lat) * e,
              i = Math.abs(t.lng - n.lng) * e;
            return new R(
              new B(t.lat - r, t.lng - i),
              new B(n.lat + r, n.lng + i),
            );
          },
          getCenter: function () {
            return new B(
              (this._southWest.lat + this._northEast.lat) / 2,
              (this._southWest.lng + this._northEast.lng) / 2,
            );
          },
          getSouthWest: function () {
            return this._southWest;
          },
          getNorthEast: function () {
            return this._northEast;
          },
          getNorthWest: function () {
            return new B(this.getNorth(), this.getWest());
          },
          getSouthEast: function () {
            return new B(this.getSouth(), this.getEast());
          },
          getWest: function () {
            return this._southWest.lng;
          },
          getSouth: function () {
            return this._southWest.lat;
          },
          getEast: function () {
            return this._northEast.lng;
          },
          getNorth: function () {
            return this._northEast.lat;
          },
          contains: function (e) {
            e =
              typeof e[0] == `number` || e instanceof B || `lat` in e
                ? V(e)
                : z(e);
            var t = this._southWest,
              n = this._northEast,
              r,
              i;
            return (
              e instanceof R
                ? ((r = e.getSouthWest()), (i = e.getNorthEast()))
                : (r = i = e),
              r.lat >= t.lat &&
                i.lat <= n.lat &&
                r.lng >= t.lng &&
                i.lng <= n.lng
            );
          },
          intersects: function (e) {
            e = z(e);
            var t = this._southWest,
              n = this._northEast,
              r = e.getSouthWest(),
              i = e.getNorthEast(),
              a = i.lat >= t.lat && r.lat <= n.lat,
              o = i.lng >= t.lng && r.lng <= n.lng;
            return a && o;
          },
          overlaps: function (e) {
            e = z(e);
            var t = this._southWest,
              n = this._northEast,
              r = e.getSouthWest(),
              i = e.getNorthEast(),
              a = i.lat > t.lat && r.lat < n.lat,
              o = i.lng > t.lng && r.lng < n.lng;
            return a && o;
          },
          toBBoxString: function () {
            return [
              this.getWest(),
              this.getSouth(),
              this.getEast(),
              this.getNorth(),
            ].join(`,`);
          },
          equals: function (e, t) {
            return e
              ? ((e = z(e)),
                this._southWest.equals(e.getSouthWest(), t) &&
                  this._northEast.equals(e.getNorthEast(), t))
              : !1;
          },
          isValid: function () {
            return !!(this._southWest && this._northEast);
          },
        };
        function z(e, t) {
          return e instanceof R ? e : new R(e, t);
        }
        function B(e, t, n) {
          if (isNaN(e) || isNaN(t))
            throw Error(`Invalid LatLng object: (` + e + `, ` + t + `)`);
          ((this.lat = +e), (this.lng = +t), n !== void 0 && (this.alt = +n));
        }
        B.prototype = {
          equals: function (e, t) {
            return e
              ? ((e = V(e)),
                Math.max(
                  Math.abs(this.lat - e.lat),
                  Math.abs(this.lng - e.lng),
                ) <= (t === void 0 ? 1e-9 : t))
              : !1;
          },
          toString: function (e) {
            return `LatLng(` + u(this.lat, e) + `, ` + u(this.lng, e) + `)`;
          },
          distanceTo: function (e) {
            return ee.distance(this, V(e));
          },
          wrap: function () {
            return ee.wrapLatLng(this);
          },
          toBounds: function (e) {
            var t = (180 * e) / 40075017,
              n = t / Math.cos((Math.PI / 180) * this.lat);
            return z(
              [this.lat - t, this.lng - n],
              [this.lat + t, this.lng + n],
            );
          },
          clone: function () {
            return new B(this.lat, this.lng, this.alt);
          },
        };
        function V(e, t, n) {
          return e instanceof B
            ? e
            : _(e) && typeof e[0] != `object`
              ? e.length === 3
                ? new B(e[0], e[1], e[2])
                : e.length === 2
                  ? new B(e[0], e[1])
                  : null
              : e == null
                ? e
                : typeof e == `object` && `lat` in e
                  ? new B(e.lat, `lng` in e ? e.lng : e.lon, e.alt)
                  : t === void 0
                    ? null
                    : new B(e, t, n);
        }
        var H = {
            latLngToPoint: function (e, t) {
              var n = this.projection.project(e),
                r = this.scale(t);
              return this.transformation._transform(n, r);
            },
            pointToLatLng: function (e, t) {
              var n = this.scale(t),
                r = this.transformation.untransform(e, n);
              return this.projection.unproject(r);
            },
            project: function (e) {
              return this.projection.project(e);
            },
            unproject: function (e) {
              return this.projection.unproject(e);
            },
            scale: function (e) {
              return 256 * 2 ** e;
            },
            zoom: function (e) {
              return Math.log(e / 256) / Math.LN2;
            },
            getProjectedBounds: function (e) {
              if (this.infinite) return null;
              var t = this.projection.bounds,
                n = this.scale(e);
              return new F(
                this.transformation.transform(t.min, n),
                this.transformation.transform(t.max, n),
              );
            },
            infinite: !1,
            wrapLatLng: function (e) {
              var t = this.wrapLng ? c(e.lng, this.wrapLng, !0) : e.lng,
                n = this.wrapLat ? c(e.lat, this.wrapLat, !0) : e.lat,
                r = e.alt;
              return new B(n, t, r);
            },
            wrapLatLngBounds: function (e) {
              var t = e.getCenter(),
                n = this.wrapLatLng(t),
                r = t.lat - n.lat,
                i = t.lng - n.lng;
              if (r === 0 && i === 0) return e;
              var a = e.getSouthWest(),
                o = e.getNorthEast();
              return new R(
                new B(a.lat - r, a.lng - i),
                new B(o.lat - r, o.lng - i),
              );
            },
          },
          ee = n({}, H, {
            wrapLng: [-180, 180],
            R: 6371e3,
            distance: function (e, t) {
              var n = Math.PI / 180,
                r = e.lat * n,
                i = t.lat * n,
                a = Math.sin(((t.lat - e.lat) * n) / 2),
                o = Math.sin(((t.lng - e.lng) * n) / 2),
                s = a * a + Math.cos(r) * Math.cos(i) * o * o,
                c = 2 * Math.atan2(Math.sqrt(s), Math.sqrt(1 - s));
              return this.R * c;
            },
          }),
          te = 6378137,
          U = {
            R: te,
            MAX_LATITUDE: 85.0511287798,
            project: function (e) {
              var t = Math.PI / 180,
                n = this.MAX_LATITUDE,
                r = Math.max(Math.min(n, e.lat), -n),
                i = Math.sin(r * t);
              return new M(
                this.R * e.lng * t,
                (this.R * Math.log((1 + i) / (1 - i))) / 2,
              );
            },
            unproject: function (e) {
              var t = 180 / Math.PI;
              return new B(
                (2 * Math.atan(Math.exp(e.y / this.R)) - Math.PI / 2) * t,
                (e.x * t) / this.R,
              );
            },
            bounds: (function () {
              var e = te * Math.PI;
              return new F([-e, -e], [e, e]);
            })(),
          };
        function ne(e, t, n, r) {
          _(e)
            ? ((this._a = e[0]),
              (this._b = e[1]),
              (this._c = e[2]),
              (this._d = e[3]))
            : ((this._a = e), (this._b = t), (this._c = n), (this._d = r));
        }
        ne.prototype = {
          transform: function (e, t) {
            return this._transform(e.clone(), t);
          },
          _transform: function (e, t) {
            return (
              (t ||= 1),
              (e.x = t * (this._a * e.x + this._b)),
              (e.y = t * (this._c * e.y + this._d)),
              e
            );
          },
          untransform: function (e, t) {
            return (
              (t ||= 1),
              new M(
                (e.x / t - this._b) / this._a,
                (e.y / t - this._d) / this._c,
              )
            );
          },
        };
        function re(e, t, n, r) {
          return new ne(e, t, n, r);
        }
        var ie = n({}, ee, {
            code: `EPSG:3857`,
            projection: U,
            transformation: (function () {
              var e = 0.5 / (Math.PI * U.R);
              return re(e, 0.5, -e, 0.5);
            })(),
          }),
          ae = n({}, ie, { code: `EPSG:900913` });
        function oe(e) {
          return document.createElementNS(`http://www.w3.org/2000/svg`, e);
        }
        function se(e, t) {
          for (var n = ``, r = 0, i, a = e.length, o, s, c; r < a; r++) {
            for (s = e[r], i = 0, o = s.length; i < o; i++)
              ((c = s[i]), (n += (i ? `L` : `M`) + c.x + ` ` + c.y));
            n += t ? (q.svg ? `z` : `x`) : ``;
          }
          return n || `M0 0`;
        }
        var ce = document.documentElement.style,
          le = `ActiveXObject` in window,
          ue = le && !document.addEventListener,
          de = `msLaunchUri` in navigator && !(`documentMode` in document),
          fe = He(`webkit`),
          pe = He(`android`),
          me = He(`android 2`) || He(`android 3`),
          W = parseInt(/WebKit\/([0-9]+)|$/.exec(navigator.userAgent)[1], 10),
          he = pe && He(`Google`) && W < 537 && !(`AudioNode` in window),
          ge = !!window.opera,
          _e = !de && He(`chrome`),
          G = He(`gecko`) && !fe && !ge && !le,
          ve = !_e && He(`safari`),
          K = He(`phantom`),
          ye = `OTransition` in ce,
          be = navigator.platform.indexOf(`Win`) === 0,
          xe = le && `transition` in ce,
          Se =
            `WebKitCSSMatrix` in window &&
            `m11` in new window.WebKitCSSMatrix() &&
            !me,
          Ce = `MozPerspective` in ce,
          we = !window.L_DISABLE_3D && (xe || Se || Ce) && !ye && !K,
          Te = typeof orientation < `u` || He(`mobile`),
          Ee = Te && fe,
          De = Te && Se,
          Oe = !window.PointerEvent && window.MSPointerEvent,
          ke = !!(window.PointerEvent || Oe),
          Ae = `ontouchstart` in window || !!window.TouchEvent,
          je = !window.L_NO_TOUCH && (Ae || ke),
          Me = Te && ge,
          Ne = Te && G,
          Pe =
            (window.devicePixelRatio ||
              window.screen.deviceXDPI / window.screen.logicalXDPI) > 1,
          Fe = (function () {
            var e = !1;
            try {
              var t = Object.defineProperty({}, "passive", {
                get: function () {
                  e = !0;
                },
              });
              (window.addEventListener(`testPassiveEventSupport`, l, t),
                window.removeEventListener(`testPassiveEventSupport`, l, t));
            } catch {}
            return e;
          })(),
          Ie = (function () {
            return !!document.createElement(`canvas`).getContext;
          })(),
          Le = !!(document.createElementNS && oe(`svg`).createSVGRect),
          Re =
            !!Le &&
            (function () {
              var e = document.createElement(`div`);
              return (
                (e.innerHTML = `<svg/>`),
                (e.firstChild && e.firstChild.namespaceURI) ===
                  `http://www.w3.org/2000/svg`
              );
            })(),
          ze =
            !Le &&
            (function () {
              try {
                var e = document.createElement(`div`);
                e.innerHTML = `<v:shape adj="1"/>`;
                var t = e.firstChild;
                return (
                  (t.style.behavior = `url(#default#VML)`),
                  t && typeof t.adj == `object`
                );
              } catch {
                return !1;
              }
            })(),
          Be = navigator.platform.indexOf(`Mac`) === 0,
          Ve = navigator.platform.indexOf(`Linux`) === 0;
        function He(e) {
          return navigator.userAgent.toLowerCase().indexOf(e) >= 0;
        }
        var q = {
            ie: le,
            ielt9: ue,
            edge: de,
            webkit: fe,
            android: pe,
            android23: me,
            androidStock: he,
            opera: ge,
            chrome: _e,
            gecko: G,
            safari: ve,
            phantom: K,
            opera12: ye,
            win: be,
            ie3d: xe,
            webkit3d: Se,
            gecko3d: Ce,
            any3d: we,
            mobile: Te,
            mobileWebkit: Ee,
            mobileWebkit3d: De,
            msPointer: Oe,
            pointer: ke,
            touch: je,
            touchNative: Ae,
            mobileOpera: Me,
            mobileGecko: Ne,
            retina: Pe,
            passiveEvents: Fe,
            canvas: Ie,
            svg: Le,
            vml: ze,
            inlineSvg: Re,
            mac: Be,
            linux: Ve,
          },
          Ue = q.msPointer ? `MSPointerDown` : `pointerdown`,
          We = q.msPointer ? `MSPointerMove` : `pointermove`,
          Ge = q.msPointer ? `MSPointerUp` : `pointerup`,
          Ke = q.msPointer ? `MSPointerCancel` : `pointercancel`,
          qe = { touchstart: Ue, touchmove: We, touchend: Ge, touchcancel: Ke },
          Je = { touchstart: it, touchmove: rt, touchend: rt, touchcancel: rt },
          Ye = {},
          Xe = !1;
        function Ze(e, t, n) {
          return (
            t === `touchstart` && nt(),
            Je[t]
              ? ((n = Je[t].bind(this, n)), e.addEventListener(qe[t], n, !1), n)
              : (console.warn(`wrong event specified:`, t), l)
          );
        }
        function Qe(e, t, n) {
          qe[t]
            ? e.removeEventListener(qe[t], n, !1)
            : console.warn(`wrong event specified:`, t);
        }
        function $e(e) {
          Ye[e.pointerId] = e;
        }
        function et(e) {
          Ye[e.pointerId] && (Ye[e.pointerId] = e);
        }
        function tt(e) {
          delete Ye[e.pointerId];
        }
        function nt() {
          Xe ||=
            (document.addEventListener(Ue, $e, !0),
            document.addEventListener(We, et, !0),
            document.addEventListener(Ge, tt, !0),
            document.addEventListener(Ke, tt, !0),
            !0);
        }
        function rt(e, t) {
          if (t.pointerType !== (t.MSPOINTER_TYPE_MOUSE || `mouse`)) {
            for (var n in ((t.touches = []), Ye)) t.touches.push(Ye[n]);
            ((t.changedTouches = [t]), e(t));
          }
        }
        function it(e, t) {
          (t.MSPOINTER_TYPE_TOUCH &&
            t.pointerType === t.MSPOINTER_TYPE_TOUCH &&
            $t(t),
            rt(e, t));
        }
        function at(e) {
          var t = {},
            n,
            r;
          for (r in e) ((n = e[r]), (t[r] = n && n.bind ? n.bind(e) : n));
          return (
            (e = t),
            (t.type = `dblclick`),
            (t.detail = 2),
            (t.isTrusted = !1),
            (t._simulated = !0),
            t
          );
        }
        var ot = 200;
        function st(e, t) {
          e.addEventListener(`dblclick`, t);
          var n = 0,
            r;
          function i(e) {
            if (e.detail !== 1) r = e.detail;
            else if (!(
              e.pointerType === `mouse` ||
              (e.sourceCapabilities && !e.sourceCapabilities.firesTouchEvents)
            )) {
              var i = tn(e);
              if (
                !i.some(function (e) {
                  return e instanceof HTMLLabelElement && e.attributes.for;
                }) ||
                i.some(function (e) {
                  return (
                    e instanceof HTMLInputElement ||
                    e instanceof HTMLSelectElement
                  );
                })
              ) {
                var a = Date.now();
                (a - n <= ot ? (r++, r === 2 && t(at(e))) : (r = 1), (n = a));
              }
            }
          }
          return (
            e.addEventListener(`click`, i),
            { dblclick: t, simDblclick: i }
          );
        }
        function ct(e, t) {
          (e.removeEventListener(`dblclick`, t.dblclick),
            e.removeEventListener(`click`, t.simDblclick));
        }
        var lt = Et([
            `transform`,
            `webkitTransform`,
            `OTransform`,
            `MozTransform`,
            `msTransform`,
          ]),
          ut = Et([
            `webkitTransition`,
            `transition`,
            `OTransition`,
            `MozTransition`,
            `msTransition`,
          ]),
          dt =
            ut === `webkitTransition` || ut === `OTransition`
              ? ut + `End`
              : `transitionend`;
        function ft(e) {
          return typeof e == `string` ? document.getElementById(e) : e;
        }
        function pt(e, t) {
          var n = e.style[t] || (e.currentStyle && e.currentStyle[t]);
          if ((!n || n === `auto`) && document.defaultView) {
            var r = document.defaultView.getComputedStyle(e, null);
            n = r ? r[t] : null;
          }
          return n === `auto` ? null : n;
        }
        function mt(e, t, n) {
          var r = document.createElement(e);
          return ((r.className = t || ``), n && n.appendChild(r), r);
        }
        function ht(e) {
          var t = e.parentNode;
          t && t.removeChild(e);
        }
        function gt(e) {
          for (; e.firstChild;) e.removeChild(e.firstChild);
        }
        function _t(e) {
          var t = e.parentNode;
          t && t.lastChild !== e && t.appendChild(e);
        }
        function vt(e) {
          var t = e.parentNode;
          t && t.firstChild !== e && t.insertBefore(e, t.firstChild);
        }
        function yt(e, t) {
          if (e.classList !== void 0) return e.classList.contains(t);
          var n = Ct(e);
          return n.length > 0 && RegExp(`(^|\\s)` + t + `(\\s|$)`).test(n);
        }
        function bt(e, t) {
          if (e.classList !== void 0)
            for (var n = f(t), r = 0, i = n.length; r < i; r++)
              e.classList.add(n[r]);
          else if (!yt(e, t)) {
            var a = Ct(e);
            St(e, (a ? a + ` ` : ``) + t);
          }
        }
        function xt(e, t) {
          e.classList === void 0
            ? St(e, d((` ` + Ct(e) + ` `).replace(` ` + t + ` `, ` `)))
            : e.classList.remove(t);
        }
        function St(e, t) {
          e.className.baseVal === void 0
            ? (e.className = t)
            : (e.className.baseVal = t);
        }
        function Ct(e) {
          return (
            e.correspondingElement && (e = e.correspondingElement),
            e.className.baseVal === void 0 ? e.className : e.className.baseVal
          );
        }
        function wt(e, t) {
          `opacity` in e.style
            ? (e.style.opacity = t)
            : `filter` in e.style && Tt(e, t);
        }
        function Tt(e, t) {
          var n = !1,
            r = `DXImageTransform.Microsoft.Alpha`;
          try {
            n = e.filters.item(r);
          } catch {
            if (t === 1) return;
          }
          ((t = Math.round(t * 100)),
            n
              ? ((n.Enabled = t !== 100), (n.Opacity = t))
              : (e.style.filter += ` progid:` + r + `(opacity=` + t + `)`));
        }
        function Et(e) {
          for (var t = document.documentElement.style, n = 0; n < e.length; n++)
            if (e[n] in t) return e[n];
          return !1;
        }
        function Dt(e, t, n) {
          var r = t || new M(0, 0);
          e.style[lt] =
            (q.ie3d
              ? `translate(` + r.x + `px,` + r.y + `px)`
              : `translate3d(` + r.x + `px,` + r.y + `px,0)`) +
            (n ? ` scale(` + n + `)` : ``);
        }
        function Ot(e, t) {
          ((e._leaflet_pos = t),
            q.any3d
              ? Dt(e, t)
              : ((e.style.left = t.x + `px`), (e.style.top = t.y + `px`)));
        }
        function kt(e) {
          return e._leaflet_pos || new M(0, 0);
        }
        var At, jt, Mt;
        if (`onselectstart` in document)
          ((At = function () {
            Ut(window, `selectstart`, $t);
          }),
            (jt = function () {
              Gt(window, `selectstart`, $t);
            }));
        else {
          var Nt = Et([
            `userSelect`,
            `WebkitUserSelect`,
            `OUserSelect`,
            `MozUserSelect`,
            `msUserSelect`,
          ]);
          ((At = function () {
            if (Nt) {
              var e = document.documentElement.style;
              ((Mt = e[Nt]), (e[Nt] = `none`));
            }
          }),
            (jt = function () {
              Nt && ((document.documentElement.style[Nt] = Mt), (Mt = void 0));
            }));
        }
        function Pt() {
          Ut(window, `dragstart`, $t);
        }
        function Ft() {
          Gt(window, `dragstart`, $t);
        }
        var It, Lt;
        function Rt(e) {
          for (; e.tabIndex === -1;) e = e.parentNode;
          e.style &&
            (zt(),
            (It = e),
            (Lt = e.style.outlineStyle),
            (e.style.outlineStyle = `none`),
            Ut(window, `keydown`, zt));
        }
        function zt() {
          It &&
            ((It.style.outlineStyle = Lt),
            (It = void 0),
            (Lt = void 0),
            Gt(window, `keydown`, zt));
        }
        function Bt(e) {
          do e = e.parentNode;
          while ((!e.offsetWidth || !e.offsetHeight) && e !== document.body);
          return e;
        }
        function Vt(e) {
          var t = e.getBoundingClientRect();
          return {
            x: t.width / e.offsetWidth || 1,
            y: t.height / e.offsetHeight || 1,
            boundingClientRect: t,
          };
        }
        var Ht = {
          __proto__: null,
          TRANSFORM: lt,
          TRANSITION: ut,
          TRANSITION_END: dt,
          get: ft,
          getStyle: pt,
          create: mt,
          remove: ht,
          empty: gt,
          toFront: _t,
          toBack: vt,
          hasClass: yt,
          addClass: bt,
          removeClass: xt,
          setClass: St,
          getClass: Ct,
          setOpacity: wt,
          testProp: Et,
          setTransform: Dt,
          setPosition: Ot,
          getPosition: kt,
          get disableTextSelection() {
            return At;
          },
          get enableTextSelection() {
            return jt;
          },
          disableImageDrag: Pt,
          enableImageDrag: Ft,
          preventOutline: Rt,
          restoreOutline: zt,
          getSizedParentNode: Bt,
          getScale: Vt,
        };
        function Ut(e, t, n, r) {
          if (t && typeof t == `object`) for (var i in t) Jt(e, i, t[i], n);
          else {
            t = f(t);
            for (var a = 0, o = t.length; a < o; a++) Jt(e, t[a], n, r);
          }
          return this;
        }
        var Wt = `_leaflet_events`;
        function Gt(e, t, n, r) {
          if (arguments.length === 1) (Kt(e), delete e[Wt]);
          else if (t && typeof t == `object`)
            for (var i in t) Yt(e, i, t[i], n);
          else if (((t = f(t)), arguments.length === 2))
            Kt(e, function (e) {
              return v(t, e) !== -1;
            });
          else for (var a = 0, o = t.length; a < o; a++) Yt(e, t[a], n, r);
          return this;
        }
        function Kt(e, t) {
          for (var n in e[Wt]) {
            var r = n.split(/\d/)[0];
            (!t || t(r)) && Yt(e, r, null, null, n);
          }
        }
        var qt = {
          mouseenter: `mouseover`,
          mouseleave: `mouseout`,
          wheel: !(`onwheel` in window) && `mousewheel`,
        };
        function Jt(e, t, n, r) {
          var i = t + o(n) + (r ? `_` + o(r) : ``);
          if (e[Wt] && e[Wt][i]) return this;
          var a = function (t) {
              return n.call(r || e, t || window.event);
            },
            s = a;
          (!q.touchNative && q.pointer && t.indexOf(`touch`) === 0
            ? (a = Ze(e, t, a))
            : q.touch && t === `dblclick`
              ? (a = st(e, a))
              : `addEventListener` in e
                ? t === `touchstart` ||
                  t === `touchmove` ||
                  t === `wheel` ||
                  t === `mousewheel`
                  ? e.addEventListener(
                      qt[t] || t,
                      a,
                      q.passiveEvents ? { passive: !1 } : !1,
                    )
                  : t === `mouseenter` || t === `mouseleave`
                    ? ((a = function (t) {
                        ((t ||= window.event), on(e, t) && s(t));
                      }),
                      e.addEventListener(qt[t], a, !1))
                    : e.addEventListener(t, s, !1)
                : e.attachEvent(`on` + t, a),
            (e[Wt] = e[Wt] || {}),
            (e[Wt][i] = a));
        }
        function Yt(e, t, n, r, i) {
          i ||= t + o(n) + (r ? `_` + o(r) : ``);
          var a = e[Wt] && e[Wt][i];
          if (!a) return this;
          (!q.touchNative && q.pointer && t.indexOf(`touch`) === 0
            ? Qe(e, t, a)
            : q.touch && t === `dblclick`
              ? ct(e, a)
              : `removeEventListener` in e
                ? e.removeEventListener(qt[t] || t, a, !1)
                : e.detachEvent(`on` + t, a),
            (e[Wt][i] = null));
        }
        function Xt(e) {
          return (
            e.stopPropagation
              ? e.stopPropagation()
              : e.originalEvent
                ? (e.originalEvent._stopped = !0)
                : (e.cancelBubble = !0),
            this
          );
        }
        function Zt(e) {
          return (Jt(e, `wheel`, Xt), this);
        }
        function Qt(e) {
          return (
            Ut(e, `mousedown touchstart dblclick contextmenu`, Xt),
            (e._leaflet_disable_click = !0),
            this
          );
        }
        function $t(e) {
          return (
            e.preventDefault ? e.preventDefault() : (e.returnValue = !1),
            this
          );
        }
        function en(e) {
          return ($t(e), Xt(e), this);
        }
        function tn(e) {
          if (e.composedPath) return e.composedPath();
          for (var t = [], n = e.target; n;) (t.push(n), (n = n.parentNode));
          return t;
        }
        function nn(e, t) {
          if (!t) return new M(e.clientX, e.clientY);
          var n = Vt(t),
            r = n.boundingClientRect;
          return new M(
            (e.clientX - r.left) / n.x - t.clientLeft,
            (e.clientY - r.top) / n.y - t.clientTop,
          );
        }
        var rn =
          q.linux && q.chrome
            ? window.devicePixelRatio
            : q.mac
              ? window.devicePixelRatio * 3
              : window.devicePixelRatio > 0
                ? 2 * window.devicePixelRatio
                : 1;
        function an(e) {
          return q.edge
            ? e.wheelDeltaY / 2
            : e.deltaY && e.deltaMode === 0
              ? -e.deltaY / rn
              : e.deltaY && e.deltaMode === 1
                ? -e.deltaY * 20
                : e.deltaY && e.deltaMode === 2
                  ? -e.deltaY * 60
                  : e.deltaX || e.deltaZ
                    ? 0
                    : e.wheelDelta
                      ? (e.wheelDeltaY || e.wheelDelta) / 2
                      : e.detail && Math.abs(e.detail) < 32765
                        ? -e.detail * 20
                        : e.detail
                          ? (e.detail / -32765) * 60
                          : 0;
        }
        function on(e, t) {
          var n = t.relatedTarget;
          if (!n) return !0;
          try {
            for (; n && n !== e;) n = n.parentNode;
          } catch {
            return !1;
          }
          return n !== e;
        }
        var sn = {
            __proto__: null,
            on: Ut,
            off: Gt,
            stopPropagation: Xt,
            disableScrollPropagation: Zt,
            disableClickPropagation: Qt,
            preventDefault: $t,
            stop: en,
            getPropagationPath: tn,
            getMousePosition: nn,
            getWheelDelta: an,
            isExternalTarget: on,
            addListener: Ut,
            removeListener: Gt,
          },
          cn = j.extend({
            run: function (e, t, n, r) {
              (this.stop(),
                (this._el = e),
                (this._inProgress = !0),
                (this._duration = n || 0.25),
                (this._easeOutPower = 1 / Math.max(r || 0.5, 0.2)),
                (this._startPos = kt(e)),
                (this._offset = t.subtract(this._startPos)),
                (this._startTime = +new Date()),
                this.fire(`start`),
                this._animate());
            },
            stop: function () {
              this._inProgress && (this._step(!0), this._complete());
            },
            _animate: function () {
              ((this._animId = T(this._animate, this)), this._step());
            },
            _step: function (e) {
              var t = +new Date() - this._startTime,
                n = this._duration * 1e3;
              t < n
                ? this._runFrame(this._easeOut(t / n), e)
                : (this._runFrame(1), this._complete());
            },
            _runFrame: function (e, t) {
              var n = this._startPos.add(this._offset.multiplyBy(e));
              (t && n._round(), Ot(this._el, n), this.fire(`step`));
            },
            _complete: function () {
              (E(this._animId), (this._inProgress = !1), this.fire(`end`));
            },
            _easeOut: function (e) {
              return 1 - (1 - e) ** this._easeOutPower;
            },
          }),
          ln = j.extend({
            options: {
              crs: ie,
              center: void 0,
              zoom: void 0,
              minZoom: void 0,
              maxZoom: void 0,
              layers: [],
              maxBounds: void 0,
              renderer: void 0,
              zoomAnimation: !0,
              zoomAnimationThreshold: 4,
              fadeAnimation: !0,
              markerZoomAnimation: !0,
              transform3DLimit: 8388608,
              zoomSnap: 1,
              zoomDelta: 1,
              trackResize: !0,
            },
            initialize: function (e, t) {
              ((t = p(this, t)),
                (this._handlers = []),
                (this._layers = {}),
                (this._zoomBoundLayers = {}),
                (this._sizeChanged = !0),
                this._initContainer(e),
                this._initLayout(),
                (this._onResize = i(this._onResize, this)),
                this._initEvents(),
                t.maxBounds && this.setMaxBounds(t.maxBounds),
                t.zoom !== void 0 && (this._zoom = this._limitZoom(t.zoom)),
                t.center &&
                  t.zoom !== void 0 &&
                  this.setView(V(t.center), t.zoom, { reset: !0 }),
                this.callInitHooks(),
                (this._zoomAnimated =
                  ut &&
                  q.any3d &&
                  !q.mobileOpera &&
                  this.options.zoomAnimation),
                this._zoomAnimated &&
                  (this._createAnimProxy(),
                  Ut(this._proxy, dt, this._catchTransitionEnd, this)),
                this._addLayers(this.options.layers));
            },
            setView: function (e, t, r) {
              return (
                (t = t === void 0 ? this._zoom : this._limitZoom(t)),
                (e = this._limitCenter(V(e), t, this.options.maxBounds)),
                (r ||= {}),
                this._stop(),
                this._loaded &&
                !r.reset &&
                r !== !0 &&
                (r.animate !== void 0 &&
                  ((r.zoom = n({ animate: r.animate }, r.zoom)),
                  (r.pan = n(
                    { animate: r.animate, duration: r.duration },
                    r.pan,
                  ))),
                this._zoom === t
                  ? this._tryAnimatedPan(e, r.pan)
                  : this._tryAnimatedZoom &&
                    this._tryAnimatedZoom(e, t, r.zoom))
                  ? (clearTimeout(this._sizeTimer), this)
                  : (this._resetView(e, t, r.pan && r.pan.noMoveStart), this)
              );
            },
            setZoom: function (e, t) {
              return this._loaded
                ? this.setView(this.getCenter(), e, { zoom: t })
                : ((this._zoom = e), this);
            },
            zoomIn: function (e, t) {
              return (
                (e ||= q.any3d ? this.options.zoomDelta : 1),
                this.setZoom(this._zoom + e, t)
              );
            },
            zoomOut: function (e, t) {
              return (
                (e ||= q.any3d ? this.options.zoomDelta : 1),
                this.setZoom(this._zoom - e, t)
              );
            },
            setZoomAround: function (e, t, n) {
              var r = this.getZoomScale(t),
                i = this.getSize().divideBy(2),
                a = (e instanceof M ? e : this.latLngToContainerPoint(e))
                  .subtract(i)
                  .multiplyBy(1 - 1 / r),
                o = this.containerPointToLatLng(i.add(a));
              return this.setView(o, t, { zoom: n });
            },
            _getBoundsCenterZoom: function (e, t) {
              ((t ||= {}), (e = e.getBounds ? e.getBounds() : z(e)));
              var n = P(t.paddingTopLeft || t.padding || [0, 0]),
                r = P(t.paddingBottomRight || t.padding || [0, 0]),
                i = this.getBoundsZoom(e, !1, n.add(r));
              if (
                ((i =
                  typeof t.maxZoom == `number` ? Math.min(t.maxZoom, i) : i),
                i === 1 / 0)
              )
                return { center: e.getCenter(), zoom: i };
              var a = r.subtract(n).divideBy(2),
                o = this.project(e.getSouthWest(), i),
                s = this.project(e.getNorthEast(), i);
              return {
                center: this.unproject(o.add(s).divideBy(2).add(a), i),
                zoom: i,
              };
            },
            fitBounds: function (e, t) {
              if (((e = z(e)), !e.isValid()))
                throw Error(`Bounds are not valid.`);
              var n = this._getBoundsCenterZoom(e, t);
              return this.setView(n.center, n.zoom, t);
            },
            fitWorld: function (e) {
              return this.fitBounds(
                [
                  [-90, -180],
                  [90, 180],
                ],
                e,
              );
            },
            panTo: function (e, t) {
              return this.setView(e, this._zoom, { pan: t });
            },
            panBy: function (e, t) {
              if (((e = P(e).round()), (t ||= {}), !e.x && !e.y))
                return this.fire(`moveend`);
              if (t.animate !== !0 && !this.getSize().contains(e))
                return (
                  this._resetView(
                    this.unproject(this.project(this.getCenter()).add(e)),
                    this.getZoom(),
                  ),
                  this
                );
              if (
                (this._panAnim ||
                  ((this._panAnim = new cn()),
                  this._panAnim.on(
                    {
                      step: this._onPanTransitionStep,
                      end: this._onPanTransitionEnd,
                    },
                    this,
                  )),
                t.noMoveStart || this.fire(`movestart`),
                t.animate !== !1)
              ) {
                bt(this._mapPane, `leaflet-pan-anim`);
                var n = this._getMapPanePos().subtract(e).round();
                this._panAnim.run(
                  this._mapPane,
                  n,
                  t.duration || 0.25,
                  t.easeLinearity,
                );
              } else (this._rawPanBy(e), this.fire(`move`).fire(`moveend`));
              return this;
            },
            flyTo: function (e, t, n) {
              if (((n ||= {}), n.animate === !1 || !q.any3d))
                return this.setView(e, t, n);
              this._stop();
              var r = this.project(this.getCenter()),
                i = this.project(e),
                a = this.getSize(),
                o = this._zoom;
              ((e = V(e)), (t = t === void 0 ? o : t));
              var s = Math.max(a.x, a.y),
                c = s * this.getZoomScale(o, t),
                l = i.distanceTo(r) || 1,
                u = 1.42,
                d = u * u;
              function f(e) {
                var t = e ? -1 : 1,
                  n = e ? c : s,
                  r = (c * c - s * s + t * d * d * l * l) / (2 * n * d * l),
                  i = Math.sqrt(r * r + 1) - r;
                return i < 1e-9 ? -18 : Math.log(i);
              }
              function p(e) {
                return (Math.exp(e) - Math.exp(-e)) / 2;
              }
              function m(e) {
                return (Math.exp(e) + Math.exp(-e)) / 2;
              }
              function h(e) {
                return p(e) / m(e);
              }
              var g = f(0);
              function _(e) {
                return s * (m(g) / m(g + u * e));
              }
              function v(e) {
                return (s * (m(g) * h(g + u * e) - p(g))) / d;
              }
              function y(e) {
                return 1 - (1 - e) ** 1.5;
              }
              var b = Date.now(),
                x = (f(1) - g) / u,
                S = n.duration ? 1e3 * n.duration : 1e3 * x * 0.8;
              function C() {
                var n = (Date.now() - b) / S,
                  a = y(n) * x;
                n <= 1
                  ? ((this._flyToFrame = T(C, this)),
                    this._move(
                      this.unproject(
                        r.add(i.subtract(r).multiplyBy(v(a) / l)),
                        o,
                      ),
                      this.getScaleZoom(s / _(a), o),
                      { flyTo: !0 },
                    ))
                  : this._move(e, t)._moveEnd(!0);
              }
              return (this._moveStart(!0, n.noMoveStart), C.call(this), this);
            },
            flyToBounds: function (e, t) {
              var n = this._getBoundsCenterZoom(e, t);
              return this.flyTo(n.center, n.zoom, t);
            },
            setMaxBounds: function (e) {
              return (
                (e = z(e)),
                this.listens(`moveend`, this._panInsideMaxBounds) &&
                  this.off(`moveend`, this._panInsideMaxBounds),
                e.isValid()
                  ? ((this.options.maxBounds = e),
                    this._loaded && this._panInsideMaxBounds(),
                    this.on(`moveend`, this._panInsideMaxBounds))
                  : ((this.options.maxBounds = null), this)
              );
            },
            setMinZoom: function (e) {
              var t = this.options.minZoom;
              return (
                (this.options.minZoom = e),
                this._loaded &&
                t !== e &&
                (this.fire(`zoomlevelschange`),
                this.getZoom() < this.options.minZoom)
                  ? this.setZoom(e)
                  : this
              );
            },
            setMaxZoom: function (e) {
              var t = this.options.maxZoom;
              return (
                (this.options.maxZoom = e),
                this._loaded &&
                t !== e &&
                (this.fire(`zoomlevelschange`),
                this.getZoom() > this.options.maxZoom)
                  ? this.setZoom(e)
                  : this
              );
            },
            panInsideBounds: function (e, t) {
              this._enforcingBounds = !0;
              var n = this.getCenter(),
                r = this._limitCenter(n, this._zoom, z(e));
              return (
                n.equals(r) || this.panTo(r, t),
                (this._enforcingBounds = !1),
                this
              );
            },
            panInside: function (e, t) {
              t ||= {};
              var n = P(t.paddingTopLeft || t.padding || [0, 0]),
                r = P(t.paddingBottomRight || t.padding || [0, 0]),
                i = this.project(this.getCenter()),
                a = this.project(e),
                o = this.getPixelBounds(),
                s = I([o.min.add(n), o.max.subtract(r)]),
                c = s.getSize();
              if (!s.contains(a)) {
                this._enforcingBounds = !0;
                var l = a.subtract(s.getCenter()),
                  u = s.extend(a).getSize().subtract(c);
                ((i.x += l.x < 0 ? -u.x : u.x),
                  (i.y += l.y < 0 ? -u.y : u.y),
                  this.panTo(this.unproject(i), t),
                  (this._enforcingBounds = !1));
              }
              return this;
            },
            invalidateSize: function (e) {
              if (!this._loaded) return this;
              e = n({ animate: !1, pan: !0 }, e === !0 ? { animate: !0 } : e);
              var t = this.getSize();
              ((this._sizeChanged = !0), (this._lastCenter = null));
              var r = this.getSize(),
                a = t.divideBy(2).round(),
                o = r.divideBy(2).round(),
                s = a.subtract(o);
              return !s.x && !s.y
                ? this
                : (e.animate && e.pan
                    ? this.panBy(s)
                    : (e.pan && this._rawPanBy(s),
                      this.fire(`move`),
                      e.debounceMoveend
                        ? (clearTimeout(this._sizeTimer),
                          (this._sizeTimer = setTimeout(
                            i(this.fire, this, `moveend`),
                            200,
                          )))
                        : this.fire(`moveend`)),
                  this.fire(`resize`, { oldSize: t, newSize: r }));
            },
            stop: function () {
              return (
                this.setZoom(this._limitZoom(this._zoom)),
                this.options.zoomSnap || this.fire(`viewreset`),
                this._stop()
              );
            },
            locate: function (e) {
              if (
                ((e = this._locateOptions = n({ timeout: 1e4, watch: !1 }, e)),
                !(`geolocation` in navigator))
              )
                return (
                  this._handleGeolocationError({
                    code: 0,
                    message: `Geolocation not supported.`,
                  }),
                  this
                );
              var t = i(this._handleGeolocationResponse, this),
                r = i(this._handleGeolocationError, this);
              return (
                e.watch
                  ? (this._locationWatchId =
                      navigator.geolocation.watchPosition(t, r, e))
                  : navigator.geolocation.getCurrentPosition(t, r, e),
                this
              );
            },
            stopLocate: function () {
              return (
                navigator.geolocation &&
                  navigator.geolocation.clearWatch &&
                  navigator.geolocation.clearWatch(this._locationWatchId),
                this._locateOptions && (this._locateOptions.setView = !1),
                this
              );
            },
            _handleGeolocationError: function (e) {
              if (this._container._leaflet_id) {
                var t = e.code,
                  n =
                    e.message ||
                    (t === 1
                      ? `permission denied`
                      : t === 2
                        ? `position unavailable`
                        : `timeout`);
                (this._locateOptions.setView &&
                  !this._loaded &&
                  this.fitWorld(),
                  this.fire(`locationerror`, {
                    code: t,
                    message: `Geolocation error: ` + n + `.`,
                  }));
              }
            },
            _handleGeolocationResponse: function (e) {
              if (this._container._leaflet_id) {
                var t = e.coords.latitude,
                  n = e.coords.longitude,
                  r = new B(t, n),
                  i = r.toBounds(e.coords.accuracy * 2),
                  a = this._locateOptions;
                if (a.setView) {
                  var o = this.getBoundsZoom(i);
                  this.setView(r, a.maxZoom ? Math.min(o, a.maxZoom) : o);
                }
                var s = { latlng: r, bounds: i, timestamp: e.timestamp };
                for (var c in e.coords)
                  typeof e.coords[c] == `number` && (s[c] = e.coords[c]);
                this.fire(`locationfound`, s);
              }
            },
            addHandler: function (e, t) {
              if (!t) return this;
              var n = (this[e] = new t(this));
              return (
                this._handlers.push(n),
                this.options[e] && n.enable(),
                this
              );
            },
            remove: function () {
              if (
                (this._initEvents(!0),
                this.options.maxBounds &&
                  this.off(`moveend`, this._panInsideMaxBounds),
                this._containerId !== this._container._leaflet_id)
              )
                throw Error(
                  `Map container is being reused by another instance`,
                );
              try {
                (delete this._container._leaflet_id, delete this._containerId);
              } catch {
                ((this._container._leaflet_id = void 0),
                  (this._containerId = void 0));
              }
              for (var e in (this._locationWatchId !== void 0 &&
                this.stopLocate(),
              this._stop(),
              ht(this._mapPane),
              this._clearControlPos && this._clearControlPos(),
              (this._resizeRequest &&= (E(this._resizeRequest), null)),
              this._clearHandlers(),
              this._loaded && this.fire(`unload`),
              this._layers))
                this._layers[e].remove();
              for (e in this._panes) ht(this._panes[e]);
              return (
                (this._layers = []),
                (this._panes = []),
                delete this._mapPane,
                delete this._renderer,
                this
              );
            },
            createPane: function (e, t) {
              var n = mt(
                `div`,
                `leaflet-pane` +
                  (e ? ` leaflet-` + e.replace(`Pane`, ``) + `-pane` : ``),
                t || this._mapPane,
              );
              return (e && (this._panes[e] = n), n);
            },
            getCenter: function () {
              return (
                this._checkIfLoaded(),
                this._lastCenter && !this._moved()
                  ? this._lastCenter.clone()
                  : this.layerPointToLatLng(this._getCenterLayerPoint())
              );
            },
            getZoom: function () {
              return this._zoom;
            },
            getBounds: function () {
              var e = this.getPixelBounds();
              return new R(
                this.unproject(e.getBottomLeft()),
                this.unproject(e.getTopRight()),
              );
            },
            getMinZoom: function () {
              return this.options.minZoom === void 0
                ? this._layersMinZoom || 0
                : this.options.minZoom;
            },
            getMaxZoom: function () {
              return this.options.maxZoom === void 0
                ? this._layersMaxZoom === void 0
                  ? 1 / 0
                  : this._layersMaxZoom
                : this.options.maxZoom;
            },
            getBoundsZoom: function (e, t, n) {
              ((e = z(e)), (n = P(n || [0, 0])));
              var r = this.getZoom() || 0,
                i = this.getMinZoom(),
                a = this.getMaxZoom(),
                o = e.getNorthWest(),
                s = e.getSouthEast(),
                c = this.getSize().subtract(n),
                l = I(this.project(s, r), this.project(o, r)).getSize(),
                u = q.any3d ? this.options.zoomSnap : 1,
                d = c.x / l.x,
                f = c.y / l.y,
                p = t ? Math.max(d, f) : Math.min(d, f);
              return (
                (r = this.getScaleZoom(p, r)),
                u &&
                  ((r = Math.round(r / (u / 100)) * (u / 100)),
                  (r = t ? Math.ceil(r / u) * u : Math.floor(r / u) * u)),
                Math.max(i, Math.min(a, r))
              );
            },
            getSize: function () {
              return (
                (!this._size || this._sizeChanged) &&
                  ((this._size = new M(
                    this._container.clientWidth || 0,
                    this._container.clientHeight || 0,
                  )),
                  (this._sizeChanged = !1)),
                this._size.clone()
              );
            },
            getPixelBounds: function (e, t) {
              var n = this._getTopLeftPoint(e, t);
              return new F(n, n.add(this.getSize()));
            },
            getPixelOrigin: function () {
              return (this._checkIfLoaded(), this._pixelOrigin);
            },
            getPixelWorldBounds: function (e) {
              return this.options.crs.getProjectedBounds(
                e === void 0 ? this.getZoom() : e,
              );
            },
            getPane: function (e) {
              return typeof e == `string` ? this._panes[e] : e;
            },
            getPanes: function () {
              return this._panes;
            },
            getContainer: function () {
              return this._container;
            },
            getZoomScale: function (e, t) {
              var n = this.options.crs;
              return (
                (t = t === void 0 ? this._zoom : t),
                n.scale(e) / n.scale(t)
              );
            },
            getScaleZoom: function (e, t) {
              var n = this.options.crs;
              t = t === void 0 ? this._zoom : t;
              var r = n.zoom(e * n.scale(t));
              return isNaN(r) ? 1 / 0 : r;
            },
            project: function (e, t) {
              return (
                (t = t === void 0 ? this._zoom : t),
                this.options.crs.latLngToPoint(V(e), t)
              );
            },
            unproject: function (e, t) {
              return (
                (t = t === void 0 ? this._zoom : t),
                this.options.crs.pointToLatLng(P(e), t)
              );
            },
            layerPointToLatLng: function (e) {
              var t = P(e).add(this.getPixelOrigin());
              return this.unproject(t);
            },
            latLngToLayerPoint: function (e) {
              return this.project(V(e))
                ._round()
                ._subtract(this.getPixelOrigin());
            },
            wrapLatLng: function (e) {
              return this.options.crs.wrapLatLng(V(e));
            },
            wrapLatLngBounds: function (e) {
              return this.options.crs.wrapLatLngBounds(z(e));
            },
            distance: function (e, t) {
              return this.options.crs.distance(V(e), V(t));
            },
            containerPointToLayerPoint: function (e) {
              return P(e).subtract(this._getMapPanePos());
            },
            layerPointToContainerPoint: function (e) {
              return P(e).add(this._getMapPanePos());
            },
            containerPointToLatLng: function (e) {
              var t = this.containerPointToLayerPoint(P(e));
              return this.layerPointToLatLng(t);
            },
            latLngToContainerPoint: function (e) {
              return this.layerPointToContainerPoint(
                this.latLngToLayerPoint(V(e)),
              );
            },
            mouseEventToContainerPoint: function (e) {
              return nn(e, this._container);
            },
            mouseEventToLayerPoint: function (e) {
              return this.containerPointToLayerPoint(
                this.mouseEventToContainerPoint(e),
              );
            },
            mouseEventToLatLng: function (e) {
              return this.layerPointToLatLng(this.mouseEventToLayerPoint(e));
            },
            _initContainer: function (e) {
              var t = (this._container = ft(e));
              if (!t) throw Error(`Map container not found.`);
              if (t._leaflet_id)
                throw Error(`Map container is already initialized.`);
              (Ut(t, `scroll`, this._onScroll, this),
                (this._containerId = o(t)));
            },
            _initLayout: function () {
              var e = this._container;
              ((this._fadeAnimated = this.options.fadeAnimation && q.any3d),
                bt(
                  e,
                  `leaflet-container` +
                    (q.touch ? ` leaflet-touch` : ``) +
                    (q.retina ? ` leaflet-retina` : ``) +
                    (q.ielt9 ? ` leaflet-oldie` : ``) +
                    (q.safari ? ` leaflet-safari` : ``) +
                    (this._fadeAnimated ? ` leaflet-fade-anim` : ``),
                ));
              var t = pt(e, `position`);
              (t !== `absolute` &&
                t !== `relative` &&
                t !== `fixed` &&
                t !== `sticky` &&
                (e.style.position = `relative`),
                this._initPanes(),
                this._initControlPos && this._initControlPos());
            },
            _initPanes: function () {
              var e = (this._panes = {});
              ((this._paneRenderers = {}),
                (this._mapPane = this.createPane(`mapPane`, this._container)),
                Ot(this._mapPane, new M(0, 0)),
                this.createPane(`tilePane`),
                this.createPane(`overlayPane`),
                this.createPane(`shadowPane`),
                this.createPane(`markerPane`),
                this.createPane(`tooltipPane`),
                this.createPane(`popupPane`),
                this.options.markerZoomAnimation ||
                  (bt(e.markerPane, `leaflet-zoom-hide`),
                  bt(e.shadowPane, `leaflet-zoom-hide`)));
            },
            _resetView: function (e, t, n) {
              Ot(this._mapPane, new M(0, 0));
              var r = !this._loaded;
              ((this._loaded = !0),
                (t = this._limitZoom(t)),
                this.fire(`viewprereset`));
              var i = this._zoom !== t;
              (this._moveStart(i, n)._move(e, t)._moveEnd(i),
                this.fire(`viewreset`),
                r && this.fire(`load`));
            },
            _moveStart: function (e, t) {
              return (
                e && this.fire(`zoomstart`),
                t || this.fire(`movestart`),
                this
              );
            },
            _move: function (e, t, n, r) {
              t === void 0 && (t = this._zoom);
              var i = this._zoom !== t;
              return (
                (this._zoom = t),
                (this._lastCenter = e),
                (this._pixelOrigin = this._getNewPixelOrigin(e)),
                r
                  ? n && n.pinch && this.fire(`zoom`, n)
                  : ((i || (n && n.pinch)) && this.fire(`zoom`, n),
                    this.fire(`move`, n)),
                this
              );
            },
            _moveEnd: function (e) {
              return (e && this.fire(`zoomend`), this.fire(`moveend`));
            },
            _stop: function () {
              return (
                E(this._flyToFrame),
                this._panAnim && this._panAnim.stop(),
                this
              );
            },
            _rawPanBy: function (e) {
              Ot(this._mapPane, this._getMapPanePos().subtract(e));
            },
            _getZoomSpan: function () {
              return this.getMaxZoom() - this.getMinZoom();
            },
            _panInsideMaxBounds: function () {
              this._enforcingBounds ||
                this.panInsideBounds(this.options.maxBounds);
            },
            _checkIfLoaded: function () {
              if (!this._loaded) throw Error(`Set map center and zoom first.`);
            },
            _initEvents: function (e) {
              ((this._targets = {}),
                (this._targets[o(this._container)] = this));
              var t = e ? Gt : Ut;
              (t(
                this._container,
                `click dblclick mousedown mouseup mouseover mouseout mousemove contextmenu keypress keydown keyup`,
                this._handleDOMEvent,
                this,
              ),
                this.options.trackResize &&
                  t(window, `resize`, this._onResize, this),
                q.any3d &&
                  this.options.transform3DLimit &&
                  (e ? this.off : this.on).call(
                    this,
                    `moveend`,
                    this._onMoveEnd,
                  ));
            },
            _onResize: function () {
              (E(this._resizeRequest),
                (this._resizeRequest = T(function () {
                  this.invalidateSize({ debounceMoveend: !0 });
                }, this)));
            },
            _onScroll: function () {
              ((this._container.scrollTop = 0),
                (this._container.scrollLeft = 0));
            },
            _onMoveEnd: function () {
              var e = this._getMapPanePos();
              Math.max(Math.abs(e.x), Math.abs(e.y)) >=
                this.options.transform3DLimit &&
                this._resetView(this.getCenter(), this.getZoom());
            },
            _findEventTargets: function (e, t) {
              for (
                var n = [],
                  r,
                  i = t === `mouseout` || t === `mouseover`,
                  a = e.target || e.srcElement,
                  s = !1;
                a;
              ) {
                if (
                  ((r = this._targets[o(a)]),
                  r &&
                    (t === `click` || t === `preclick`) &&
                    this._draggableMoved(r))
                ) {
                  s = !0;
                  break;
                }
                if (
                  (r &&
                    r.listens(t, !0) &&
                    ((i && !on(a, e)) || (n.push(r), i))) ||
                  a === this._container
                )
                  break;
                a = a.parentNode;
              }
              return (
                !n.length && !s && !i && this.listens(t, !0) && (n = [this]),
                n
              );
            },
            _isClickDisabled: function (e) {
              for (; e && e !== this._container;) {
                if (e._leaflet_disable_click) return !0;
                e = e.parentNode;
              }
            },
            _handleDOMEvent: function (e) {
              var t = e.target || e.srcElement;
              if (!(
                !this._loaded ||
                t._leaflet_disable_events ||
                (e.type === `click` && this._isClickDisabled(t))
              )) {
                var n = e.type;
                (n === `mousedown` && Rt(t), this._fireDOMEvent(e, n));
              }
            },
            _mouseEvents: [
              `click`,
              `dblclick`,
              `mouseover`,
              `mouseout`,
              `contextmenu`,
            ],
            _fireDOMEvent: function (e, t, r) {
              if (e.type === `click`) {
                var i = n({}, e);
                ((i.type = `preclick`), this._fireDOMEvent(i, i.type, r));
              }
              var a = this._findEventTargets(e, t);
              if (r) {
                for (var o = [], s = 0; s < r.length; s++)
                  r[s].listens(t, !0) && o.push(r[s]);
                a = o.concat(a);
              }
              if (a.length) {
                t === `contextmenu` && $t(e);
                var c = a[0],
                  l = { originalEvent: e };
                if (
                  e.type !== `keypress` &&
                  e.type !== `keydown` &&
                  e.type !== `keyup`
                ) {
                  var u = c.getLatLng && (!c._radius || c._radius <= 10);
                  ((l.containerPoint = u
                    ? this.latLngToContainerPoint(c.getLatLng())
                    : this.mouseEventToContainerPoint(e)),
                    (l.layerPoint = this.containerPointToLayerPoint(
                      l.containerPoint,
                    )),
                    (l.latlng = u
                      ? c.getLatLng()
                      : this.layerPointToLatLng(l.layerPoint)));
                }
                for (s = 0; s < a.length; s++)
                  if (
                    (a[s].fire(t, l, !0),
                    l.originalEvent._stopped ||
                      (a[s].options.bubblingMouseEvents === !1 &&
                        v(this._mouseEvents, t) !== -1))
                  )
                    return;
              }
            },
            _draggableMoved: function (e) {
              return (
                (e = e.dragging && e.dragging.enabled() ? e : this),
                (e.dragging && e.dragging.moved()) ||
                  (this.boxZoom && this.boxZoom.moved())
              );
            },
            _clearHandlers: function () {
              for (var e = 0, t = this._handlers.length; e < t; e++)
                this._handlers[e].disable();
            },
            whenReady: function (e, t) {
              return (
                this._loaded
                  ? e.call(t || this, { target: this })
                  : this.on(`load`, e, t),
                this
              );
            },
            _getMapPanePos: function () {
              return kt(this._mapPane) || new M(0, 0);
            },
            _moved: function () {
              var e = this._getMapPanePos();
              return e && !e.equals([0, 0]);
            },
            _getTopLeftPoint: function (e, t) {
              return (
                e && t !== void 0
                  ? this._getNewPixelOrigin(e, t)
                  : this.getPixelOrigin()
              ).subtract(this._getMapPanePos());
            },
            _getNewPixelOrigin: function (e, t) {
              var n = this.getSize()._divideBy(2);
              return this.project(e, t)
                ._subtract(n)
                ._add(this._getMapPanePos())
                ._round();
            },
            _latLngToNewLayerPoint: function (e, t, n) {
              var r = this._getNewPixelOrigin(n, t);
              return this.project(e, t)._subtract(r);
            },
            _latLngBoundsToNewLayerBounds: function (e, t, n) {
              var r = this._getNewPixelOrigin(n, t);
              return I([
                this.project(e.getSouthWest(), t)._subtract(r),
                this.project(e.getNorthWest(), t)._subtract(r),
                this.project(e.getSouthEast(), t)._subtract(r),
                this.project(e.getNorthEast(), t)._subtract(r),
              ]);
            },
            _getCenterLayerPoint: function () {
              return this.containerPointToLayerPoint(
                this.getSize()._divideBy(2),
              );
            },
            _getCenterOffset: function (e) {
              return this.latLngToLayerPoint(e).subtract(
                this._getCenterLayerPoint(),
              );
            },
            _limitCenter: function (e, t, n) {
              if (!n) return e;
              var r = this.project(e, t),
                i = this.getSize().divideBy(2),
                a = new F(r.subtract(i), r.add(i)),
                o = this._getBoundsOffset(a, n, t);
              return Math.abs(o.x) <= 1 && Math.abs(o.y) <= 1
                ? e
                : this.unproject(r.add(o), t);
            },
            _limitOffset: function (e, t) {
              if (!t) return e;
              var n = this.getPixelBounds(),
                r = new F(n.min.add(e), n.max.add(e));
              return e.add(this._getBoundsOffset(r, t));
            },
            _getBoundsOffset: function (e, t, n) {
              var r = I(
                  this.project(t.getNorthEast(), n),
                  this.project(t.getSouthWest(), n),
                ),
                i = r.min.subtract(e.min),
                a = r.max.subtract(e.max);
              return new M(this._rebound(i.x, -a.x), this._rebound(i.y, -a.y));
            },
            _rebound: function (e, t) {
              return e + t > 0
                ? Math.round(e - t) / 2
                : Math.max(0, Math.ceil(e)) - Math.max(0, Math.floor(t));
            },
            _limitZoom: function (e) {
              var t = this.getMinZoom(),
                n = this.getMaxZoom(),
                r = q.any3d ? this.options.zoomSnap : 1;
              return (
                r && (e = Math.round(e / r) * r),
                Math.max(t, Math.min(n, e))
              );
            },
            _onPanTransitionStep: function () {
              this.fire(`move`);
            },
            _onPanTransitionEnd: function () {
              (xt(this._mapPane, `leaflet-pan-anim`), this.fire(`moveend`));
            },
            _tryAnimatedPan: function (e, t) {
              var n = this._getCenterOffset(e)._trunc();
              return (t && t.animate) !== !0 && !this.getSize().contains(n)
                ? !1
                : (this.panBy(n, t), !0);
            },
            _createAnimProxy: function () {
              var e = (this._proxy = mt(
                `div`,
                `leaflet-proxy leaflet-zoom-animated`,
              ));
              (this._panes.mapPane.appendChild(e),
                this.on(
                  `zoomanim`,
                  function (e) {
                    var t = lt,
                      n = this._proxy.style[t];
                    (Dt(
                      this._proxy,
                      this.project(e.center, e.zoom),
                      this.getZoomScale(e.zoom, 1),
                    ),
                      n === this._proxy.style[t] &&
                        this._animatingZoom &&
                        this._onZoomTransitionEnd());
                  },
                  this,
                ),
                this.on(`load moveend`, this._animMoveEnd, this),
                this._on(`unload`, this._destroyAnimProxy, this));
            },
            _destroyAnimProxy: function () {
              (ht(this._proxy),
                this.off(`load moveend`, this._animMoveEnd, this),
                delete this._proxy);
            },
            _animMoveEnd: function () {
              var e = this.getCenter(),
                t = this.getZoom();
              Dt(this._proxy, this.project(e, t), this.getZoomScale(t, 1));
            },
            _catchTransitionEnd: function (e) {
              this._animatingZoom &&
                e.propertyName.indexOf(`transform`) >= 0 &&
                this._onZoomTransitionEnd();
            },
            _nothingToAnimate: function () {
              return !this._container.getElementsByClassName(
                `leaflet-zoom-animated`,
              ).length;
            },
            _tryAnimatedZoom: function (e, t, n) {
              if (this._animatingZoom) return !0;
              if (
                ((n ||= {}),
                !this._zoomAnimated ||
                  n.animate === !1 ||
                  this._nothingToAnimate() ||
                  Math.abs(t - this._zoom) >
                    this.options.zoomAnimationThreshold)
              )
                return !1;
              var r = this.getZoomScale(t),
                i = this._getCenterOffset(e)._divideBy(1 - 1 / r);
              return n.animate !== !0 && !this.getSize().contains(i)
                ? !1
                : (T(function () {
                    this._moveStart(!0, n.noMoveStart || !1)._animateZoom(
                      e,
                      t,
                      !0,
                    );
                  }, this),
                  !0);
            },
            _animateZoom: function (e, t, n, r) {
              this._mapPane &&
                (n &&
                  ((this._animatingZoom = !0),
                  (this._animateToCenter = e),
                  (this._animateToZoom = t),
                  bt(this._mapPane, `leaflet-zoom-anim`)),
                this.fire(`zoomanim`, { center: e, zoom: t, noUpdate: r }),
                (this._tempFireZoomEvent ||=
                  this._zoom !== this._animateToZoom),
                this._move(
                  this._animateToCenter,
                  this._animateToZoom,
                  void 0,
                  !0,
                ),
                setTimeout(i(this._onZoomTransitionEnd, this), 250));
            },
            _onZoomTransitionEnd: function () {
              this._animatingZoom &&
                (this._mapPane && xt(this._mapPane, `leaflet-zoom-anim`),
                (this._animatingZoom = !1),
                this._move(
                  this._animateToCenter,
                  this._animateToZoom,
                  void 0,
                  !0,
                ),
                this._tempFireZoomEvent && this.fire(`zoom`),
                delete this._tempFireZoomEvent,
                this.fire(`move`),
                this._moveEnd(!0));
            },
          });
        function un(e, t) {
          return new ln(e, t);
        }
        var dn = O.extend({
            options: { position: `topright` },
            initialize: function (e) {
              p(this, e);
            },
            getPosition: function () {
              return this.options.position;
            },
            setPosition: function (e) {
              var t = this._map;
              return (
                t && t.removeControl(this),
                (this.options.position = e),
                t && t.addControl(this),
                this
              );
            },
            getContainer: function () {
              return this._container;
            },
            addTo: function (e) {
              (this.remove(), (this._map = e));
              var t = (this._container = this.onAdd(e)),
                n = this.getPosition(),
                r = e._controlCorners[n];
              return (
                bt(t, `leaflet-control`),
                n.indexOf(`bottom`) === -1
                  ? r.appendChild(t)
                  : r.insertBefore(t, r.firstChild),
                this._map.on(`unload`, this.remove, this),
                this
              );
            },
            remove: function () {
              return (
                (this._map &&=
                  (ht(this._container),
                  this.onRemove && this.onRemove(this._map),
                  this._map.off(`unload`, this.remove, this),
                  null)),
                this
              );
            },
            _refocusOnMap: function (e) {
              this._map &&
                e &&
                e.screenX > 0 &&
                e.screenY > 0 &&
                this._map.getContainer().focus();
            },
          }),
          fn = function (e) {
            return new dn(e);
          };
        ln.include({
          addControl: function (e) {
            return (e.addTo(this), this);
          },
          removeControl: function (e) {
            return (e.remove(), this);
          },
          _initControlPos: function () {
            var e = (this._controlCorners = {}),
              t = `leaflet-`,
              n = (this._controlContainer = mt(
                `div`,
                t + `control-container`,
                this._container,
              ));
            function r(r, i) {
              var a = t + r + ` ` + t + i;
              e[r + i] = mt(`div`, a, n);
            }
            (r(`top`, `left`),
              r(`top`, `right`),
              r(`bottom`, `left`),
              r(`bottom`, `right`));
          },
          _clearControlPos: function () {
            for (var e in this._controlCorners) ht(this._controlCorners[e]);
            (ht(this._controlContainer),
              delete this._controlCorners,
              delete this._controlContainer);
          },
        });
        var pn = dn.extend({
            options: {
              collapsed: !0,
              position: `topright`,
              autoZIndex: !0,
              hideSingleBase: !1,
              sortLayers: !1,
              sortFunction: function (e, t, n, r) {
                return n < r ? -1 : +(r < n);
              },
            },
            initialize: function (e, t, n) {
              for (var r in (p(this, n),
              (this._layerControlInputs = []),
              (this._layers = []),
              (this._lastZIndex = 0),
              (this._handlingClick = !1),
              (this._preventClick = !1),
              e))
                this._addLayer(e[r], r);
              for (r in t) this._addLayer(t[r], r, !0);
            },
            onAdd: function (e) {
              (this._initLayout(),
                this._update(),
                (this._map = e),
                e.on(`zoomend`, this._checkDisabledLayers, this));
              for (var t = 0; t < this._layers.length; t++)
                this._layers[t].layer.on(
                  `add remove`,
                  this._onLayerChange,
                  this,
                );
              return this._container;
            },
            addTo: function (e) {
              return (
                dn.prototype.addTo.call(this, e),
                this._expandIfNotCollapsed()
              );
            },
            onRemove: function () {
              this._map.off(`zoomend`, this._checkDisabledLayers, this);
              for (var e = 0; e < this._layers.length; e++)
                this._layers[e].layer.off(
                  `add remove`,
                  this._onLayerChange,
                  this,
                );
            },
            addBaseLayer: function (e, t) {
              return (this._addLayer(e, t), this._map ? this._update() : this);
            },
            addOverlay: function (e, t) {
              return (
                this._addLayer(e, t, !0),
                this._map ? this._update() : this
              );
            },
            removeLayer: function (e) {
              e.off(`add remove`, this._onLayerChange, this);
              var t = this._getLayer(o(e));
              return (
                t && this._layers.splice(this._layers.indexOf(t), 1),
                this._map ? this._update() : this
              );
            },
            expand: function () {
              (bt(this._container, `leaflet-control-layers-expanded`),
                (this._section.style.height = null));
              var e = this._map.getSize().y - (this._container.offsetTop + 50);
              return (
                e < this._section.clientHeight
                  ? (bt(this._section, `leaflet-control-layers-scrollbar`),
                    (this._section.style.height = e + `px`))
                  : xt(this._section, `leaflet-control-layers-scrollbar`),
                this._checkDisabledLayers(),
                this
              );
            },
            collapse: function () {
              return (
                xt(this._container, `leaflet-control-layers-expanded`),
                this
              );
            },
            _initLayout: function () {
              var e = `leaflet-control-layers`,
                t = (this._container = mt(`div`, e)),
                n = this.options.collapsed;
              (t.setAttribute(`aria-haspopup`, !0), Qt(t), Zt(t));
              var r = (this._section = mt(`section`, e + `-list`));
              n &&
                (this._map.on(`click`, this.collapse, this),
                Ut(
                  t,
                  { mouseenter: this._expandSafely, mouseleave: this.collapse },
                  this,
                ));
              var i = (this._layersLink = mt(`a`, e + `-toggle`, t));
              ((i.href = `#`),
                (i.title = `Layers`),
                i.setAttribute(`role`, `button`),
                Ut(
                  i,
                  {
                    keydown: function (e) {
                      e.keyCode === 13 && this._expandSafely();
                    },
                    click: function (e) {
                      ($t(e), this._expandSafely());
                    },
                  },
                  this,
                ),
                n || this.expand(),
                (this._baseLayersList = mt(`div`, e + `-base`, r)),
                (this._separator = mt(`div`, e + `-separator`, r)),
                (this._overlaysList = mt(`div`, e + `-overlays`, r)),
                t.appendChild(r));
            },
            _getLayer: function (e) {
              for (var t = 0; t < this._layers.length; t++)
                if (this._layers[t] && o(this._layers[t].layer) === e)
                  return this._layers[t];
            },
            _addLayer: function (e, t, n) {
              (this._map && e.on(`add remove`, this._onLayerChange, this),
                this._layers.push({ layer: e, name: t, overlay: n }),
                this.options.sortLayers &&
                  this._layers.sort(
                    i(function (e, t) {
                      return this.options.sortFunction(
                        e.layer,
                        t.layer,
                        e.name,
                        t.name,
                      );
                    }, this),
                  ),
                this.options.autoZIndex &&
                  e.setZIndex &&
                  (this._lastZIndex++, e.setZIndex(this._lastZIndex)),
                this._expandIfNotCollapsed());
            },
            _update: function () {
              if (!this._container) return this;
              (gt(this._baseLayersList),
                gt(this._overlaysList),
                (this._layerControlInputs = []));
              var e,
                t,
                n,
                r,
                i = 0;
              for (n = 0; n < this._layers.length; n++)
                ((r = this._layers[n]),
                  this._addItem(r),
                  (t ||= r.overlay),
                  (e ||= !r.overlay),
                  (i += +!r.overlay));
              return (
                this.options.hideSingleBase &&
                  ((e &&= i > 1),
                  (this._baseLayersList.style.display = e ? `` : `none`)),
                (this._separator.style.display = t && e ? `` : `none`),
                this
              );
            },
            _onLayerChange: function (e) {
              this._handlingClick || this._update();
              var t = this._getLayer(o(e.target)),
                n = t.overlay
                  ? e.type === `add`
                    ? `overlayadd`
                    : `overlayremove`
                  : e.type === `add`
                    ? `baselayerchange`
                    : null;
              n && this._map.fire(n, t);
            },
            _createRadioElement: function (e, t) {
              var n =
                  `<input type="radio" class="leaflet-control-layers-selector" name="` +
                  e +
                  `"` +
                  (t ? ` checked="checked"` : ``) +
                  `/>`,
                r = document.createElement(`div`);
              return ((r.innerHTML = n), r.firstChild);
            },
            _addItem: function (e) {
              var t = document.createElement(`label`),
                n = this._map.hasLayer(e.layer),
                r;
              (e.overlay
                ? ((r = document.createElement(`input`)),
                  (r.type = `checkbox`),
                  (r.className = `leaflet-control-layers-selector`),
                  (r.defaultChecked = n))
                : (r = this._createRadioElement(
                    `leaflet-base-layers_` + o(this),
                    n,
                  )),
                this._layerControlInputs.push(r),
                (r.layerId = o(e.layer)),
                Ut(r, `click`, this._onInputClick, this));
              var i = document.createElement(`span`);
              i.innerHTML = ` ` + e.name;
              var a = document.createElement(`span`);
              return (
                t.appendChild(a),
                a.appendChild(r),
                a.appendChild(i),
                (e.overlay
                  ? this._overlaysList
                  : this._baseLayersList
                ).appendChild(t),
                this._checkDisabledLayers(),
                t
              );
            },
            _onInputClick: function () {
              if (!this._preventClick) {
                var e = this._layerControlInputs,
                  t,
                  n,
                  r = [],
                  i = [];
                this._handlingClick = !0;
                for (var a = e.length - 1; a >= 0; a--)
                  ((t = e[a]),
                    (n = this._getLayer(t.layerId).layer),
                    t.checked ? r.push(n) : t.checked || i.push(n));
                for (a = 0; a < i.length; a++)
                  this._map.hasLayer(i[a]) && this._map.removeLayer(i[a]);
                for (a = 0; a < r.length; a++)
                  this._map.hasLayer(r[a]) || this._map.addLayer(r[a]);
                ((this._handlingClick = !1), this._refocusOnMap());
              }
            },
            _checkDisabledLayers: function () {
              for (
                var e = this._layerControlInputs,
                  t,
                  n,
                  r = this._map.getZoom(),
                  i = e.length - 1;
                i >= 0;
                i--
              )
                ((t = e[i]),
                  (n = this._getLayer(t.layerId).layer),
                  (t.disabled =
                    (n.options.minZoom !== void 0 && r < n.options.minZoom) ||
                    (n.options.maxZoom !== void 0 && r > n.options.maxZoom)));
            },
            _expandIfNotCollapsed: function () {
              return (
                this._map && !this.options.collapsed && this.expand(),
                this
              );
            },
            _expandSafely: function () {
              var e = this._section;
              ((this._preventClick = !0), Ut(e, `click`, $t), this.expand());
              var t = this;
              setTimeout(function () {
                (Gt(e, `click`, $t), (t._preventClick = !1));
              });
            },
          }),
          mn = function (e, t, n) {
            return new pn(e, t, n);
          },
          hn = dn.extend({
            options: {
              position: `topleft`,
              zoomInText: `<span aria-hidden="true">+</span>`,
              zoomInTitle: `Zoom in`,
              zoomOutText: `<span aria-hidden="true">&#x2212;</span>`,
              zoomOutTitle: `Zoom out`,
            },
            onAdd: function (e) {
              var t = `leaflet-control-zoom`,
                n = mt(`div`, t + ` leaflet-bar`),
                r = this.options;
              return (
                (this._zoomInButton = this._createButton(
                  r.zoomInText,
                  r.zoomInTitle,
                  t + `-in`,
                  n,
                  this._zoomIn,
                )),
                (this._zoomOutButton = this._createButton(
                  r.zoomOutText,
                  r.zoomOutTitle,
                  t + `-out`,
                  n,
                  this._zoomOut,
                )),
                this._updateDisabled(),
                e.on(`zoomend zoomlevelschange`, this._updateDisabled, this),
                n
              );
            },
            onRemove: function (e) {
              e.off(`zoomend zoomlevelschange`, this._updateDisabled, this);
            },
            disable: function () {
              return ((this._disabled = !0), this._updateDisabled(), this);
            },
            enable: function () {
              return ((this._disabled = !1), this._updateDisabled(), this);
            },
            _zoomIn: function (e) {
              !this._disabled &&
                this._map._zoom < this._map.getMaxZoom() &&
                this._map.zoomIn(
                  this._map.options.zoomDelta * (e.shiftKey ? 3 : 1),
                );
            },
            _zoomOut: function (e) {
              !this._disabled &&
                this._map._zoom > this._map.getMinZoom() &&
                this._map.zoomOut(
                  this._map.options.zoomDelta * (e.shiftKey ? 3 : 1),
                );
            },
            _createButton: function (e, t, n, r, i) {
              var a = mt(`a`, n, r);
              return (
                (a.innerHTML = e),
                (a.href = `#`),
                (a.title = t),
                a.setAttribute(`role`, `button`),
                a.setAttribute(`aria-label`, t),
                Qt(a),
                Ut(a, `click`, en),
                Ut(a, `click`, i, this),
                Ut(a, `click`, this._refocusOnMap, this),
                a
              );
            },
            _updateDisabled: function () {
              var e = this._map,
                t = `leaflet-disabled`;
              (xt(this._zoomInButton, t),
                xt(this._zoomOutButton, t),
                this._zoomInButton.setAttribute(`aria-disabled`, `false`),
                this._zoomOutButton.setAttribute(`aria-disabled`, `false`),
                (this._disabled || e._zoom === e.getMinZoom()) &&
                  (bt(this._zoomOutButton, t),
                  this._zoomOutButton.setAttribute(`aria-disabled`, `true`)),
                (this._disabled || e._zoom === e.getMaxZoom()) &&
                  (bt(this._zoomInButton, t),
                  this._zoomInButton.setAttribute(`aria-disabled`, `true`)));
            },
          });
        (ln.mergeOptions({ zoomControl: !0 }),
          ln.addInitHook(function () {
            this.options.zoomControl &&
              ((this.zoomControl = new hn()),
              this.addControl(this.zoomControl));
          }));
        var gn = function (e) {
            return new hn(e);
          },
          _n = dn.extend({
            options: {
              position: `bottomleft`,
              maxWidth: 100,
              metric: !0,
              imperial: !0,
            },
            onAdd: function (e) {
              var t = `leaflet-control-scale`,
                n = mt(`div`, t),
                r = this.options;
              return (
                this._addScales(r, t + `-line`, n),
                e.on(r.updateWhenIdle ? `moveend` : `move`, this._update, this),
                e.whenReady(this._update, this),
                n
              );
            },
            onRemove: function (e) {
              e.off(
                this.options.updateWhenIdle ? `moveend` : `move`,
                this._update,
                this,
              );
            },
            _addScales: function (e, t, n) {
              (e.metric && (this._mScale = mt(`div`, t, n)),
                e.imperial && (this._iScale = mt(`div`, t, n)));
            },
            _update: function () {
              var e = this._map,
                t = e.getSize().y / 2,
                n = e.distance(
                  e.containerPointToLatLng([0, t]),
                  e.containerPointToLatLng([this.options.maxWidth, t]),
                );
              this._updateScales(n);
            },
            _updateScales: function (e) {
              (this.options.metric && e && this._updateMetric(e),
                this.options.imperial && e && this._updateImperial(e));
            },
            _updateMetric: function (e) {
              var t = this._getRoundNum(e),
                n = t < 1e3 ? t + ` m` : t / 1e3 + ` km`;
              this._updateScale(this._mScale, n, t / e);
            },
            _updateImperial: function (e) {
              var t = e * 3.2808399,
                n,
                r,
                i;
              t > 5280
                ? ((n = t / 5280),
                  (r = this._getRoundNum(n)),
                  this._updateScale(this._iScale, r + ` mi`, r / n))
                : ((i = this._getRoundNum(t)),
                  this._updateScale(this._iScale, i + ` ft`, i / t));
            },
            _updateScale: function (e, t, n) {
              ((e.style.width = Math.round(this.options.maxWidth * n) + `px`),
                (e.innerHTML = t));
            },
            _getRoundNum: function (e) {
              var t = 10 ** ((Math.floor(e) + ``).length - 1),
                n = e / t;
              return (
                (n = n >= 10 ? 10 : n >= 5 ? 5 : n >= 3 ? 3 : n >= 2 ? 2 : 1),
                t * n
              );
            },
          }),
          vn = function (e) {
            return new _n(e);
          },
          yn = dn.extend({
            options: {
              position: `bottomright`,
              prefix:
                `<a href="https://leafletjs.com" title="A JavaScript library for interactive maps">` +
                (q.inlineSvg
                  ? `<svg aria-hidden="true" xmlns="http://www.w3.org/2000/svg" width="12" height="8" viewBox="0 0 12 8" class="leaflet-attribution-flag"><path fill="#4C7BE1" d="M0 0h12v4H0z"/><path fill="#FFD500" d="M0 4h12v3H0z"/><path fill="#E0BC00" d="M0 7h12v1H0z"/></svg> `
                  : ``) +
                `Leaflet</a>`,
            },
            initialize: function (e) {
              (p(this, e), (this._attributions = {}));
            },
            onAdd: function (e) {
              for (var t in ((e.attributionControl = this),
              (this._container = mt(`div`, `leaflet-control-attribution`)),
              Qt(this._container),
              e._layers))
                e._layers[t].getAttribution &&
                  this.addAttribution(e._layers[t].getAttribution());
              return (
                this._update(),
                e.on(`layeradd`, this._addAttribution, this),
                this._container
              );
            },
            onRemove: function (e) {
              e.off(`layeradd`, this._addAttribution, this);
            },
            _addAttribution: function (e) {
              e.layer.getAttribution &&
                (this.addAttribution(e.layer.getAttribution()),
                e.layer.once(
                  `remove`,
                  function () {
                    this.removeAttribution(e.layer.getAttribution());
                  },
                  this,
                ));
            },
            setPrefix: function (e) {
              return ((this.options.prefix = e), this._update(), this);
            },
            addAttribution: function (e) {
              return (
                e &&
                  (this._attributions[e] || (this._attributions[e] = 0),
                  this._attributions[e]++,
                  this._update()),
                this
              );
            },
            removeAttribution: function (e) {
              return (
                e &&
                  this._attributions[e] &&
                  (this._attributions[e]--, this._update()),
                this
              );
            },
            _update: function () {
              if (this._map) {
                var e = [];
                for (var t in this._attributions)
                  this._attributions[t] && e.push(t);
                var n = [];
                (this.options.prefix && n.push(this.options.prefix),
                  e.length && n.push(e.join(`, `)),
                  (this._container.innerHTML = n.join(
                    ` <span aria-hidden="true">|</span> `,
                  )));
              }
            },
          });
        (ln.mergeOptions({ attributionControl: !0 }),
          ln.addInitHook(function () {
            this.options.attributionControl && new yn().addTo(this);
          }),
          (dn.Layers = pn),
          (dn.Zoom = hn),
          (dn.Scale = _n),
          (dn.Attribution = yn),
          (fn.layers = mn),
          (fn.zoom = gn),
          (fn.scale = vn),
          (fn.attribution = function (e) {
            return new yn(e);
          }));
        var bn = O.extend({
          initialize: function (e) {
            this._map = e;
          },
          enable: function () {
            return (
              this._enabled || ((this._enabled = !0), this.addHooks()),
              this
            );
          },
          disable: function () {
            return (
              this._enabled && ((this._enabled = !1), this.removeHooks()),
              this
            );
          },
          enabled: function () {
            return !!this._enabled;
          },
        });
        bn.addTo = function (e, t) {
          return (e.addHandler(t, this), this);
        };
        var xn = { Events: A },
          Sn = q.touch ? `touchstart mousedown` : `mousedown`,
          Cn = j.extend({
            options: { clickTolerance: 3 },
            initialize: function (e, t, n, r) {
              (p(this, r),
                (this._element = e),
                (this._dragStartTarget = t || e),
                (this._preventOutline = n));
            },
            enable: function () {
              this._enabled ||=
                (Ut(this._dragStartTarget, Sn, this._onDown, this), !0);
            },
            disable: function () {
              this._enabled &&
                (Cn._dragging === this && this.finishDrag(!0),
                Gt(this._dragStartTarget, Sn, this._onDown, this),
                (this._enabled = !1),
                (this._moved = !1));
            },
            _onDown: function (e) {
              if (
                this._enabled &&
                ((this._moved = !1), !yt(this._element, `leaflet-zoom-anim`))
              ) {
                if (e.touches && e.touches.length !== 1)
                  Cn._dragging === this && this.finishDrag();
                else if (
                  !(
                    Cn._dragging ||
                    e.shiftKey ||
                    (e.which !== 1 && e.button !== 1 && !e.touches)
                  ) &&
                  ((Cn._dragging = this),
                  this._preventOutline && Rt(this._element),
                  Pt(),
                  At(),
                  !this._moving)
                ) {
                  this.fire(`down`);
                  var t = e.touches ? e.touches[0] : e,
                    n = Bt(this._element);
                  ((this._startPoint = new M(t.clientX, t.clientY)),
                    (this._startPos = kt(this._element)),
                    (this._parentScale = Vt(n)));
                  var r = e.type === `mousedown`;
                  (Ut(
                    document,
                    r ? `mousemove` : `touchmove`,
                    this._onMove,
                    this,
                  ),
                    Ut(
                      document,
                      r ? `mouseup` : `touchend touchcancel`,
                      this._onUp,
                      this,
                    ));
                }
              }
            },
            _onMove: function (e) {
              if (this._enabled) {
                if (e.touches && e.touches.length > 1) this._moved = !0;
                else {
                  var t =
                      e.touches && e.touches.length === 1 ? e.touches[0] : e,
                    n = new M(t.clientX, t.clientY)._subtract(this._startPoint);
                  (n.x || n.y) &&
                    (Math.abs(n.x) + Math.abs(n.y) <
                      this.options.clickTolerance ||
                      ((n.x /= this._parentScale.x),
                      (n.y /= this._parentScale.y),
                      $t(e),
                      this._moved ||
                        (this.fire(`dragstart`),
                        (this._moved = !0),
                        bt(document.body, `leaflet-dragging`),
                        (this._lastTarget = e.target || e.srcElement),
                        window.SVGElementInstance &&
                          this._lastTarget instanceof
                            window.SVGElementInstance &&
                          (this._lastTarget =
                            this._lastTarget.correspondingUseElement),
                        bt(this._lastTarget, `leaflet-drag-target`)),
                      (this._newPos = this._startPos.add(n)),
                      (this._moving = !0),
                      (this._lastEvent = e),
                      this._updatePosition()));
                }
              }
            },
            _updatePosition: function () {
              var e = { originalEvent: this._lastEvent };
              (this.fire(`predrag`, e),
                Ot(this._element, this._newPos),
                this.fire(`drag`, e));
            },
            _onUp: function () {
              this._enabled && this.finishDrag();
            },
            finishDrag: function (e) {
              (xt(document.body, `leaflet-dragging`),
                (this._lastTarget &&=
                  (xt(this._lastTarget, `leaflet-drag-target`), null)),
                Gt(document, `mousemove touchmove`, this._onMove, this),
                Gt(document, `mouseup touchend touchcancel`, this._onUp, this),
                Ft(),
                jt());
              var t = this._moved && this._moving;
              ((this._moving = !1),
                (Cn._dragging = !1),
                t &&
                  this.fire(`dragend`, {
                    noInertia: e,
                    distance: this._newPos.distanceTo(this._startPos),
                  }));
            },
          });
        function wn(e, t, n) {
          for (
            var r, i = [1, 4, 2, 8], a = 0, o, s, c, l, u = e.length, d, f;
            a < u;
            a++
          )
            e[a]._code = Ln(e[a], t);
          for (s = 0; s < 4; s++) {
            for (
              d = i[s], r = [], a = 0, u = e.length, o = u - 1;
              a < u;
              o = a++
            )
              ((c = e[a]),
                (l = e[o]),
                c._code & d
                  ? l._code & d ||
                    ((f = In(l, c, d, t, n)), (f._code = Ln(f, t)), r.push(f))
                  : (l._code & d &&
                      ((f = In(l, c, d, t, n)),
                      (f._code = Ln(f, t)),
                      r.push(f)),
                    r.push(c)));
            e = r;
          }
          return e;
        }
        function Tn(e, t) {
          var n, r, i, a, o, s, c, l, u;
          if (!e || e.length === 0) throw Error(`latlngs not passed`);
          Bn(e) ||
            (console.warn(
              `latlngs are not flat! Only the first ring will be used`,
            ),
            (e = e[0]));
          var d = V([0, 0]),
            f = z(e);
          f.getNorthWest().distanceTo(f.getSouthWest()) *
            f.getNorthEast().distanceTo(f.getNorthWest()) <
            1700 && (d = En(e));
          var p = e.length,
            m = [];
          for (n = 0; n < p; n++) {
            var h = V(e[n]);
            m.push(t.project(V([h.lat - d.lat, h.lng - d.lng])));
          }
          for (s = c = l = 0, n = 0, r = p - 1; n < p; r = n++)
            ((i = m[n]),
              (a = m[r]),
              (o = i.y * a.x - a.y * i.x),
              (c += (i.x + a.x) * o),
              (l += (i.y + a.y) * o),
              (s += o * 3));
          u = s === 0 ? m[0] : [c / s, l / s];
          var g = t.unproject(P(u));
          return V([g.lat + d.lat, g.lng + d.lng]);
        }
        function En(e) {
          for (var t = 0, n = 0, r = 0, i = 0; i < e.length; i++) {
            var a = V(e[i]);
            ((t += a.lat), (n += a.lng), r++);
          }
          return V([t / r, n / r]);
        }
        var Dn = {
          __proto__: null,
          clipPolygon: wn,
          polygonCenter: Tn,
          centroid: En,
        };
        function On(e, t) {
          if (!t || !e.length) return e.slice();
          var n = t * t;
          return ((e = Nn(e, n)), (e = jn(e, n)), e);
        }
        function kn(e, t, n) {
          return Math.sqrt(zn(e, t, n, !0));
        }
        function An(e, t, n) {
          return zn(e, t, n);
        }
        function jn(e, t) {
          var n = e.length,
            r = new (typeof Uint8Array < `u` ? Uint8Array : Array)(n);
          ((r[0] = r[n - 1] = 1), Mn(e, r, t, 0, n - 1));
          var i,
            a = [];
          for (i = 0; i < n; i++) r[i] && a.push(e[i]);
          return a;
        }
        function Mn(e, t, n, r, i) {
          for (var a = 0, o, s = r + 1, c; s <= i - 1; s++)
            ((c = zn(e[s], e[r], e[i], !0)), c > a && ((o = s), (a = c)));
          a > n && ((t[o] = 1), Mn(e, t, n, r, o), Mn(e, t, n, o, i));
        }
        function Nn(e, t) {
          for (var n = [e[0]], r = 1, i = 0, a = e.length; r < a; r++)
            Rn(e[r], e[i]) > t && (n.push(e[r]), (i = r));
          return (i < a - 1 && n.push(e[a - 1]), n);
        }
        var Pn;
        function Fn(e, t, n, r, i) {
          var a = r ? Pn : Ln(e, n),
            o = Ln(t, n),
            s,
            c,
            l;
          for (Pn = o; ;) {
            if (!(a | o)) return [e, t];
            if (a & o) return !1;
            ((s = a || o),
              (c = In(e, t, s, n, i)),
              (l = Ln(c, n)),
              s === a ? ((e = c), (a = l)) : ((t = c), (o = l)));
          }
        }
        function In(e, t, n, r, i) {
          var a = t.x - e.x,
            o = t.y - e.y,
            s = r.min,
            c = r.max,
            l,
            u;
          return (
            n & 8
              ? ((l = e.x + (a * (c.y - e.y)) / o), (u = c.y))
              : n & 4
                ? ((l = e.x + (a * (s.y - e.y)) / o), (u = s.y))
                : n & 2
                  ? ((l = c.x), (u = e.y + (o * (c.x - e.x)) / a))
                  : n & 1 && ((l = s.x), (u = e.y + (o * (s.x - e.x)) / a)),
            new M(l, u, i)
          );
        }
        function Ln(e, t) {
          var n = 0;
          return (
            e.x < t.min.x ? (n |= 1) : e.x > t.max.x && (n |= 2),
            e.y < t.min.y ? (n |= 4) : e.y > t.max.y && (n |= 8),
            n
          );
        }
        function Rn(e, t) {
          var n = t.x - e.x,
            r = t.y - e.y;
          return n * n + r * r;
        }
        function zn(e, t, n, r) {
          var i = t.x,
            a = t.y,
            o = n.x - i,
            s = n.y - a,
            c = o * o + s * s,
            l;
          return (
            c > 0 &&
              ((l = ((e.x - i) * o + (e.y - a) * s) / c),
              l > 1
                ? ((i = n.x), (a = n.y))
                : l > 0 && ((i += o * l), (a += s * l))),
            (o = e.x - i),
            (s = e.y - a),
            r ? o * o + s * s : new M(i, a)
          );
        }
        function Bn(e) {
          return !_(e[0]) || (typeof e[0][0] != `object` && e[0][0] !== void 0);
        }
        function Vn(e) {
          return (
            console.warn(
              `Deprecated use of _flat, please use L.LineUtil.isFlat instead.`,
            ),
            Bn(e)
          );
        }
        function Hn(e, t) {
          var n, r, i, a, o, s, c, l;
          if (!e || e.length === 0) throw Error(`latlngs not passed`);
          Bn(e) ||
            (console.warn(
              `latlngs are not flat! Only the first ring will be used`,
            ),
            (e = e[0]));
          var u = V([0, 0]),
            d = z(e);
          d.getNorthWest().distanceTo(d.getSouthWest()) *
            d.getNorthEast().distanceTo(d.getNorthWest()) <
            1700 && (u = En(e));
          var f = e.length,
            p = [];
          for (n = 0; n < f; n++) {
            var m = V(e[n]);
            p.push(t.project(V([m.lat - u.lat, m.lng - u.lng])));
          }
          for (n = 0, r = 0; n < f - 1; n++) r += p[n].distanceTo(p[n + 1]) / 2;
          if (r === 0) l = p[0];
          else
            for (n = 0, a = 0; n < f - 1; n++)
              if (
                ((o = p[n]),
                (s = p[n + 1]),
                (i = o.distanceTo(s)),
                (a += i),
                a > r)
              ) {
                ((c = (a - r) / i),
                  (l = [s.x - c * (s.x - o.x), s.y - c * (s.y - o.y)]));
                break;
              }
          var h = t.unproject(P(l));
          return V([h.lat + u.lat, h.lng + u.lng]);
        }
        var Un = {
            __proto__: null,
            simplify: On,
            pointToSegmentDistance: kn,
            closestPointOnSegment: An,
            clipSegment: Fn,
            _getEdgeIntersection: In,
            _getBitCode: Ln,
            _sqClosestPointOnSegment: zn,
            isFlat: Bn,
            _flat: Vn,
            polylineCenter: Hn,
          },
          Wn = {
            project: function (e) {
              return new M(e.lng, e.lat);
            },
            unproject: function (e) {
              return new B(e.y, e.x);
            },
            bounds: new F([-180, -90], [180, 90]),
          },
          Gn = {
            R: 6378137,
            R_MINOR: 6356752.314245179,
            bounds: new F(
              [-20037508.34279, -15496570.73972],
              [20037508.34279, 18764656.23138],
            ),
            project: function (e) {
              var t = Math.PI / 180,
                n = this.R,
                r = e.lat * t,
                i = this.R_MINOR / n,
                a = Math.sqrt(1 - i * i),
                o = a * Math.sin(r),
                s =
                  Math.tan(Math.PI / 4 - r / 2) /
                  ((1 - o) / (1 + o)) ** (a / 2);
              return (
                (r = -n * Math.log(Math.max(s, 1e-10))),
                new M(e.lng * t * n, r)
              );
            },
            unproject: function (e) {
              for (
                var t = 180 / Math.PI,
                  n = this.R,
                  r = this.R_MINOR / n,
                  i = Math.sqrt(1 - r * r),
                  a = Math.exp(-e.y / n),
                  o = Math.PI / 2 - 2 * Math.atan(a),
                  s = 0,
                  c = 0.1,
                  l;
                s < 15 && Math.abs(c) > 1e-7;
                s++
              )
                ((l = i * Math.sin(o)),
                  (l = ((1 - l) / (1 + l)) ** (i / 2)),
                  (c = Math.PI / 2 - 2 * Math.atan(a * l) - o),
                  (o += c));
              return new B(o * t, (e.x * t) / n);
            },
          },
          Kn = {
            __proto__: null,
            LonLat: Wn,
            Mercator: Gn,
            SphericalMercator: U,
          },
          qn = n({}, ee, {
            code: `EPSG:3395`,
            projection: Gn,
            transformation: (function () {
              var e = 0.5 / (Math.PI * Gn.R);
              return re(e, 0.5, -e, 0.5);
            })(),
          }),
          Jn = n({}, ee, {
            code: `EPSG:4326`,
            projection: Wn,
            transformation: re(1 / 180, 1, -1 / 180, 0.5),
          }),
          Yn = n({}, H, {
            projection: Wn,
            transformation: re(1, 0, -1, 0),
            scale: function (e) {
              return 2 ** e;
            },
            zoom: function (e) {
              return Math.log(e) / Math.LN2;
            },
            distance: function (e, t) {
              var n = t.lng - e.lng,
                r = t.lat - e.lat;
              return Math.sqrt(n * n + r * r);
            },
            infinite: !0,
          });
        ((H.Earth = ee),
          (H.EPSG3395 = qn),
          (H.EPSG3857 = ie),
          (H.EPSG900913 = ae),
          (H.EPSG4326 = Jn),
          (H.Simple = Yn));
        var Xn = j.extend({
          options: {
            pane: `overlayPane`,
            attribution: null,
            bubblingMouseEvents: !0,
          },
          addTo: function (e) {
            return (e.addLayer(this), this);
          },
          remove: function () {
            return this.removeFrom(this._map || this._mapToAdd);
          },
          removeFrom: function (e) {
            return (e && e.removeLayer(this), this);
          },
          getPane: function (e) {
            return this._map.getPane(
              e ? this.options[e] || e : this.options.pane,
            );
          },
          addInteractiveTarget: function (e) {
            return ((this._map._targets[o(e)] = this), this);
          },
          removeInteractiveTarget: function (e) {
            return (delete this._map._targets[o(e)], this);
          },
          getAttribution: function () {
            return this.options.attribution;
          },
          _layerAdd: function (e) {
            var t = e.target;
            if (t.hasLayer(this)) {
              if (
                ((this._map = t),
                (this._zoomAnimated = t._zoomAnimated),
                this.getEvents)
              ) {
                var n = this.getEvents();
                (t.on(n, this),
                  this.once(
                    `remove`,
                    function () {
                      t.off(n, this);
                    },
                    this,
                  ));
              }
              (this.onAdd(t),
                this.fire(`add`),
                t.fire(`layeradd`, { layer: this }));
            }
          },
        });
        ln.include({
          addLayer: function (e) {
            if (!e._layerAdd)
              throw Error(`The provided object is not a Layer.`);
            var t = o(e);
            return (
              this._layers[t] ||
                ((this._layers[t] = e),
                (e._mapToAdd = this),
                e.beforeAdd && e.beforeAdd(this),
                this.whenReady(e._layerAdd, e)),
              this
            );
          },
          removeLayer: function (e) {
            var t = o(e);
            return (
              this._layers[t] &&
                (this._loaded && e.onRemove(this),
                delete this._layers[t],
                this._loaded &&
                  (this.fire(`layerremove`, { layer: e }), e.fire(`remove`)),
                (e._map = e._mapToAdd = null)),
              this
            );
          },
          hasLayer: function (e) {
            return o(e) in this._layers;
          },
          eachLayer: function (e, t) {
            for (var n in this._layers) e.call(t, this._layers[n]);
            return this;
          },
          _addLayers: function (e) {
            e = e ? (_(e) ? e : [e]) : [];
            for (var t = 0, n = e.length; t < n; t++) this.addLayer(e[t]);
          },
          _addZoomLimit: function (e) {
            (isNaN(e.options.maxZoom) && isNaN(e.options.minZoom)) ||
              ((this._zoomBoundLayers[o(e)] = e), this._updateZoomLevels());
          },
          _removeZoomLimit: function (e) {
            var t = o(e);
            this._zoomBoundLayers[t] &&
              (delete this._zoomBoundLayers[t], this._updateZoomLevels());
          },
          _updateZoomLevels: function () {
            var e = 1 / 0,
              t = -1 / 0,
              n = this._getZoomSpan();
            for (var r in this._zoomBoundLayers) {
              var i = this._zoomBoundLayers[r].options;
              ((e = i.minZoom === void 0 ? e : Math.min(e, i.minZoom)),
                (t = i.maxZoom === void 0 ? t : Math.max(t, i.maxZoom)));
            }
            ((this._layersMaxZoom = t === -1 / 0 ? void 0 : t),
              (this._layersMinZoom = e === 1 / 0 ? void 0 : e),
              n !== this._getZoomSpan() && this.fire(`zoomlevelschange`),
              this.options.maxZoom === void 0 &&
                this._layersMaxZoom &&
                this.getZoom() > this._layersMaxZoom &&
                this.setZoom(this._layersMaxZoom),
              this.options.minZoom === void 0 &&
                this._layersMinZoom &&
                this.getZoom() < this._layersMinZoom &&
                this.setZoom(this._layersMinZoom));
          },
        });
        var Zn = Xn.extend({
            initialize: function (e, t) {
              (p(this, t), (this._layers = {}));
              var n, r;
              if (e) for (n = 0, r = e.length; n < r; n++) this.addLayer(e[n]);
            },
            addLayer: function (e) {
              var t = this.getLayerId(e);
              return (
                (this._layers[t] = e),
                this._map && this._map.addLayer(e),
                this
              );
            },
            removeLayer: function (e) {
              var t = e in this._layers ? e : this.getLayerId(e);
              return (
                this._map &&
                  this._layers[t] &&
                  this._map.removeLayer(this._layers[t]),
                delete this._layers[t],
                this
              );
            },
            hasLayer: function (e) {
              return (
                (typeof e == `number` ? e : this.getLayerId(e)) in this._layers
              );
            },
            clearLayers: function () {
              return this.eachLayer(this.removeLayer, this);
            },
            invoke: function (e) {
              var t = Array.prototype.slice.call(arguments, 1),
                n,
                r;
              for (n in this._layers)
                ((r = this._layers[n]), r[e] && r[e].apply(r, t));
              return this;
            },
            onAdd: function (e) {
              this.eachLayer(e.addLayer, e);
            },
            onRemove: function (e) {
              this.eachLayer(e.removeLayer, e);
            },
            eachLayer: function (e, t) {
              for (var n in this._layers) e.call(t, this._layers[n]);
              return this;
            },
            getLayer: function (e) {
              return this._layers[e];
            },
            getLayers: function () {
              var e = [];
              return (this.eachLayer(e.push, e), e);
            },
            setZIndex: function (e) {
              return this.invoke(`setZIndex`, e);
            },
            getLayerId: function (e) {
              return o(e);
            },
          }),
          Qn = function (e, t) {
            return new Zn(e, t);
          },
          $n = Zn.extend({
            addLayer: function (e) {
              return this.hasLayer(e)
                ? this
                : (e.addEventParent(this),
                  Zn.prototype.addLayer.call(this, e),
                  this.fire(`layeradd`, { layer: e }));
            },
            removeLayer: function (e) {
              return this.hasLayer(e)
                ? (e in this._layers && (e = this._layers[e]),
                  e.removeEventParent(this),
                  Zn.prototype.removeLayer.call(this, e),
                  this.fire(`layerremove`, { layer: e }))
                : this;
            },
            setStyle: function (e) {
              return this.invoke(`setStyle`, e);
            },
            bringToFront: function () {
              return this.invoke(`bringToFront`);
            },
            bringToBack: function () {
              return this.invoke(`bringToBack`);
            },
            getBounds: function () {
              var e = new R();
              for (var t in this._layers) {
                var n = this._layers[t];
                e.extend(n.getBounds ? n.getBounds() : n.getLatLng());
              }
              return e;
            },
          }),
          er = function (e, t) {
            return new $n(e, t);
          },
          tr = O.extend({
            options: {
              popupAnchor: [0, 0],
              tooltipAnchor: [0, 0],
              crossOrigin: !1,
            },
            initialize: function (e) {
              p(this, e);
            },
            createIcon: function (e) {
              return this._createIcon(`icon`, e);
            },
            createShadow: function (e) {
              return this._createIcon(`shadow`, e);
            },
            _createIcon: function (e, t) {
              var n = this._getIconUrl(e);
              if (!n) {
                if (e === `icon`)
                  throw Error(
                    `iconUrl not set in Icon options (see the docs).`,
                  );
                return null;
              }
              var r = this._createImg(n, t && t.tagName === `IMG` ? t : null);
              return (
                this._setIconStyles(r, e),
                (this.options.crossOrigin || this.options.crossOrigin === ``) &&
                  (r.crossOrigin =
                    this.options.crossOrigin === !0
                      ? ``
                      : this.options.crossOrigin),
                r
              );
            },
            _setIconStyles: function (e, t) {
              var n = this.options,
                r = n[t + `Size`];
              typeof r == `number` && (r = [r, r]);
              var i = P(r),
                a = P(
                  (t === `shadow` && n.shadowAnchor) ||
                    n.iconAnchor ||
                    (i && i.divideBy(2, !0)),
                );
              ((e.className =
                `leaflet-marker-` + t + ` ` + (n.className || ``)),
                a &&
                  ((e.style.marginLeft = -a.x + `px`),
                  (e.style.marginTop = -a.y + `px`)),
                i &&
                  ((e.style.width = i.x + `px`),
                  (e.style.height = i.y + `px`)));
            },
            _createImg: function (e, t) {
              return ((t ||= document.createElement(`img`)), (t.src = e), t);
            },
            _getIconUrl: function (e) {
              return (
                (q.retina && this.options[e + `RetinaUrl`]) ||
                this.options[e + `Url`]
              );
            },
          });
        function nr(e) {
          return new tr(e);
        }
        var rr = tr.extend({
            options: {
              iconUrl: `marker-icon.png`,
              iconRetinaUrl: `marker-icon-2x.png`,
              shadowUrl: `marker-shadow.png`,
              iconSize: [25, 41],
              iconAnchor: [12, 41],
              popupAnchor: [1, -34],
              tooltipAnchor: [16, -28],
              shadowSize: [41, 41],
            },
            _getIconUrl: function (e) {
              return (
                typeof rr.imagePath != `string` &&
                  (rr.imagePath = this._detectIconPath()),
                (this.options.imagePath || rr.imagePath) +
                  tr.prototype._getIconUrl.call(this, e)
              );
            },
            _stripUrl: function (e) {
              var t = function (e, t, n) {
                var r = t.exec(e);
                return r && r[n];
              };
              return (
                (e = t(e, /^url\((['"])?(.+)\1\)$/, 2)),
                e && t(e, /^(.*)marker-icon\.png$/, 1)
              );
            },
            _detectIconPath: function () {
              var e = mt(`div`, `leaflet-default-icon-path`, document.body),
                t = pt(e, `background-image`) || pt(e, `backgroundImage`);
              if ((document.body.removeChild(e), (t = this._stripUrl(t)), t))
                return t;
              var n = document.querySelector(`link[href$="leaflet.css"]`);
              return n ? n.href.substring(0, n.href.length - 11 - 1) : ``;
            },
          }),
          ir = bn.extend({
            initialize: function (e) {
              this._marker = e;
            },
            addHooks: function () {
              var e = this._marker._icon;
              ((this._draggable ||= new Cn(e, e, !0)),
                this._draggable
                  .on(
                    {
                      dragstart: this._onDragStart,
                      predrag: this._onPreDrag,
                      drag: this._onDrag,
                      dragend: this._onDragEnd,
                    },
                    this,
                  )
                  .enable(),
                bt(e, `leaflet-marker-draggable`));
            },
            removeHooks: function () {
              (this._draggable
                .off(
                  {
                    dragstart: this._onDragStart,
                    predrag: this._onPreDrag,
                    drag: this._onDrag,
                    dragend: this._onDragEnd,
                  },
                  this,
                )
                .disable(),
                this._marker._icon &&
                  xt(this._marker._icon, `leaflet-marker-draggable`));
            },
            moved: function () {
              return this._draggable && this._draggable._moved;
            },
            _adjustPan: function (e) {
              var t = this._marker,
                n = t._map,
                r = this._marker.options.autoPanSpeed,
                i = this._marker.options.autoPanPadding,
                a = kt(t._icon),
                o = n.getPixelBounds(),
                s = n.getPixelOrigin(),
                c = I(
                  o.min._subtract(s).add(i),
                  o.max._subtract(s).subtract(i),
                );
              if (!c.contains(a)) {
                var l = P(
                  (Math.max(c.max.x, a.x) - c.max.x) / (o.max.x - c.max.x) -
                    (Math.min(c.min.x, a.x) - c.min.x) / (o.min.x - c.min.x),
                  (Math.max(c.max.y, a.y) - c.max.y) / (o.max.y - c.max.y) -
                    (Math.min(c.min.y, a.y) - c.min.y) / (o.min.y - c.min.y),
                ).multiplyBy(r);
                (n.panBy(l, { animate: !1 }),
                  this._draggable._newPos._add(l),
                  this._draggable._startPos._add(l),
                  Ot(t._icon, this._draggable._newPos),
                  this._onDrag(e),
                  (this._panRequest = T(this._adjustPan.bind(this, e))));
              }
            },
            _onDragStart: function () {
              ((this._oldLatLng = this._marker.getLatLng()),
                this._marker.closePopup && this._marker.closePopup(),
                this._marker.fire(`movestart`).fire(`dragstart`));
            },
            _onPreDrag: function (e) {
              this._marker.options.autoPan &&
                (E(this._panRequest),
                (this._panRequest = T(this._adjustPan.bind(this, e))));
            },
            _onDrag: function (e) {
              var t = this._marker,
                n = t._shadow,
                r = kt(t._icon),
                i = t._map.layerPointToLatLng(r);
              (n && Ot(n, r),
                (t._latlng = i),
                (e.latlng = i),
                (e.oldLatLng = this._oldLatLng),
                t.fire(`move`, e).fire(`drag`, e));
            },
            _onDragEnd: function (e) {
              (E(this._panRequest),
                delete this._oldLatLng,
                this._marker.fire(`moveend`).fire(`dragend`, e));
            },
          }),
          ar = Xn.extend({
            options: {
              icon: new rr(),
              interactive: !0,
              keyboard: !0,
              title: ``,
              alt: `Marker`,
              zIndexOffset: 0,
              opacity: 1,
              riseOnHover: !1,
              riseOffset: 250,
              pane: `markerPane`,
              shadowPane: `shadowPane`,
              bubblingMouseEvents: !1,
              autoPanOnFocus: !0,
              draggable: !1,
              autoPan: !1,
              autoPanPadding: [50, 50],
              autoPanSpeed: 10,
            },
            initialize: function (e, t) {
              (p(this, t), (this._latlng = V(e)));
            },
            onAdd: function (e) {
              ((this._zoomAnimated =
                this._zoomAnimated && e.options.markerZoomAnimation),
                this._zoomAnimated && e.on(`zoomanim`, this._animateZoom, this),
                this._initIcon(),
                this.update());
            },
            onRemove: function (e) {
              (this.dragging &&
                this.dragging.enabled() &&
                ((this.options.draggable = !0), this.dragging.removeHooks()),
                delete this.dragging,
                this._zoomAnimated &&
                  e.off(`zoomanim`, this._animateZoom, this),
                this._removeIcon(),
                this._removeShadow());
            },
            getEvents: function () {
              return { zoom: this.update, viewreset: this.update };
            },
            getLatLng: function () {
              return this._latlng;
            },
            setLatLng: function (e) {
              var t = this._latlng;
              return (
                (this._latlng = V(e)),
                this.update(),
                this.fire(`move`, { oldLatLng: t, latlng: this._latlng })
              );
            },
            setZIndexOffset: function (e) {
              return ((this.options.zIndexOffset = e), this.update());
            },
            getIcon: function () {
              return this.options.icon;
            },
            setIcon: function (e) {
              return (
                (this.options.icon = e),
                this._map && (this._initIcon(), this.update()),
                this._popup && this.bindPopup(this._popup, this._popup.options),
                this
              );
            },
            getElement: function () {
              return this._icon;
            },
            update: function () {
              if (this._icon && this._map) {
                var e = this._map.latLngToLayerPoint(this._latlng).round();
                this._setPos(e);
              }
              return this;
            },
            _initIcon: function () {
              var e = this.options,
                t =
                  `leaflet-zoom-` + (this._zoomAnimated ? `animated` : `hide`),
                n = e.icon.createIcon(this._icon),
                r = !1;
              (n !== this._icon &&
                (this._icon && this._removeIcon(),
                (r = !0),
                e.title && (n.title = e.title),
                n.tagName === `IMG` && (n.alt = e.alt || ``)),
                bt(n, t),
                e.keyboard &&
                  ((n.tabIndex = `0`), n.setAttribute(`role`, `button`)),
                (this._icon = n),
                e.riseOnHover &&
                  this.on({
                    mouseover: this._bringToFront,
                    mouseout: this._resetZIndex,
                  }),
                this.options.autoPanOnFocus &&
                  Ut(n, `focus`, this._panOnFocus, this));
              var i = e.icon.createShadow(this._shadow),
                a = !1;
              (i !== this._shadow && (this._removeShadow(), (a = !0)),
                i && (bt(i, t), (i.alt = ``)),
                (this._shadow = i),
                e.opacity < 1 && this._updateOpacity(),
                r && this.getPane().appendChild(this._icon),
                this._initInteraction(),
                i && a && this.getPane(e.shadowPane).appendChild(this._shadow));
            },
            _removeIcon: function () {
              (this.options.riseOnHover &&
                this.off({
                  mouseover: this._bringToFront,
                  mouseout: this._resetZIndex,
                }),
                this.options.autoPanOnFocus &&
                  Gt(this._icon, `focus`, this._panOnFocus, this),
                ht(this._icon),
                this.removeInteractiveTarget(this._icon),
                (this._icon = null));
            },
            _removeShadow: function () {
              (this._shadow && ht(this._shadow), (this._shadow = null));
            },
            _setPos: function (e) {
              (this._icon && Ot(this._icon, e),
                this._shadow && Ot(this._shadow, e),
                (this._zIndex = e.y + this.options.zIndexOffset),
                this._resetZIndex());
            },
            _updateZIndex: function (e) {
              this._icon && (this._icon.style.zIndex = this._zIndex + e);
            },
            _animateZoom: function (e) {
              var t = this._map
                ._latLngToNewLayerPoint(this._latlng, e.zoom, e.center)
                .round();
              this._setPos(t);
            },
            _initInteraction: function () {
              if (
                this.options.interactive &&
                (bt(this._icon, `leaflet-interactive`),
                this.addInteractiveTarget(this._icon),
                ir)
              ) {
                var e = this.options.draggable;
                (this.dragging &&
                  ((e = this.dragging.enabled()), this.dragging.disable()),
                  (this.dragging = new ir(this)),
                  e && this.dragging.enable());
              }
            },
            setOpacity: function (e) {
              return (
                (this.options.opacity = e),
                this._map && this._updateOpacity(),
                this
              );
            },
            _updateOpacity: function () {
              var e = this.options.opacity;
              (this._icon && wt(this._icon, e),
                this._shadow && wt(this._shadow, e));
            },
            _bringToFront: function () {
              this._updateZIndex(this.options.riseOffset);
            },
            _resetZIndex: function () {
              this._updateZIndex(0);
            },
            _panOnFocus: function () {
              var e = this._map;
              if (e) {
                var t = this.options.icon.options,
                  n = t.iconSize ? P(t.iconSize) : P(0, 0),
                  r = t.iconAnchor ? P(t.iconAnchor) : P(0, 0);
                e.panInside(this._latlng, {
                  paddingTopLeft: r,
                  paddingBottomRight: n.subtract(r),
                });
              }
            },
            _getPopupAnchor: function () {
              return this.options.icon.options.popupAnchor;
            },
            _getTooltipAnchor: function () {
              return this.options.icon.options.tooltipAnchor;
            },
          });
        function or(e, t) {
          return new ar(e, t);
        }
        var sr = Xn.extend({
            options: {
              stroke: !0,
              color: `#3388ff`,
              weight: 3,
              opacity: 1,
              lineCap: `round`,
              lineJoin: `round`,
              dashArray: null,
              dashOffset: null,
              fill: !1,
              fillColor: null,
              fillOpacity: 0.2,
              fillRule: `evenodd`,
              interactive: !0,
              bubblingMouseEvents: !0,
            },
            beforeAdd: function (e) {
              this._renderer = e.getRenderer(this);
            },
            onAdd: function () {
              (this._renderer._initPath(this),
                this._reset(),
                this._renderer._addPath(this));
            },
            onRemove: function () {
              this._renderer._removePath(this);
            },
            redraw: function () {
              return (this._map && this._renderer._updatePath(this), this);
            },
            setStyle: function (e) {
              return (
                p(this, e),
                this._renderer &&
                  (this._renderer._updateStyle(this),
                  this.options.stroke &&
                    e &&
                    Object.prototype.hasOwnProperty.call(e, `weight`) &&
                    this._updateBounds()),
                this
              );
            },
            bringToFront: function () {
              return (
                this._renderer && this._renderer._bringToFront(this),
                this
              );
            },
            bringToBack: function () {
              return (
                this._renderer && this._renderer._bringToBack(this),
                this
              );
            },
            getElement: function () {
              return this._path;
            },
            _reset: function () {
              (this._project(), this._update());
            },
            _clickTolerance: function () {
              return (
                (this.options.stroke ? this.options.weight / 2 : 0) +
                (this._renderer.options.tolerance || 0)
              );
            },
          }),
          cr = sr.extend({
            options: { fill: !0, radius: 10 },
            initialize: function (e, t) {
              (p(this, t),
                (this._latlng = V(e)),
                (this._radius = this.options.radius));
            },
            setLatLng: function (e) {
              var t = this._latlng;
              return (
                (this._latlng = V(e)),
                this.redraw(),
                this.fire(`move`, { oldLatLng: t, latlng: this._latlng })
              );
            },
            getLatLng: function () {
              return this._latlng;
            },
            setRadius: function (e) {
              return ((this.options.radius = this._radius = e), this.redraw());
            },
            getRadius: function () {
              return this._radius;
            },
            setStyle: function (e) {
              var t = (e && e.radius) || this._radius;
              return (
                sr.prototype.setStyle.call(this, e),
                this.setRadius(t),
                this
              );
            },
            _project: function () {
              ((this._point = this._map.latLngToLayerPoint(this._latlng)),
                this._updateBounds());
            },
            _updateBounds: function () {
              var e = this._radius,
                t = this._radiusY || e,
                n = this._clickTolerance(),
                r = [e + n, t + n];
              this._pxBounds = new F(
                this._point.subtract(r),
                this._point.add(r),
              );
            },
            _update: function () {
              this._map && this._updatePath();
            },
            _updatePath: function () {
              this._renderer._updateCircle(this);
            },
            _empty: function () {
              return (
                this._radius &&
                !this._renderer._bounds.intersects(this._pxBounds)
              );
            },
            _containsPoint: function (e) {
              return (
                e.distanceTo(this._point) <=
                this._radius + this._clickTolerance()
              );
            },
          });
        function lr(e, t) {
          return new cr(e, t);
        }
        var ur = cr.extend({
          initialize: function (e, t, r) {
            if (
              (typeof t == `number` && (t = n({}, r, { radius: t })),
              p(this, t),
              (this._latlng = V(e)),
              isNaN(this.options.radius))
            )
              throw Error(`Circle radius cannot be NaN`);
            this._mRadius = this.options.radius;
          },
          setRadius: function (e) {
            return ((this._mRadius = e), this.redraw());
          },
          getRadius: function () {
            return this._mRadius;
          },
          getBounds: function () {
            var e = [this._radius, this._radiusY || this._radius];
            return new R(
              this._map.layerPointToLatLng(this._point.subtract(e)),
              this._map.layerPointToLatLng(this._point.add(e)),
            );
          },
          setStyle: sr.prototype.setStyle,
          _project: function () {
            var e = this._latlng.lng,
              t = this._latlng.lat,
              n = this._map,
              r = n.options.crs;
            if (r.distance === ee.distance) {
              var i = Math.PI / 180,
                a = this._mRadius / ee.R / i,
                o = n.project([t + a, e]),
                s = n.project([t - a, e]),
                c = o.add(s).divideBy(2),
                l = n.unproject(c).lat,
                u =
                  Math.acos(
                    (Math.cos(a * i) - Math.sin(t * i) * Math.sin(l * i)) /
                      (Math.cos(t * i) * Math.cos(l * i)),
                  ) / i;
              ((isNaN(u) || u === 0) && (u = a / Math.cos((Math.PI / 180) * t)),
                (this._point = c.subtract(n.getPixelOrigin())),
                (this._radius = isNaN(u) ? 0 : c.x - n.project([l, e - u]).x),
                (this._radiusY = c.y - o.y));
            } else {
              var d = r.unproject(
                r.project(this._latlng).subtract([this._mRadius, 0]),
              );
              ((this._point = n.latLngToLayerPoint(this._latlng)),
                (this._radius = this._point.x - n.latLngToLayerPoint(d).x));
            }
            this._updateBounds();
          },
        });
        function dr(e, t, n) {
          return new ur(e, t, n);
        }
        var fr = sr.extend({
          options: { smoothFactor: 1, noClip: !1 },
          initialize: function (e, t) {
            (p(this, t), this._setLatLngs(e));
          },
          getLatLngs: function () {
            return this._latlngs;
          },
          setLatLngs: function (e) {
            return (this._setLatLngs(e), this.redraw());
          },
          isEmpty: function () {
            return !this._latlngs.length;
          },
          closestLayerPoint: function (e) {
            for (
              var t = 1 / 0,
                n = null,
                r = zn,
                i,
                a,
                o = 0,
                s = this._parts.length;
              o < s;
              o++
            )
              for (var c = this._parts[o], l = 1, u = c.length; l < u; l++) {
                ((i = c[l - 1]), (a = c[l]));
                var d = r(e, i, a, !0);
                d < t && ((t = d), (n = r(e, i, a)));
              }
            return (n && (n.distance = Math.sqrt(t)), n);
          },
          getCenter: function () {
            if (!this._map)
              throw Error(`Must add layer to map before using getCenter()`);
            return Hn(this._defaultShape(), this._map.options.crs);
          },
          getBounds: function () {
            return this._bounds;
          },
          addLatLng: function (e, t) {
            return (
              (t ||= this._defaultShape()),
              (e = V(e)),
              t.push(e),
              this._bounds.extend(e),
              this.redraw()
            );
          },
          _setLatLngs: function (e) {
            ((this._bounds = new R()),
              (this._latlngs = this._convertLatLngs(e)));
          },
          _defaultShape: function () {
            return Bn(this._latlngs) ? this._latlngs : this._latlngs[0];
          },
          _convertLatLngs: function (e) {
            for (var t = [], n = Bn(e), r = 0, i = e.length; r < i; r++)
              n
                ? ((t[r] = V(e[r])), this._bounds.extend(t[r]))
                : (t[r] = this._convertLatLngs(e[r]));
            return t;
          },
          _project: function () {
            var e = new F();
            ((this._rings = []),
              this._projectLatlngs(this._latlngs, this._rings, e),
              this._bounds.isValid() &&
                e.isValid() &&
                ((this._rawPxBounds = e), this._updateBounds()));
          },
          _updateBounds: function () {
            var e = this._clickTolerance(),
              t = new M(e, e);
            this._rawPxBounds &&
              (this._pxBounds = new F([
                this._rawPxBounds.min.subtract(t),
                this._rawPxBounds.max.add(t),
              ]));
          },
          _projectLatlngs: function (e, t, n) {
            var r = e[0] instanceof B,
              i = e.length,
              a,
              o;
            if (r) {
              for (o = [], a = 0; a < i; a++)
                ((o[a] = this._map.latLngToLayerPoint(e[a])), n.extend(o[a]));
              t.push(o);
            } else for (a = 0; a < i; a++) this._projectLatlngs(e[a], t, n);
          },
          _clipPoints: function () {
            var e = this._renderer._bounds;
            if (
              ((this._parts = []),
              this._pxBounds && this._pxBounds.intersects(e))
            ) {
              if (this.options.noClip) this._parts = this._rings;
              else
                for (
                  var t = this._parts,
                    n = 0,
                    r,
                    i = 0,
                    a = this._rings.length,
                    o,
                    s,
                    c;
                  n < a;
                  n++
                )
                  for (c = this._rings[n], r = 0, o = c.length; r < o - 1; r++)
                    ((s = Fn(c[r], c[r + 1], e, r, !0)),
                      s &&
                        ((t[i] = t[i] || []),
                        t[i].push(s[0]),
                        (s[1] !== c[r + 1] || r === o - 2) &&
                          (t[i].push(s[1]), i++)));
            }
          },
          _simplifyPoints: function () {
            for (
              var e = this._parts,
                t = this.options.smoothFactor,
                n = 0,
                r = e.length;
              n < r;
              n++
            )
              e[n] = On(e[n], t);
          },
          _update: function () {
            this._map &&
              (this._clipPoints(), this._simplifyPoints(), this._updatePath());
          },
          _updatePath: function () {
            this._renderer._updatePoly(this);
          },
          _containsPoint: function (e, t) {
            var n,
              r,
              i,
              a,
              o,
              s,
              c = this._clickTolerance();
            if (!this._pxBounds || !this._pxBounds.contains(e)) return !1;
            for (n = 0, a = this._parts.length; n < a; n++)
              for (
                s = this._parts[n], r = 0, o = s.length, i = o - 1;
                r < o;
                i = r++
              )
                if ((t || r !== 0) && kn(e, s[i], s[r]) <= c) return !0;
            return !1;
          },
        });
        function pr(e, t) {
          return new fr(e, t);
        }
        fr._flat = Vn;
        var mr = fr.extend({
          options: { fill: !0 },
          isEmpty: function () {
            return !this._latlngs.length || !this._latlngs[0].length;
          },
          getCenter: function () {
            if (!this._map)
              throw Error(`Must add layer to map before using getCenter()`);
            return Tn(this._defaultShape(), this._map.options.crs);
          },
          _convertLatLngs: function (e) {
            var t = fr.prototype._convertLatLngs.call(this, e),
              n = t.length;
            return (
              n >= 2 && t[0] instanceof B && t[0].equals(t[n - 1]) && t.pop(),
              t
            );
          },
          _setLatLngs: function (e) {
            (fr.prototype._setLatLngs.call(this, e),
              Bn(this._latlngs) && (this._latlngs = [this._latlngs]));
          },
          _defaultShape: function () {
            return Bn(this._latlngs[0])
              ? this._latlngs[0]
              : this._latlngs[0][0];
          },
          _clipPoints: function () {
            var e = this._renderer._bounds,
              t = this.options.weight,
              n = new M(t, t);
            if (
              ((e = new F(e.min.subtract(n), e.max.add(n))),
              (this._parts = []),
              this._pxBounds && this._pxBounds.intersects(e))
            ) {
              if (this.options.noClip) this._parts = this._rings;
              else
                for (var r = 0, i = this._rings.length, a; r < i; r++)
                  ((a = wn(this._rings[r], e, !0)),
                    a.length && this._parts.push(a));
            }
          },
          _updatePath: function () {
            this._renderer._updatePoly(this, !0);
          },
          _containsPoint: function (e) {
            var t = !1,
              n,
              r,
              i,
              a,
              o,
              s,
              c,
              l;
            if (!this._pxBounds || !this._pxBounds.contains(e)) return !1;
            for (a = 0, c = this._parts.length; a < c; a++)
              for (
                n = this._parts[a], o = 0, l = n.length, s = l - 1;
                o < l;
                s = o++
              )
                ((r = n[o]),
                  (i = n[s]),
                  r.y > e.y != i.y > e.y &&
                    e.x < ((i.x - r.x) * (e.y - r.y)) / (i.y - r.y) + r.x &&
                    (t = !t));
            return t || fr.prototype._containsPoint.call(this, e, !0);
          },
        });
        function hr(e, t) {
          return new mr(e, t);
        }
        var gr = $n.extend({
          initialize: function (e, t) {
            (p(this, t), (this._layers = {}), e && this.addData(e));
          },
          addData: function (e) {
            var t = _(e) ? e : e.features,
              n,
              r,
              i;
            if (t) {
              for (n = 0, r = t.length; n < r; n++)
                ((i = t[n]),
                  (i.geometries || i.geometry || i.features || i.coordinates) &&
                    this.addData(i));
              return this;
            }
            var a = this.options;
            if (a.filter && !a.filter(e)) return this;
            var o = _r(e, a);
            return o
              ? ((o.feature = wr(e)),
                (o.defaultOptions = o.options),
                this.resetStyle(o),
                a.onEachFeature && a.onEachFeature(e, o),
                this.addLayer(o))
              : this;
          },
          resetStyle: function (e) {
            return e === void 0
              ? this.eachLayer(this.resetStyle, this)
              : ((e.options = n({}, e.defaultOptions)),
                this._setLayerStyle(e, this.options.style),
                this);
          },
          setStyle: function (e) {
            return this.eachLayer(function (t) {
              this._setLayerStyle(t, e);
            }, this);
          },
          _setLayerStyle: function (e, t) {
            e.setStyle &&
              (typeof t == `function` && (t = t(e.feature)), e.setStyle(t));
          },
        });
        function _r(e, t) {
          var n = e.type === `Feature` ? e.geometry : e,
            r = n ? n.coordinates : null,
            i = [],
            a = t && t.pointToLayer,
            o = (t && t.coordsToLatLng) || yr,
            s,
            c,
            l,
            u;
          if (!r && !n) return null;
          switch (n.type) {
            case `Point`:
              return ((s = o(r)), vr(a, e, s, t));
            case `MultiPoint`:
              for (l = 0, u = r.length; l < u; l++)
                ((s = o(r[l])), i.push(vr(a, e, s, t)));
              return new $n(i);
            case `LineString`:
            case `MultiLineString`:
              return (
                (c = br(r, n.type === `LineString` ? 0 : 1, o)),
                new fr(c, t)
              );
            case `Polygon`:
            case `MultiPolygon`:
              return (
                (c = br(r, n.type === `Polygon` ? 1 : 2, o)),
                new mr(c, t)
              );
            case `GeometryCollection`:
              for (l = 0, u = n.geometries.length; l < u; l++) {
                var d = _r(
                  {
                    geometry: n.geometries[l],
                    type: `Feature`,
                    properties: e.properties,
                  },
                  t,
                );
                d && i.push(d);
              }
              return new $n(i);
            case `FeatureCollection`:
              for (l = 0, u = n.features.length; l < u; l++) {
                var f = _r(n.features[l], t);
                f && i.push(f);
              }
              return new $n(i);
            default:
              throw Error(`Invalid GeoJSON object.`);
          }
        }
        function vr(e, t, n, r) {
          return e ? e(t, n) : new ar(n, r && r.markersInheritOptions && r);
        }
        function yr(e) {
          return new B(e[1], e[0], e[2]);
        }
        function br(e, t, n) {
          for (var r = [], i = 0, a = e.length, o; i < a; i++)
            ((o = t ? br(e[i], t - 1, n) : (n || yr)(e[i])), r.push(o));
          return r;
        }
        function xr(e, t) {
          return (
            (e = V(e)),
            e.alt === void 0
              ? [u(e.lng, t), u(e.lat, t)]
              : [u(e.lng, t), u(e.lat, t), u(e.alt, t)]
          );
        }
        function Sr(e, t, n, r) {
          for (var i = [], a = 0, o = e.length; a < o; a++)
            i.push(t ? Sr(e[a], Bn(e[a]) ? 0 : t - 1, n, r) : xr(e[a], r));
          return (!t && n && i.length > 0 && i.push(i[0].slice()), i);
        }
        function Cr(e, t) {
          return e.feature ? n({}, e.feature, { geometry: t }) : wr(t);
        }
        function wr(e) {
          return e.type === `Feature` || e.type === `FeatureCollection`
            ? e
            : { type: `Feature`, properties: {}, geometry: e };
        }
        var Tr = {
          toGeoJSON: function (e) {
            return Cr(this, {
              type: `Point`,
              coordinates: xr(this.getLatLng(), e),
            });
          },
        };
        (ar.include(Tr),
          ur.include(Tr),
          cr.include(Tr),
          fr.include({
            toGeoJSON: function (e) {
              var t = !Bn(this._latlngs),
                n = Sr(this._latlngs, +!!t, !1, e);
              return Cr(this, {
                type: (t ? `Multi` : ``) + `LineString`,
                coordinates: n,
              });
            },
          }),
          mr.include({
            toGeoJSON: function (e) {
              var t = !Bn(this._latlngs),
                n = t && !Bn(this._latlngs[0]),
                r = Sr(this._latlngs, n ? 2 : +!!t, !0, e);
              return (
                t || (r = [r]),
                Cr(this, {
                  type: (n ? `Multi` : ``) + `Polygon`,
                  coordinates: r,
                })
              );
            },
          }),
          Zn.include({
            toMultiPoint: function (e) {
              var t = [];
              return (
                this.eachLayer(function (n) {
                  t.push(n.toGeoJSON(e).geometry.coordinates);
                }),
                Cr(this, { type: `MultiPoint`, coordinates: t })
              );
            },
            toGeoJSON: function (e) {
              var t =
                this.feature &&
                this.feature.geometry &&
                this.feature.geometry.type;
              if (t === `MultiPoint`) return this.toMultiPoint(e);
              var n = t === `GeometryCollection`,
                r = [];
              return (
                this.eachLayer(function (t) {
                  if (t.toGeoJSON) {
                    var i = t.toGeoJSON(e);
                    if (n) r.push(i.geometry);
                    else {
                      var a = wr(i);
                      a.type === `FeatureCollection`
                        ? r.push.apply(r, a.features)
                        : r.push(a);
                    }
                  }
                }),
                n
                  ? Cr(this, { geometries: r, type: `GeometryCollection` })
                  : { type: `FeatureCollection`, features: r }
              );
            },
          }));
        function Er(e, t) {
          return new gr(e, t);
        }
        var Dr = Er,
          Or = Xn.extend({
            options: {
              opacity: 1,
              alt: ``,
              interactive: !1,
              crossOrigin: !1,
              errorOverlayUrl: ``,
              zIndex: 1,
              className: ``,
            },
            initialize: function (e, t, n) {
              ((this._url = e), (this._bounds = z(t)), p(this, n));
            },
            onAdd: function () {
              (this._image ||
                (this._initImage(),
                this.options.opacity < 1 && this._updateOpacity()),
                this.options.interactive &&
                  (bt(this._image, `leaflet-interactive`),
                  this.addInteractiveTarget(this._image)),
                this.getPane().appendChild(this._image),
                this._reset());
            },
            onRemove: function () {
              (ht(this._image),
                this.options.interactive &&
                  this.removeInteractiveTarget(this._image));
            },
            setOpacity: function (e) {
              return (
                (this.options.opacity = e),
                this._image && this._updateOpacity(),
                this
              );
            },
            setStyle: function (e) {
              return (e.opacity && this.setOpacity(e.opacity), this);
            },
            bringToFront: function () {
              return (this._map && _t(this._image), this);
            },
            bringToBack: function () {
              return (this._map && vt(this._image), this);
            },
            setUrl: function (e) {
              return (
                (this._url = e),
                this._image && (this._image.src = e),
                this
              );
            },
            setBounds: function (e) {
              return ((this._bounds = z(e)), this._map && this._reset(), this);
            },
            getEvents: function () {
              var e = { zoom: this._reset, viewreset: this._reset };
              return (
                this._zoomAnimated && (e.zoomanim = this._animateZoom),
                e
              );
            },
            setZIndex: function (e) {
              return ((this.options.zIndex = e), this._updateZIndex(), this);
            },
            getBounds: function () {
              return this._bounds;
            },
            getElement: function () {
              return this._image;
            },
            _initImage: function () {
              var e = this._url.tagName === `IMG`,
                t = (this._image = e ? this._url : mt(`img`));
              (bt(t, `leaflet-image-layer`),
                this._zoomAnimated && bt(t, `leaflet-zoom-animated`),
                this.options.className && bt(t, this.options.className),
                (t.onselectstart = l),
                (t.onmousemove = l),
                (t.onload = i(this.fire, this, `load`)),
                (t.onerror = i(this._overlayOnError, this, `error`)),
                (this.options.crossOrigin || this.options.crossOrigin === ``) &&
                  (t.crossOrigin =
                    this.options.crossOrigin === !0
                      ? ``
                      : this.options.crossOrigin),
                this.options.zIndex && this._updateZIndex(),
                e
                  ? (this._url = t.src)
                  : ((t.src = this._url), (t.alt = this.options.alt)));
            },
            _animateZoom: function (e) {
              var t = this._map.getZoomScale(e.zoom),
                n = this._map._latLngBoundsToNewLayerBounds(
                  this._bounds,
                  e.zoom,
                  e.center,
                ).min;
              Dt(this._image, n, t);
            },
            _reset: function () {
              var e = this._image,
                t = new F(
                  this._map.latLngToLayerPoint(this._bounds.getNorthWest()),
                  this._map.latLngToLayerPoint(this._bounds.getSouthEast()),
                ),
                n = t.getSize();
              (Ot(e, t.min),
                (e.style.width = n.x + `px`),
                (e.style.height = n.y + `px`));
            },
            _updateOpacity: function () {
              wt(this._image, this.options.opacity);
            },
            _updateZIndex: function () {
              this._image &&
                this.options.zIndex !== void 0 &&
                this.options.zIndex !== null &&
                (this._image.style.zIndex = this.options.zIndex);
            },
            _overlayOnError: function () {
              this.fire(`error`);
              var e = this.options.errorOverlayUrl;
              e && this._url !== e && ((this._url = e), (this._image.src = e));
            },
            getCenter: function () {
              return this._bounds.getCenter();
            },
          }),
          kr = function (e, t, n) {
            return new Or(e, t, n);
          },
          Ar = Or.extend({
            options: {
              autoplay: !0,
              loop: !0,
              keepAspectRatio: !0,
              muted: !1,
              playsInline: !0,
            },
            _initImage: function () {
              var e = this._url.tagName === `VIDEO`,
                t = (this._image = e ? this._url : mt(`video`));
              if (
                (bt(t, `leaflet-image-layer`),
                this._zoomAnimated && bt(t, `leaflet-zoom-animated`),
                this.options.className && bt(t, this.options.className),
                (t.onselectstart = l),
                (t.onmousemove = l),
                (t.onloadeddata = i(this.fire, this, `load`)),
                e)
              ) {
                for (
                  var n = t.getElementsByTagName(`source`), r = [], a = 0;
                  a < n.length;
                  a++
                )
                  r.push(n[a].src);
                this._url = n.length > 0 ? r : [t.src];
              } else {
                (_(this._url) || (this._url = [this._url]),
                  !this.options.keepAspectRatio &&
                    Object.prototype.hasOwnProperty.call(
                      t.style,
                      `objectFit`,
                    ) &&
                    (t.style.objectFit = `fill`),
                  (t.autoplay = !!this.options.autoplay),
                  (t.loop = !!this.options.loop),
                  (t.muted = !!this.options.muted),
                  (t.playsInline = !!this.options.playsInline));
                for (var o = 0; o < this._url.length; o++) {
                  var s = mt(`source`);
                  ((s.src = this._url[o]), t.appendChild(s));
                }
              }
            },
          });
        function jr(e, t, n) {
          return new Ar(e, t, n);
        }
        var Mr = Or.extend({
          _initImage: function () {
            var e = (this._image = this._url);
            (bt(e, `leaflet-image-layer`),
              this._zoomAnimated && bt(e, `leaflet-zoom-animated`),
              this.options.className && bt(e, this.options.className),
              (e.onselectstart = l),
              (e.onmousemove = l));
          },
        });
        function Nr(e, t, n) {
          return new Mr(e, t, n);
        }
        var Pr = Xn.extend({
          options: {
            interactive: !1,
            offset: [0, 0],
            className: ``,
            pane: void 0,
            content: ``,
          },
          initialize: function (e, t) {
            (e && (e instanceof B || _(e))
              ? ((this._latlng = V(e)), p(this, t))
              : (p(this, e), (this._source = t)),
              this.options.content && (this._content = this.options.content));
          },
          openOn: function (e) {
            return (
              (e = arguments.length ? e : this._source._map),
              e.hasLayer(this) || e.addLayer(this),
              this
            );
          },
          close: function () {
            return (this._map && this._map.removeLayer(this), this);
          },
          toggle: function (e) {
            return (
              this._map
                ? this.close()
                : (arguments.length ? (this._source = e) : (e = this._source),
                  this._prepareOpen(),
                  this.openOn(e._map)),
              this
            );
          },
          onAdd: function (e) {
            ((this._zoomAnimated = e._zoomAnimated),
              this._container || this._initLayout(),
              e._fadeAnimated && wt(this._container, 0),
              clearTimeout(this._removeTimeout),
              this.getPane().appendChild(this._container),
              this.update(),
              e._fadeAnimated && wt(this._container, 1),
              this.bringToFront(),
              this.options.interactive &&
                (bt(this._container, `leaflet-interactive`),
                this.addInteractiveTarget(this._container)));
          },
          onRemove: function (e) {
            (e._fadeAnimated
              ? (wt(this._container, 0),
                (this._removeTimeout = setTimeout(
                  i(ht, void 0, this._container),
                  200,
                )))
              : ht(this._container),
              this.options.interactive &&
                (xt(this._container, `leaflet-interactive`),
                this.removeInteractiveTarget(this._container)));
          },
          getLatLng: function () {
            return this._latlng;
          },
          setLatLng: function (e) {
            return (
              (this._latlng = V(e)),
              this._map && (this._updatePosition(), this._adjustPan()),
              this
            );
          },
          getContent: function () {
            return this._content;
          },
          setContent: function (e) {
            return ((this._content = e), this.update(), this);
          },
          getElement: function () {
            return this._container;
          },
          update: function () {
            this._map &&
              ((this._container.style.visibility = `hidden`),
              this._updateContent(),
              this._updateLayout(),
              this._updatePosition(),
              (this._container.style.visibility = ``),
              this._adjustPan());
          },
          getEvents: function () {
            var e = {
              zoom: this._updatePosition,
              viewreset: this._updatePosition,
            };
            return (this._zoomAnimated && (e.zoomanim = this._animateZoom), e);
          },
          isOpen: function () {
            return !!this._map && this._map.hasLayer(this);
          },
          bringToFront: function () {
            return (this._map && _t(this._container), this);
          },
          bringToBack: function () {
            return (this._map && vt(this._container), this);
          },
          _prepareOpen: function (e) {
            var t = this._source;
            if (!t._map) return !1;
            if (t instanceof $n) {
              t = null;
              var n = this._source._layers;
              for (var r in n)
                if (n[r]._map) {
                  t = n[r];
                  break;
                }
              if (!t) return !1;
              this._source = t;
            }
            if (!e) {
              if (t.getCenter) e = t.getCenter();
              else if (t.getLatLng) e = t.getLatLng();
              else if (t.getBounds) e = t.getBounds().getCenter();
              else throw Error(`Unable to get source layer LatLng.`);
            }
            return (this.setLatLng(e), this._map && this.update(), !0);
          },
          _updateContent: function () {
            if (this._content) {
              var e = this._contentNode,
                t =
                  typeof this._content == `function`
                    ? this._content(this._source || this)
                    : this._content;
              if (typeof t == `string`) e.innerHTML = t;
              else {
                for (; e.hasChildNodes();) e.removeChild(e.firstChild);
                e.appendChild(t);
              }
              this.fire(`contentupdate`);
            }
          },
          _updatePosition: function () {
            if (this._map) {
              var e = this._map.latLngToLayerPoint(this._latlng),
                t = P(this.options.offset),
                n = this._getAnchor();
              this._zoomAnimated
                ? Ot(this._container, e.add(n))
                : (t = t.add(e).add(n));
              var r = (this._containerBottom = -t.y),
                i = (this._containerLeft =
                  -Math.round(this._containerWidth / 2) + t.x);
              ((this._container.style.bottom = r + `px`),
                (this._container.style.left = i + `px`));
            }
          },
          _getAnchor: function () {
            return [0, 0];
          },
        });
        (ln.include({
          _initOverlay: function (e, t, n, r) {
            var i = t;
            return (
              i instanceof e || (i = new e(r).setContent(t)),
              n && i.setLatLng(n),
              i
            );
          },
        }),
          Xn.include({
            _initOverlay: function (e, t, n, r) {
              var i = n;
              return (
                i instanceof e
                  ? (p(i, r), (i._source = this))
                  : ((i = t && !r ? t : new e(r, this)), i.setContent(n)),
                i
              );
            },
          }));
        var Fr = Pr.extend({
            options: {
              pane: `popupPane`,
              offset: [0, 7],
              maxWidth: 300,
              minWidth: 50,
              maxHeight: null,
              autoPan: !0,
              autoPanPaddingTopLeft: null,
              autoPanPaddingBottomRight: null,
              autoPanPadding: [5, 5],
              keepInView: !1,
              closeButton: !0,
              autoClose: !0,
              closeOnEscapeKey: !0,
              className: ``,
            },
            openOn: function (e) {
              return (
                (e = arguments.length ? e : this._source._map),
                !e.hasLayer(this) &&
                  e._popup &&
                  e._popup.options.autoClose &&
                  e.removeLayer(e._popup),
                (e._popup = this),
                Pr.prototype.openOn.call(this, e)
              );
            },
            onAdd: function (e) {
              (Pr.prototype.onAdd.call(this, e),
                e.fire(`popupopen`, { popup: this }),
                this._source &&
                  (this._source.fire(`popupopen`, { popup: this }, !0),
                  this._source instanceof sr ||
                    this._source.on(`preclick`, Xt)));
            },
            onRemove: function (e) {
              (Pr.prototype.onRemove.call(this, e),
                e.fire(`popupclose`, { popup: this }),
                this._source &&
                  (this._source.fire(`popupclose`, { popup: this }, !0),
                  this._source instanceof sr ||
                    this._source.off(`preclick`, Xt)));
            },
            getEvents: function () {
              var e = Pr.prototype.getEvents.call(this);
              return (
                (this.options.closeOnClick === void 0
                  ? this._map.options.closePopupOnClick
                  : this.options.closeOnClick) && (e.preclick = this.close),
                this.options.keepInView && (e.moveend = this._adjustPan),
                e
              );
            },
            _initLayout: function () {
              var e = `leaflet-popup`,
                t = (this._container = mt(
                  `div`,
                  e +
                    ` ` +
                    (this.options.className || ``) +
                    ` leaflet-zoom-animated`,
                )),
                n = (this._wrapper = mt(`div`, e + `-content-wrapper`, t));
              if (
                ((this._contentNode = mt(`div`, e + `-content`, n)),
                Qt(t),
                Zt(this._contentNode),
                Ut(t, `contextmenu`, Xt),
                (this._tipContainer = mt(`div`, e + `-tip-container`, t)),
                (this._tip = mt(`div`, e + `-tip`, this._tipContainer)),
                this.options.closeButton)
              ) {
                var r = (this._closeButton = mt(`a`, e + `-close-button`, t));
                (r.setAttribute(`role`, `button`),
                  r.setAttribute(`aria-label`, `Close popup`),
                  (r.href = `#close`),
                  (r.innerHTML = `<span aria-hidden="true">&#215;</span>`),
                  Ut(
                    r,
                    `click`,
                    function (e) {
                      ($t(e), this.close());
                    },
                    this,
                  ));
              }
            },
            _updateLayout: function () {
              var e = this._contentNode,
                t = e.style;
              ((t.width = ``), (t.whiteSpace = `nowrap`));
              var n = e.offsetWidth;
              ((n = Math.min(n, this.options.maxWidth)),
                (n = Math.max(n, this.options.minWidth)),
                (t.width = n + 1 + `px`),
                (t.whiteSpace = ``),
                (t.height = ``));
              var r = e.offsetHeight,
                i = this.options.maxHeight,
                a = `leaflet-popup-scrolled`;
              (i && r > i ? ((t.height = i + `px`), bt(e, a)) : xt(e, a),
                (this._containerWidth = this._container.offsetWidth));
            },
            _animateZoom: function (e) {
              var t = this._map._latLngToNewLayerPoint(
                  this._latlng,
                  e.zoom,
                  e.center,
                ),
                n = this._getAnchor();
              Ot(this._container, t.add(n));
            },
            _adjustPan: function () {
              if (this.options.autoPan) {
                if (
                  (this._map._panAnim && this._map._panAnim.stop(),
                  this._autopanning)
                )
                  this._autopanning = !1;
                else {
                  var e = this._map,
                    t = parseInt(pt(this._container, `marginBottom`), 10) || 0,
                    n = this._container.offsetHeight + t,
                    r = this._containerWidth,
                    i = new M(this._containerLeft, -n - this._containerBottom);
                  i._add(kt(this._container));
                  var a = e.layerPointToContainerPoint(i),
                    o = P(this.options.autoPanPadding),
                    s = P(this.options.autoPanPaddingTopLeft || o),
                    c = P(this.options.autoPanPaddingBottomRight || o),
                    l = e.getSize(),
                    u = 0,
                    d = 0;
                  (a.x + r + c.x > l.x && (u = a.x + r - l.x + c.x),
                    a.x - u - s.x < 0 && (u = a.x - s.x),
                    a.y + n + c.y > l.y && (d = a.y + n - l.y + c.y),
                    a.y - d - s.y < 0 && (d = a.y - s.y),
                    (u || d) &&
                      (this.options.keepInView && (this._autopanning = !0),
                      e.fire(`autopanstart`).panBy([u, d])));
                }
              }
            },
            _getAnchor: function () {
              return P(
                this._source && this._source._getPopupAnchor
                  ? this._source._getPopupAnchor()
                  : [0, 0],
              );
            },
          }),
          Ir = function (e, t) {
            return new Fr(e, t);
          };
        (ln.mergeOptions({ closePopupOnClick: !0 }),
          ln.include({
            openPopup: function (e, t, n) {
              return (this._initOverlay(Fr, e, t, n).openOn(this), this);
            },
            closePopup: function (e) {
              return (
                (e = arguments.length ? e : this._popup),
                e && e.close(),
                this
              );
            },
          }),
          Xn.include({
            bindPopup: function (e, t) {
              return (
                (this._popup = this._initOverlay(Fr, this._popup, e, t)),
                (this._popupHandlersAdded ||=
                  (this.on({
                    click: this._openPopup,
                    keypress: this._onKeyPress,
                    remove: this.closePopup,
                    move: this._movePopup,
                  }),
                  !0)),
                this
              );
            },
            unbindPopup: function () {
              return (
                (this._popup &&=
                  (this.off({
                    click: this._openPopup,
                    keypress: this._onKeyPress,
                    remove: this.closePopup,
                    move: this._movePopup,
                  }),
                  (this._popupHandlersAdded = !1),
                  null)),
                this
              );
            },
            openPopup: function (e) {
              return (
                this._popup &&
                  (this instanceof $n || (this._popup._source = this),
                  this._popup._prepareOpen(e || this._latlng) &&
                    this._popup.openOn(this._map)),
                this
              );
            },
            closePopup: function () {
              return (this._popup && this._popup.close(), this);
            },
            togglePopup: function () {
              return (this._popup && this._popup.toggle(this), this);
            },
            isPopupOpen: function () {
              return this._popup ? this._popup.isOpen() : !1;
            },
            setPopupContent: function (e) {
              return (this._popup && this._popup.setContent(e), this);
            },
            getPopup: function () {
              return this._popup;
            },
            _openPopup: function (e) {
              if (this._popup && this._map) {
                en(e);
                var t = e.layer || e.target;
                this._popup._source === t && !(t instanceof sr)
                  ? this._map.hasLayer(this._popup)
                    ? this.closePopup()
                    : this.openPopup(e.latlng)
                  : ((this._popup._source = t), this.openPopup(e.latlng));
              }
            },
            _movePopup: function (e) {
              this._popup.setLatLng(e.latlng);
            },
            _onKeyPress: function (e) {
              e.originalEvent.keyCode === 13 && this._openPopup(e);
            },
          }));
        var Lr = Pr.extend({
            options: {
              pane: `tooltipPane`,
              offset: [0, 0],
              direction: `auto`,
              permanent: !1,
              sticky: !1,
              opacity: 0.9,
            },
            onAdd: function (e) {
              (Pr.prototype.onAdd.call(this, e),
                this.setOpacity(this.options.opacity),
                e.fire(`tooltipopen`, { tooltip: this }),
                this._source &&
                  (this.addEventParent(this._source),
                  this._source.fire(`tooltipopen`, { tooltip: this }, !0)));
            },
            onRemove: function (e) {
              (Pr.prototype.onRemove.call(this, e),
                e.fire(`tooltipclose`, { tooltip: this }),
                this._source &&
                  (this.removeEventParent(this._source),
                  this._source.fire(`tooltipclose`, { tooltip: this }, !0)));
            },
            getEvents: function () {
              var e = Pr.prototype.getEvents.call(this);
              return (this.options.permanent || (e.preclick = this.close), e);
            },
            _initLayout: function () {
              var e =
                `leaflet-tooltip ` +
                (this.options.className || ``) +
                ` leaflet-zoom-` +
                (this._zoomAnimated ? `animated` : `hide`);
              ((this._contentNode = this._container = mt(`div`, e)),
                this._container.setAttribute(`role`, `tooltip`),
                this._container.setAttribute(
                  `id`,
                  `leaflet-tooltip-` + o(this),
                ));
            },
            _updateLayout: function () {},
            _adjustPan: function () {},
            _setPosition: function (e) {
              var t,
                n,
                r = this._map,
                i = this._container,
                a = r.latLngToContainerPoint(r.getCenter()),
                o = r.layerPointToContainerPoint(e),
                s = this.options.direction,
                c = i.offsetWidth,
                l = i.offsetHeight,
                u = P(this.options.offset),
                d = this._getAnchor();
              (s === `top`
                ? ((t = c / 2), (n = l))
                : s === `bottom`
                  ? ((t = c / 2), (n = 0))
                  : s === `center`
                    ? ((t = c / 2), (n = l / 2))
                    : s === `right`
                      ? ((t = 0), (n = l / 2))
                      : s === `left`
                        ? ((t = c), (n = l / 2))
                        : o.x < a.x
                          ? ((s = `right`), (t = 0), (n = l / 2))
                          : ((s = `left`),
                            (t = c + (u.x + d.x) * 2),
                            (n = l / 2)),
                (e = e
                  .subtract(P(t, n, !0))
                  .add(u)
                  .add(d)),
                xt(i, `leaflet-tooltip-right`),
                xt(i, `leaflet-tooltip-left`),
                xt(i, `leaflet-tooltip-top`),
                xt(i, `leaflet-tooltip-bottom`),
                bt(i, `leaflet-tooltip-` + s),
                Ot(i, e));
            },
            _updatePosition: function () {
              var e = this._map.latLngToLayerPoint(this._latlng);
              this._setPosition(e);
            },
            setOpacity: function (e) {
              ((this.options.opacity = e),
                this._container && wt(this._container, e));
            },
            _animateZoom: function (e) {
              var t = this._map._latLngToNewLayerPoint(
                this._latlng,
                e.zoom,
                e.center,
              );
              this._setPosition(t);
            },
            _getAnchor: function () {
              return P(
                this._source &&
                  this._source._getTooltipAnchor &&
                  !this.options.sticky
                  ? this._source._getTooltipAnchor()
                  : [0, 0],
              );
            },
          }),
          Rr = function (e, t) {
            return new Lr(e, t);
          };
        (ln.include({
          openTooltip: function (e, t, n) {
            return (this._initOverlay(Lr, e, t, n).openOn(this), this);
          },
          closeTooltip: function (e) {
            return (e.close(), this);
          },
        }),
          Xn.include({
            bindTooltip: function (e, t) {
              return (
                this._tooltip && this.isTooltipOpen() && this.unbindTooltip(),
                (this._tooltip = this._initOverlay(Lr, this._tooltip, e, t)),
                this._initTooltipInteractions(),
                this._tooltip.options.permanent &&
                  this._map &&
                  this._map.hasLayer(this) &&
                  this.openTooltip(),
                this
              );
            },
            unbindTooltip: function () {
              return (
                (this._tooltip &&=
                  (this._initTooltipInteractions(!0),
                  this.closeTooltip(),
                  null)),
                this
              );
            },
            _initTooltipInteractions: function (e) {
              if (e || !this._tooltipHandlersAdded) {
                var t = e ? `off` : `on`,
                  n = { remove: this.closeTooltip, move: this._moveTooltip };
                (this._tooltip.options.permanent
                  ? (n.add = this._openTooltip)
                  : ((n.mouseover = this._openTooltip),
                    (n.mouseout = this.closeTooltip),
                    (n.click = this._openTooltip),
                    this._map
                      ? this._addFocusListeners()
                      : (n.add = this._addFocusListeners)),
                  this._tooltip.options.sticky &&
                    (n.mousemove = this._moveTooltip),
                  this[t](n),
                  (this._tooltipHandlersAdded = !e));
              }
            },
            openTooltip: function (e) {
              return (
                this._tooltip &&
                  (this instanceof $n || (this._tooltip._source = this),
                  this._tooltip._prepareOpen(e) &&
                    (this._tooltip.openOn(this._map),
                    this.getElement
                      ? this._setAriaDescribedByOnLayer(this)
                      : this.eachLayer &&
                        this.eachLayer(this._setAriaDescribedByOnLayer, this))),
                this
              );
            },
            closeTooltip: function () {
              if (this._tooltip) return this._tooltip.close();
            },
            toggleTooltip: function () {
              return (this._tooltip && this._tooltip.toggle(this), this);
            },
            isTooltipOpen: function () {
              return this._tooltip.isOpen();
            },
            setTooltipContent: function (e) {
              return (this._tooltip && this._tooltip.setContent(e), this);
            },
            getTooltip: function () {
              return this._tooltip;
            },
            _addFocusListeners: function () {
              this.getElement
                ? this._addFocusListenersOnLayer(this)
                : this.eachLayer &&
                  this.eachLayer(this._addFocusListenersOnLayer, this);
            },
            _addFocusListenersOnLayer: function (e) {
              var t = typeof e.getElement == `function` && e.getElement();
              t &&
                (Ut(
                  t,
                  `focus`,
                  function () {
                    ((this._tooltip._source = e), this.openTooltip());
                  },
                  this,
                ),
                Ut(t, `blur`, this.closeTooltip, this));
            },
            _setAriaDescribedByOnLayer: function (e) {
              var t = typeof e.getElement == `function` && e.getElement();
              t &&
                t.setAttribute(`aria-describedby`, this._tooltip._container.id);
            },
            _openTooltip: function (e) {
              if (this._tooltip && this._map) {
                if (
                  this._map.dragging &&
                  this._map.dragging.moving() &&
                  !this._openOnceFlag
                ) {
                  this._openOnceFlag = !0;
                  var t = this;
                  this._map.once(`moveend`, function () {
                    ((t._openOnceFlag = !1), t._openTooltip(e));
                  });
                } else
                  ((this._tooltip._source = e.layer || e.target),
                    this.openTooltip(
                      this._tooltip.options.sticky ? e.latlng : void 0,
                    ));
              }
            },
            _moveTooltip: function (e) {
              var t = e.latlng,
                n,
                r;
              (this._tooltip.options.sticky &&
                e.originalEvent &&
                ((n = this._map.mouseEventToContainerPoint(e.originalEvent)),
                (r = this._map.containerPointToLayerPoint(n)),
                (t = this._map.layerPointToLatLng(r))),
                this._tooltip.setLatLng(t));
            },
          }));
        var zr = tr.extend({
          options: {
            iconSize: [12, 12],
            html: !1,
            bgPos: null,
            className: `leaflet-div-icon`,
          },
          createIcon: function (e) {
            var t =
                e && e.tagName === `DIV` ? e : document.createElement(`div`),
              n = this.options;
            if (
              (n.html instanceof Element
                ? (gt(t), t.appendChild(n.html))
                : (t.innerHTML = n.html === !1 ? `` : n.html),
              n.bgPos)
            ) {
              var r = P(n.bgPos);
              t.style.backgroundPosition = -r.x + `px ` + -r.y + `px`;
            }
            return (this._setIconStyles(t, `icon`), t);
          },
          createShadow: function () {
            return null;
          },
        });
        function Br(e) {
          return new zr(e);
        }
        tr.Default = rr;
        var Vr = Xn.extend({
          options: {
            tileSize: 256,
            opacity: 1,
            updateWhenIdle: q.mobile,
            updateWhenZooming: !0,
            updateInterval: 200,
            zIndex: 1,
            bounds: null,
            minZoom: 0,
            maxZoom: void 0,
            maxNativeZoom: void 0,
            minNativeZoom: void 0,
            noWrap: !1,
            pane: `tilePane`,
            className: ``,
            keepBuffer: 2,
          },
          initialize: function (e) {
            p(this, e);
          },
          onAdd: function () {
            (this._initContainer(),
              (this._levels = {}),
              (this._tiles = {}),
              this._resetView());
          },
          beforeAdd: function (e) {
            e._addZoomLimit(this);
          },
          onRemove: function (e) {
            (this._removeAllTiles(),
              ht(this._container),
              e._removeZoomLimit(this),
              (this._container = null),
              (this._tileZoom = void 0));
          },
          bringToFront: function () {
            return (
              this._map && (_t(this._container), this._setAutoZIndex(Math.max)),
              this
            );
          },
          bringToBack: function () {
            return (
              this._map && (vt(this._container), this._setAutoZIndex(Math.min)),
              this
            );
          },
          getContainer: function () {
            return this._container;
          },
          setOpacity: function (e) {
            return ((this.options.opacity = e), this._updateOpacity(), this);
          },
          setZIndex: function (e) {
            return ((this.options.zIndex = e), this._updateZIndex(), this);
          },
          isLoading: function () {
            return this._loading;
          },
          redraw: function () {
            if (this._map) {
              this._removeAllTiles();
              var e = this._clampZoom(this._map.getZoom());
              (e !== this._tileZoom &&
                ((this._tileZoom = e), this._updateLevels()),
                this._update());
            }
            return this;
          },
          getEvents: function () {
            var e = {
              viewprereset: this._invalidateAll,
              viewreset: this._resetView,
              zoom: this._resetView,
              moveend: this._onMoveEnd,
            };
            return (
              this.options.updateWhenIdle ||
                ((this._onMove ||= s(
                  this._onMoveEnd,
                  this.options.updateInterval,
                  this,
                )),
                (e.move = this._onMove)),
              this._zoomAnimated && (e.zoomanim = this._animateZoom),
              e
            );
          },
          createTile: function () {
            return document.createElement(`div`);
          },
          getTileSize: function () {
            var e = this.options.tileSize;
            return e instanceof M ? e : new M(e, e);
          },
          _updateZIndex: function () {
            this._container &&
              this.options.zIndex !== void 0 &&
              this.options.zIndex !== null &&
              (this._container.style.zIndex = this.options.zIndex);
          },
          _setAutoZIndex: function (e) {
            for (
              var t = this.getPane().children,
                n = -e(-1 / 0, 1 / 0),
                r = 0,
                i = t.length,
                a;
              r < i;
              r++
            )
              ((a = t[r].style.zIndex),
                t[r] !== this._container && a && (n = e(n, +a)));
            isFinite(n) &&
              ((this.options.zIndex = n + e(-1, 1)), this._updateZIndex());
          },
          _updateOpacity: function () {
            if (this._map && !q.ielt9) {
              wt(this._container, this.options.opacity);
              var e = +new Date(),
                t = !1,
                n = !1;
              for (var r in this._tiles) {
                var i = this._tiles[r];
                if (i.current && i.loaded) {
                  var a = Math.min(1, (e - i.loaded) / 200);
                  (wt(i.el, a),
                    a < 1
                      ? (t = !0)
                      : (i.active ? (n = !0) : this._onOpaqueTile(i),
                        (i.active = !0)));
                }
              }
              (n && !this._noPrune && this._pruneTiles(),
                t &&
                  (E(this._fadeFrame),
                  (this._fadeFrame = T(this._updateOpacity, this))));
            }
          },
          _onOpaqueTile: l,
          _initContainer: function () {
            this._container ||
              ((this._container = mt(
                `div`,
                `leaflet-layer ` + (this.options.className || ``),
              )),
              this._updateZIndex(),
              this.options.opacity < 1 && this._updateOpacity(),
              this.getPane().appendChild(this._container));
          },
          _updateLevels: function () {
            var e = this._tileZoom,
              t = this.options.maxZoom;
            if (e !== void 0) {
              for (var n in this._levels)
                ((n = Number(n)),
                  this._levels[n].el.children.length || n === e
                    ? ((this._levels[n].el.style.zIndex = t - Math.abs(e - n)),
                      this._onUpdateLevel(n))
                    : (ht(this._levels[n].el),
                      this._removeTilesAtZoom(n),
                      this._onRemoveLevel(n),
                      delete this._levels[n]));
              var r = this._levels[e],
                i = this._map;
              return (
                r ||
                  ((r = this._levels[e] = {}),
                  (r.el = mt(
                    `div`,
                    `leaflet-tile-container leaflet-zoom-animated`,
                    this._container,
                  )),
                  (r.el.style.zIndex = t),
                  (r.origin = i
                    .project(i.unproject(i.getPixelOrigin()), e)
                    .round()),
                  (r.zoom = e),
                  this._setZoomTransform(r, i.getCenter(), i.getZoom()),
                  r.el.offsetWidth,
                  this._onCreateLevel(r)),
                (this._level = r),
                r
              );
            }
          },
          _onUpdateLevel: l,
          _onRemoveLevel: l,
          _onCreateLevel: l,
          _pruneTiles: function () {
            if (this._map) {
              var e,
                t,
                n = this._map.getZoom();
              if (n > this.options.maxZoom || n < this.options.minZoom)
                this._removeAllTiles();
              else {
                for (e in this._tiles)
                  ((t = this._tiles[e]), (t.retain = t.current));
                for (e in this._tiles)
                  if (((t = this._tiles[e]), t.current && !t.active)) {
                    var r = t.coords;
                    this._retainParent(r.x, r.y, r.z, r.z - 5) ||
                      this._retainChildren(r.x, r.y, r.z, r.z + 2);
                  }
                for (e in this._tiles)
                  this._tiles[e].retain || this._removeTile(e);
              }
            }
          },
          _removeTilesAtZoom: function (e) {
            for (var t in this._tiles)
              this._tiles[t].coords.z === e && this._removeTile(t);
          },
          _removeAllTiles: function () {
            for (var e in this._tiles) this._removeTile(e);
          },
          _invalidateAll: function () {
            for (var e in this._levels)
              (ht(this._levels[e].el),
                this._onRemoveLevel(Number(e)),
                delete this._levels[e]);
            (this._removeAllTiles(), (this._tileZoom = void 0));
          },
          _retainParent: function (e, t, n, r) {
            var i = Math.floor(e / 2),
              a = Math.floor(t / 2),
              o = n - 1,
              s = new M(+i, +a);
            s.z = +o;
            var c = this._tileCoordsToKey(s),
              l = this._tiles[c];
            return l && l.active
              ? ((l.retain = !0), !0)
              : (l && l.loaded && (l.retain = !0),
                o > r && this._retainParent(i, a, o, r));
          },
          _retainChildren: function (e, t, n, r) {
            for (var i = 2 * e; i < 2 * e + 2; i++)
              for (var a = 2 * t; a < 2 * t + 2; a++) {
                var o = new M(i, a);
                o.z = n + 1;
                var s = this._tileCoordsToKey(o),
                  c = this._tiles[s];
                c && c.active
                  ? (c.retain = !0)
                  : (c && c.loaded && (c.retain = !0),
                    n + 1 < r && this._retainChildren(i, a, n + 1, r));
              }
          },
          _resetView: function (e) {
            var t = e && (e.pinch || e.flyTo);
            this._setView(this._map.getCenter(), this._map.getZoom(), t, t);
          },
          _animateZoom: function (e) {
            this._setView(e.center, e.zoom, !0, e.noUpdate);
          },
          _clampZoom: function (e) {
            var t = this.options;
            return t.minNativeZoom !== void 0 && e < t.minNativeZoom
              ? t.minNativeZoom
              : t.maxNativeZoom !== void 0 && t.maxNativeZoom < e
                ? t.maxNativeZoom
                : e;
          },
          _setView: function (e, t, n, r) {
            var i = Math.round(t);
            i =
              (this.options.maxZoom !== void 0 && i > this.options.maxZoom) ||
              (this.options.minZoom !== void 0 && i < this.options.minZoom)
                ? void 0
                : this._clampZoom(i);
            var a = this.options.updateWhenZooming && i !== this._tileZoom;
            ((!r || a) &&
              ((this._tileZoom = i),
              this._abortLoading && this._abortLoading(),
              this._updateLevels(),
              this._resetGrid(),
              i !== void 0 && this._update(e),
              n || this._pruneTiles(),
              (this._noPrune = !!n)),
              this._setZoomTransforms(e, t));
          },
          _setZoomTransforms: function (e, t) {
            for (var n in this._levels)
              this._setZoomTransform(this._levels[n], e, t);
          },
          _setZoomTransform: function (e, t, n) {
            var r = this._map.getZoomScale(n, e.zoom),
              i = e.origin
                .multiplyBy(r)
                .subtract(this._map._getNewPixelOrigin(t, n))
                .round();
            q.any3d ? Dt(e.el, i, r) : Ot(e.el, i);
          },
          _resetGrid: function () {
            var e = this._map,
              t = e.options.crs,
              n = (this._tileSize = this.getTileSize()),
              r = this._tileZoom,
              i = this._map.getPixelWorldBounds(this._tileZoom);
            (i && (this._globalTileRange = this._pxBoundsToTileRange(i)),
              (this._wrapX = t.wrapLng &&
                !this.options.noWrap && [
                  Math.floor(e.project([0, t.wrapLng[0]], r).x / n.x),
                  Math.ceil(e.project([0, t.wrapLng[1]], r).x / n.y),
                ]),
              (this._wrapY = t.wrapLat &&
                !this.options.noWrap && [
                  Math.floor(e.project([t.wrapLat[0], 0], r).y / n.x),
                  Math.ceil(e.project([t.wrapLat[1], 0], r).y / n.y),
                ]));
          },
          _onMoveEnd: function () {
            this._map && !this._map._animatingZoom && this._update();
          },
          _getTiledPixelBounds: function (e) {
            var t = this._map,
              n = t._animatingZoom
                ? Math.max(t._animateToZoom, t.getZoom())
                : t.getZoom(),
              r = t.getZoomScale(n, this._tileZoom),
              i = t.project(e, this._tileZoom).floor(),
              a = t.getSize().divideBy(r * 2);
            return new F(i.subtract(a), i.add(a));
          },
          _update: function (e) {
            var t = this._map;
            if (t) {
              var n = this._clampZoom(t.getZoom());
              if (
                (e === void 0 && (e = t.getCenter()), this._tileZoom !== void 0)
              ) {
                var r = this._getTiledPixelBounds(e),
                  i = this._pxBoundsToTileRange(r),
                  a = i.getCenter(),
                  o = [],
                  s = this.options.keepBuffer,
                  c = new F(
                    i.getBottomLeft().subtract([s, -s]),
                    i.getTopRight().add([s, -s]),
                  );
                if (!(
                  isFinite(i.min.x) &&
                  isFinite(i.min.y) &&
                  isFinite(i.max.x) &&
                  isFinite(i.max.y)
                ))
                  throw Error(`Attempted to load an infinite number of tiles`);
                for (var l in this._tiles) {
                  var u = this._tiles[l].coords;
                  (u.z === this._tileZoom && c.contains(new M(u.x, u.y))) ||
                    (this._tiles[l].current = !1);
                }
                if (Math.abs(n - this._tileZoom) > 1) this._setView(e, n);
                else {
                  for (var d = i.min.y; d <= i.max.y; d++)
                    for (var f = i.min.x; f <= i.max.x; f++) {
                      var p = new M(f, d);
                      if (((p.z = this._tileZoom), this._isValidTile(p))) {
                        var m = this._tiles[this._tileCoordsToKey(p)];
                        m ? (m.current = !0) : o.push(p);
                      }
                    }
                  if (
                    (o.sort(function (e, t) {
                      return e.distanceTo(a) - t.distanceTo(a);
                    }),
                    o.length !== 0)
                  ) {
                    this._loading ||
                      ((this._loading = !0), this.fire(`loading`));
                    var h = document.createDocumentFragment();
                    for (f = 0; f < o.length; f++) this._addTile(o[f], h);
                    this._level.el.appendChild(h);
                  }
                }
              }
            }
          },
          _isValidTile: function (e) {
            var t = this._map.options.crs;
            if (!t.infinite) {
              var n = this._globalTileRange;
              if (
                (!t.wrapLng && (e.x < n.min.x || e.x > n.max.x)) ||
                (!t.wrapLat && (e.y < n.min.y || e.y > n.max.y))
              )
                return !1;
            }
            if (!this.options.bounds) return !0;
            var r = this._tileCoordsToBounds(e);
            return z(this.options.bounds).overlaps(r);
          },
          _keyToBounds: function (e) {
            return this._tileCoordsToBounds(this._keyToTileCoords(e));
          },
          _tileCoordsToNwSe: function (e) {
            var t = this._map,
              n = this.getTileSize(),
              r = e.scaleBy(n),
              i = r.add(n);
            return [t.unproject(r, e.z), t.unproject(i, e.z)];
          },
          _tileCoordsToBounds: function (e) {
            var t = this._tileCoordsToNwSe(e),
              n = new R(t[0], t[1]);
            return (
              this.options.noWrap || (n = this._map.wrapLatLngBounds(n)),
              n
            );
          },
          _tileCoordsToKey: function (e) {
            return e.x + `:` + e.y + `:` + e.z;
          },
          _keyToTileCoords: function (e) {
            var t = e.split(`:`),
              n = new M(+t[0], +t[1]);
            return ((n.z = +t[2]), n);
          },
          _removeTile: function (e) {
            var t = this._tiles[e];
            t &&
              (ht(t.el),
              delete this._tiles[e],
              this.fire(`tileunload`, {
                tile: t.el,
                coords: this._keyToTileCoords(e),
              }));
          },
          _initTile: function (e) {
            bt(e, `leaflet-tile`);
            var t = this.getTileSize();
            ((e.style.width = t.x + `px`),
              (e.style.height = t.y + `px`),
              (e.onselectstart = l),
              (e.onmousemove = l),
              q.ielt9 &&
                this.options.opacity < 1 &&
                wt(e, this.options.opacity));
          },
          _addTile: function (e, t) {
            var n = this._getTilePos(e),
              r = this._tileCoordsToKey(e),
              a = this.createTile(
                this._wrapCoords(e),
                i(this._tileReady, this, e),
              );
            (this._initTile(a),
              this.createTile.length < 2 &&
                T(i(this._tileReady, this, e, null, a)),
              Ot(a, n),
              (this._tiles[r] = { el: a, coords: e, current: !0 }),
              t.appendChild(a),
              this.fire(`tileloadstart`, { tile: a, coords: e }));
          },
          _tileReady: function (e, t, n) {
            t && this.fire(`tileerror`, { error: t, tile: n, coords: e });
            var r = this._tileCoordsToKey(e);
            ((n = this._tiles[r]),
              n &&
                ((n.loaded = +new Date()),
                this._map._fadeAnimated
                  ? (wt(n.el, 0),
                    E(this._fadeFrame),
                    (this._fadeFrame = T(this._updateOpacity, this)))
                  : ((n.active = !0), this._pruneTiles()),
                t ||
                  (bt(n.el, `leaflet-tile-loaded`),
                  this.fire(`tileload`, { tile: n.el, coords: e })),
                this._noTilesToLoad() &&
                  ((this._loading = !1),
                  this.fire(`load`),
                  q.ielt9 || !this._map._fadeAnimated
                    ? T(this._pruneTiles, this)
                    : setTimeout(i(this._pruneTiles, this), 250))));
          },
          _getTilePos: function (e) {
            return e.scaleBy(this.getTileSize()).subtract(this._level.origin);
          },
          _wrapCoords: function (e) {
            var t = new M(
              this._wrapX ? c(e.x, this._wrapX) : e.x,
              this._wrapY ? c(e.y, this._wrapY) : e.y,
            );
            return ((t.z = e.z), t);
          },
          _pxBoundsToTileRange: function (e) {
            var t = this.getTileSize();
            return new F(
              e.min.unscaleBy(t).floor(),
              e.max.unscaleBy(t).ceil().subtract([1, 1]),
            );
          },
          _noTilesToLoad: function () {
            for (var e in this._tiles) if (!this._tiles[e].loaded) return !1;
            return !0;
          },
        });
        function Hr(e) {
          return new Vr(e);
        }
        var Ur = Vr.extend({
          options: {
            minZoom: 0,
            maxZoom: 18,
            subdomains: `abc`,
            errorTileUrl: ``,
            zoomOffset: 0,
            tms: !1,
            zoomReverse: !1,
            detectRetina: !1,
            crossOrigin: !1,
            referrerPolicy: !1,
          },
          initialize: function (e, t) {
            ((this._url = e),
              (t = p(this, t)),
              t.detectRetina && q.retina && t.maxZoom > 0
                ? ((t.tileSize = Math.floor(t.tileSize / 2)),
                  t.zoomReverse
                    ? (t.zoomOffset--,
                      (t.minZoom = Math.min(t.maxZoom, t.minZoom + 1)))
                    : (t.zoomOffset++,
                      (t.maxZoom = Math.max(t.minZoom, t.maxZoom - 1))),
                  (t.minZoom = Math.max(0, t.minZoom)))
                : t.zoomReverse
                  ? (t.minZoom = Math.min(t.maxZoom, t.minZoom))
                  : (t.maxZoom = Math.max(t.minZoom, t.maxZoom)),
              typeof t.subdomains == `string` &&
                (t.subdomains = t.subdomains.split(``)),
              this.on(`tileunload`, this._onTileRemove));
          },
          setUrl: function (e, t) {
            return (
              this._url === e && t === void 0 && (t = !0),
              (this._url = e),
              t || this.redraw(),
              this
            );
          },
          createTile: function (e, t) {
            var n = document.createElement(`img`);
            return (
              Ut(n, `load`, i(this._tileOnLoad, this, t, n)),
              Ut(n, `error`, i(this._tileOnError, this, t, n)),
              (this.options.crossOrigin || this.options.crossOrigin === ``) &&
                (n.crossOrigin =
                  this.options.crossOrigin === !0
                    ? ``
                    : this.options.crossOrigin),
              typeof this.options.referrerPolicy == `string` &&
                (n.referrerPolicy = this.options.referrerPolicy),
              (n.alt = ``),
              (n.src = this.getTileUrl(e)),
              n
            );
          },
          getTileUrl: function (e) {
            var t = {
              r: q.retina ? `@2x` : ``,
              s: this._getSubdomain(e),
              x: e.x,
              y: e.y,
              z: this._getZoomForUrl(),
            };
            if (this._map && !this._map.options.crs.infinite) {
              var r = this._globalTileRange.max.y - e.y;
              (this.options.tms && (t.y = r), (t[`-y`] = r));
            }
            return g(this._url, n(t, this.options));
          },
          _tileOnLoad: function (e, t) {
            q.ielt9 ? setTimeout(i(e, this, null, t), 0) : e(null, t);
          },
          _tileOnError: function (e, t, n) {
            var r = this.options.errorTileUrl;
            (r && t.getAttribute(`src`) !== r && (t.src = r), e(n, t));
          },
          _onTileRemove: function (e) {
            e.tile.onload = null;
          },
          _getZoomForUrl: function () {
            var e = this._tileZoom,
              t = this.options.maxZoom,
              n = this.options.zoomReverse,
              r = this.options.zoomOffset;
            return (n && (e = t - e), e + r);
          },
          _getSubdomain: function (e) {
            var t = Math.abs(e.x + e.y) % this.options.subdomains.length;
            return this.options.subdomains[t];
          },
          _abortLoading: function () {
            var e, t;
            for (e in this._tiles)
              if (
                this._tiles[e].coords.z !== this._tileZoom &&
                ((t = this._tiles[e].el),
                (t.onload = l),
                (t.onerror = l),
                !t.complete)
              ) {
                t.src = y;
                var n = this._tiles[e].coords;
                (ht(t),
                  delete this._tiles[e],
                  this.fire(`tileabort`, { tile: t, coords: n }));
              }
          },
          _removeTile: function (e) {
            var t = this._tiles[e];
            if (t)
              return (
                t.el.setAttribute(`src`, y),
                Vr.prototype._removeTile.call(this, e)
              );
          },
          _tileReady: function (e, t, n) {
            if (!(!this._map || (n && n.getAttribute(`src`) === y)))
              return Vr.prototype._tileReady.call(this, e, t, n);
          },
        });
        function J(e, t) {
          return new Ur(e, t);
        }
        var Y = Ur.extend({
          defaultWmsParams: {
            service: `WMS`,
            request: `GetMap`,
            layers: ``,
            styles: ``,
            format: `image/jpeg`,
            transparent: !1,
            version: `1.1.1`,
          },
          options: { crs: null, uppercase: !1 },
          initialize: function (e, t) {
            this._url = e;
            var r = n({}, this.defaultWmsParams);
            for (var i in t) i in this.options || (r[i] = t[i]);
            t = p(this, t);
            var a = t.detectRetina && q.retina ? 2 : 1,
              o = this.getTileSize();
            ((r.width = o.x * a), (r.height = o.y * a), (this.wmsParams = r));
          },
          onAdd: function (e) {
            ((this._crs = this.options.crs || e.options.crs),
              (this._wmsVersion = parseFloat(this.wmsParams.version)));
            var t = this._wmsVersion >= 1.3 ? `crs` : `srs`;
            ((this.wmsParams[t] = this._crs.code),
              Ur.prototype.onAdd.call(this, e));
          },
          getTileUrl: function (e) {
            var t = this._tileCoordsToNwSe(e),
              n = this._crs,
              r = I(n.project(t[0]), n.project(t[1])),
              i = r.min,
              a = r.max,
              o = (
                this._wmsVersion >= 1.3 && this._crs === Jn
                  ? [i.y, i.x, a.y, a.x]
                  : [i.x, i.y, a.x, a.y]
              ).join(`,`),
              s = Ur.prototype.getTileUrl.call(this, e);
            return (
              s +
              m(this.wmsParams, s, this.options.uppercase) +
              (this.options.uppercase ? `&BBOX=` : `&bbox=`) +
              o
            );
          },
          setParams: function (e, t) {
            return (n(this.wmsParams, e), t || this.redraw(), this);
          },
        });
        function Wr(e, t) {
          return new Y(e, t);
        }
        ((Ur.WMS = Y), (J.wms = Wr));
        var Gr = Xn.extend({
            options: { padding: 0.1 },
            initialize: function (e) {
              (p(this, e), o(this), (this._layers = this._layers || {}));
            },
            onAdd: function () {
              (this._container ||
                (this._initContainer(),
                bt(this._container, `leaflet-zoom-animated`)),
                this.getPane().appendChild(this._container),
                this._update(),
                this.on(`update`, this._updatePaths, this));
            },
            onRemove: function () {
              (this.off(`update`, this._updatePaths, this),
                this._destroyContainer());
            },
            getEvents: function () {
              var e = {
                viewreset: this._reset,
                zoom: this._onZoom,
                moveend: this._update,
                zoomend: this._onZoomEnd,
              };
              return (this._zoomAnimated && (e.zoomanim = this._onAnimZoom), e);
            },
            _onAnimZoom: function (e) {
              this._updateTransform(e.center, e.zoom);
            },
            _onZoom: function () {
              this._updateTransform(this._map.getCenter(), this._map.getZoom());
            },
            _updateTransform: function (e, t) {
              var n = this._map.getZoomScale(t, this._zoom),
                r = this._map.getSize().multiplyBy(0.5 + this.options.padding),
                i = this._map.project(this._center, t),
                a = r
                  .multiplyBy(-n)
                  .add(i)
                  .subtract(this._map._getNewPixelOrigin(e, t));
              q.any3d ? Dt(this._container, a, n) : Ot(this._container, a);
            },
            _reset: function () {
              for (var e in (this._update(),
              this._updateTransform(this._center, this._zoom),
              this._layers))
                this._layers[e]._reset();
            },
            _onZoomEnd: function () {
              for (var e in this._layers) this._layers[e]._project();
            },
            _updatePaths: function () {
              for (var e in this._layers) this._layers[e]._update();
            },
            _update: function () {
              var e = this.options.padding,
                t = this._map.getSize(),
                n = this._map
                  .containerPointToLayerPoint(t.multiplyBy(-e))
                  .round();
              ((this._bounds = new F(
                n,
                n.add(t.multiplyBy(1 + e * 2)).round(),
              )),
                (this._center = this._map.getCenter()),
                (this._zoom = this._map.getZoom()));
            },
          }),
          Kr = Gr.extend({
            options: { tolerance: 0 },
            getEvents: function () {
              var e = Gr.prototype.getEvents.call(this);
              return ((e.viewprereset = this._onViewPreReset), e);
            },
            _onViewPreReset: function () {
              this._postponeUpdatePaths = !0;
            },
            onAdd: function () {
              (Gr.prototype.onAdd.call(this), this._draw());
            },
            _initContainer: function () {
              var e = (this._container = document.createElement(`canvas`));
              (Ut(e, `mousemove`, this._onMouseMove, this),
                Ut(
                  e,
                  `click dblclick mousedown mouseup contextmenu`,
                  this._onClick,
                  this,
                ),
                Ut(e, `mouseout`, this._handleMouseOut, this),
                (e._leaflet_disable_events = !0),
                (this._ctx = e.getContext(`2d`)));
            },
            _destroyContainer: function () {
              (E(this._redrawRequest),
                delete this._ctx,
                ht(this._container),
                Gt(this._container),
                delete this._container);
            },
            _updatePaths: function () {
              if (!this._postponeUpdatePaths) {
                var e;
                for (var t in ((this._redrawBounds = null), this._layers))
                  ((e = this._layers[t]), e._update());
                this._redraw();
              }
            },
            _update: function () {
              if (!(this._map._animatingZoom && this._bounds)) {
                Gr.prototype._update.call(this);
                var e = this._bounds,
                  t = this._container,
                  n = e.getSize(),
                  r = q.retina ? 2 : 1;
                (Ot(t, e.min),
                  (t.width = r * n.x),
                  (t.height = r * n.y),
                  (t.style.width = n.x + `px`),
                  (t.style.height = n.y + `px`),
                  q.retina && this._ctx.scale(2, 2),
                  this._ctx.translate(-e.min.x, -e.min.y),
                  this.fire(`update`));
              }
            },
            _reset: function () {
              (Gr.prototype._reset.call(this),
                this._postponeUpdatePaths &&
                  ((this._postponeUpdatePaths = !1), this._updatePaths()));
            },
            _initPath: function (e) {
              (this._updateDashArray(e), (this._layers[o(e)] = e));
              var t = (e._order = {
                layer: e,
                prev: this._drawLast,
                next: null,
              });
              (this._drawLast && (this._drawLast.next = t),
                (this._drawLast = t),
                (this._drawFirst = this._drawFirst || this._drawLast));
            },
            _addPath: function (e) {
              this._requestRedraw(e);
            },
            _removePath: function (e) {
              var t = e._order,
                n = t.next,
                r = t.prev;
              (n ? (n.prev = r) : (this._drawLast = r),
                r ? (r.next = n) : (this._drawFirst = n),
                delete e._order,
                delete this._layers[o(e)],
                this._requestRedraw(e));
            },
            _updatePath: function (e) {
              (this._extendRedrawBounds(e),
                e._project(),
                e._update(),
                this._requestRedraw(e));
            },
            _updateStyle: function (e) {
              (this._updateDashArray(e), this._requestRedraw(e));
            },
            _updateDashArray: function (e) {
              if (typeof e.options.dashArray == `string`) {
                for (
                  var t = e.options.dashArray.split(/[, ]+/), n = [], r, i = 0;
                  i < t.length;
                  i++
                ) {
                  if (((r = Number(t[i])), isNaN(r))) return;
                  n.push(r);
                }
                e.options._dashArray = n;
              } else e.options._dashArray = e.options.dashArray;
            },
            _requestRedraw: function (e) {
              this._map &&
                (this._extendRedrawBounds(e),
                (this._redrawRequest =
                  this._redrawRequest || T(this._redraw, this)));
            },
            _extendRedrawBounds: function (e) {
              if (e._pxBounds) {
                var t = (e.options.weight || 0) + 1;
                ((this._redrawBounds = this._redrawBounds || new F()),
                  this._redrawBounds.extend(e._pxBounds.min.subtract([t, t])),
                  this._redrawBounds.extend(e._pxBounds.max.add([t, t])));
              }
            },
            _redraw: function () {
              ((this._redrawRequest = null),
                this._redrawBounds &&
                  (this._redrawBounds.min._floor(),
                  this._redrawBounds.max._ceil()),
                this._clear(),
                this._draw(),
                (this._redrawBounds = null));
            },
            _clear: function () {
              var e = this._redrawBounds;
              if (e) {
                var t = e.getSize();
                this._ctx.clearRect(e.min.x, e.min.y, t.x, t.y);
              } else
                (this._ctx.save(),
                  this._ctx.setTransform(1, 0, 0, 1, 0, 0),
                  this._ctx.clearRect(
                    0,
                    0,
                    this._container.width,
                    this._container.height,
                  ),
                  this._ctx.restore());
            },
            _draw: function () {
              var e,
                t = this._redrawBounds;
              if ((this._ctx.save(), t)) {
                var n = t.getSize();
                (this._ctx.beginPath(),
                  this._ctx.rect(t.min.x, t.min.y, n.x, n.y),
                  this._ctx.clip());
              }
              this._drawing = !0;
              for (var r = this._drawFirst; r; r = r.next)
                ((e = r.layer),
                  (!t || (e._pxBounds && e._pxBounds.intersects(t))) &&
                    e._updatePath());
              ((this._drawing = !1), this._ctx.restore());
            },
            _updatePoly: function (e, t) {
              if (this._drawing) {
                var n,
                  r,
                  i,
                  a,
                  o = e._parts,
                  s = o.length,
                  c = this._ctx;
                if (s) {
                  for (c.beginPath(), n = 0; n < s; n++) {
                    for (r = 0, i = o[n].length; r < i; r++)
                      ((a = o[n][r]), c[r ? `lineTo` : `moveTo`](a.x, a.y));
                    t && c.closePath();
                  }
                  this._fillStroke(c, e);
                }
              }
            },
            _updateCircle: function (e) {
              if (this._drawing && !e._empty()) {
                var t = e._point,
                  n = this._ctx,
                  r = Math.max(Math.round(e._radius), 1),
                  i = (Math.max(Math.round(e._radiusY), 1) || r) / r;
                (i !== 1 && (n.save(), n.scale(1, i)),
                  n.beginPath(),
                  n.arc(t.x, t.y / i, r, 0, Math.PI * 2, !1),
                  i !== 1 && n.restore(),
                  this._fillStroke(n, e));
              }
            },
            _fillStroke: function (e, t) {
              var n = t.options;
              (n.fill &&
                ((e.globalAlpha = n.fillOpacity),
                (e.fillStyle = n.fillColor || n.color),
                e.fill(n.fillRule || `evenodd`)),
                n.stroke &&
                  n.weight !== 0 &&
                  (e.setLineDash &&
                    e.setLineDash((t.options && t.options._dashArray) || []),
                  (e.globalAlpha = n.opacity),
                  (e.lineWidth = n.weight),
                  (e.strokeStyle = n.color),
                  (e.lineCap = n.lineCap),
                  (e.lineJoin = n.lineJoin),
                  e.stroke()));
            },
            _onClick: function (e) {
              for (
                var t = this._map.mouseEventToLayerPoint(e),
                  n,
                  r,
                  i = this._drawFirst;
                i;
                i = i.next
              )
                ((n = i.layer),
                  n.options.interactive &&
                    n._containsPoint(t) &&
                    ((e.type !== `click` && e.type !== `preclick`) ||
                      !this._map._draggableMoved(n)) &&
                    (r = n));
              this._fireEvent(r ? [r] : !1, e);
            },
            _onMouseMove: function (e) {
              if (!(
                !this._map ||
                this._map.dragging.moving() ||
                this._map._animatingZoom
              )) {
                var t = this._map.mouseEventToLayerPoint(e);
                this._handleMouseHover(e, t);
              }
            },
            _handleMouseOut: function (e) {
              var t = this._hoveredLayer;
              t &&
                (xt(this._container, `leaflet-interactive`),
                this._fireEvent([t], e, `mouseout`),
                (this._hoveredLayer = null),
                (this._mouseHoverThrottled = !1));
            },
            _handleMouseHover: function (e, t) {
              if (!this._mouseHoverThrottled) {
                for (var n, r, a = this._drawFirst; a; a = a.next)
                  ((n = a.layer),
                    n.options.interactive && n._containsPoint(t) && (r = n));
                (r !== this._hoveredLayer &&
                  (this._handleMouseOut(e),
                  r &&
                    (bt(this._container, `leaflet-interactive`),
                    this._fireEvent([r], e, `mouseover`),
                    (this._hoveredLayer = r))),
                  this._fireEvent(
                    this._hoveredLayer ? [this._hoveredLayer] : !1,
                    e,
                  ),
                  (this._mouseHoverThrottled = !0),
                  setTimeout(
                    i(function () {
                      this._mouseHoverThrottled = !1;
                    }, this),
                    32,
                  ));
              }
            },
            _fireEvent: function (e, t, n) {
              this._map._fireDOMEvent(t, n || t.type, e);
            },
            _bringToFront: function (e) {
              var t = e._order;
              if (t) {
                var n = t.next,
                  r = t.prev;
                if (n) n.prev = r;
                else return;
                (r ? (r.next = n) : n && (this._drawFirst = n),
                  (t.prev = this._drawLast),
                  (this._drawLast.next = t),
                  (t.next = null),
                  (this._drawLast = t),
                  this._requestRedraw(e));
              }
            },
            _bringToBack: function (e) {
              var t = e._order;
              if (t) {
                var n = t.next,
                  r = t.prev;
                if (r) r.next = n;
                else return;
                (n ? (n.prev = r) : r && (this._drawLast = r),
                  (t.prev = null),
                  (t.next = this._drawFirst),
                  (this._drawFirst.prev = t),
                  (this._drawFirst = t),
                  this._requestRedraw(e));
              }
            },
          });
        function qr(e) {
          return q.canvas ? new Kr(e) : null;
        }
        var Jr = (function () {
            try {
              return (
                document.namespaces.add(
                  `lvml`,
                  `urn:schemas-microsoft-com:vml`,
                ),
                function (e) {
                  return document.createElement(
                    `<lvml:` + e + ` class="lvml">`,
                  );
                }
              );
            } catch {}
            return function (e) {
              return document.createElement(
                `<` +
                  e +
                  ` xmlns="urn:schemas-microsoft.com:vml" class="lvml">`,
              );
            };
          })(),
          Yr = {
            _initContainer: function () {
              this._container = mt(`div`, `leaflet-vml-container`);
            },
            _update: function () {
              this._map._animatingZoom ||
                (Gr.prototype._update.call(this), this.fire(`update`));
            },
            _initPath: function (e) {
              var t = (e._container = Jr(`shape`));
              (bt(t, `leaflet-vml-shape ` + (this.options.className || ``)),
                (t.coordsize = `1 1`),
                (e._path = Jr(`path`)),
                t.appendChild(e._path),
                this._updateStyle(e),
                (this._layers[o(e)] = e));
            },
            _addPath: function (e) {
              var t = e._container;
              (this._container.appendChild(t),
                e.options.interactive && e.addInteractiveTarget(t));
            },
            _removePath: function (e) {
              var t = e._container;
              (ht(t), e.removeInteractiveTarget(t), delete this._layers[o(e)]);
            },
            _updateStyle: function (e) {
              var t = e._stroke,
                n = e._fill,
                r = e.options,
                i = e._container;
              ((i.stroked = !!r.stroke),
                (i.filled = !!r.fill),
                r.stroke
                  ? ((t ||= e._stroke = Jr(`stroke`)),
                    i.appendChild(t),
                    (t.weight = r.weight + `px`),
                    (t.color = r.color),
                    (t.opacity = r.opacity),
                    r.dashArray
                      ? (t.dashStyle = _(r.dashArray)
                          ? r.dashArray.join(` `)
                          : r.dashArray.replace(/( *, *)/g, ` `))
                      : (t.dashStyle = ``),
                    (t.endcap = r.lineCap.replace(`butt`, `flat`)),
                    (t.joinstyle = r.lineJoin))
                  : t && (i.removeChild(t), (e._stroke = null)),
                r.fill
                  ? ((n ||= e._fill = Jr(`fill`)),
                    i.appendChild(n),
                    (n.color = r.fillColor || r.color),
                    (n.opacity = r.fillOpacity))
                  : n && (i.removeChild(n), (e._fill = null)));
            },
            _updateCircle: function (e) {
              var t = e._point.round(),
                n = Math.round(e._radius),
                r = Math.round(e._radiusY || n);
              this._setPath(
                e,
                e._empty()
                  ? `M0 0`
                  : `AL ` + t.x + `,` + t.y + ` ` + n + `,` + r + ` 0,23592600`,
              );
            },
            _setPath: function (e, t) {
              e._path.v = t;
            },
            _bringToFront: function (e) {
              _t(e._container);
            },
            _bringToBack: function (e) {
              vt(e._container);
            },
          },
          Xr = q.vml ? Jr : oe,
          Zr = Gr.extend({
            _initContainer: function () {
              ((this._container = Xr(`svg`)),
                this._container.setAttribute(`pointer-events`, `none`),
                (this._rootGroup = Xr(`g`)),
                this._container.appendChild(this._rootGroup));
            },
            _destroyContainer: function () {
              (ht(this._container),
                Gt(this._container),
                delete this._container,
                delete this._rootGroup,
                delete this._svgSize);
            },
            _update: function () {
              if (!(this._map._animatingZoom && this._bounds)) {
                Gr.prototype._update.call(this);
                var e = this._bounds,
                  t = e.getSize(),
                  n = this._container;
                ((this._svgSize && this._svgSize.equals(t)) ||
                  ((this._svgSize = t),
                  n.setAttribute(`width`, t.x),
                  n.setAttribute(`height`, t.y)),
                  Ot(n, e.min),
                  n.setAttribute(
                    `viewBox`,
                    [e.min.x, e.min.y, t.x, t.y].join(` `),
                  ),
                  this.fire(`update`));
              }
            },
            _initPath: function (e) {
              var t = (e._path = Xr(`path`));
              (e.options.className && bt(t, e.options.className),
                e.options.interactive && bt(t, `leaflet-interactive`),
                this._updateStyle(e),
                (this._layers[o(e)] = e));
            },
            _addPath: function (e) {
              (this._rootGroup || this._initContainer(),
                this._rootGroup.appendChild(e._path),
                e.addInteractiveTarget(e._path));
            },
            _removePath: function (e) {
              (ht(e._path),
                e.removeInteractiveTarget(e._path),
                delete this._layers[o(e)]);
            },
            _updatePath: function (e) {
              (e._project(), e._update());
            },
            _updateStyle: function (e) {
              var t = e._path,
                n = e.options;
              t &&
                (n.stroke
                  ? (t.setAttribute(`stroke`, n.color),
                    t.setAttribute(`stroke-opacity`, n.opacity),
                    t.setAttribute(`stroke-width`, n.weight),
                    t.setAttribute(`stroke-linecap`, n.lineCap),
                    t.setAttribute(`stroke-linejoin`, n.lineJoin),
                    n.dashArray
                      ? t.setAttribute(`stroke-dasharray`, n.dashArray)
                      : t.removeAttribute(`stroke-dasharray`),
                    n.dashOffset
                      ? t.setAttribute(`stroke-dashoffset`, n.dashOffset)
                      : t.removeAttribute(`stroke-dashoffset`))
                  : t.setAttribute(`stroke`, `none`),
                n.fill
                  ? (t.setAttribute(`fill`, n.fillColor || n.color),
                    t.setAttribute(`fill-opacity`, n.fillOpacity),
                    t.setAttribute(`fill-rule`, n.fillRule || `evenodd`))
                  : t.setAttribute(`fill`, `none`));
            },
            _updatePoly: function (e, t) {
              this._setPath(e, se(e._parts, t));
            },
            _updateCircle: function (e) {
              var t = e._point,
                n = Math.max(Math.round(e._radius), 1),
                r = Math.max(Math.round(e._radiusY), 1) || n,
                i = `a` + n + `,` + r + ` 0 1,0 `,
                a = e._empty()
                  ? `M0 0`
                  : `M` +
                    (t.x - n) +
                    `,` +
                    t.y +
                    i +
                    n * 2 +
                    `,0 ` +
                    i +
                    -n * 2 +
                    `,0 `;
              this._setPath(e, a);
            },
            _setPath: function (e, t) {
              e._path.setAttribute(`d`, t);
            },
            _bringToFront: function (e) {
              _t(e._path);
            },
            _bringToBack: function (e) {
              vt(e._path);
            },
          });
        q.vml && Zr.include(Yr);
        function Qr(e) {
          return q.svg || q.vml ? new Zr(e) : null;
        }
        ln.include({
          getRenderer: function (e) {
            var t =
              e.options.renderer ||
              this._getPaneRenderer(e.options.pane) ||
              this.options.renderer ||
              this._renderer;
            return (
              (t ||= this._renderer = this._createRenderer()),
              this.hasLayer(t) || this.addLayer(t),
              t
            );
          },
          _getPaneRenderer: function (e) {
            if (e === `overlayPane` || e === void 0) return !1;
            var t = this._paneRenderers[e];
            return (
              t === void 0 &&
                ((t = this._createRenderer({ pane: e })),
                (this._paneRenderers[e] = t)),
              t
            );
          },
          _createRenderer: function (e) {
            return (this.options.preferCanvas && qr(e)) || Qr(e);
          },
        });
        var $r = mr.extend({
          initialize: function (e, t) {
            mr.prototype.initialize.call(this, this._boundsToLatLngs(e), t);
          },
          setBounds: function (e) {
            return this.setLatLngs(this._boundsToLatLngs(e));
          },
          _boundsToLatLngs: function (e) {
            return (
              (e = z(e)),
              [
                e.getSouthWest(),
                e.getNorthWest(),
                e.getNorthEast(),
                e.getSouthEast(),
              ]
            );
          },
        });
        function ei(e, t) {
          return new $r(e, t);
        }
        ((Zr.create = Xr),
          (Zr.pointsToPath = se),
          (gr.geometryToLayer = _r),
          (gr.coordsToLatLng = yr),
          (gr.coordsToLatLngs = br),
          (gr.latLngToCoords = xr),
          (gr.latLngsToCoords = Sr),
          (gr.getFeature = Cr),
          (gr.asFeature = wr),
          ln.mergeOptions({ boxZoom: !0 }));
        var ti = bn.extend({
          initialize: function (e) {
            ((this._map = e),
              (this._container = e._container),
              (this._pane = e._panes.overlayPane),
              (this._resetStateTimeout = 0),
              e.on(`unload`, this._destroy, this));
          },
          addHooks: function () {
            Ut(this._container, `mousedown`, this._onMouseDown, this);
          },
          removeHooks: function () {
            Gt(this._container, `mousedown`, this._onMouseDown, this);
          },
          moved: function () {
            return this._moved;
          },
          _destroy: function () {
            (ht(this._pane), delete this._pane);
          },
          _resetState: function () {
            ((this._resetStateTimeout = 0), (this._moved = !1));
          },
          _clearDeferredResetState: function () {
            this._resetStateTimeout !== 0 &&
              (clearTimeout(this._resetStateTimeout),
              (this._resetStateTimeout = 0));
          },
          _onMouseDown: function (e) {
            if (!e.shiftKey || (e.which !== 1 && e.button !== 1)) return !1;
            (this._clearDeferredResetState(),
              this._resetState(),
              At(),
              Pt(),
              (this._startPoint = this._map.mouseEventToContainerPoint(e)),
              Ut(
                document,
                {
                  contextmenu: en,
                  mousemove: this._onMouseMove,
                  mouseup: this._onMouseUp,
                  keydown: this._onKeyDown,
                },
                this,
              ));
          },
          _onMouseMove: function (e) {
            (this._moved ||
              ((this._moved = !0),
              (this._box = mt(`div`, `leaflet-zoom-box`, this._container)),
              bt(this._container, `leaflet-crosshair`),
              this._map.fire(`boxzoomstart`)),
              (this._point = this._map.mouseEventToContainerPoint(e)));
            var t = new F(this._point, this._startPoint),
              n = t.getSize();
            (Ot(this._box, t.min),
              (this._box.style.width = n.x + `px`),
              (this._box.style.height = n.y + `px`));
          },
          _finish: function () {
            (this._moved &&
              (ht(this._box), xt(this._container, `leaflet-crosshair`)),
              jt(),
              Ft(),
              Gt(
                document,
                {
                  contextmenu: en,
                  mousemove: this._onMouseMove,
                  mouseup: this._onMouseUp,
                  keydown: this._onKeyDown,
                },
                this,
              ));
          },
          _onMouseUp: function (e) {
            if (
              (e.which === 1 || e.button === 1) &&
              (this._finish(), this._moved)
            ) {
              (this._clearDeferredResetState(),
                (this._resetStateTimeout = setTimeout(
                  i(this._resetState, this),
                  0,
                )));
              var t = new R(
                this._map.containerPointToLatLng(this._startPoint),
                this._map.containerPointToLatLng(this._point),
              );
              this._map.fitBounds(t).fire(`boxzoomend`, { boxZoomBounds: t });
            }
          },
          _onKeyDown: function (e) {
            e.keyCode === 27 &&
              (this._finish(),
              this._clearDeferredResetState(),
              this._resetState());
          },
        });
        (ln.addInitHook(`addHandler`, `boxZoom`, ti),
          ln.mergeOptions({ doubleClickZoom: !0 }));
        var ni = bn.extend({
          addHooks: function () {
            this._map.on(`dblclick`, this._onDoubleClick, this);
          },
          removeHooks: function () {
            this._map.off(`dblclick`, this._onDoubleClick, this);
          },
          _onDoubleClick: function (e) {
            var t = this._map,
              n = t.getZoom(),
              r = t.options.zoomDelta,
              i = e.originalEvent.shiftKey ? n - r : n + r;
            t.options.doubleClickZoom === `center`
              ? t.setZoom(i)
              : t.setZoomAround(e.containerPoint, i);
          },
        });
        (ln.addInitHook(`addHandler`, `doubleClickZoom`, ni),
          ln.mergeOptions({
            dragging: !0,
            inertia: !0,
            inertiaDeceleration: 3400,
            inertiaMaxSpeed: 1 / 0,
            easeLinearity: 0.2,
            worldCopyJump: !1,
            maxBoundsViscosity: 0,
          }));
        var ri = bn.extend({
          addHooks: function () {
            if (!this._draggable) {
              var e = this._map;
              ((this._draggable = new Cn(e._mapPane, e._container)),
                this._draggable.on(
                  {
                    dragstart: this._onDragStart,
                    drag: this._onDrag,
                    dragend: this._onDragEnd,
                  },
                  this,
                ),
                this._draggable.on(`predrag`, this._onPreDragLimit, this),
                e.options.worldCopyJump &&
                  (this._draggable.on(`predrag`, this._onPreDragWrap, this),
                  e.on(`zoomend`, this._onZoomEnd, this),
                  e.whenReady(this._onZoomEnd, this)));
            }
            (bt(this._map._container, `leaflet-grab leaflet-touch-drag`),
              this._draggable.enable(),
              (this._positions = []),
              (this._times = []));
          },
          removeHooks: function () {
            (xt(this._map._container, `leaflet-grab`),
              xt(this._map._container, `leaflet-touch-drag`),
              this._draggable.disable());
          },
          moved: function () {
            return this._draggable && this._draggable._moved;
          },
          moving: function () {
            return this._draggable && this._draggable._moving;
          },
          _onDragStart: function () {
            var e = this._map;
            if (
              (e._stop(),
              this._map.options.maxBounds &&
                this._map.options.maxBoundsViscosity)
            ) {
              var t = z(this._map.options.maxBounds);
              ((this._offsetLimit = I(
                this._map
                  .latLngToContainerPoint(t.getNorthWest())
                  .multiplyBy(-1),
                this._map
                  .latLngToContainerPoint(t.getSouthEast())
                  .multiplyBy(-1)
                  .add(this._map.getSize()),
              )),
                (this._viscosity = Math.min(
                  1,
                  Math.max(0, this._map.options.maxBoundsViscosity),
                )));
            } else this._offsetLimit = null;
            (e.fire(`movestart`).fire(`dragstart`),
              e.options.inertia &&
                ((this._positions = []), (this._times = [])));
          },
          _onDrag: function (e) {
            if (this._map.options.inertia) {
              var t = (this._lastTime = +new Date()),
                n = (this._lastPos =
                  this._draggable._absPos || this._draggable._newPos);
              (this._positions.push(n),
                this._times.push(t),
                this._prunePositions(t));
            }
            this._map.fire(`move`, e).fire(`drag`, e);
          },
          _prunePositions: function (e) {
            for (; this._positions.length > 1 && e - this._times[0] > 50;)
              (this._positions.shift(), this._times.shift());
          },
          _onZoomEnd: function () {
            var e = this._map.getSize().divideBy(2),
              t = this._map.latLngToLayerPoint([0, 0]);
            ((this._initialWorldOffset = t.subtract(e).x),
              (this._worldWidth = this._map.getPixelWorldBounds().getSize().x));
          },
          _viscousLimit: function (e, t) {
            return e - (e - t) * this._viscosity;
          },
          _onPreDragLimit: function () {
            if (this._viscosity && this._offsetLimit) {
              var e = this._draggable._newPos.subtract(
                  this._draggable._startPos,
                ),
                t = this._offsetLimit;
              (e.x < t.min.x && (e.x = this._viscousLimit(e.x, t.min.x)),
                e.y < t.min.y && (e.y = this._viscousLimit(e.y, t.min.y)),
                e.x > t.max.x && (e.x = this._viscousLimit(e.x, t.max.x)),
                e.y > t.max.y && (e.y = this._viscousLimit(e.y, t.max.y)),
                (this._draggable._newPos = this._draggable._startPos.add(e)));
            }
          },
          _onPreDragWrap: function () {
            var e = this._worldWidth,
              t = Math.round(e / 2),
              n = this._initialWorldOffset,
              r = this._draggable._newPos.x,
              i = ((r - t + n) % e) + t - n,
              a = ((r + t + n) % e) - t - n,
              o = Math.abs(i + n) < Math.abs(a + n) ? i : a;
            ((this._draggable._absPos = this._draggable._newPos.clone()),
              (this._draggable._newPos.x = o));
          },
          _onDragEnd: function (e) {
            var t = this._map,
              n = t.options,
              r = !n.inertia || e.noInertia || this._times.length < 2;
            if ((t.fire(`dragend`, e), r)) t.fire(`moveend`);
            else {
              this._prunePositions(+new Date());
              var i = this._lastPos.subtract(this._positions[0]),
                a = (this._lastTime - this._times[0]) / 1e3,
                o = n.easeLinearity,
                s = i.multiplyBy(o / a),
                c = s.distanceTo([0, 0]),
                l = Math.min(n.inertiaMaxSpeed, c),
                u = s.multiplyBy(l / c),
                d = l / (n.inertiaDeceleration * o),
                f = u.multiplyBy(-d / 2).round();
              !f.x && !f.y
                ? t.fire(`moveend`)
                : ((f = t._limitOffset(f, t.options.maxBounds)),
                  T(function () {
                    t.panBy(f, {
                      duration: d,
                      easeLinearity: o,
                      noMoveStart: !0,
                      animate: !0,
                    });
                  }));
            }
          },
        });
        (ln.addInitHook(`addHandler`, `dragging`, ri),
          ln.mergeOptions({ keyboard: !0, keyboardPanDelta: 80 }));
        var ii = bn.extend({
          keyCodes: {
            left: [37],
            right: [39],
            down: [40],
            up: [38],
            zoomIn: [187, 107, 61, 171],
            zoomOut: [189, 109, 54, 173],
          },
          initialize: function (e) {
            ((this._map = e),
              this._setPanDelta(e.options.keyboardPanDelta),
              this._setZoomDelta(e.options.zoomDelta));
          },
          addHooks: function () {
            var e = this._map._container;
            (e.tabIndex <= 0 && (e.tabIndex = `0`),
              Ut(
                e,
                {
                  focus: this._onFocus,
                  blur: this._onBlur,
                  mousedown: this._onMouseDown,
                },
                this,
              ),
              this._map.on(
                { focus: this._addHooks, blur: this._removeHooks },
                this,
              ));
          },
          removeHooks: function () {
            (this._removeHooks(),
              Gt(
                this._map._container,
                {
                  focus: this._onFocus,
                  blur: this._onBlur,
                  mousedown: this._onMouseDown,
                },
                this,
              ),
              this._map.off(
                { focus: this._addHooks, blur: this._removeHooks },
                this,
              ));
          },
          _onMouseDown: function () {
            if (!this._focused) {
              var e = document.body,
                t = document.documentElement,
                n = e.scrollTop || t.scrollTop,
                r = e.scrollLeft || t.scrollLeft;
              (this._map._container.focus(), window.scrollTo(r, n));
            }
          },
          _onFocus: function () {
            ((this._focused = !0), this._map.fire(`focus`));
          },
          _onBlur: function () {
            ((this._focused = !1), this._map.fire(`blur`));
          },
          _setPanDelta: function (e) {
            for (
              var t = (this._panKeys = {}),
                n = this.keyCodes,
                r = 0,
                i = n.left.length;
              r < i;
              r++
            )
              t[n.left[r]] = [-1 * e, 0];
            for (r = 0, i = n.right.length; r < i; r++) t[n.right[r]] = [e, 0];
            for (r = 0, i = n.down.length; r < i; r++) t[n.down[r]] = [0, e];
            for (r = 0, i = n.up.length; r < i; r++) t[n.up[r]] = [0, -1 * e];
          },
          _setZoomDelta: function (e) {
            for (
              var t = (this._zoomKeys = {}),
                n = this.keyCodes,
                r = 0,
                i = n.zoomIn.length;
              r < i;
              r++
            )
              t[n.zoomIn[r]] = e;
            for (r = 0, i = n.zoomOut.length; r < i; r++) t[n.zoomOut[r]] = -e;
          },
          _addHooks: function () {
            Ut(document, `keydown`, this._onKeyDown, this);
          },
          _removeHooks: function () {
            Gt(document, `keydown`, this._onKeyDown, this);
          },
          _onKeyDown: function (e) {
            if (!(e.altKey || e.ctrlKey || e.metaKey)) {
              var t = e.keyCode,
                n = this._map,
                r;
              if (t in this._panKeys) {
                if (!n._panAnim || !n._panAnim._inProgress) {
                  if (
                    ((r = this._panKeys[t]),
                    e.shiftKey && (r = P(r).multiplyBy(3)),
                    n.options.maxBounds &&
                      (r = n._limitOffset(P(r), n.options.maxBounds)),
                    n.options.worldCopyJump)
                  ) {
                    var i = n.wrapLatLng(
                      n.unproject(n.project(n.getCenter()).add(r)),
                    );
                    n.panTo(i);
                  } else n.panBy(r);
                }
              } else if (t in this._zoomKeys)
                n.setZoom(
                  n.getZoom() + (e.shiftKey ? 3 : 1) * this._zoomKeys[t],
                );
              else if (
                t === 27 &&
                n._popup &&
                n._popup.options.closeOnEscapeKey
              )
                n.closePopup();
              else return;
              en(e);
            }
          },
        });
        (ln.addInitHook(`addHandler`, `keyboard`, ii),
          ln.mergeOptions({
            scrollWheelZoom: !0,
            wheelDebounceTime: 40,
            wheelPxPerZoomLevel: 60,
          }));
        var ai = bn.extend({
          addHooks: function () {
            (Ut(this._map._container, `wheel`, this._onWheelScroll, this),
              (this._delta = 0));
          },
          removeHooks: function () {
            Gt(this._map._container, `wheel`, this._onWheelScroll, this);
          },
          _onWheelScroll: function (e) {
            var t = an(e),
              n = this._map.options.wheelDebounceTime;
            ((this._delta += t),
              (this._lastMousePos = this._map.mouseEventToContainerPoint(e)),
              (this._startTime ||= +new Date()));
            var r = Math.max(n - (+new Date() - this._startTime), 0);
            (clearTimeout(this._timer),
              (this._timer = setTimeout(i(this._performZoom, this), r)),
              en(e));
          },
          _performZoom: function () {
            var e = this._map,
              t = e.getZoom(),
              n = this._map.options.zoomSnap || 0;
            e._stop();
            var r = this._delta / (this._map.options.wheelPxPerZoomLevel * 4),
              i = (4 * Math.log(2 / (1 + Math.exp(-Math.abs(r))))) / Math.LN2,
              a = n ? Math.ceil(i / n) * n : i,
              o = e._limitZoom(t + (this._delta > 0 ? a : -a)) - t;
            ((this._delta = 0),
              (this._startTime = null),
              o &&
                (e.options.scrollWheelZoom === `center`
                  ? e.setZoom(t + o)
                  : e.setZoomAround(this._lastMousePos, t + o)));
          },
        });
        ln.addInitHook(`addHandler`, `scrollWheelZoom`, ai);
        var oi = 600;
        ln.mergeOptions({
          tapHold: q.touchNative && q.safari && q.mobile,
          tapTolerance: 15,
        });
        var si = bn.extend({
          addHooks: function () {
            Ut(this._map._container, `touchstart`, this._onDown, this);
          },
          removeHooks: function () {
            Gt(this._map._container, `touchstart`, this._onDown, this);
          },
          _onDown: function (e) {
            if ((clearTimeout(this._holdTimeout), e.touches.length === 1)) {
              var t = e.touches[0];
              ((this._startPos = this._newPos = new M(t.clientX, t.clientY)),
                (this._holdTimeout = setTimeout(
                  i(function () {
                    (this._cancel(),
                      this._isTapValid() &&
                        (Ut(document, `touchend`, $t),
                        Ut(
                          document,
                          `touchend touchcancel`,
                          this._cancelClickPrevent,
                        ),
                        this._simulateEvent(`contextmenu`, t)));
                  }, this),
                  oi,
                )),
                Ut(
                  document,
                  `touchend touchcancel contextmenu`,
                  this._cancel,
                  this,
                ),
                Ut(document, `touchmove`, this._onMove, this));
            }
          },
          _cancelClickPrevent: function e() {
            (Gt(document, `touchend`, $t),
              Gt(document, `touchend touchcancel`, e));
          },
          _cancel: function () {
            (clearTimeout(this._holdTimeout),
              Gt(
                document,
                `touchend touchcancel contextmenu`,
                this._cancel,
                this,
              ),
              Gt(document, `touchmove`, this._onMove, this));
          },
          _onMove: function (e) {
            var t = e.touches[0];
            this._newPos = new M(t.clientX, t.clientY);
          },
          _isTapValid: function () {
            return (
              this._newPos.distanceTo(this._startPos) <=
              this._map.options.tapTolerance
            );
          },
          _simulateEvent: function (e, t) {
            var n = new MouseEvent(e, {
              bubbles: !0,
              cancelable: !0,
              view: window,
              screenX: t.screenX,
              screenY: t.screenY,
              clientX: t.clientX,
              clientY: t.clientY,
            });
            ((n._simulated = !0), t.target.dispatchEvent(n));
          },
        });
        (ln.addInitHook(`addHandler`, `tapHold`, si),
          ln.mergeOptions({ touchZoom: q.touch, bounceAtZoomLimits: !0 }));
        var ci = bn.extend({
          addHooks: function () {
            (bt(this._map._container, `leaflet-touch-zoom`),
              Ut(this._map._container, `touchstart`, this._onTouchStart, this));
          },
          removeHooks: function () {
            (xt(this._map._container, `leaflet-touch-zoom`),
              Gt(this._map._container, `touchstart`, this._onTouchStart, this));
          },
          _onTouchStart: function (e) {
            var t = this._map;
            if (!(
              !e.touches ||
              e.touches.length !== 2 ||
              t._animatingZoom ||
              this._zooming
            )) {
              var n = t.mouseEventToContainerPoint(e.touches[0]),
                r = t.mouseEventToContainerPoint(e.touches[1]);
              ((this._centerPoint = t.getSize()._divideBy(2)),
                (this._startLatLng = t.containerPointToLatLng(
                  this._centerPoint,
                )),
                t.options.touchZoom !== `center` &&
                  (this._pinchStartLatLng = t.containerPointToLatLng(
                    n.add(r)._divideBy(2),
                  )),
                (this._startDist = n.distanceTo(r)),
                (this._startZoom = t.getZoom()),
                (this._moved = !1),
                (this._zooming = !0),
                t._stop(),
                Ut(document, `touchmove`, this._onTouchMove, this),
                Ut(document, `touchend touchcancel`, this._onTouchEnd, this),
                $t(e));
            }
          },
          _onTouchMove: function (e) {
            if (e.touches && e.touches.length === 2 && this._zooming) {
              var t = this._map,
                n = t.mouseEventToContainerPoint(e.touches[0]),
                r = t.mouseEventToContainerPoint(e.touches[1]),
                a = n.distanceTo(r) / this._startDist;
              if (
                ((this._zoom = t.getScaleZoom(a, this._startZoom)),
                !t.options.bounceAtZoomLimits &&
                  ((this._zoom < t.getMinZoom() && a < 1) ||
                    (this._zoom > t.getMaxZoom() && a > 1)) &&
                  (this._zoom = t._limitZoom(this._zoom)),
                t.options.touchZoom === `center`)
              ) {
                if (((this._center = this._startLatLng), a === 1)) return;
              } else {
                var o = n._add(r)._divideBy(2)._subtract(this._centerPoint);
                if (a === 1 && o.x === 0 && o.y === 0) return;
                this._center = t.unproject(
                  t.project(this._pinchStartLatLng, this._zoom).subtract(o),
                  this._zoom,
                );
              }
              ((this._moved ||= (t._moveStart(!0, !1), !0)),
                E(this._animRequest));
              var s = i(
                t._move,
                t,
                this._center,
                this._zoom,
                { pinch: !0, round: !1 },
                void 0,
              );
              ((this._animRequest = T(s, this, !0)), $t(e));
            }
          },
          _onTouchEnd: function () {
            !this._moved || !this._zooming
              ? (this._zooming = !1)
              : ((this._zooming = !1),
                E(this._animRequest),
                Gt(document, `touchmove`, this._onTouchMove, this),
                Gt(document, `touchend touchcancel`, this._onTouchEnd, this),
                this._map.options.zoomAnimation
                  ? this._map._animateZoom(
                      this._center,
                      this._map._limitZoom(this._zoom),
                      !0,
                      this._map.options.zoomSnap,
                    )
                  : this._map._resetView(
                      this._center,
                      this._map._limitZoom(this._zoom),
                    ));
          },
        });
        (ln.addInitHook(`addHandler`, `touchZoom`, ci),
          (ln.BoxZoom = ti),
          (ln.DoubleClickZoom = ni),
          (ln.Drag = ri),
          (ln.Keyboard = ii),
          (ln.ScrollWheelZoom = ai),
          (ln.TapHold = si),
          (ln.TouchZoom = ci),
          (e.Bounds = F),
          (e.Browser = q),
          (e.CRS = H),
          (e.Canvas = Kr),
          (e.Circle = ur),
          (e.CircleMarker = cr),
          (e.Class = O),
          (e.Control = dn),
          (e.DivIcon = zr),
          (e.DivOverlay = Pr),
          (e.DomEvent = sn),
          (e.DomUtil = Ht),
          (e.Draggable = Cn),
          (e.Evented = j),
          (e.FeatureGroup = $n),
          (e.GeoJSON = gr),
          (e.GridLayer = Vr),
          (e.Handler = bn),
          (e.Icon = tr),
          (e.ImageOverlay = Or),
          (e.LatLng = B),
          (e.LatLngBounds = R),
          (e.Layer = Xn),
          (e.LayerGroup = Zn),
          (e.LineUtil = Un),
          (e.Map = ln),
          (e.Marker = ar),
          (e.Mixin = xn),
          (e.Path = sr),
          (e.Point = M),
          (e.PolyUtil = Dn),
          (e.Polygon = mr),
          (e.Polyline = fr),
          (e.Popup = Fr),
          (e.PosAnimation = cn),
          (e.Projection = Kn),
          (e.Rectangle = $r),
          (e.Renderer = Gr),
          (e.SVG = Zr),
          (e.SVGOverlay = Mr),
          (e.TileLayer = Ur),
          (e.Tooltip = Lr),
          (e.Transformation = ne),
          (e.Util = D),
          (e.VideoOverlay = Ar),
          (e.bind = i),
          (e.bounds = I),
          (e.canvas = qr),
          (e.circle = dr),
          (e.circleMarker = lr),
          (e.control = fn),
          (e.divIcon = Br),
          (e.extend = n),
          (e.featureGroup = er),
          (e.geoJSON = Er),
          (e.geoJson = Dr),
          (e.gridLayer = Hr),
          (e.icon = nr),
          (e.imageOverlay = kr),
          (e.latLng = V),
          (e.latLngBounds = z),
          (e.layerGroup = Qn),
          (e.map = un),
          (e.marker = or),
          (e.point = P),
          (e.polygon = hr),
          (e.polyline = pr),
          (e.popup = Ir),
          (e.rectangle = ei),
          (e.setOptions = p),
          (e.stamp = o),
          (e.svg = Qr),
          (e.svgOverlay = Nr),
          (e.tileLayer = J),
          (e.tooltip = Rr),
          (e.transformation = re),
          (e.version = t),
          (e.videoOverlay = jr));
        var li = window.L;
        ((e.noConflict = function () {
          return ((window.L = li), this);
        }),
          (window.L = e));
      });
    })(),
    1,
  ),
  u = 6378137,
  d = 256,
  f = (e) => (e * Math.PI) / 180,
  p = (e) => (e * 180) / Math.PI;
function m(e, t) {
  let n = f(t[1] - e[1]),
    r = f(t[0] - e[0]),
    i =
      Math.sin(n / 2) ** 2 +
      Math.cos(f(e[1])) * Math.cos(f(t[1])) * Math.sin(r / 2) ** 2;
  return 12742017.6 * Math.asin(Math.min(1, Math.sqrt(i)));
}
function h(e, t) {
  let n = d * 2 ** t,
    r = ((e[0] + 180) / 360) * n,
    i = Math.sin(f(Math.max(-85.0511, Math.min(85.0511, e[1]))));
  return [r, (0.5 - Math.log((1 + i) / (1 - i)) / (4 * Math.PI)) * n];
}
function g(e, t) {
  let n = d * 2 ** t,
    r = (e[0] / n) * 360 - 180,
    i = Math.PI - (2 * Math.PI * e[1]) / n;
  return [r, p(Math.atan(Math.sinh(i)))];
}
var _ = class {
  origin;
  k;
  mx0;
  my0;
  constructor(e) {
    ((this.origin = e),
      (this.k = Math.cos(f(e[1]))),
      (this.mx0 = u * f(e[0])),
      (this.my0 = u * Math.log(Math.tan(Math.PI / 4 + f(e[1]) / 2))));
  }
  toLocal(e) {
    let t = u * f(e[0]),
      n = u * Math.log(Math.tan(Math.PI / 4 + f(e[1]) / 2));
    return [(t - this.mx0) * this.k, (n - this.my0) * this.k];
  }
  toLngLat(e) {
    let t = e[0] / this.k + this.mx0,
      n = e[1] / this.k + this.my0;
    return [p(t / u), p(2 * Math.atan(Math.exp(n / u)) - Math.PI / 2)];
  }
  metresPerPixel(e) {
    return ((2 * Math.PI * u) / (d * 2 ** e)) * this.k;
  }
  localToPixel(e, t) {
    let n = h(this.origin, t),
      r = this.metresPerPixel(t);
    return [n[0] + e[0] / r, n[1] - e[1] / r];
  }
  pixelToLocal(e, t) {
    let n = h(this.origin, t),
      r = this.metresPerPixel(t);
    return [(e[0] - n[0]) * r, (n[1] - e[1]) * r];
  }
};
function v(e, t = 0) {
  let n = { minX: 1 / 0, minY: 1 / 0, maxX: -1 / 0, maxY: -1 / 0 };
  for (let [t, r] of e)
    (t < n.minX && (n.minX = t),
      r < n.minY && (n.minY = r),
      t > n.maxX && (n.maxX = t),
      r > n.maxY && (n.maxY = r));
  return {
    minX: n.minX - t,
    minY: n.minY - t,
    maxX: n.maxX + t,
    maxY: n.maxY + t,
  };
}
function y(e, t, n) {
  let r = e.localToPixel([t.minX, t.maxY], n),
    i = e.localToPixel([t.maxX, t.minY], n),
    a = 2 ** n - 1,
    o = (e) => Math.max(0, Math.min(a, e));
  return {
    x0: o(Math.floor(r[0] / d)),
    y0: o(Math.floor(r[1] / d)),
    x1: o(Math.floor(i[0] / d)),
    y1: o(Math.floor(i[1] / d)),
  };
}
var b = Uint8Array,
  x = Uint16Array,
  S = Int32Array,
  C = new b([
    0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3, 4, 4, 4, 4, 5,
    5, 5, 5, 0, 0, 0, 0,
  ]),
  w = new b([
    0, 0, 0, 0, 1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 6, 6, 7, 7, 8, 8, 9, 9, 10, 10,
    11, 11, 12, 12, 13, 13, 0, 0,
  ]),
  T = new b([16, 17, 18, 0, 8, 7, 9, 6, 10, 5, 11, 4, 12, 3, 13, 2, 14, 1, 15]),
  E = function (e, t) {
    for (var n = new x(31), r = 0; r < 31; ++r) n[r] = t += 1 << e[r - 1];
    for (var i = new S(n[30]), r = 1; r < 30; ++r)
      for (var a = n[r]; a < n[r + 1]; ++a) i[a] = ((a - n[r]) << 5) | r;
    return { b: n, r: i };
  },
  D = E(C, 2),
  O = D.b,
  k = D.r;
((O[28] = 258), (k[258] = 28));
for (
  var A = E(w, 0), j = A.b, M = A.r, N = new x(32768), P = 0;
  P < 32768;
  ++P
) {
  var F = ((P & 43690) >> 1) | ((P & 21845) << 1);
  ((F = ((F & 52428) >> 2) | ((F & 13107) << 2)),
    (F = ((F & 61680) >> 4) | ((F & 3855) << 4)),
    (N[P] = (((F & 65280) >> 8) | ((F & 255) << 8)) >> 1));
}
for (
  var I = function (e, t, n) {
      for (var r = e.length, i = 0, a = new x(t); i < r; ++i)
        e[i] && ++a[e[i] - 1];
      var o = new x(t);
      for (i = 1; i < t; ++i) o[i] = (o[i - 1] + a[i - 1]) << 1;
      var s;
      if (n) {
        s = new x(1 << t);
        var c = 15 - t;
        for (i = 0; i < r; ++i)
          if (e[i])
            for (
              var l = (i << 4) | e[i],
                u = t - e[i],
                d = o[e[i] - 1]++ << u,
                f = d | ((1 << u) - 1);
              d <= f;
              ++d
            )
              s[N[d] >> c] = l;
      } else
        for (s = new x(r), i = 0; i < r; ++i)
          e[i] && (s[i] = N[o[e[i] - 1]++] >> (15 - e[i]));
      return s;
    },
    R = new b(288),
    P = 0;
  P < 144;
  ++P
)
  R[P] = 8;
for (var P = 144; P < 256; ++P) R[P] = 9;
for (var P = 256; P < 280; ++P) R[P] = 7;
for (var P = 280; P < 288; ++P) R[P] = 8;
for (var z = new b(32), P = 0; P < 32; ++P) z[P] = 5;
var B = I(R, 9, 0),
  V = I(R, 9, 1),
  H = I(z, 5, 0),
  ee = I(z, 5, 1),
  te = function (e) {
    for (var t = e[0], n = 1; n < e.length; ++n) e[n] > t && (t = e[n]);
    return t;
  },
  U = function (e, t, n) {
    var r = (t / 8) | 0;
    return ((e[r] | (e[r + 1] << 8)) >> (t & 7)) & n;
  },
  ne = function (e, t) {
    var n = (t / 8) | 0;
    return (e[n] | (e[n + 1] << 8) | (e[n + 2] << 16)) >> (t & 7);
  },
  re = function (e) {
    return ((e + 7) / 8) | 0;
  },
  ie = function (e, t, n) {
    return (
      (t == null || t < 0) && (t = 0),
      (n == null || n > e.length) && (n = e.length),
      new b(e.subarray(t, n))
    );
  },
  ae = [
    `unexpected EOF`,
    `invalid block type`,
    `invalid length/literal`,
    `invalid distance`,
    `stream finished`,
    `no stream handler`,
    ,
    `no callback`,
    `invalid UTF-8 data`,
    `extra field too long`,
    `date not in range 1980-2099`,
    `filename too long`,
    `stream finishing`,
    `invalid zip data`,
  ],
  oe = function (e, t, n) {
    var r = Error(t || ae[e]);
    if (
      ((r.code = e),
      Error.captureStackTrace && Error.captureStackTrace(r, oe),
      !n)
    )
      throw r;
    return r;
  },
  se = function (e, t, n, r) {
    var i = e.length,
      a = r ? r.length : 0;
    if (!i || (t.f && !t.l)) return n || new b(0);
    var o = !n,
      s = o || t.i != 2,
      c = t.i;
    o && (n = new b(i * 3));
    var l = function (e) {
        var t = n.length;
        if (e > t) {
          var r = new b(Math.max(t * 2, e));
          (r.set(n), (n = r));
        }
      },
      u = t.f || 0,
      d = t.p || 0,
      f = t.b || 0,
      p = t.l,
      m = t.d,
      h = t.m,
      g = t.n,
      _ = i * 8;
    do {
      if (!p) {
        u = U(e, d, 1);
        var v = U(e, d + 1, 3);
        if (((d += 3), !v)) {
          var y = re(d) + 4,
            x = e[y - 4] | (e[y - 3] << 8),
            S = y + x;
          if (S > i) {
            c && oe(0);
            break;
          }
          (s && l(f + x),
            n.set(e.subarray(y, S), f),
            (t.b = f += x),
            (t.p = d = S * 8),
            (t.f = u));
          continue;
        }
        if (v == 1) ((p = V), (m = ee), (h = 9), (g = 5));
        else if (v == 2) {
          var E = U(e, d, 31) + 257,
            D = U(e, d + 10, 15) + 4,
            k = E + U(e, d + 5, 31) + 1;
          d += 14;
          for (var A = new b(k), M = new b(19), N = 0; N < D; ++N)
            M[T[N]] = U(e, d + N * 3, 7);
          d += D * 3;
          for (var P = te(M), F = (1 << P) - 1, R = I(M, P, 1), N = 0; N < k;) {
            var z = R[U(e, d, F)];
            d += z & 15;
            var y = z >> 4;
            if (y < 16) A[N++] = y;
            else {
              var B = 0,
                H = 0;
              for (
                y == 16
                  ? ((H = 3 + U(e, d, 3)), (d += 2), (B = A[N - 1]))
                  : y == 17
                    ? ((H = 3 + U(e, d, 7)), (d += 3))
                    : y == 18 && ((H = 11 + U(e, d, 127)), (d += 7));
                H--;
              )
                A[N++] = B;
            }
          }
          var ae = A.subarray(0, E),
            se = A.subarray(E);
          ((h = te(ae)), (g = te(se)), (p = I(ae, h, 1)), (m = I(se, g, 1)));
        } else oe(1);
        if (d > _) {
          c && oe(0);
          break;
        }
      }
      s && l(f + 131072);
      for (var ce = (1 << h) - 1, le = (1 << g) - 1, ue = d; ; ue = d) {
        var B = p[ne(e, d) & ce],
          de = B >> 4;
        if (((d += B & 15), d > _)) {
          c && oe(0);
          break;
        }
        if ((B || oe(2), de < 256)) n[f++] = de;
        else if (de == 256) {
          ((ue = d), (p = null));
          break;
        } else {
          var fe = de - 254;
          if (de > 264) {
            var N = de - 257,
              pe = C[N];
            ((fe = U(e, d, (1 << pe) - 1) + O[N]), (d += pe));
          }
          var me = m[ne(e, d) & le],
            W = me >> 4;
          (me || oe(3), (d += me & 15));
          var se = j[W];
          if (W > 3) {
            var pe = w[W];
            ((se += ne(e, d) & ((1 << pe) - 1)), (d += pe));
          }
          if (d > _) {
            c && oe(0);
            break;
          }
          s && l(f + 131072);
          var he = f + fe;
          if (f < se) {
            var ge = a - se,
              _e = Math.min(se, he);
            for (ge + f < 0 && oe(3); f < _e; ++f) n[f] = r[ge + f];
          }
          for (; f < he; ++f) n[f] = n[f - se];
        }
      }
      ((t.l = p),
        (t.p = ue),
        (t.b = f),
        (t.f = u),
        p && ((u = 1), (t.m = h), (t.d = m), (t.n = g)));
    } while (!u);
    return f != n.length && o ? ie(n, 0, f) : n.subarray(0, f);
  },
  ce = function (e, t, n) {
    n <<= t & 7;
    var r = (t / 8) | 0;
    ((e[r] |= n), (e[r + 1] |= n >> 8));
  },
  le = function (e, t, n) {
    n <<= t & 7;
    var r = (t / 8) | 0;
    ((e[r] |= n), (e[r + 1] |= n >> 8), (e[r + 2] |= n >> 16));
  },
  ue = function (e, t) {
    for (var n = [], r = 0; r < e.length; ++r)
      e[r] && n.push({ s: r, f: e[r] });
    var i = n.length,
      a = n.slice();
    if (!i) return { t: ge, l: 0 };
    if (i == 1) {
      var o = new b(n[0].s + 1);
      return ((o[n[0].s] = 1), { t: o, l: 1 });
    }
    (n.sort(function (e, t) {
      return e.f - t.f;
    }),
      n.push({ s: -1, f: 25001 }));
    var s = n[0],
      c = n[1],
      l = 0,
      u = 1,
      d = 2;
    for (n[0] = { s: -1, f: s.f + c.f, l: s, r: c }; u != i - 1;)
      ((s = n[n[l].f < n[d].f ? l++ : d++]),
        (c = n[l != u && n[l].f < n[d].f ? l++ : d++]),
        (n[u++] = { s: -1, f: s.f + c.f, l: s, r: c }));
    for (var f = a[0].s, r = 1; r < i; ++r) a[r].s > f && (f = a[r].s);
    var p = new x(f + 1),
      m = de(n[u - 1], p, 0);
    if (m > t) {
      var r = 0,
        h = 0,
        g = m - t,
        _ = 1 << g;
      for (
        a.sort(function (e, t) {
          return p[t.s] - p[e.s] || e.f - t.f;
        });
        r < i;
        ++r
      ) {
        var v = a[r].s;
        if (p[v] > t) ((h += _ - (1 << (m - p[v]))), (p[v] = t));
        else break;
      }
      for (h >>= g; h > 0;) {
        var y = a[r].s;
        p[y] < t ? (h -= 1 << (t - p[y]++ - 1)) : ++r;
      }
      for (; r >= 0 && h; --r) {
        var S = a[r].s;
        p[S] == t && (--p[S], ++h);
      }
      m = t;
    }
    return { t: new b(p), l: m };
  },
  de = function (e, t, n) {
    return e.s == -1
      ? Math.max(de(e.l, t, n + 1), de(e.r, t, n + 1))
      : (t[e.s] = n);
  },
  fe = function (e) {
    for (var t = e.length; t && !e[--t];);
    for (
      var n = new x(++t),
        r = 0,
        i = e[0],
        a = 1,
        o = function (e) {
          n[r++] = e;
        },
        s = 1;
      s <= t;
      ++s
    )
      if (e[s] == i && s != t) ++a;
      else {
        if (!i && a > 2) {
          for (; a > 138; a -= 138) o(32754);
          a > 2 &&
            (o(a > 10 ? ((a - 11) << 5) | 28690 : ((a - 3) << 5) | 12305),
            (a = 0));
        } else if (a > 3) {
          for (o(i), --a; a > 6; a -= 6) o(8304);
          a > 2 && (o(((a - 3) << 5) | 8208), (a = 0));
        }
        for (; a--;) o(i);
        ((a = 1), (i = e[s]));
      }
    return { c: n.subarray(0, r), n: t };
  },
  pe = function (e, t) {
    for (var n = 0, r = 0; r < t.length; ++r) n += e[r] * t[r];
    return n;
  },
  me = function (e, t, n) {
    var r = n.length,
      i = re(t + 2);
    ((e[i] = r & 255),
      (e[i + 1] = r >> 8),
      (e[i + 2] = e[i] ^ 255),
      (e[i + 3] = e[i + 1] ^ 255));
    for (var a = 0; a < r; ++a) e[i + a + 4] = n[a];
    return (i + 4 + r) * 8;
  },
  W = function (e, t, n, r, i, a, o, s, c, l, u) {
    (ce(t, u++, n), ++i[256]);
    for (
      var d = ue(i, 15),
        f = d.t,
        p = d.l,
        m = ue(a, 15),
        h = m.t,
        g = m.l,
        _ = fe(f),
        v = _.c,
        y = _.n,
        b = fe(h),
        S = b.c,
        E = b.n,
        D = new x(19),
        O = 0;
      O < v.length;
      ++O
    )
      ++D[v[O] & 31];
    for (var O = 0; O < S.length; ++O) ++D[S[O] & 31];
    for (
      var k = ue(D, 7), A = k.t, j = k.l, M = 19;
      M > 4 && !A[T[M - 1]];
      --M
    );
    var N = (l + 5) << 3,
      P = pe(i, R) + pe(a, z) + o,
      F =
        pe(i, f) +
        pe(a, h) +
        o +
        14 +
        3 * M +
        pe(D, A) +
        2 * D[16] +
        3 * D[17] +
        7 * D[18];
    if (c >= 0 && N <= P && N <= F) return me(t, u, e.subarray(c, c + l));
    var V, ee, te, U;
    if ((ce(t, u, 1 + (F < P)), (u += 2), F < P)) {
      ((V = I(f, p, 0)), (ee = f), (te = I(h, g, 0)), (U = h));
      var ne = I(A, j, 0);
      (ce(t, u, y - 257), ce(t, u + 5, E - 1), ce(t, u + 10, M - 4), (u += 14));
      for (var O = 0; O < M; ++O) ce(t, u + 3 * O, A[T[O]]);
      u += 3 * M;
      for (var re = [v, S], ie = 0; ie < 2; ++ie)
        for (var ae = re[ie], O = 0; O < ae.length; ++O) {
          var oe = ae[O] & 31;
          (ce(t, u, ne[oe]),
            (u += A[oe]),
            oe > 15 && (ce(t, u, (ae[O] >> 5) & 127), (u += ae[O] >> 12)));
        }
    } else ((V = B), (ee = R), (te = H), (U = z));
    for (var O = 0; O < s; ++O) {
      var se = r[O];
      if (se > 255) {
        var oe = (se >> 18) & 31;
        (le(t, u, V[oe + 257]),
          (u += ee[oe + 257]),
          oe > 7 && (ce(t, u, (se >> 23) & 31), (u += C[oe])));
        var de = se & 31;
        (le(t, u, te[de]),
          (u += U[de]),
          de > 3 && (le(t, u, (se >> 5) & 8191), (u += w[de])));
      } else (le(t, u, V[se]), (u += ee[se]));
    }
    return (le(t, u, V[256]), u + ee[256]);
  },
  he = new S([
    65540, 131080, 131088, 131104, 262176, 1048704, 1048832, 2114560, 2117632,
  ]),
  ge = new b(0),
  _e = function (e, t, n, r, i, a) {
    var o = a.z || e.length,
      s = new b(r + o + 5 * (1 + Math.ceil(o / 7e3)) + i),
      c = s.subarray(r, s.length - i),
      l = a.l,
      u = (a.r || 0) & 7;
    if (t) {
      u && (c[0] = a.r >> 3);
      for (
        var d = he[t - 1],
          f = d >> 13,
          p = d & 8191,
          m = (1 << n) - 1,
          h = a.p || new x(32768),
          g = a.h || new x(m + 1),
          _ = Math.ceil(n / 3),
          v = 2 * _,
          y = function (t) {
            return (e[t] ^ (e[t + 1] << _) ^ (e[t + 2] << v)) & m;
          },
          T = new S(25e3),
          E = new x(288),
          D = new x(32),
          O = 0,
          A = 0,
          j = a.i || 0,
          N = 0,
          P = a.w || 0,
          F = 0;
        j + 2 < o;
        ++j
      ) {
        var I = y(j),
          R = j & 32767,
          z = g[I];
        if (((h[R] = z), (g[I] = R), P <= j)) {
          var B = o - j;
          if ((O > 7e3 || N > 24576) && (B > 423 || !l)) {
            ((u = W(e, c, 0, T, E, D, A, N, F, j - F, u)),
              (N = O = A = 0),
              (F = j));
            for (var V = 0; V < 286; ++V) E[V] = 0;
            for (var V = 0; V < 30; ++V) D[V] = 0;
          }
          var H = 2,
            ee = 0,
            te = p,
            U = (R - z) & 32767;
          if (B > 2 && I == y(j - U))
            for (
              var ne = Math.min(f, B) - 1,
                ae = Math.min(32767, j),
                oe = Math.min(258, B);
              U <= ae && --te && R != z;
            ) {
              if (e[j + H] == e[j + H - U]) {
                for (var se = 0; se < oe && e[j + se] == e[j + se - U]; ++se);
                if (se > H) {
                  if (((H = se), (ee = U), se > ne)) break;
                  for (
                    var ce = Math.min(U, se - 2), le = 0, V = 0;
                    V < ce;
                    ++V
                  ) {
                    var ue = (j - U + V) & 32767,
                      de = (ue - h[ue]) & 32767;
                    de > le && ((le = de), (z = ue));
                  }
                }
              }
              ((R = z), (z = h[R]), (U += (R - z) & 32767));
            }
          if (ee) {
            T[N++] = 268435456 | (k[H] << 18) | M[ee];
            var fe = k[H] & 31,
              pe = M[ee] & 31;
            ((A += C[fe] + w[pe]), ++E[257 + fe], ++D[pe], (P = j + H), ++O);
          } else ((T[N++] = e[j]), ++E[e[j]]);
        }
      }
      for (j = Math.max(j, P); j < o; ++j) ((T[N++] = e[j]), ++E[e[j]]);
      ((u = W(e, c, l, T, E, D, A, N, F, j - F, u)),
        l ||
          ((a.r = (u & 7) | (c[(u / 8) | 0] << 3)),
          (u -= 7),
          (a.h = g),
          (a.p = h),
          (a.i = j),
          (a.w = P)));
    } else {
      for (var j = a.w || 0; j < o + l; j += 65535) {
        var ge = j + 65535;
        (ge >= o && ((c[(u / 8) | 0] = l), (ge = o)),
          (u = me(c, u + 1, e.subarray(j, ge))));
      }
      a.i = o;
    }
    return ie(s, 0, r + re(u) + i);
  },
  G = (function () {
    for (var e = new Int32Array(256), t = 0; t < 256; ++t) {
      for (var n = t, r = 9; --r;) n = (n & 1 && -306674912) ^ (n >>> 1);
      e[t] = n;
    }
    return e;
  })(),
  ve = function () {
    var e = -1;
    return {
      p: function (t) {
        for (var n = e, r = 0; r < t.length; ++r)
          n = G[(n & 255) ^ t[r]] ^ (n >>> 8);
        e = n;
      },
      d: function () {
        return ~e;
      },
    };
  },
  K = function () {
    var e = 1,
      t = 0;
    return {
      p: function (n) {
        for (var r = e, i = t, a = n.length | 0, o = 0; o != a;) {
          for (var s = Math.min(o + 2655, a); o < s; ++o) i += r += n[o];
          ((r = (r & 65535) + 15 * (r >> 16)),
            (i = (i & 65535) + 15 * (i >> 16)));
        }
        ((e = r), (t = i));
      },
      d: function () {
        return (
          (e %= 65521),
          (t %= 65521),
          ((e & 255) << 24) | ((e & 65280) << 8) | ((t & 255) << 8) | (t >> 8)
        );
      },
    };
  },
  ye = function (e, t, n, r, i) {
    if (!i && ((i = { l: 1 }), t.dictionary)) {
      var a = t.dictionary.subarray(-32768),
        o = new b(a.length + e.length);
      (o.set(a), o.set(e, a.length), (e = o), (i.w = a.length));
    }
    return _e(
      e,
      t.level == null ? 6 : t.level,
      t.mem == null
        ? i.l
          ? Math.ceil(Math.max(8, Math.min(13, Math.log(e.length))) * 1.5)
          : 20
        : 12 + t.mem,
      n,
      r,
      i,
    );
  },
  be = function (e, t) {
    var n = {};
    for (var r in e) n[r] = e[r];
    for (var r in t) n[r] = t[r];
    return n;
  },
  xe = function (e, t, n) {
    for (; n; ++t) ((e[t] = n), (n >>>= 8));
  },
  Se = function (e, t) {
    var n = t.level,
      r = n == 0 ? 0 : n < 6 ? 1 : n == 9 ? 3 : 2;
    if (
      ((e[0] = 120),
      (e[1] = (r << 6) | (t.dictionary && 32)),
      (e[1] |= 31 - (((e[0] << 8) | e[1]) % 31)),
      t.dictionary)
    ) {
      var i = K();
      (i.p(t.dictionary), xe(e, 2, i.d()));
    }
  },
  Ce = function (e, t) {
    return (
      ((e[0] & 15) != 8 || e[0] >> 4 > 7 || ((e[0] << 8) | e[1]) % 31) &&
        oe(6, `invalid zlib data`),
      ((e[1] >> 5) & 1) == +!t &&
        oe(
          6,
          `invalid zlib data: ` +
            (e[1] & 32 ? `need` : `unexpected`) +
            ` dictionary`,
        ),
      ((e[1] >> 3) & 4) + 2
    );
  };
function we(e, t) {
  return ye(e, t || {}, 0, 0);
}
function Te(e, t) {
  t ||= {};
  var n = K();
  n.p(e);
  var r = ye(e, t, t.dictionary ? 6 : 2, 4);
  return (Se(r, t), xe(r, r.length - 4, n.d()), r);
}
function Ee(e, t) {
  return se(
    e.subarray(Ce(e, t && t.dictionary), -4),
    { i: 2 },
    t && t.out,
    t && t.dictionary,
  );
}
var De = function (e, t, n, r) {
    for (var i in e) {
      var a = e[i],
        o = t + i,
        s = r;
      (Array.isArray(a) && ((s = be(r, a[1])), (a = a[0])),
        ArrayBuffer.isView(a)
          ? (n[o] = [a, s])
          : ((n[(o += `/`)] = [new b(0), s]), De(a, o, n, r)));
    }
  },
  Oe = typeof TextEncoder < `u` && new TextEncoder(),
  ke = typeof TextDecoder < `u` && new TextDecoder();
try {
  ke.decode(ge, { stream: !0 });
} catch {}
function Ae(e, t) {
  if (t) {
    for (var n = new b(e.length), r = 0; r < e.length; ++r)
      n[r] = e.charCodeAt(r);
    return n;
  }
  if (Oe) return Oe.encode(e);
  for (
    var i = e.length,
      a = new b(e.length + (e.length >> 1)),
      o = 0,
      s = function (e) {
        a[o++] = e;
      },
      r = 0;
    r < i;
    ++r
  ) {
    if (o + 5 > a.length) {
      var c = new b(o + 8 + ((i - r) << 1));
      (c.set(a), (a = c));
    }
    var l = e.charCodeAt(r);
    l < 128 || t
      ? s(l)
      : l < 2048
        ? (s(192 | (l >> 6)), s(128 | (l & 63)))
        : l > 55295 && l < 57344
          ? ((l = (65536 + (l & 1047552)) | (e.charCodeAt(++r) & 1023)),
            s(240 | (l >> 18)),
            s(128 | ((l >> 12) & 63)),
            s(128 | ((l >> 6) & 63)),
            s(128 | (l & 63)))
          : (s(224 | (l >> 12)), s(128 | ((l >> 6) & 63)), s(128 | (l & 63)));
  }
  return ie(a, 0, o);
}
var je = function (e) {
    var t = 0;
    if (e)
      for (var n in e) {
        var r = e[n].length;
        (r > 65535 && oe(9), (t += r + 4));
      }
    return t;
  },
  Me = function (e, t, n, r, i, a, o, s) {
    var c = r.length,
      l = n.extra,
      u = s && s.length,
      d = je(l);
    (xe(e, t, o == null ? 67324752 : 33639248),
      (t += 4),
      o != null && ((e[t++] = 20), (e[t++] = n.os)),
      (e[t] = 20),
      (t += 2),
      (e[t++] = (n.flag << 1) | (a < 0 && 8)),
      (e[t++] = i && 8),
      (e[t++] = n.compression & 255),
      (e[t++] = n.compression >> 8));
    var f = new Date(n.mtime == null ? Date.now() : n.mtime),
      p = f.getFullYear() - 1980;
    if (
      ((p < 0 || p > 119) && oe(10),
      xe(
        e,
        t,
        (p << 25) |
          ((f.getMonth() + 1) << 21) |
          (f.getDate() << 16) |
          (f.getHours() << 11) |
          (f.getMinutes() << 5) |
          (f.getSeconds() >> 1),
      ),
      (t += 4),
      a != -1 &&
        (xe(e, t, n.crc),
        xe(e, t + 4, a < 0 ? -a - 2 : a),
        xe(e, t + 8, n.size)),
      xe(e, t + 12, c),
      xe(e, t + 14, d),
      (t += 16),
      o != null &&
        (xe(e, t, u), xe(e, t + 6, n.attrs), xe(e, t + 10, o), (t += 14)),
      e.set(r, t),
      (t += c),
      d)
    )
      for (var m in l) {
        var h = l[m],
          g = h.length;
        (xe(e, t, +m), xe(e, t + 2, g), e.set(h, t + 4), (t += 4 + g));
      }
    return (u && (e.set(s, t), (t += u)), t);
  },
  Ne = function (e, t, n, r, i) {
    (xe(e, t, 101010256),
      xe(e, t + 8, n),
      xe(e, t + 10, n),
      xe(e, t + 12, r),
      xe(e, t + 16, i));
  };
function Pe(e, t) {
  t ||= {};
  var n = {},
    r = [];
  De(e, ``, n, t);
  var i = 0,
    a = 0;
  for (var o in n) {
    var s = n[o],
      c = s[0],
      l = s[1],
      u = l.level == 0 ? 0 : 8,
      d = Ae(o),
      f = d.length,
      p = l.comment,
      m = p && Ae(p),
      h = m && m.length,
      g = je(l.extra);
    f > 65535 && oe(11);
    var _ = u ? we(c, l) : c,
      v = _.length,
      y = ve();
    (y.p(c),
      r.push(
        be(l, {
          size: c.length,
          crc: y.d(),
          c: _,
          f: d,
          m,
          u: f != o.length || (m && p.length != h),
          o: i,
          compression: u,
        }),
      ),
      (i += 30 + f + g + v),
      (a += 76 + 2 * (f + g) + (h || 0) + v));
  }
  for (var x = new b(a + 22), S = i, C = a - i, w = 0; w < r.length; ++w) {
    var d = r[w];
    Me(x, d.o, d, d.f, d.u, d.c.length);
    var T = 30 + d.f.length + je(d.extra);
    (x.set(d.c, d.o + T),
      Me(x, i, d, d.f, d.u, d.c.length, d.o, d.m),
      (i += 16 + T + (d.m ? d.m.length : 0)));
  }
  return (Ne(x, i, r.length, C, S), x);
}
function Fe(e) {
  let t = {};
  for (let [n, r] of Object.entries(e))
    t[n] = [r, { level: /\.(png|jpg|kn5)$/i.test(n) ? 0 : 6 }];
  return Pe(t);
}
var Ie = 2,
  Le = 36,
  Re = 30,
  ze = 1500,
  Be = 0.5;
function Ve(e, t) {
  if (e.length < 3 || !t.length)
    return { coords: e, cut: [], kept: t, ranges: [] };
  let n = e[0],
    r = Math.cos((n[1] * Math.PI) / 180) * 111320,
    i = (e) => [(e[0] - n[0]) * r, (e[1] - n[1]) * 110574],
    a = e.map(i),
    o = [0];
  for (let e = 1; e < a.length; e++)
    o.push(o[e - 1] + Math.hypot(a[e][0] - a[e - 1][0], a[e][1] - a[e - 1][1]));
  let s = o[o.length - 1],
    c = He(a, o, s),
    l = [],
    u = [],
    d = [];
  for (let e of t) {
    let t = i(e),
      n = 0,
      r = 1 / 0;
    if (
      (c.forEach((e, i) => {
        let a = Math.hypot(e.p[0] - t[0], e.p[1] - t[1]);
        a < r && ([r, n] = [a, i]);
      }),
      r > 30 || l.some(([e, t]) => c[n].s >= e && c[n].s <= t))
    ) {
      r > 30 && d.push(e);
      continue;
    }
    let a = q(c, n, s);
    a ? (l.push(a), u.push(e)) : d.push(e);
  }
  return l.length
    ? (l.sort((e, t) => e[0] - t[0]),
      { coords: Ue(e, o, s, l), cut: u, kept: d, ranges: l })
    : { coords: e, cut: u, kept: d, ranges: l };
}
function He(e, t, n) {
  let r = [],
    i = 1;
  for (let a = 0; a <= n; a += Ie) {
    for (; i < e.length - 1 && t[i] < a;) i++;
    let n = e[i - 1],
      o = e[i],
      s = t[i] - t[i - 1] || 1,
      c = Math.max(0, Math.min(1, (a - t[i - 1]) / s));
    r.push({
      p: [n[0] + (o[0] - n[0]) * c, n[1] + (o[1] - n[1]) * c],
      s: a,
      dir: [0, 0],
    });
  }
  let a = Math.max(1, Math.round(6 / Ie));
  return (
    r.forEach((e, t) => {
      let n = r[Math.max(0, t - a)].p,
        i = r[Math.min(r.length - 1, t + a)].p,
        o = Math.hypot(i[0] - n[0], i[1] - n[1]) || 1;
      e.dir = [(i[0] - n[0]) / o, (i[1] - n[1]) / o];
    }),
    r
  );
}
function q(e, t, n) {
  let r = Math.min(ze, n * Be),
    i = r + 60,
    a = e[t].s,
    o = null;
  for (let n = t; n >= 0 && a - e[n].s <= i; n--) {
    let r = e[n];
    for (let n = e.length - 1; n > t; n--) {
      let t = e[n];
      if (t.s - r.s > i) continue;
      if (t.s - r.s < Re || (o && t.s - r.s <= o[1] - o[0])) break;
      let a = Math.hypot(r.p[0] - t.p[0], r.p[1] - t.p[1]),
        s = Math.abs(r.dir[0] * t.dir[0] + r.dir[1] * t.dir[1]);
      if (a <= Le && s > 0.8) {
        o = [r.s, t.s];
        break;
      }
    }
  }
  if (!o || o[1] - o[0] > r) return null;
  let s = (t, n, r) => {
    let i = n,
      a = 1 / 0;
    for (let o of e) {
      if (o.s < n || o.s > r) continue;
      let e = Math.hypot(o.p[0] - t.p[0], o.p[1] - t.p[1]);
      e < a && ([a, i] = [e, o.s]);
    }
    return i;
  };
  return (
    o[0] <= 40 && ((o[0] = 0), (o[1] = s(e[0], o[1] - 72, o[1]))),
    o[1] >= n - 4 - Le &&
      ((o[1] = n), (o[0] = s(e[e.length - 1], o[0], o[0] + 72))),
    o
  );
}
function Ue(e, t, n, r) {
  let i = (n) => {
      let r = 1;
      for (; r < t.length - 1 && t[r] < n;) r++;
      let i = Math.max(0, Math.min(1, (n - t[r - 1]) / (t[r] - t[r - 1] || 1)));
      return [
        e[r - 1][0] + (e[r][0] - e[r - 1][0]) * i,
        e[r - 1][1] + (e[r][1] - e[r - 1][1]) * i,
      ];
    },
    a = [];
  for (let e of r) {
    let t = a[a.length - 1];
    t && e[0] <= t[1] ? (t[1] = Math.max(t[1], e[1])) : a.push([e[0], e[1]]);
  }
  let o = [],
    s = 0;
  for (let [r, c] of a) {
    let a = m(i(r), i(c)),
      l = r > 0 && c < n ? Math.max(10, 3 * a) : 0,
      u = Math.max(s, r - l),
      d = Math.min(n, c + l);
    (e.forEach((e, n) => {
      t[n] >= s && t[n] < u && o.push(e);
    }),
      u > 0 && o.push(i(u)),
      (s = d),
      d < n && o.push(i(d)));
  }
  return (
    e.forEach((e, n) => {
      t[n] > s && o.push(e);
    }),
    o.filter((e, t) => t === 0 || e[0] !== o[t - 1][0] || e[1] !== o[t - 1][1])
  );
}
var We = `https://router.project-osrm.org`,
  Ge = `https://photon.komoot.io/api/`,
  Ke = `https://nominatim.openstreetmap.org`,
  qe = [
    `https://overpass-api.de/api/interpreter`,
    `https://maps.mail.ru/osm/tools/overpass/api/interpreter`,
    `https://overpass.private.coffee/api/interpreter`,
  ];
async function Je(e, t) {
  let n = e.map((e) => `${e[0].toFixed(6)},${e[1].toFixed(6)}`).join(`;`),
    r = await fetch(
      `${We}/route/v1/driving/${n}?overview=full&geometries=geojson&steps=true&continue_straight=true`,
      { signal: t },
    ),
    i = await r.json().catch(() => ({}));
  if (!r.ok || i.code !== `Ok` || !i.routes?.length)
    throw Error(i.message || `Routing failed (HTTP ${r.status})`);
  let a = i.routes[0].legs.flatMap((e) => e.steps),
    o = a
      .filter((e) =>
        /^(roundabout|rotary|roundabout turn)$/.test(e.maneuver.type),
      )
      .map((e) => ({
        location: e.maneuver.location,
        arc: e.geometry.coordinates,
      })),
    s = a
      .filter((e) => e.maneuver.modifier === `uturn`)
      .map((e) => e.maneuver.location),
    c = i.routes[0].geometry.coordinates,
    l = Ve(c, s);
  // Use consistent through-lane guidance only on a short, single freeway step.
  const steps=a.filter(step=>step.distance>0),step=steps[0];
  const counts=steps.length===1&&/freeway|expressway/i.test(step.name||"")&&step.distance<=1600?
   step.intersections.filter(j=>j.lanes?.length).map(j=>j.lanes.filter(l=>l.valid&&l.indications.some(x=>x==="none"||x==="straight")).length):[];
  const lanes=counts.length&&counts.every(n=>n===counts[0]&&n>=3&&n<=7)?counts[0]:0;
  const freewayLines=steps.filter(step=>/freeway|expressway/i.test(step.name||"")||step.intersections.some(j=>j.classes?.includes("motorway"))).map(step=>step.geometry.coordinates);
  if (!l.cut.length)
    return {
      lanes,freewayLines,
      coords: c,
      distance: i.routes[0].distance,
      roundabouts: o,
      uturns: s,
      trimmed: [],
    };
  let u = (e) => l.coords.some((t) => m(t, e) < 30);
  return {
    freewayLines,coords: l.coords,
    distance: l.coords.slice(1).reduce((e, t, n) => e + m(l.coords[n], t), 0),
    roundabouts: o.filter((e) => u(e.location)),
    uturns: l.kept,
    trimmed: l.cut,
  };
}
async function Ye(e, t, n) {
  let r = new URLSearchParams({ q: e, limit: `6` });
  t && (r.set(`lon`, t[0].toFixed(4)), r.set(`lat`, t[1].toFixed(4)));
  let i = await fetch(`${Ge}?${r}`, { signal: n });
  return i.ok
    ? ((await i.json()).features ?? []).map((e) => {
        let t = e.properties,
          n = String(t.name ?? t.street ?? t.city ?? `Unnamed`);
        return {
          label: n,
          detail: [t.street === n ? null : t.street, t.city, t.state, t.country]
            .filter(Boolean)
            .join(`, `),
          lngLat: e.geometry.coordinates,
          extent: t.extent,
        };
      })
    : [];
}
var Xe = 0;
async function Ze(e) {
  let t = Xe + 1100 - Date.now();
  (t > 0 && (await new Promise((e) => setTimeout(e, t))), (Xe = Date.now()));
  let n = await fetch(
    `${Ke}/reverse?format=jsonv2&zoom=16&lat=${e[1]}&lon=${e[0]}`,
  );
  if (!n.ok) return {};
  let r = (await n.json()).address ?? {};
  return {
    road: r.road,
    town: r.town ?? r.village ?? r.city ?? r.suburb ?? r.county,
    country: r.country,
  };
}
var Qe = {
  motorway: 7.5,
  trunk: 7.5,
  primary: 7.5,
  secondary: 7,
  tertiary: 6.5,
  motorway_link: 5,
  trunk_link: 5,
  primary_link: 5,
  secondary_link: 5,
  tertiary_link: 5,
  unclassified: 5.5,
  residential: 6,
  living_street: 5,
  service: 4,
  track: 3.5,
  raceway: 10,
  road: 6,
};
function $e(e) {
  let t = geo.metres(e.width ?? e.est_width);
  if (t > 2 && t < 30) return t;
  let n = parseInt(e.lanes ?? ``, 10);
  return n > 0 && n < 8 ? Math.max(3.5, n * 3.2) : Qe[e.highway];
}
function et(e) {
  if (e.power === `minor_line`) return !0;
  if (e.power !== `line`) return !1;
  let t = (e.voltage ?? ``)
    .split(`;`)
    .map(Number)
    .filter((e) => e > 0);
  return t.length > 0 && Math.max(...t) <= 33e3;
}
async function tt(e) {
  let t = Math.max(1, Math.ceil(e.length / 180)),
    n = e
      .filter((n, r) => r % t === 0 || r === e.length - 1)
      .map((e) => `${e[1].toFixed(6)},${e[0].toFixed(6)}`)
      .join(`,`),
    r = `[out:json][timeout:40];(
    way(around:12,${n})[highway];
    way(around:85,${n})[building];
    way(around:45,${n})[footway=sidewalk];
    way(around:45,${n})[barrier=kerb];
    way(around:45,${n})[landuse=grass];
    way(around:85,${n})[amenity=parking];
    way(around:85,${n})[landuse~"^(meadow|village_green|recreation_ground)$"];
    way(around:85,${n})[natural~"^(grassland|wood|scrub)$"];
    way(around:85,${n})[leisure~"^(park|garden|pitch)$"];
    way(around:60,${n})[area=yes][surface];
    node(around:45,${n})[man_made=manhole];
    node(around:45,${n})[manhole];
    node(around:45,${n})[inlet];
    node(around:50,${n})[natural=tree];
    node(around:45,${n})[emergency=fire_hydrant];
    node(around:45,${n})[amenity~"^(bench|waste_basket|waste_disposal|post_box)$"];
    node(around:45,${n})[highway=bus_stop][shelter=yes];
    node(around:45,${n})[public_transport=platform][shelter=yes];
    way(around:15,${n})[barrier=guard_rail];
    way(around:30,${n})[junction~"^(roundabout|circular)$"];
    node(around:40,${n})[power=pole];
    node(around:40,${n})[highway=street_lamp];
    node(around:20,${n})[highway=stop];
    way(around:40,${n})[power~"^(line|minor_line)$"];
    way(around:45,${n})[barrier~"^(fence|wall|hedge|retaining_wall)$"];
  );out tags geom;`,
    i = new AbortController(),
    a = setTimeout(() => i.abort(), 45e3),
    o;
  try {
    o = await Promise.any(
      qe.map(async (e) => {
        let t = await studio.request(e, {
          method: `POST`,
          body: new URLSearchParams({ data: r }),
          signal: i.signal,
        });
        if (!t.ok) throw Error(`HTTP ${t.status}`);
        return ((await t.json()).elements ?? []).filter(
          (e) =>
            (e.type === `way` && e.geometry) ||
            (e.type === `node` && e.lat !== void 0),
        );
      }),
    );
  } catch {
  } finally {
    (clearTimeout(a), i.abort());
  }
  let s = {
    regional:regionKit.source(o,e[0]),buildings: [], streetFeatures:[], landAreas:[], worldgenProps:[], mapped:!!o, trees:[], structures:[],
    guardRails: [],
    roundaboutRings: [],
    poles: [],
    lamps: [],
    powerLines: [],
    barriers: [],
  };
  if (!o) return { features: s };
  let c = [],tagged=[];
  for (let e of o) {
    let t = e.tags ?? {};
    if (e.type === `node`) {
      if(t.man_made==="manhole"||t.manhole||t.inlet)s.streetFeatures.push({pts:[[e.lon,e.lat]],tags:t,kind:t.inlet||t.manhole==="drain"?"drain":"manhole"});
      if(t.natural==="tree")s.trees.push({at:[e.lon,e.lat],height:t.height});
      const propKind95=worldgen95.mappedProp(t);
      if(propKind95&&(!t.layer||Number(t.layer)===0)&&t.bridge!=="yes"&&t.tunnel!=="yes")s.worldgenProps.push({kind:propKind95,at:[e.lon,e.lat]});
      t.power === `pole`
        ? s.poles.push([e.lon, e.lat])
        : t.highway === `street_lamp` && s.lamps.push([e.lon, e.lat]);
      continue;
    }
    let n = e.geometry.map((e) => [e.lon, e.lat]);
    if(n.length>=4&&n[0][0]===n.at(-1)[0]&&n[0][1]===n.at(-1)[1]&&groundSurface95.mappedKind(t))s.landAreas.push({pts:n,tags:t});
    if(t.footway==="sidewalk"||t.barrier==="kerb"||t.landuse==="grass"){
      s.streetFeatures.push({tags:t,pts:n,kind:t.footway==="sidewalk"?"walk":t.barrier==="kerb"?"kerb":"grass"});continue;
    }
    if(t.building&&t.building!=="no"&&n.length>=4&&n[0][0]===n.at(-1)[0]&&n[0][1]===n.at(-1)[1])
      s.buildings.push({ring:n.slice(0,-1),tags:{...t,directOSM:true}});
    if(t.highway)for(const kind of ["bridge","tunnel"])if(t[kind]&&t[kind]!=="no")s.structures.push({pts:n,brunnel:kind,cls:t.highway,width:$e(t)});
    if (t.power === `line` || t.power === `minor_line`)
      et(t) && s.powerLines.push(n);
    else if (t.junction === `roundabout` || t.junction === `circular`) {
      let e = parseInt(t.lanes ?? ``, 10);
      s.roundaboutRings.push({
        pts: n,
        ...(e > 0 && e < 5 ? { lanes: e } : {}),
      });
    } else if (/^(fence|wall|hedge|retaining_wall)$/.test(t.barrier ?? ``)) {
      let e = parseFloat(t.height ?? ``);
      s.barriers.push({
        pts: n,
        kind: t.barrier,
        fenceType: t.fence_type,
        material: t.material,
        height: Number.isFinite(e) ? e : void 0,
      });
    } else if (t.barrier === `guard_rail`) s.guardRails.push(n);
    else if (t.highway) {
      let e = $e(t); if(t.highway==="motorway"&&geo.metres(t.width)>2&&geo.metres(t.width)<30)tagged.push({width:geo.metres(t.width),pts:n});
      e !== void 0 && c.push({ width: e, pts: n });
    }
  }
  return { features:s,taggedWidth:tagged.length?nt(tagged,e[0][1]):undefined,widthAt: c.length ? nt(c, e[0][1]) : void 0 };
}
function nt(e, t) {
  let n = Math.cos((t * Math.PI) / 180) * 111320,
    r = 111320;
  return (t) => {
    let i,
      a = 144;
    for (let o of e)
      for (let e = 1; e < o.pts.length; e++) {
        let s = (o.pts[e - 1][0] - t[0]) * n,
          c = (o.pts[e - 1][1] - t[1]) * r,
          l = (o.pts[e][0] - t[0]) * n,
          u = (o.pts[e][1] - t[1]) * r,
          d = l - s,
          f = u - c,
          p = d * d + f * f || 1e-9,
          m = Math.max(0, Math.min(1, -(s * d + c * f) / p)),
          h = (s + d * m) ** 2 + (c + f * m) ** 2;
        h < a && ((a = h), (i = o.width));
      }
    return i;
  };
}
function rt(e, t, n) {
  return e * 256 + t + n / 256 - 32768;
}
var it = class e {
  z;
  px0;
  py0;
  width;
  height;
  data;
  proj;
  constructor(e, t, n, r, i, a, o) {
    ((this.z = e),
      (this.px0 = t),
      (this.py0 = n),
      (this.width = r),
      (this.height = i),
      (this.data = a),
      (this.proj = o));
  }
  static fromTiles(t, n, r) {
    return e.fromHeights(
      t,
      n,
      r.map((e) => {
        let t = new Float32Array(65536);
        for (let n = 0; n < t.length; n++)
          t[n] = rt(e.rgba[n * 4], e.rgba[n * 4 + 1], e.rgba[n * 4 + 2]);
        return { x: e.x, y: e.y, heights: t };
      }),
    );
  }
  static fromHeights(t, n, r) {
    let i = r.map((e) => e.x),
      a = r.map((e) => e.y),
      o = Math.min(...i),
      s = Math.min(...a),
      c = (Math.max(...i) - o + 1) * 256,
      l = (Math.max(...a) - s + 1) * 256,
      u = new Float32Array(c * l);
    for (let e of r) {
      let t = (e.x - o) * 256,
        n = (e.y - s) * 256;
      for (let r = 0; r < 256; r++)
        u.set(e.heights.subarray(r * 256, r * 256 + 256), (n + r) * c + t);
    }
    return new e(n, o * 256 + 0.5, s * 256 + 0.5, c, l, u, t);
  }
  static fromFunction(t, n, r, i) {
    let a = t.localToPixel([r.minX, r.maxY], n),
      o = t.localToPixel([r.maxX, r.minY], n),
      s = Math.floor(a[0]) - 2,
      c = Math.floor(a[1]) - 2,
      l = Math.ceil(o[0]) - s + 4,
      u = Math.ceil(o[1]) - c + 4,
      d = new Float32Array(l * u);
    for (let e = 0; e < u; e++)
      for (let r = 0; r < l; r++) {
        let [a, o] = t.pixelToLocal([s + r, c + e], n);
        d[e * l + r] = i(a, o);
      }
    return new e(n, s, c, l, u, d, t);
  }
  sample = (e, t) => {
    let [n, r] = this.proj.localToPixel([e, t], this.z),
      i = n - this.px0,
      a = r - this.py0;
    ((i = Math.max(0, Math.min(this.width - 1.001, i))),
      (a = Math.max(0, Math.min(this.height - 1.001, a))));
    let o = Math.floor(i),
      s = Math.floor(a),
      c = i - o,
      l = a - s,
      u = s * this.width + o,
      d = this.data,
      f = d[u] + (d[u + 1] - d[u]) * c;
    return (
      f +
      (d[u + this.width] +
        (d[u + this.width + 1] - d[u + this.width]) * c -
        f) *
        l
    );
  };
};
function at(e, t, n) {
  let r = y(e, t, n),
    i = [];
  for (let e = r.y0; e <= r.y1; e++)
    for (let t = r.x0; t <= r.x1; t++) i.push({ x: t, y: e });
  return i;
}
function ot(e) {
  let t = [0, 0, 0],
    n = [0, 0, 0],
    r = 0;
  for (let i = 0; i < e.length; i += 4)
    if (!(e[i + 3] < 128)) {
      for (let r = 0; r < 3; r++)
        ((t[r] += e[i + r]), (n[r] += e[i + r] * e[i + r]));
      r++;
    }
  if (r < 64) return null;
  let i = t.map((e) => e / r);
  return {
    mean: i,
    sd: n.map((e, t) => Math.sqrt(Math.max(1, e / r - i[t] * i[t]))),
  };
}
function st(e, t) {
  let n = ot(e),
    r = ot(t);
  if (!n || !r) return null;
  let i = [0, 1, 2].map((e) => Math.max(0.5, Math.min(2, r.sd[e] / n.sd[e])));
  return {
    gain: i,
    offset: [0, 1, 2].map((e) => r.mean[e] - n.mean[e] * i[e]),
  };
}
function ct(e, t) {
  for (let n = 0; n < e.length; n += 4)
    for (let r = 0; r < 3; r++)
      e[n + r] = Math.max(
        0,
        Math.min(255, Math.round(e[n + r] * t.gain[r] + t.offset[r])),
      );
}
var lt = new TextEncoder();
new TextDecoder();
var ut = class {
  buf;
  view;
  pos = 0;
  constructor(e = 65536) {
    ((this.buf = new Uint8Array(e)),
      (this.view = new DataView(this.buf.buffer)));
  }
  get length() {
    return this.pos;
  }
  ensure(e) {
    let t = this.pos + e;
    if (t <= this.buf.length) return;
    let n = this.buf.length * 2;
    for (; n < t;) n *= 2;
    let r = new Uint8Array(n);
    (r.set(this.buf.subarray(0, this.pos)),
      (this.buf = r),
      (this.view = new DataView(r.buffer)));
  }
  u8(e) {
    return (
      this.ensure(1),
      this.view.setUint8(this.pos, e),
      (this.pos += 1),
      this
    );
  }
  bool(e) {
    return this.u8(+!!e);
  }
  u16(e) {
    return (
      this.ensure(2),
      this.view.setUint16(this.pos, e, !0),
      (this.pos += 2),
      this
    );
  }
  i32(e) {
    return (
      this.ensure(4),
      this.view.setInt32(this.pos, e, !0),
      (this.pos += 4),
      this
    );
  }
  u32(e) {
    return (
      this.ensure(4),
      this.view.setUint32(this.pos, e, !0),
      (this.pos += 4),
      this
    );
  }
  f32(e) {
    return (
      this.ensure(4),
      this.view.setFloat32(this.pos, e, !0),
      (this.pos += 4),
      this
    );
  }
  f32s(e) {
    for (let t = 0; t < e.length; t++) this.f32(e[t]);
    return this;
  }
  bytes(e) {
    return (
      this.ensure(e.length),
      this.buf.set(e, this.pos),
      (this.pos += e.length),
      this
    );
  }
  magic(e) {
    return this.bytes(lt.encode(e));
  }
  string(e) {
    let t = lt.encode(e);
    return (this.u32(t.length), this.bytes(t));
  }
  blob(e) {
    return (this.u32(e.length), this.bytes(e));
  }
  finish() {
    return this.buf.slice(0, this.pos);
  }
};
function dt(e, t, n) {
  return ((e >> 3) << 11) | ((t >> 2) << 5) | (n >> 3);
}
function ft(e) {
  let t = (e >> 11) & 31,
    n = (e >> 5) & 63,
    r = e & 31;
  return [(t << 3) | (t >> 2), (n << 2) | (n >> 4), (r << 3) | (r >> 2)];
}
function pt(e, t, n, r, i, a) {
  let o = new Uint8Array(48),
    s = [255, 255, 255],
    c = [0, 0, 0];
  for (let a = 0; a < 4; a++)
    for (let l = 0; l < 4; l++) {
      let u = Math.min(t - 1, r + l),
        d = (Math.min(n - 1, i + a) * t + u) * 4,
        f = (a * 4 + l) * 3;
      for (let t = 0; t < 3; t++) {
        let n = e[d + t];
        ((o[f + t] = n), n < s[t] && (s[t] = n), n > c[t] && (c[t] = n));
      }
    }
  for (let e = 0; e < 3; e++) {
    let t = (c[e] - s[e]) >> 4;
    ((s[e] = Math.min(255, s[e] + t)), (c[e] = Math.max(0, c[e] - t)));
  }
  let l = dt(c[0], c[1], c[2]),
    u = dt(s[0], s[1], s[2]);
  l < u && ([l, u] = [u, l]);
  let d = 0;
  if (l !== u) {
    let e = ft(l),
      t = ft(u),
      n = [
        e,
        t,
        e.map((e, n) => (2 * e + t[n]) / 3),
        e.map((e, n) => (e + 2 * t[n]) / 3),
      ];
    for (let e = 15; e >= 0; e--) {
      let t = 0,
        r = 1 / 0;
      for (let i = 0; i < 4; i++) {
        let a = o[e * 3] - n[i][0],
          s = o[e * 3 + 1] - n[i][1],
          c = o[e * 3 + 2] - n[i][2],
          l = a * a + s * s + c * c;
        l < r && ((r = l), (t = i));
      }
      d = (d << 2) | t;
    }
  }
  a.u16(l)
    .u16(u)
    .u32(d >>> 0);
}
function mt(e, t, n) {
  let r = Math.max(1, t >> 1),
    i = Math.max(1, n >> 1),
    a = new Uint8Array(r * i * 4);
  for (let o = 0; o < i; o++)
    for (let i = 0; i < r; i++)
      for (let s = 0; s < 4; s++) {
        let c = 0,
          l = 0;
        for (let r = 0; r < 2; r++)
          for (let a = 0; a < 2; a++) {
            let u = Math.min(t - 1, i * 2 + a),
              d = Math.min(n - 1, o * 2 + r);
            ((c += e[(d * t + u) * 4 + s]), l++);
          }
        a[(o * r + i) * 4 + s] = Math.round(c / l);
      }
  return { px: a, w: r, h: i };
}
function ht(e, t, n) {
  let r = 1;
  for (let e = Math.max(t, n); e > 1; e >>= 1) r++;
  let i = new ut(Math.ceil((t * n) / 2) * 2 + 256);
  (i.magic(`DDS `),
    i.u32(124),
    i.u32(659463),
    i.u32(n).u32(t),
    i.u32(Math.max(1, (t + 3) >> 2) * Math.max(1, (n + 3) >> 2) * 8),
    i.u32(0).u32(r));
  for (let e = 0; e < 11; e++) i.u32(0);
  (i.u32(32).u32(4).magic(`DXT1`).u32(0).u32(0).u32(0).u32(0).u32(0),
    i.u32(4198408).u32(0).u32(0).u32(0).u32(0));
  let a = { px: e, w: t, h: n };
  for (let e = 0; e < r; e++) {
    for (let e = 0; e < a.h; e += 4)
      for (let t = 0; t < a.w; t += 4) pt(a.px, a.w, a.h, t, e, i);
    e < r - 1 && (a = mt(a.px, a.w, a.h));
  }
  return i.finish();
}
function gt(e, t, n, r, i, a) {
  let o = new Uint8Array(16),
    s = 255,
    c = 0;
  for (let a = 0; a < 4; a++)
    for (let l = 0; l < 4; l++) {
      let u = Math.min(t - 1, r + l),
        d = e[(Math.min(n - 1, i + a) * t + u) * 4 + 3];
      ((o[a * 4 + l] = d), (s = Math.min(s, d)), (c = Math.max(c, d)));
    }
  a.u8(c).u8(s);
  let l = [c, s, ...[1, 2, 3, 4, 5, 6].map((e) => ((7 - e) * c + e * s) / 7)],
    u = Array(16).fill(0);
  if (c !== s)
    for (let e = 0; e < 16; e++) {
      let t = 0,
        n = 1 / 0;
      for (let r = 0; r < 8; r++) {
        let i = Math.abs(o[e] - l[r]);
        i < n && ([n, t] = [i, r]);
      }
      u[e] = t;
    }
  for (let e of [0, 8]) {
    let t = 0;
    for (let n = 7; n >= 0; n--) t = t * 8 + u[e + n];
    a.u8(t & 255)
      .u8((t >> 8) & 255)
      .u8((t >> 16) & 255);
  }
}
function _t(e, t, n) {
  let r = 1;
  for (let e = Math.max(t, n); e > 1; e >>= 1) r++;
  let i = new ut(t * n * 2 + 256);
  (i.magic(`DDS `),
    i.u32(124),
    i.u32(659463),
    i.u32(n).u32(t),
    i.u32(Math.max(1, (t + 3) >> 2) * Math.max(1, (n + 3) >> 2) * 16),
    i.u32(0).u32(r));
  for (let e = 0; e < 11; e++) i.u32(0);
  (i.u32(32).u32(4).magic(`DXT5`).u32(0).u32(0).u32(0).u32(0).u32(0),
    i.u32(4198408).u32(0).u32(0).u32(0).u32(0));
  let a = { px: e, w: t, h: n };
  for (let e = 0; e < r; e++) {
    for (let e = 0; e < a.h; e += 4)
      for (let t = 0; t < a.w; t += 4)
        (gt(a.px, a.w, a.h, t, e, i), pt(a.px, a.w, a.h, t, e, i));
    e < r - 1 && (a = mt(a.px, a.w, a.h));
  }
  return i.finish();
}
var vt = `modulepreload`,
  yt = function (e, t) {
    return new URL(e, t).href;
  },
  bt = {},
  xt = function (e) {
    return e.pathname.endsWith(`.css`);
  },
  St = function (e, t, n) {
    if (t in e) return e[t];
    let r = n();
    if (!r) {
      e[t] = void 0;
      return;
    }
    let i = r.then(
      () => {
        e[t] = void 0;
      },
      (n) => {
        throw ((e[t] = void 0), n);
      },
    );
    return ((e[t] = i), i);
  },
  Ct = function (e, t, n) {
    let r = Promise.resolve();
    if (t && t.length > 0) {
      let e,
        i = document.querySelector(`meta[property=csp-nonce]`),
        a = i?.nonce || i?.getAttribute(`nonce`);
      function o(e) {
        return Promise.all(
          e.map((e) =>
            Promise.resolve(e).then(
              (e) => ({ status: `fulfilled`, value: e }),
              (e) => ({ status: `rejected`, reason: e }),
            ),
          ),
        );
      }
      function s(e) {
        return import.meta.resolve
          ? new URL(import.meta.resolve(e))
          : new URL(e, import.meta.url);
      }
      r = o(
        t
          .map((t) => {
            t = yt(t, n);
            let r = s(t),
              i = xt(r);
            return St(bt, r.href, () => {
              if (e === void 0) {
                e = { all: new Set(), styles: new Set() };
                let t = document.getElementsByTagName(`link`);
                for (let n = t.length - 1; n >= 0; n--) {
                  let r = t[n];
                  (e.all.add(r.href),
                    r.rel === `stylesheet` && e.styles.add(r.href));
                }
              }
              if ((i ? e.styles : e.all).has(r.href)) return;
              let t = document.createElement(`link`);
              if (
                ((t.rel = i ? `stylesheet` : vt),
                i || (t.as = `script`),
                (t.crossOrigin = ``),
                (t.href = r.href),
                a && t.setAttribute(`nonce`, a),
                document.head.appendChild(t),
                i)
              )
                return new Promise((e, n) => {
                  (t.addEventListener(`load`, e),
                    t.addEventListener(`error`, () =>
                      n(Error(`Unable to preload CSS for ${r}`)),
                    ));
                });
            });
          })
          .filter((e) => e !== void 0),
      );
    }
    function i(e) {
      let t = new Event(`vite:preloadError`, { cancelable: !0 });
      if (((t.payload = e), window.dispatchEvent(t), !t.defaultPrevented))
        throw e;
    }
    return r.then((t) => {
      for (let e of t || []) e.status === `rejected` && i(e.reason);
      return e().catch(i);
    });
  },
  wt = (e, t, n) =>
    `https://s3.amazonaws.com/elevation-tiles-prod/terrarium/${e}/${t}/${n}.png`,
  Tt = {
    esri: {
      label: `Esri World Imagery`,
      template: `https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}`,
      credit: `Esri World Imagery (Esri, Maxar, Earthstar Geographics, and the GIS User Community)`,
      maxZoom: 19,
    },
    qld: {
      label: `Queensland Government`,
      template: `https://spatial-img.information.qld.gov.au/arcgis/rest/services/Basemaps/LatestStateProgram_AllUsers/ImageServer/tile/{z}/{y}/{x}`,
      credit: `State of Queensland aerial imagery (latest public State Program; includes material (c) Planet Labs)`,
      maxZoom: 20,
    },
    nsw: {
      label: `NSW Government`,
      template: `https://maps.six.nsw.gov.au/arcgis/rest/services/public/NSW_Imagery/MapServer/tile/{z}/{y}/{x}`,
      credit: `NSW Spatial Services imagery ((c) Department of Customer Service NSW)`,
      maxZoom: 21,
    },
    wa: {
      label: `Landgate WA (Locate)`,
      template: `https://services.slip.wa.gov.au/public/rest/services/SLIP_Public_Services/Locate/ImageServer/exportImage?bbox={bbox}&bboxSR=3857&imageSR=3857&size=256,256&format=jpg&interpolation=RSP_BilinearInterpolation&f=image`,
      credit: `Locate mosaic (c) Western Australian Land Information Authority (Landgate), personal use`,
      maxZoom: 20,
    },
  },
  Et = 40075016.68557849;
function Dt(e, t, n) {
  let r = Et / 2 ** e,
    i = t * r - Et / 2,
    a = Et / 2 - n * r;
  return [i, a - r, i + r, a].map((e) => e.toFixed(3)).join(`,`);
}
var Ot = (e, t, n, r) =>
    Tt[e].template
      .replace(`{z}`, String(t))
      .replace(`{y}`, String(r))
      .replace(`{x}`, String(n))
      .replace(`{bbox}`, () => Dt(t, n, r)),
  kt = new Set([`nsw`]),
  At = new Map();
function jt(e, t, n, r) {
  if (!kt.has(e)) return Promise.resolve(null);
  let i = `${e}/${t}/${n},${r}`,
    a = At.get(i);
  if (!a) {
    let o = Math.min(t, 18),
      s = t - o;
    ((a = Promise.all([aerialTile(Ot(e, t, n, r)), aerialTile(Ot(`esri`, o, n >> s, r >> s))])
      .then(([e, t]) => {
        if (!e || !t) return null;
        let i = 256 >> s,
          a = new OffscreenCanvas(i, i).getContext(`2d`, {
            willReadFrequently: !0,
          });
        return (
          a.drawImage(
            t,
            (n - ((n >> s) << s)) * i,
            (r - ((r >> s) << s)) * i,
            i,
            i,
            0,
            0,
            i,
            i,
          ),
          st(Vt(e), a.getImageData(0, 0, i, i).data)
        );
      })
      .catch(() => null)),
      At.set(i, a));
  }
  return a;
}
function Mt(e, t = `auto`) {
  if (t !== `auto`) return t === `esri` ? [`esri`] : [t, `esri`];
  let [n, r] = e,
    i = [];
  return (
    r > -29.3 && r < -9 && n > 137.9 && n < 154 && i.push(`qld`),
    r < -28.1 && r > -37.6 && n > 140.9 && n < 154 && i.push(`nsw`),
    r < -13.5 && r > -35.4 && n > 112.8 && n < 129.1 && i.push(`wa`),
    [...i, `esri`]
  );
}
var Nt = 6,
  Pt = 0,
  Ft = [];
async function It(e) {
  (Pt >= Nt && (await new Promise((e) => Ft.push(e))), Pt++);
  try {
    return await e();
  } finally {
    (Pt--, Ft.shift()?.());
  }
}
var Lt = new Map(),
  Rt = 6,
  zt = (e) => {
    try {
      return new URL(e).host;
    } catch {
      return e;
    }
  };
async function Bt(e, t = 3) {
  let n = zt(e) + (e.match(/\/tile\/\d+\//i)?.[0] ?? "");
  return (Lt.get(n) ?? 0) >= Rt
    ? null
    : It(async () => {
        for (let r = 0; r < t; r++) {
          if ((Lt.get(n) ?? 0) >= Rt) return null;
          try {
            let t = await studio.request(e, {
              mode: `cors`,
              signal: AbortSignal.timeout(2e4),
            });
            if (t.status === 404) return (Lt.set(n, 0), null);
            if (!t.ok) throw Error(`HTTP ${t.status}`);
            let r = await createImageBitmap(await t.blob(), {
              colorSpaceConversion: `none`,
              premultiplyAlpha: `none`,
            });
            return (Lt.set(n, 0), r);
          } catch (i) {
            studio.check();
            if ((Lt.set(n, (Lt.get(n) ?? 0) + 1), r === t - 1))
              throw Error(`Could not load ${e}: ${i.message}`);
            await new Promise((e) => setTimeout(e, 500 * 2 ** r));
          }
        }
        return null;
      });
}
function Vt(e) {
  let t = new OffscreenCanvas(e.width, e.height).getContext(`2d`, {
    willReadFrequently: !0,
  });
  return (t.drawImage(e, 0, 0), t.getImageData(0, 0, e.width, e.height).data);
}
var Ht = {
    qld: {
      url: `https://spatial-img.information.qld.gov.au/arcgis/rest/services/Elevation/QldDem/ImageServer/exportImage`,
      credit: `Elevation: Queensland Digital Elevation Model (c) State of Queensland; (c) Commonwealth of Australia (Geoscience Australia)`,
      label: `Qld`,
      box: [137.9, -29.3, 153.7, -9],
    },
    nsw: {
      url: `https://maps.six.nsw.gov.au/arcgis/rest/services/public/NSW_5M_Elevation/ImageServer/exportImage`,
      credit: `Elevation: NSW 5 m elevation (c) Department of Customer Service NSW (Spatial Services)`,
      label: `NSW`,
      box: [140.9, -37.6, 153.7, -28.1],
    },
    vic: {
      url: `https://tiles-ap1.arcgis.com/P744lA0wf4LlBZ84/arcgis/rest/services/Vicmap_10m_DEM/ImageServer/tile`,
      credit: `Elevation: Vicmap Elevation 10 m DEM (c) State of Victoria (Department of Transport and Planning)`,
      label: `Vic`,
      box: [140.9, -39.3, 150.1, -33.9],
    },
  },
  Ut = null;
function Wt() {
  return (
    (Ut ??= Promise.all([
      Ct(() => import(`./vendor/LercDecode.es.js`), [], import.meta.url),
      Ct(
        () =>
          Promise.resolve({
            default: new URL("./vendor/lerc-wasm.wasm", import.meta.url).href,
          }),
        [],
        import.meta.url,
      ),
    ]).then(
      async ([e, t]) => (await e.load({ locateFile: () => t.default }), e),
    )),
    Ut
  );
}
async function Gt(e) {
  let t = await studio.request(e, { signal: AbortSignal.timeout(2e4) });
  if (t.status >= 500) throw Error(`HTTP ${t.status}`);
  if (!t.ok) return null;
  let n = (await Wt()).decode(await t.arrayBuffer()),
    r = n.pixels[0],
    i = n.mask,
    a = n.width;
  if (a < 257 || n.height < 257) return null;
  let o = new Float32Array(65536),
    s = (e, t) => (i && !i[e * a + t] ? NaN : r[e * a + t]);
  for (let e = 0; e < 256; e++)
    for (let t = 0; t < 256; t++)
      o[e * 256 + t] =
        (s(e, t) + s(e, t + 1) + s(e + 1, t) + s(e + 1, t + 1)) / 4;
  return o;
}
var Kt = Object.fromEntries(Object.entries(Ht).map(([e, t]) => [e, t.credit])),
  qt = Object.fromEntries(Object.entries(Ht).map(([e, t]) => [e, t.label])),
  Jt = 40075016.68557849,
  Yt = new Map(),
  Xt = 8;
Kt.usgs="USGS 3DEP Elevation Program"; qt.usgs="USGS 3DEP";
async function Zt(e, t, n) {
  let r = new Map(),
    i = [],
    a = async (t) => {
      if (!((Yt.get(e) ?? 0) >= 4))
        try {
          let n = await t();
          return (Yt.set(e, 0), n);
        } catch {
          Yt.set(e, (Yt.get(e) ?? 0) + 1);
          return;
        }
    };
  if (e === `vic`) {
    let e = Math.min(t, 15),
      o = t - e,
      s = new Map();
    for (let { x: t, y: c } of n)
      i.push(async () => {
        let n = t >> o,
          i = c >> o,
          l = `${n},${i}`;
        s.has(l) ||
          s.set(
            l,
            a(() => Gt(`${Ht.vic.url}/${e}/${i}/${n}`)),
          );
        let u = await s.get(l),
          d = u ? (o ? Qt(u, t - (n << o), c - (i << o), o) : u) : null;
        r.set(`${t},${c}`, d && d.some(en) ? d : null);
      });
  } else {
    let o = new Map();
    for (let e of n) {
      let t = `${Math.floor(e.x / Xt)},${Math.floor(e.y / Xt)}`;
      (o.has(t) || o.set(t, []), o.get(t).push(e));
    }
    for (let n of o.values())
      i.push(async () => {
        let i = n.map((e) => e.x),
          o = n.map((e) => e.y),
          s = Math.min(...i),
          c = Math.min(...o),
          l = Math.max(...i) - s + 1,
          u = Math.max(...o) - c + 1,
          d = await a(() => $t(e, t, s, c, l, u)),
          f = l * 256;
        for (let { x: e, y: t } of n) {
          if (!d) {
            r.set(`${e},${t}`, null);
            continue;
          }
          let n = new Float32Array(65536),
            i = (e - s) * 256,
            a = (t - c) * 256;
          for (let e = 0; e < 256; e++)
            n.set(d.subarray((a + e) * f + i, (a + e) * f + i + 256), e * 256);
          r.set(`${e},${t}`, n.some(en) ? n : null);
        }
      });
  }
  for (let e = 0; e < i.length; e += 4)
    await Promise.all(i.slice(e, e + 4).map((e) => e()));
  return r;
}
function Qt(e, t, n, r) {
  let i = new Float32Array(65536),
    a = 256 >> r,
    o = 1 << r;
  for (let r = 0; r < 256; r++) {
    let s = Math.max(0, Math.min(254.999, n * a + (r + 0.5) / o - 0.5)),
      c = Math.floor(s),
      l = s - c;
    for (let n = 0; n < 256; n++) {
      let s = Math.max(0, Math.min(254.999, t * a + (n + 0.5) / o - 0.5)),
        u = Math.floor(s),
        d = s - u,
        f = c * 256 + u,
        p = e[f] + (e[f + 1] - e[f]) * d,
        m = e[f + 256] + (e[f + 257] - e[f + 256]) * d;
      i[r * 256 + n] = p + (m - p) * l;
    }
  }
  return i;
}
async function $t(e, t, n, r, i, a) {
  let o = Jt / 2 ** t,
    s = n * o - Jt / 2,
    c = Jt / 2 - r * o,
    l = i * 256,
    u = a * 256,
    d = `${Ht[e].url}?bbox=${s},${c - a * o},${s + i * o},${c}&bboxSR=3857&imageSR=3857&size=${l},${u}&format=bip&pixelType=F32&interpolation=RSP_BilinearInterpolation&f=image`,
    f = await studio.request(d, { signal: AbortSignal.timeout(45e3) });
  if (f.status >= 500) throw Error(`HTTP ${f.status}`);
  if (!f.ok) return null;
  let p = await f.arrayBuffer();
  return p.byteLength < l * u * 4
    ? null
    : new Float32Array(p.slice(0, l * u * 4));
}
var en = (e) => Number.isFinite(e) && e > -100 && e < 9e3;
function tn(e, t) {
  let [n, r] = e.toLngLat([(t.minX + t.maxX) / 2, (t.minY + t.maxY) / 2]);
  return Object.keys(Ht).filter((e) => {
    let [t, i, a, o] = Ht[e].box;
    return n > t && n < a && r > i && r < o;
  });
}
async function nn(e, t, n, r, i) {
  let a = await rn(e, t, n, r),
    o = tn(e, t);
  if (!o.length) return a;
  let s = Math.min(15, n),
    c = n >= 14 ? 16 : 13;
  for (; c > s && at(e, t, c).length > 200;) c--;
  let l = at(e, t, c),
    u = new Map(
      l.map(({ x: e, y: t }) => [
        `${e},${t}`,
        new Float32Array(65536).fill(NaN),
      ]),
    ),
    d = new Set();
  for (let e of o) {
    let t = l.filter(({ x: e, y: t }) => !u.get(`${e},${t}`).every(en));
    if (!t.length) break;
    let n = await Zt(e, c, t);
    for (let [t, r] of n) {
      if (!r) continue;
      d.add(e);
      let n = u.get(t);
      for (let e = 0; e < n.length; e++) !en(n[e]) && en(r[e]) && (n[e] = r[e]);
    }
  }
  if (!d.size) return a;
  let f = l.map(({ x: t, y: n }) => {
    let r = u.get(`${t},${n}`);
    for (let i = 0; i < r.length; i++) {
      if (en(r[i])) continue;
      let o = e.pixelToLocal(
        [t * 256 + (i % 256) + 0.5, n * 256 + Math.floor(i / 256) + 0.5],
        c,
      );
      r[i] = a(o[0], o[1]);
    }
    return { x: t, y: n, heights: r };
  });
  for (let e of d) i?.add(e);
  return it.fromHeights(e, c, f).sample;
}
async function rn(e, t, n, r) {
  let i = Math.min(15, n);
  for (; i > 10 && at(e, t, i).length > 300;) i--;
  let a = at(e, t, i),
    o = 0,
    s = await Promise.all(
      a.map(async ({ x: e, y: t }) => {
        let n = await Bt(wt(i, e, t));
        return (
          r?.(++o, a.length),
          {
            x: e,
            y: t,
            rgba: n ? Vt(n) : null,
          }
        );
      }),
    );
  if(s.some(tile=>!tile.rgba)){
    if(i>10)return rn(e,t,i-1,r);
    throw Error("Missing base elevation tiles. Check the connection and retry.");
  }
  return it.fromTiles(e, i, s).sample;
}
async function aerialTile(url,report){
  const image=await Bt(url).catch(()=>null);
  studio.check();
  if(!image)return null;
  if(geo.placeholder(image)){
    image.close();if(report)report.rejected++;return null;
  }
  return image;
}
async function an(e, t, n, r, i, a = [`esri`], o, report) {
  let s = new OffscreenCanvas(r, r),
    c = s.getContext(`2d`, { willReadFrequently: !0 });
  c.imageSmoothingQuality = `high`;
  let l = !1,
    u = new Set();
  let complete=false;
  for(let depth=0;depth<=7&&!complete;depth++)
  for (let [i, s] of a.entries()) {
    let a = Math.min(Tt[s].maxZoom, n)-depth;
    if(a<Math.min(11,n))continue;
    let
      d = e.localToPixel([t.minX, t.maxY], a),
      f = r / (e.localToPixel([t.maxX, t.minY], a)[0] - d[0]),
      p = y(e, { minX: t.minX, minY: t.minY, maxX: t.maxX, maxY: t.maxY }, a);
    c.globalCompositeOperation = depth===0 && i === 0 ? `source-over` : `destination-over`;
    let m = !1,
      h = [];
    for (let e = p.y0; e <= p.y1; e++)
      for (let t = p.x0; t <= p.x1; t++)
        h.push(
          aerialTile(Ot(s, a, t, e),report)
            .then((n) => {
              n
                ? ((l = !0),
                  o?.add(s),
                  u.add(s),
                  c.drawImage(
                    n,
                    (t * 256 - d[0]) * f,
                    (e * 256 - d[1]) * f,
                    256 * f + 0.5,
                    256 * f + 0.5,
                  ))
                : (m = !0);
            }),
        );
    await Promise.all(h);
    if(l){
      const pixels=c.getImageData(0,0,r,r).data;
      complete=true;
      for(let k=3;k<pixels.length;k+=4)if(pixels[k]<245){complete=false;break}
      if(complete){
        if(report&&depth){report.lowerZoomChunks++;report.deepestFallback=Math.max(depth,report.deepestFallback)}
        break;
      }
    }
  }
  if(!complete)throw Error("No usable aerial coverage for "+t.key+" after lower zoom retries. Export stopped. Retry or choose imagery off.");
  ((c.globalCompositeOperation = `destination-over`),
    (c.fillStyle = `#56603f`),
    c.fillRect(0, 0, r, r));
  let d = c.getImageData(0, 0, r, r).data;
  for (let i of u) {
    let a = Math.min(Tt[i].maxZoom, n),
      [o, s] = e.localToPixel(
        [(t.minX + t.maxX) / 2, (t.minY + t.maxY) / 2],
        a,
      ),
      l = await jt(i, a, Math.floor(o / 256), Math.floor(s / 256));
    if (l) {
      (ct(d, l), c.putImageData(new ImageData(d, r, r), 0, 0));
      break;
    }
  }
  return (i.set(t.key, s), { data: ht(d, r, r), ext: `dds`, canvas:s, rgba: d });
}
var vf = `sc6969`,
  yf = 65535,
  bf = {
    txDiffuse: 0,
    txNormal: 1,
    txMask: 1,
    txVariation: 1,
    txMaps: 2,
    txDetailR: 2,
    txDetail: 3,
    txDetailG: 3,
    txNormalDetail: 4,
    txDetailB: 4,
    txDetailA: 5,
    txDetailNM: 6,
  },
  xf = { Opaque: 0, AlphaBlend: 1, AlphaToCoverage: 2 },
  Sf = { Normal: 0, NoWrite: 1, Off: 2 },
  Cf = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
function wf(e, t, n = [0, 1, 0]) {
  let r = Ef(t),
    i = Ef(Tf(n, r)),
    a = Tf(r, i);
  return (
    Number.isFinite(i[0]) || (i = [1, 0, 0]),
    [
      i[0],
      i[1],
      i[2],
      0,
      a[0],
      a[1],
      a[2],
      0,
      r[0],
      r[1],
      r[2],
      0,
      e[0],
      e[1],
      e[2],
      1,
    ]
  );
}
function Tf(e, t) {
  return [
    e[1] * t[2] - e[2] * t[1],
    e[2] * t[0] - e[0] * t[2],
    e[0] * t[1] - e[1] * t[0],
  ];
}
function Ef(e) {
  let t = Math.hypot(e[0], e[1], e[2]);
  return [e[0] / t, e[1] / t, e[2] / t];
}
function Df(e, t, n, r) {
  let i = e.length / 3,
    a = new Float32Array(i * 3);
  for (let t = 0; t < r.length; t += 3) {
    let i = r[t],
      o = r[t + 1],
      s = r[t + 2],
      c = [0, 1, 2].map((t) => e[o * 3 + t] - e[i * 3 + t]),
      l = [0, 1, 2].map((t) => e[s * 3 + t] - e[i * 3 + t]),
      u = n[o * 2] - n[i * 2],
      d = n[o * 2 + 1] - n[i * 2 + 1],
      f = n[s * 2] - n[i * 2],
      p = n[s * 2 + 1] - n[i * 2 + 1],
      m = u * p - f * d;
    if (Math.abs(m) < 1e-12) continue;
    let h = 1 / m;
    for (let e = 0; e < 3; e++) {
      let t = (c[e] * p - l[e] * d) * h;
      ((a[i * 3 + e] += t), (a[o * 3 + e] += t), (a[s * 3 + e] += t));
    }
  }
  for (let e = 0; e < i; e++) {
    let n = t[e * 3],
      r = t[e * 3 + 1],
      i = t[e * 3 + 2],
      o = a[e * 3],
      s = a[e * 3 + 1],
      c = a[e * 3 + 2],
      l = o * n + s * r + c * i;
    ((o -= n * l), (s -= r * l), (c -= i * l));
    let u = Math.hypot(o, s, c);
    (u < 1e-9 &&
      (([o, s, c] = Math.abs(n) < 0.9 ? [0, -i, r] : [i, 0, -n]),
      (u = Math.hypot(o, s, c))),
      (a[e * 3] = o / u),
      (a[e * 3 + 1] = s / u),
      (a[e * 3 + 2] = c / u));
  }
  return a;
}
function Of(e) {
  let t = [1 / 0, 1 / 0, 1 / 0],
    n = [-1 / 0, -1 / 0, -1 / 0];
  for (let r = 0; r < e.length; r += 3)
    for (let i = 0; i < 3; i++) {
      let a = e[r + i];
      (a < t[i] && (t[i] = a), a > n[i] && (n[i] = a));
    }
  let r = [0, 1, 2].map((e) => (t[e] + n[e]) / 2),
    i = 0;
  for (let t = 0; t < e.length; t += 3) {
    let n = e[t] - r[0],
      a = e[t + 1] - r[1],
      o = e[t + 2] - r[2];
    i = Math.max(i, n * n + a * a + o * o);
  }
  return { center: r, radius: Math.sqrt(i) };
}
function kf(e) {
  let t = e.positions.length / 3;
  if (t > 65535) throw Error(`Mesh ${e.name} has ${t} vertices (max ${yf})`);
  if (e.normals.length !== t * 3 || e.uvs.length !== t * 2)
    throw Error(`Mesh ${e.name}: attribute lengths do not match vertex count`);
  if (e.indices.length % 3 != 0)
    throw Error(`Mesh ${e.name}: index count not a multiple of 3`);
  for (let n = 0; n < e.indices.length; n++)
    if (e.indices[n] >= t)
      throw Error(`Mesh ${e.name}: index ${e.indices[n]} out of range`);
}
function Af(e) {
  let t = new ut(1 << 20);
  t.magic(vf).u32(5);
  let n = new Set();
  t.u32(e.textures.length);
  for (let r of e.textures) {
    if (n.has(r.name)) throw Error(`Duplicate texture ${r.name}`);
    (n.add(r.name), t.i32(1).string(r.name).blob(r.data));
  }
  let r = new Map();
  (t.u32(e.materials.length),
    e.materials.forEach((e, i) => {
      if (r.has(e.name)) throw Error(`Duplicate material ${e.name}`);
      (r.set(e.name, i),
        t.string(e.name).string(e.shader),
        t
          .u8(e.blendMode ?? xf.Opaque)
          .bool(e.alphaTested ?? !1)
          .i32(e.depthMode ?? Sf.Normal),
        t.u32(e.properties.length));
      for (let n of e.properties)
        t.string(n.name)
          .f32(n.a ?? 0)
          .f32s(n.b ?? [0, 0])
          .f32s(n.c ?? [0, 0, 0])
          .f32s(n.d ?? [0, 0, 0, 0]);
      let a = Object.entries(e.textures);
      (t.u32(a.length),
        a.forEach(([r, i], a) => {
          if (!n.has(i))
            throw Error(`Material ${e.name} uses missing texture ${i}`);
          t.string(r)
            .u32(bf[r] ?? a)
            .string(i);
        }));
    }));
  let i = (e) => {
    if (e.kind === `node`) {
      if (e.transform.length !== 16)
        throw Error(`Node ${e.name}: transform needs 16 floats`);
      (t
        .u32(1)
        .string(e.name)
        .u32(e.children.length)
        .bool(!0)
        .f32s(e.transform),
        e.children.forEach(i));
      return;
    }
    kf(e);
    let n = r.get(e.material);
    if (n === void 0)
      throw Error(`Mesh ${e.name} uses missing material ${e.material}`);
    let a = e.tangents ?? Df(e.positions, e.normals, e.uvs, e.indices);
    (t.u32(2).string(e.name).u32(0).bool(!0),
      t
        .bool(e.castShadows ?? !0)
        .bool(e.visible ?? !0)
        .bool(e.transparent ?? !1));
    let o = e.positions.length / 3;
    t.u32(o);
    for (let n = 0; n < o; n++)
      (t
        .f32(e.positions[n * 3])
        .f32(e.positions[n * 3 + 1])
        .f32(e.positions[n * 3 + 2]),
        t
          .f32(e.normals[n * 3])
          .f32(e.normals[n * 3 + 1])
          .f32(e.normals[n * 3 + 2]),
        t.f32(e.uvs[n * 2]).f32(e.uvs[n * 2 + 1]),
        t
          .f32(a[n * 3])
          .f32(a[n * 3 + 1])
          .f32(a[n * 3 + 2]));
    t.u32(e.indices.length);
    for (let n = 0; n < e.indices.length; n++) t.u16(e.indices[n]);
    let s = Of(e.positions);
    (t
      .u32(n)
      .u32(e.layer ?? 0)
      .f32(e.lodIn ?? 0)
      .f32(e.lodOut ?? 0),
      t
        .f32s(s.center)
        .f32(s.radius)
        .bool(e.renderable ?? !0));
  };
  return (i(e.root), t.finish());
}
var jf = (e, t, n) => [e, n, -t],
  Mf = class {
    positions = [];
    uvs = [];
    indices = [];
    normals = null;
    get vertexCount() {
      return this.positions.length / 3;
    }
    vertex(e, t, n) {
      return (
        this.positions.push(e[0], e[1], e[2]),
        this.uvs.push(t, n),
        this.vertexCount - 1
      );
    }
    tri(e, t, n) {
      this.indices.push(e, t, n);
    }
    quad(e, t, n, r) {
      this.indices.push(e, t, n, e, n, r);
    }
    faceNormals() {
      let e = new Float32Array(this.positions.length),
        t = this.positions;
      for (let n = 0; n < this.indices.length; n += 3) {
        let r = this.indices[n] * 3,
          i = this.indices[n + 1] * 3,
          a = this.indices[n + 2] * 3,
          o = t[i] - t[r],
          s = t[i + 1] - t[r + 1],
          c = t[i + 2] - t[r + 2],
          l = t[a] - t[r],
          u = t[a + 1] - t[r + 1],
          d = t[a + 2] - t[r + 2],
          f = s * d - c * u,
          p = c * l - o * d,
          m = o * u - s * l;
        for (let t of [r, i, a])
          ((e[t] += f), (e[t + 1] += p), (e[t + 2] += m));
      }
      for (let t = 0; t < e.length; t += 3) {
        let n = Math.hypot(e[t], e[t + 1], e[t + 2]) || 1;
        ((e[t] /= n), (e[t + 1] /= n), (e[t + 2] /= n));
      }
      return e;
    }
    toKn5(e, t, n = {}) {
      if (this.vertexCount > 65535)
        throw Error(`${e}: ${this.vertexCount} vertices exceeds kn5 limit`);
      let r = this.normals
          ? Float32Array.from(this.normals)
          : this.faceNormals(),
        i = this.vertexCount,
        a = new Float32Array(i * 3),
        o = new Float32Array(i * 3);
      for (let e = 0; e < i; e++) {
        let t = jf(
            this.positions[e * 3],
            this.positions[e * 3 + 1],
            this.positions[e * 3 + 2],
          ),
          n = jf(r[e * 3], r[e * 3 + 1], r[e * 3 + 2]);
        (a.set(t, e * 3), o.set(n, e * 3));
      }
      return {
        kind: `mesh`,
        name: e,
        positions: a,
        normals: o,
        uvs: Float32Array.from(this.uvs),
        indices: Uint16Array.from(this.indices),
        material: t,
        ...n,
      };
    }
  };
async function Nf(e, t, n) {
  let r = null;
  return (
    t
      ? (r = new is(t))
      : n
        ? ((r = new Qo(n.rgba, n.width, n.height, Mn)),
          (r.generateMipmaps = !0),
          (r.minFilter = gn),
          (r.magFilter = mn))
        : e &&
          /\.png$/i.test(e.name) &&
          (r = new Bi(
            await createImageBitmap(new Blob([e.data], { type: `image/png` })),
          )),
    r
      ? ((r.flipY = !1),
        (r.wrapS = r.wrapT = cn),
        (r.colorSpace = Ar),
        (r.anisotropy = 8),
        (r.needsUpdate = !0),
        r)
      : null
  );
}
async function Pf(e, t, n, r, i = {}) {
  let a = new qd({ canvas: e, antialias: !0, preserveDrawingBuffer: !0 });
  a.setPixelRatio(Math.min(2, window.devicePixelRatio));
  let o = new Aa();
  ((o.background = new Da(12768227)),
    (o.fog = new ka(12768227, 700, 4500)),
    o.add(new Ws(14674431, 4867634, 1.6)));
  let s = new ac(16774368, 1.8);
  (s.position.set(300, 600, 200), o.add(s));
  let c = Ff(s.position.clone().normalize());
  o.add(c);
  let l = () => {
      (c.position.copy(g.position), a.render(o, g));
    },
    u = new Map(t.textures.map((e) => [e.name, e])),
    d = new Map();
  for (let e of t.materials) {
    let t = e.textures.txDiffuse,
      n = /^(terrain|backdrop)_/.test(e.name)
        ? e.name.slice(e.name.indexOf(`_`) + 1)
        : void 0,
      a = await Nf(u.get(t), n ? r.get(n) : void 0, i[t]);
    const groundKind95=e.name.startsWith("ground95_")?e.name.slice(9):null;
    const normal95=groundKind95?await Nf(u.get(e.textures.txNormal)):null;
    const wg95=e.name.startsWith("worldgen95_")?worldgen95.pbr[e.name.slice(11)]:null;
    if(normal95){normal95.colorSpace="";normal95.needsUpdate=true;}
    d.set(
      e.name,
      new xs({
        ...(groundKind95?{normalMap:normal95,roughness:groundSurface95.roughness[groundKind95]??.95,metalness:0}:{}),
        ...(wg95?{roughness:wg95[0],metalness:wg95[1]}:{}),
        map: a,
        color: a ? 16777215 : 7043658,
        ...(e.alphaTested ? { alphaTest: 0.5 } : {}),
      }),
    );
  }
  let f = [],
    visual = new Aa(),
    hidden = [],
    records = [],
    p = (e, group = "") => {
      if (e.kind === `node`) {
        e.children.forEach((child) => p(child, e.name));
        return;
      }
      if (e.renderable === !1) {
        hidden.push(e);
        return;
      }
      let t = new To();
      (t.setAttribute(`position`, new lo(e.positions, 3)),
        t.setAttribute(`normal`, new lo(e.normals, 3)),
        t.setAttribute(`uv`, new lo(e.uvs, 2)),
        t.setIndex(new lo(e.indices, 1)));
      let n = new Yo(t, d.get(e.material));
      n.name = e.name;
      n.userData = studio.tags(e, group);
      n.material.name = e.material;
      records.push(n);
      f.push(n);
      visual.add(n);
    };
  p(t.root);
  o.add(visual);
  let m = [],
    h = (e, t) => {
      let r = n.samples[e],
        i = jf(r.pos[0], r.pos[1], r.h + 2),
        a = new Yo(new us(1.2, 16, 12), new Lo({ color: t }));
      (a.position.set(...i), m.push(a), o.add(a));
    };
  (h(0, 5231750), n.closed || h(n.samples.length - 1, 15686491));
  let g = new nc(55, 1, 0.5, 8e3),
    _ = new af(g, e);
  ((_.enableDamping = !0), (_.maxPolarAngle = Math.PI * 0.495));
  let v = new Cc(),
    y = (e, t, n) => {
      v.set(new X(e, n + 500, t), new X(0, -1, 0));
      let r = v.intersectObjects(f, !1)[0];
      return r ? r.point.y : -1 / 0;
    },
    b = () => {
      let e = n.samples[0],
        t = n.samples[Math.min(n.samples.length - 1, 100)],
        r = jf(e.pos[0] - e.tan[0] * 40, e.pos[1] - e.tan[1] * 40, e.h + 35);
      ((r[1] = Math.max(r[1], y(r[0], r[2], r[1]) + 10)),
        g.position.set(...r),
        _.target.set(...jf(t.pos[0], t.pos[1], t.h)),
        _.update());
    };
  b();
  let x = () => {
      let t = e.clientWidth || 1024,
        n = e.clientHeight || 576;
      (a.setSize(t, n, !1), (g.aspect = t / n), g.updateProjectionMatrix());
    },
    S = !1,
    C = !1,
    w = 0,
    T = performance.now(),
    E = (e) => {
      if (!S) return;
      let t = Math.min(0.1, (e - T) / 1e3);
      if (((T = e), C)) {
        w += t * 25;
        let e = n.samples.length,
          r = Math.floor(w / 2) % e,
          i = n.samples[r],
          a = n.samples[Math.min(e - 1, r + 12)];
        (g.position.set(...jf(i.pos[0], i.pos[1], i.h + 1.3)),
          _.target.set(...jf(a.pos[0], a.pos[1], a.h + 1)),
          !n.closed && r >= e - 13 && (w = 0));
      }
      (_.update(), l(), requestAnimationFrame(E));
    };
  return (
    window.addEventListener(`resize`, x),
    {
      visual,
      hidden,
      records,
      materials: d,
      renderer: a,
      async snapshot(t, n) {
        (a.setSize(t, n, !1),
          (g.aspect = t / n),
          g.updateProjectionMatrix(),
          b(),
          m.forEach((e) => (e.visible = !1)),
          l(),
          m.forEach((e) => (e.visible = !0)));
        let r = await new Promise((t) => e.toBlob((e) => t(e), `image/png`));
        return new Uint8Array(await r.arrayBuffer());
      },
      open() {
        ((S = !0), x(), b(), (T = performance.now()), requestAnimationFrame(E));
      },
      close() {
        ((S = !1), (C = !1));
      },
      view(e, t) {
        ((C = !1), g.position.set(...e), _.target.set(...t), _.update(), l());
      },
      toggleDrive() {
        ((C = !C), (w = 0), C || b());
      },
      dispose() {
        ((S = !1), window.removeEventListener(`resize`, x), _.dispose());
        o.environment?.dispose();studio.release(visual);
        for (let e of f) e.geometry.dispose();
        for (let e of d.values()) (e.map?.dispose(), e.dispose());
        a.dispose();
      },
    }
  );
}
function Ff(e) {
  let t = new ys({
      uniforms: { sunDir: { value: e } },
      vertexShader: `
      varying vec3 vDir;
      void main() {
        vDir = position;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
      fragmentShader: `
      uniform vec3 sunDir;
      varying vec3 vDir;
      float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float noise(vec2 p) {
        vec2 i = floor(p), f = fract(p), u = f * f * (3.0 - 2.0 * f);
        return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);
      }
      float fbm(vec2 p) {
        float v = 0.0, a = 0.5;
        for (int i = 0; i < 6; i++) { v += a * noise(p); p = p * 2.03 + vec2(1.7, 9.2); a *= 0.5; }
        return v;
      }
      void main() {
        vec3 d = normalize(vDir);
        float h = max(d.y, 0.0);
        vec3 zenith = vec3(0.23, 0.45, 0.78), horizon = vec3(0.76, 0.83, 0.89);
        vec3 col = mix(horizon, zenith, pow(h, 0.5));
        if (d.y < 0.0) col = mix(horizon, vec3(0.6, 0.64, 0.64), min(1.0, -d.y * 4.0));
        float sd = max(dot(d, sunDir), 0.0);
        col += vec3(1.0, 0.92, 0.75) * (pow(sd, 800.0) * 3.0 + pow(sd, 10.0) * 0.16);
        if (d.y > 0.0) {
          vec2 uv = d.xz / (d.y + 0.06) * 0.9;
          float fade = smoothstep(0.0, 0.18, d.y);
          // Cirrus: streaks high up.
          float ci = fbm(vec2(uv.x * 0.35 + 20.0, uv.y * 2.5));
          col = mix(col, vec3(0.97, 0.98, 1.0), smoothstep(0.58, 0.85, ci) * 0.3 * fade);
          // Cumulus: puffs, brighter on the side toward the sun, grey underneath.
          float n = fbm(uv + vec2(3.1, 7.4));
          float cover = smoothstep(0.47, 0.66, n);
          float toward = fbm(uv + vec2(3.1, 7.4) + sunDir.xz * 0.12);
          float lit = clamp(0.82 + (n - toward) * 3.5, 0.55, 1.08);
          vec3 cloud = vec3(1.0, 0.99, 0.97) * lit;
          cloud = mix(cloud, vec3(0.6, 0.64, 0.7), smoothstep(0.7, 0.9, n) * 0.45);
          cloud = mix(cloud, horizon, 1.0 - fade);
          col = mix(col, cloud, cover * smoothstep(0.0, 0.06, d.y));
        }
        gl_FragColor = vec4(col, 1.0);
      }`,
      side: 1,
      depthWrite: !1,
      depthTest: !1,
      fog: !1,
    }),
    n = new Yo(new us(7e3, 48, 24), t);
  return ((n.renderOrder = -1), (n.frustumCulled = !1), n);
}
function If(e, t) {
  ((this.x = e), (this.y = t));
}
((If.prototype = {
  clone() {
    return new If(this.x, this.y);
  },
  add(e) {
    return this.clone()._add(e);
  },
  sub(e) {
    return this.clone()._sub(e);
  },
  multByPoint(e) {
    return this.clone()._multByPoint(e);
  },
  divByPoint(e) {
    return this.clone()._divByPoint(e);
  },
  mult(e) {
    return this.clone()._mult(e);
  },
  div(e) {
    return this.clone()._div(e);
  },
  rotate(e) {
    return this.clone()._rotate(e);
  },
  rotateAround(e, t) {
    return this.clone()._rotateAround(e, t);
  },
  matMult(e) {
    return this.clone()._matMult(e);
  },
  unit() {
    return this.clone()._unit();
  },
  perp() {
    return this.clone()._perp();
  },
  round() {
    return this.clone()._round();
  },
  mag() {
    return Math.sqrt(this.x * this.x + this.y * this.y);
  },
  equals(e) {
    return this.x === e.x && this.y === e.y;
  },
  dist(e) {
    return Math.sqrt(this.distSqr(e));
  },
  distSqr(e) {
    let t = e.x - this.x,
      n = e.y - this.y;
    return t * t + n * n;
  },
  angle() {
    return Math.atan2(this.y, this.x);
  },
  angleTo(e) {
    return Math.atan2(this.y - e.y, this.x - e.x);
  },
  angleWith(e) {
    return this.angleWithSep(e.x, e.y);
  },
  angleWithSep(e, t) {
    return Math.atan2(this.x * t - this.y * e, this.x * e + this.y * t);
  },
  _matMult(e) {
    let t = e[0] * this.x + e[1] * this.y,
      n = e[2] * this.x + e[3] * this.y;
    return ((this.x = t), (this.y = n), this);
  },
  _add(e) {
    return ((this.x += e.x), (this.y += e.y), this);
  },
  _sub(e) {
    return ((this.x -= e.x), (this.y -= e.y), this);
  },
  _mult(e) {
    return ((this.x *= e), (this.y *= e), this);
  },
  _div(e) {
    return ((this.x /= e), (this.y /= e), this);
  },
  _multByPoint(e) {
    return ((this.x *= e.x), (this.y *= e.y), this);
  },
  _divByPoint(e) {
    return ((this.x /= e.x), (this.y /= e.y), this);
  },
  _unit() {
    return (this._div(this.mag()), this);
  },
  _perp() {
    let e = this.y;
    return ((this.y = this.x), (this.x = -e), this);
  },
  _rotate(e) {
    let t = Math.cos(e),
      n = Math.sin(e),
      r = t * this.x - n * this.y,
      i = n * this.x + t * this.y;
    return ((this.x = r), (this.y = i), this);
  },
  _rotateAround(e, t) {
    let n = Math.cos(e),
      r = Math.sin(e),
      i = t.x + n * (this.x - t.x) - r * (this.y - t.y),
      a = t.y + r * (this.x - t.x) + n * (this.y - t.y);
    return ((this.x = i), (this.y = a), this);
  },
  _round() {
    return ((this.x = Math.round(this.x)), (this.y = Math.round(this.y)), this);
  },
  constructor: If,
}),
  (If.convert = function (e) {
    if (e instanceof If) return e;
    if (Array.isArray(e)) return new If(+e[0], +e[1]);
    if (e.x !== void 0 && e.y !== void 0) return new If(+e.x, +e.y);
    throw Error(`Expected [x, y] or {x, y} point format`);
  }));
var Lf = class {
  constructor(e, t, n, r, i) {
    for (
      this.properties = Object.create(null),
        this.extent = n,
        this.type = 0,
        this.id = void 0,
        this._pbf = e,
        this._geometry = -1,
        this._keys = r,
        this._values = i;
      e.pos < t;
    ) {
      let t = e.readVarint();
      if (t === 8) this.id = e.readVarint();
      else if (t === 18) {
        let t = e.readVarint() + e.pos;
        for (; e.pos < t;) {
          let t = r[e.readVarint()],
            n = i[e.readVarint()];
          this.properties[t] = n;
        }
      } else
        t === 24
          ? (this.type = e.readVarint())
          : (t === 34 && (this._geometry = e.pos), e.skip(t));
    }
  }
  loadGeometry() {
    if (this._geometry < 0) throw Error(`feature has no geometry`);
    let e = this._pbf;
    e.pos = this._geometry;
    let t = e.readVarint() + e.pos,
      n = [],
      r,
      i = 1,
      a = 0,
      o = 0,
      s = 0;
    for (; e.pos < t;) {
      if (a <= 0) {
        let t = e.readVarint();
        if (((i = t & 7), (a = t >> 3), a === 0)) continue;
      }
      if ((a--, i === 1))
        ((o += e.readSVarint()),
          (s += e.readSVarint()),
          r && n.push(r),
          (r = [new If(o, s)]));
      else if (i === 2)
        ((o += e.readSVarint()),
          (s += e.readSVarint()),
          r && r.push(new If(o, s)));
      else if (i === 7) r && r.push(r[0].clone());
      else throw Error(`unknown command ${i}`);
    }
    return (r && n.push(r), n);
  }
  bbox() {
    if (this._geometry < 0) throw Error(`feature has no geometry`);
    let e = this._pbf;
    e.pos = this._geometry;
    let t = e.readVarint() + e.pos,
      n = 1,
      r = 0,
      i = 0,
      a = 0,
      o = 1 / 0,
      s = -1 / 0,
      c = 1 / 0,
      l = -1 / 0;
    for (; e.pos < t;) {
      if (r <= 0) {
        let t = e.readVarint();
        if (((n = t & 7), (r = t >> 3), r === 0)) continue;
      }
      if ((r--, n === 1 || n === 2))
        ((i += e.readSVarint()),
          (a += e.readSVarint()),
          i < o && (o = i),
          i > s && (s = i),
          a < c && (c = a),
          a > l && (l = a));
      else if (n !== 7) throw Error(`unknown command ${n}`);
    }
    return [o, c, s, l];
  }
  toGeoJSON(e, t, n) {
    let r = this.extent * 2 ** n,
      i = this.extent * e,
      a = this.extent * t,
      o = this.loadGeometry();
    function s(e) {
      return [
        ((e.x + i) * 360) / r - 180,
        (360 / Math.PI) *
          Math.atan(Math.exp((1 - ((e.y + a) * 2) / r) * Math.PI)) -
          90,
      ];
    }
    function c(e) {
      return e.map(s);
    }
    let l;
    if (this.type === 1) {
      let e = [];
      for (let t of o) e.push(t[0]);
      let t = c(e);
      l =
        e.length === 1
          ? { type: `Point`, coordinates: t[0] }
          : { type: `MultiPoint`, coordinates: t };
    } else if (this.type === 2) {
      let e = o.map(c);
      l =
        e.length === 1
          ? { type: `LineString`, coordinates: e[0] }
          : { type: `MultiLineString`, coordinates: e };
    } else if (this.type === 3) {
      let e = Rf(o),
        t = [];
      for (let n of e) t.push(n.map(c));
      l =
        t.length === 1
          ? { type: `Polygon`, coordinates: t[0] }
          : { type: `MultiPolygon`, coordinates: t };
    } else throw Error(`unknown feature type`);
    let u = { type: `Feature`, geometry: l, properties: this.properties };
    return (this.id != null && (u.id = this.id), u);
  }
};
Lf.types = [`Unknown`, `Point`, `LineString`, `Polygon`];
function Rf(e) {
  let t = e.length;
  if (t <= 1) return [e];
  let n = [],
    r,
    i;
  for (let a = 0; a < t; a++) {
    let t = zf(e[a]);
    t !== 0 &&
      (i === void 0 && (i = t < 0),
      i === t < 0 ? (r && n.push(r), (r = [e[a]])) : r && r.push(e[a]));
  }
  return (r && n.push(r), n);
}
function zf(e) {
  let t = 0;
  for (let n = 0, r = e.length, i = r - 1, a, o; n < r; i = n++)
    ((a = e[n]), (o = e[i]), (t += (o.x - a.x) * (a.y + o.y)));
  return t;
}
var Bf = class {
  constructor(e, t) {
    for (
      this.version = 1,
        this.name = ``,
        this.extent = 4096,
        this.length = 0,
        this._pbf = e,
        this._keys = [],
        this._values = [],
        this._features = [],
        t === void 0 && (t = e.length);
      e.pos < t;
    ) {
      let t = e.readVarint();
      t === 10
        ? (this.name = e.readString())
        : t === 18
          ? (this._features.push(e.pos), e.skip(t))
          : t === 26
            ? this._keys.push(e.readString())
            : t === 34
              ? this._values.push(Vf(e))
              : t === 40
                ? (this.extent = e.readVarint())
                : t === 120
                  ? (this.version = e.readVarint())
                  : e.skip(t);
    }
    this.length = this._features.length;
  }
  feature(e) {
    if (e < 0 || e >= this._features.length)
      throw Error(`feature index out of bounds`);
    this._pbf.pos = this._features[e];
    let t = this._pbf.readVarint() + this._pbf.pos;
    return new Lf(this._pbf, t, this.extent, this._keys, this._values);
  }
};
function Vf(e) {
  let t = null,
    n = e.readVarint() + e.pos;
  for (; e.pos < n;) {
    let n = e.readVarint();
    t =
      n === 10
        ? e.readString()
        : n === 21
          ? e.readFloat()
          : n === 25
            ? e.readDouble()
            : n === 32
              ? e.readVarint(!0)
              : n === 40
                ? e.readVarint()
                : n === 48
                  ? e.readSVarint()
                  : n === 56
                    ? e.readBoolean()
                    : (e.skip(n), null);
  }
  if (t == null) throw Error(`unknown feature value`);
  return t;
}
var Hf = class {
    constructor(e, t = e.length) {
      let n = Object.create(null);
      for (; e.pos < t;) {
        let t = e.readVarint();
        if (t === 26) {
          let t = new Bf(e, e.readVarint() + e.pos);
          t.length && (n[t.name] = t);
        } else e.skip(t);
      }
      this.layers = n;
    }
  },
  Uf = 4294967296,
  Wf = 12,
  Gf = typeof TextDecoder > `u` ? null : new TextDecoder(`utf-8`),
  Kf = 0,
  qf = 1,
  Jf = 2,
  Yf = 5,
  Xf = class {
    constructor(e) {
      ((this.buf = ArrayBuffer.isView(e) ? e : new Uint8Array(e)),
        (this.dataView = new DataView(
          this.buf.buffer,
          this.buf.byteOffset,
          this.buf.byteLength,
        )),
        (this.pos = 0),
        (this.type = 0),
        (this._valueStart = -1),
        (this.length = this.buf.length));
    }
    readFields(e, t, n = this.length) {
      let r;
      for (; (r = this.nextField(n));) e(r, t, this);
      return t;
    }
    readMessage(e, t) {
      return this.readFields(e, t, this.readVarint() + this.pos);
    }
    readFixed32() {
      let e = this.dataView.getUint32(this.pos, !0);
      return ((this.pos += 4), e);
    }
    readSFixed32() {
      let e = this.dataView.getInt32(this.pos, !0);
      return ((this.pos += 4), e);
    }
    readFixed64() {
      let e =
        this.dataView.getUint32(this.pos, !0) +
        this.dataView.getUint32(this.pos + 4, !0) * Uf;
      return ((this.pos += 8), e);
    }
    readSFixed64() {
      let e =
        this.dataView.getUint32(this.pos, !0) +
        this.dataView.getInt32(this.pos + 4, !0) * Uf;
      return ((this.pos += 8), e);
    }
    readFloat() {
      let e = this.dataView.getFloat32(this.pos, !0);
      return ((this.pos += 4), e);
    }
    readDouble() {
      let e = this.dataView.getFloat64(this.pos, !0);
      return ((this.pos += 8), e);
    }
    readVarint(e) {
      let t = this.buf,
        n = t[this.pos++];
      if (n < 128) return n;
      let r = n & 127,
        i;
      return (
        (i = t[this.pos++]),
        (r |= (i & 127) << 7),
        i < 128 ||
        ((i = t[this.pos++]), (r |= (i & 127) << 14), i < 128) ||
        ((i = t[this.pos++]), (r |= (i & 127) << 21), i < 128)
          ? r
          : ((i = t[this.pos]), (r |= (i & 15) << 28), Zf(r, e, this))
      );
    }
    readSVarint() {
      let e = this.readVarint();
      return e % 2 == 1 ? (e + 1) / -2 : e / 2;
    }
    readBoolean() {
      return !!this.readVarint();
    }
    readString() {
      let e = this.readVarint() + this.pos,
        t = this.pos;
      return (
        (this.pos = e),
        e - t >= Wf && Gf
          ? Gf.decode(this.buf.subarray(t, e))
          : $f(this.buf, t, e)
      );
    }
    readBytes() {
      let e = this.readVarint() + this.pos,
        t = this.buf.subarray(this.pos, e);
      return ((this.pos = e), t);
    }
    readPackedVarint(e = [], t) {
      let n = this.readPackedEnd();
      for (; this.pos < n;) e.push(this.readVarint(t));
      return e;
    }
    readPackedSVarint(e = []) {
      let t = this.readPackedEnd();
      for (; this.pos < t;) e.push(this.readSVarint());
      return e;
    }
    readPackedBoolean(e = []) {
      let t = this.readPackedEnd();
      for (; this.pos < t;) e.push(this.readBoolean());
      return e;
    }
    readPackedFloat(e = []) {
      let t = this.readPackedEnd();
      for (; this.pos < t;) e.push(this.readFloat());
      return e;
    }
    readPackedDouble(e = []) {
      let t = this.readPackedEnd();
      for (; this.pos < t;) e.push(this.readDouble());
      return e;
    }
    readPackedFixed32(e = []) {
      let t = this.readPackedEnd();
      for (; this.pos < t;) e.push(this.readFixed32());
      return e;
    }
    readPackedSFixed32(e = []) {
      let t = this.readPackedEnd();
      for (; this.pos < t;) e.push(this.readSFixed32());
      return e;
    }
    readPackedFixed64(e = []) {
      let t = this.readPackedEnd();
      for (; this.pos < t;) e.push(this.readFixed64());
      return e;
    }
    readPackedSFixed64(e = []) {
      let t = this.readPackedEnd();
      for (; this.pos < t;) e.push(this.readSFixed64());
      return e;
    }
    readPackedEnd() {
      return this.type === Jf ? this.readVarint() + this.pos : this.pos + 1;
    }
    nextField(e = this.length) {
      if (
        (this.pos === this._valueStart && this.skip(this.type), this.pos >= e)
      )
        return 0;
      let t = this.readVarint();
      return ((this.type = t & 7), (this._valueStart = this.pos), t >>> 3);
    }
    skip(e) {
      let t = e & 7;
      if (t === Kf) for (; this.buf[this.pos++] > 127;);
      else if (t === Jf) this.pos = this.readVarint() + this.pos;
      else if (t === Yf) this.pos += 4;
      else if (t === qf) this.pos += 8;
      else throw Error(`Unimplemented type: ${t}`);
    }
  };
function Zf(e, t, n) {
  let r = n.buf,
    i,
    a;
  if (
    ((a = r[n.pos++]),
    (i = (a & 112) >> 4),
    a < 128 ||
      ((a = r[n.pos++]), (i |= (a & 127) << 3), a < 128) ||
      ((a = r[n.pos++]), (i |= (a & 127) << 10), a < 128) ||
      ((a = r[n.pos++]), (i |= (a & 127) << 17), a < 128) ||
      ((a = r[n.pos++]), (i |= (a & 127) << 24), a < 128) ||
      ((a = r[n.pos++]), (i |= (a & 1) << 31), a < 128))
  )
    return Qf(e, i, t);
  throw Error(`Expected varint not more than 10 bytes`);
}
function Qf(e, t, n) {
  return n ? t * 4294967296 + (e >>> 0) : (t >>> 0) * 4294967296 + (e >>> 0);
}
function $f(e, t, n) {
  let r = ``,
    i = t;
  for (; i < n;) {
    let t = e[i],
      a = null,
      o = t > 239 ? 4 : t > 223 ? 3 : t > 191 ? 2 : 1;
    if (i + o > n) break;
    let s, c, l;
    (o === 1
      ? t < 128 && (a = t)
      : o === 2
        ? ((s = e[i + 1]),
          (s & 192) == 128 &&
            ((a = ((t & 31) << 6) | (s & 63)), a <= 127 && (a = null)))
        : o === 3
          ? ((s = e[i + 1]),
            (c = e[i + 2]),
            (s & 192) == 128 &&
              (c & 192) == 128 &&
              ((a = ((t & 15) << 12) | ((s & 63) << 6) | (c & 63)),
              (a <= 2047 || (a >= 55296 && a <= 57343)) && (a = null)))
          : o === 4 &&
            ((s = e[i + 1]),
            (c = e[i + 2]),
            (l = e[i + 3]),
            (s & 192) == 128 &&
              (c & 192) == 128 &&
              (l & 192) == 128 &&
              ((a =
                ((t & 15) << 18) |
                ((s & 63) << 12) |
                ((c & 63) << 6) |
                (l & 63)),
              (a <= 65535 || a >= 1114112) && (a = null))),
      a === null
        ? ((a = 65533), (o = 1))
        : a > 65535 &&
          ((a -= 65536),
          (r += String.fromCharCode(((a >>> 10) & 1023) | 55296)),
          (a = 56320 | (a & 1023))),
      (r += String.fromCharCode(a)),
      (i += o));
  }
  return r;
}
var ep = 14,
  tp = [
    {
      url: `https://tiles.mapillary.com/maps/vtp/mly_map_feature_point/2`,
      layer: `point`,
    },
    {
      url: `https://tiles.mapillary.com/maps/vtp/mly_map_feature_traffic_sign/2`,
      layer: `traffic_sign`,
    },
  ],
  np =
    /^(object--support--utility-pole|object--street-light|object--traffic-light|regulatory--|warning--|complementary--chevron|marking--discrete--(stop-line|crosswalk-zebra|give-way|arrow--|text--|symbol--bicycle))/,
  rp = `mapillary_token`;
function ip() {
  try {
    return localStorage.getItem(rp) ?? ``;
  } catch {
    return ``;
  }
}
function ap(e) {
  try {
    e ? localStorage.setItem(rp, e) : localStorage.removeItem(rp);
  } catch {}
}
async function op(e, t) {
  let [n, r, i, a] = e,
    o = h([n, a], ep),
    s = h([i, r], ep),
    c = Math.floor(o[0] / 256),
    l = Math.floor(s[0] / 256),
    u = Math.floor(o[1] / 256),
    d = Math.floor(s[1] / 256);
  if ((l - c + 1) * (d - u + 1) > 200) return [];
  let f = [],
    p = 0,
    m = [];
  for (let e = u; e <= d; e++)
    for (let n = c; n <= l; n++)
      for (let r of tp)
        m.push(
          (async () => {
            let i = await studio.request(
              `${r.url}/${ep}/${n}/${e}?access_token=${encodeURIComponent(t)}`,
            );
            if (!i.ok) return;
            p++;
            let a = new Hf(new Xf(new Uint8Array(await i.arrayBuffer())))
              .layers[r.layer];
            for (let t = 0; a && t < a.length; t++) {
              let r = a.feature(t),
                i = String(r.properties.value ?? ``);
              if (!np.test(i)) continue;
              let [o] = r.loadGeometry()[0];
              o.x < 0 ||
                o.y < 0 ||
                o.x >= a.extent ||
                o.y >= a.extent ||
                f.push({
                  at: g(
                    [(n + o.x / a.extent) * 256, (e + o.y / a.extent) * 256],
                    ep,
                  ),
                  value: i,
                });
            }
          })().catch(() => void 0),
        );
  if ((await Promise.all(m), !p && m.length))
    throw Error(`Mapillary didn't answer: check the token`);
  return f;
}
var sp = ([e, t]) => `${e.toFixed(5)},${t.toFixed(5)}`;
function cp(e) {
  return e
    ? e
        .split(`;`)
        .map((e) => e.split(`,`).map(Number))
        .filter(
          (e) =>
            e.length === 2 &&
            e.every(Number.isFinite) &&
            Math.abs(e[0]) <= 180 &&
            Math.abs(e[1]) <= 90,
        )
    : [];
}
function lp(e) {
  let t = [];
  (e.pins.length && t.push(`r=${e.pins.map(sp).join(`;`)}`),
    e.loop && t.push(`l=1`),
    e.zones.length && t.push(`z=${e.zones.map(sp).join(`;`)}`),
    e.name && t.push(`n=${encodeURIComponent(e.name)}`));
  let n = Object.entries(e.options).map(
    ([e, t]) => `${e}:${encodeURIComponent(t)}`,
  );
  return (n.length && t.push(`o=${n.join(`,`)}`), t.join(`&`));
}
function up(e) {
  let t = new Map();
  for (let n of e.replace(/^#/, ``).split(`&`)) {
    let e = n.indexOf(`=`);
    e > 0 && t.set(n.slice(0, e), n.slice(e + 1));
  }
  let n = {};
  for (let e of (t.get(`o`) ?? ``).split(`,`)) {
    let t = e.indexOf(`:`);
    t > 0 &&
      /^[A-Za-z][A-Za-z0-9-]*$/.test(e.slice(0, t)) &&
      (n[e.slice(0, t)] = dp(e.slice(t + 1)));
  }
  return {
    pins: cp(t.get(`r`) ?? null),
    loop: t.get(`l`) === `1`,
    zones: cp(t.get(`z`) ?? null),
    name: dp(t.get(`n`) ?? ``).slice(0, 60),
    options: n,
  };
}
function dp(e) {
  try {
    return decodeURIComponent(e.replace(/\+/g, ` `));
  } catch {
    return ``;
  }
}
var fp = 9.81,
  pp = 1,
  mp = 3.5,
  hp = 70;
function gp(e) {
  let t = e.samples,
    n = t.length,
    r = t.map((e) => Math.min(1e3, 1 / Math.max(0.001, Math.abs(e.curvature)))),
    i = t.map((r, i) => {
      if (!e.closed && i === n - 1) return 0;
      let a = t[(i + 1) % n];
      return Math.hypot(a.pos[0] - r.pos[0], a.pos[1] - r.pos[1], a.h - r.h);
    }),
    a = r.map((e) => Math.min(hp, Math.sqrt(pp * fp * e))),
    o = e.closed ? 2 : 1;
  for (let t = 0; t < o; t++)
    for (let t = n - 2 + +!!e.closed; t >= 0; t--) {
      let e = (t + 1) % n;
      a[t] = Math.min(a[t], Math.sqrt(a[e] ** 2 + 14 * i[t]));
    }
  e.closed || (a[0] = Math.min(a[0], 5));
  for (let t = 0; t < o; t++)
    for (let t = 1; t < n + +!!e.closed; t++) {
      let e = t % n,
        r = t - 1;
      a[e] = Math.min(a[e], Math.sqrt(a[r] ** 2 + 2 * mp * i[r]));
    }
  a = a.map((e) => Math.max(3, e));
  let s = 0;
  return t.map((o, c) => {
    let l = t[(c + 1) % n],
      u = i[c] > 0 ? (l.h - o.h) / i[c] : 0,
      d = Math.atan(Math.abs(o.bank)),
      f = (e.closed || c < n - 1) && a[(c + 1) % n] < a[c] - 0.05,
      p = {
        position: jf(o.pos[0], o.pos[1], o.h),
        distance: s,
        speed: a[c],
        gas: +!f,
        brake: +!!f,
        radius: r[c],
        sideLeft: o.width / 2,
        sideRight: o.width / 2,
        camber: d,
        direction: o.bank >= 0 ? 1 : -1,
        normal: [0, 1, 0],
        length: i[c],
        forward: jf(o.tan[0], o.tan[1], 0),
        grade: u,
      };
    return ((s += i[c]), p);
  });
}
var _p = 1e3,
  vp = 20,
  yp = 3;
function bp(e, t, n) {
  if (n.horizon <= 0) return [];
  let r = _p,
    i = e.samples.map((e) => e.pos[0]),
    a = e.samples.map((e) => e.pos[1]),
    o = Math.floor((Math.min(...i) - n.horizon) / r),
    s = Math.floor((Math.max(...i) + n.horizon) / r),
    c = Math.floor((Math.min(...a) - n.horizon) / r),
    l = Math.floor((Math.max(...a) + n.horizon) / r),
    u = [];
  for (let e = c; e <= l; e++)
    for (let i = o; i <= s; i++) {
      let a = i * r,
        o = e * r;
      t.nearest(a + r / 2, o + r / 2, n.horizon + r * 0.71) &&
        u.push({
          key: `b${String(u.length).padStart(3, `0`)}`,
          minX: a,
          minY: o,
          maxX: a + r,
          maxY: o + r,
        });
    }
  return u;
}
function xp(e, t, n, r, i) {
  let a = t.nearest(r, i, n.corridor + 300),
    o = a ? a.dist : 1 / 0,
    s = Math.min(1, Math.max(0, (o - n.corridor) / 300));
  return e(r, i) - yp * (1 - s * s * (3 - 2 * s));
}
function Sp(e, t, n, r, i) {
  let a = Math.round((e.maxX - e.minX) / vp),
    o = a + 1,
    s = Math.max(0, r.corridor - 40),
    c = new Uint8Array(o * o),
    l = new Float32Array(o * o);
  for (let i = 0; i < o; i++)
    for (let a = 0; a < o; a++) {
      let u = e.minX + a * vp,
        d = e.minY + i * vp,
        f = n.nearest(u, d, r.corridor + 300);
      ((c[i * o + a] = +((f ? f.dist : 1 / 0) > s)),
        (l[i * o + a] = xp(t, n, r, u, d)));
    }
  let u = new Mf(),
    d = new Int32Array(o * o).fill(-1),
    f = (t, n) => {
      let r = n * o + t;
      if (d[r] < 0) {
        let o = e.minX + t * vp,
          s = e.minY + n * vp;
        d[r] = u.vertex(
          [o, s, l[r]],
          i ? t / a : o / 40,
          i ? 1 - n / a : -s / 40,
        );
      }
      return d[r];
    };
  for (let e = 0; e < a; e++)
    for (let t = 0; t < a; t++)
      c[e * o + t] &&
        c[e * o + t + 1] &&
        c[(e + 1) * o + t] &&
        c[(e + 1) * o + t + 1] &&
        u.quad(f(t, e), f(t + 1, e), f(t + 1, e + 1), f(t, e + 1));
  return u.indices.length
    ? u.toKn5(`BACKDROP_${e.key}`, i ? `backdrop_${e.key}` : `grass`, {
        castShadows: !1,
      })
    : null;
}
function Cp(e) {
  let t = new ut(e.length * 120 + 64);
  (t.i32(7).i32(e.length).i32(0).i32(0),
    e.forEach((e, n) => {
      t.f32s(e.position).f32(e.distance).i32(n);
    }),
    t.i32(e.length));
  for (let n of e)
    (t.f32(n.speed).f32(n.gas).f32(n.brake).f32(0),
      t.f32(n.radius).f32(n.sideLeft).f32(n.sideRight),
      t.f32(n.camber).f32(n.direction),
      t.f32s(n.normal).f32(n.length).f32s(n.forward),
      t.f32(0).f32(n.grade));
  return (t.i32(0), t.finish());
}
var wp = (() => {
  let e = new Uint32Array(256);
  for (let t = 0; t < 256; t++) {
    let n = t;
    for (let e = 0; e < 8; e++) n = n & 1 ? 3988292384 ^ (n >>> 1) : n >>> 1;
    e[t] = n >>> 0;
  }
  return e;
})();
function Tp(e, t, n) {
  let r = 4294967295;
  for (let i = t; i < n; i++) r = wp[(r ^ e[i]) & 255] ^ (r >>> 8);
  return (r ^ 4294967295) >>> 0;
}
function Ep(e, t) {
  let n = new Uint8Array(12 + t.length),
    r = new DataView(n.buffer);
  r.setUint32(0, t.length);
  for (let t = 0; t < 4; t++) n[4 + t] = e.charCodeAt(t);
  return (n.set(t, 8), r.setUint32(8 + t.length, Tp(n, 4, 8 + t.length)), n);
}
function Dp(e, t, n, r = {}) {
  let i = r.alpha ?? !0,
    a = i ? 4 : 3,
    o = t * a,
    s = new Uint8Array((o + 1) * n),
    c = new Uint8Array(o),
    l = new Uint8Array(o);
  for (let r = 0; r < n; r++) {
    for (let n = 0; n < t; n++) {
      let o = (r * t + n) * 4,
        s = n * a;
      ((l[s] = e[o]),
        (l[s + 1] = e[o + 1]),
        (l[s + 2] = e[o + 2]),
        i && (l[s + 3] = e[o + 3]));
    }
    let n = r * (o + 1);
    s[n] = 2;
    for (let e = 0; e < o; e++) s[n + 1 + e] = (l[e] - c[e]) & 255;
    c = l.slice();
  }
  let u = new Uint8Array(13),
    d = new DataView(u.buffer);
  (d.setUint32(0, t), d.setUint32(4, n), (u[8] = 8), (u[9] = i ? 6 : 2));
  let f = [
      new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]),
      Ep(`IHDR`, u),
      Ep(`IDAT`, Te(s, { level: r.level ?? 6 })),
      Ep(`IEND`, new Uint8Array()),
    ],
    p = new Uint8Array(f.reduce((e, t) => e + t.length, 0)),
    m = 0;
  for (let e of f) (p.set(e, m), (m += e.length));
  return p;
}
function Op(e) {
  let t = new DataView(e.buffer, e.byteOffset, e.byteLength),
    n = t.getUint32(16),
    r = t.getUint32(20),
    i = e[25] === 6 ? 4 : 3,
    a = [];
  for (let n = 8; n < e.length;) {
    let r = t.getUint32(n);
    (String.fromCharCode(e[n + 4], e[n + 5], e[n + 6], e[n + 7]) === `IDAT` &&
      a.push(e.subarray(n + 8, n + 8 + r)),
      (n += 12 + r));
  }
  let o = new Uint8Array(a.reduce((e, t) => e + t.length, 0));
  a.reduce((e, t) => (o.set(t, e), e + t.length), 0);
  let s = Ee(o),
    c = n * i,
    l = new Uint8Array(n * r * 4),
    u = new Uint8Array(c);
  for (let e = 0; e < r; e++) {
    let t = e * (c + 1);
    if (s[t] !== 2 && s[t] !== 0)
      throw Error(`decodeOwnPng: only the up and none filters are supported`);
    let r = new Uint8Array(c);
    for (let e = 0; e < c; e++)
      r[e] = (s[t + 1 + e] + (s[t] === 2 ? u[e] : 0)) & 255;
    for (let t = 0; t < n; t++) {
      for (let a = 0; a < i; a++) l[(e * n + t) * 4 + a] = r[t * i + a];
      i === 3 && (l[(e * n + t) * 4 + 3] = 255);
    }
    u = r;
  }
  return { rgba: l, width: n, height: r };
}
function kp(e) {
  let t = e >>> 0;
  return () => {
    t = (t + 1831565813) >>> 0;
    let e = t;
    return (
      (e = Math.imul(e ^ (e >>> 15), e | 1)),
      (e ^= e + Math.imul(e ^ (e >>> 7), e | 61)),
      ((e ^ (e >>> 14)) >>> 0) / 4294967296
    );
  };
}
function Ap(e, t, n, r) {
  let i = kp(r),
    a = n,
    o = Math.max(1, Math.round((n * t) / e)),
    s = Array.from({ length: a * o }, i),
    c = new Float32Array(e * t);
  for (let n = 0; n < t; n++) {
    let r = (n / t) * o,
      i = Math.floor(r),
      l = r - i,
      u = l * l * (3 - 2 * l);
    for (let t = 0; t < e; t++) {
      let r = (t / e) * a,
        l = Math.floor(r),
        d = r - l,
        f = d * d * (3 - 2 * d),
        p = s[(i % o) * a + (l % a)],
        m = s[(i % o) * a + ((l + 1) % a)],
        h = s[((i + 1) % o) * a + (l % a)],
        g = s[((i + 1) % o) * a + ((l + 1) % a)];
      c[n * e + t] = (p + (m - p) * f) * (1 - u) + (h + (g - h) * f) * u;
    }
  }
  return c;
}
function jp(e, t, n) {
  let r = new Uint8Array(e * t * 4);
  for (let i = 0; i < t; i++)
    for (let t = 0; t < e; t++) {
      let a = i * e + t,
        [o, s, c] = n(t, i, a);
      ((r[a * 4] = Math.max(0, Math.min(255, o))),
        (r[a * 4 + 1] = Math.max(0, Math.min(255, s))),
        (r[a * 4 + 2] = Math.max(0, Math.min(255, c))),
        (r[a * 4 + 3] = 255));
    }
  return r;
}
function Mp(e, t, n) {
  let r = 1024,
    i = (e === `asphalt` ? 100 : 200) + n * 17 + (t ? 5 : 0),
    a = kp(i),
    o = Ap(512, r, 6, i + 1),
    s = Ap(512, r, 48, i + 2),
    c = Ap(512, r, 160, i + 3),
    l = t ? [0.25, 0.75] : [0.5],
    u = t ? 0.5 : 1,
    d = (e) => {
      let t = 0;
      for (let n of l)
        for (let r of [-0.26, 0.26])
          t = Math.max(
            t,
            1 - Math.min(1, Math.abs(e - (n + r * u)) / (0.09 * u)),
          );
      return t * t * (3 - 2 * t);
    },
    f = (e) =>
      Math.max(...l.map((t) => 1 - Math.min(1, Math.abs(e - t) / (0.05 * u)))),
    p = new Uint8Array(512 * r * 4),
    m = [
      [112, 110, 106],
      [74, 73, 72],
      [122, 108, 92],
      [98, 102, 112],
      [136, 132, 124],
    ];
  for (let t = 0; t < r; t++)
    for (let n = 0; n < 512; n++) {
      let r = t * 512 + n,
        i = n / 512,
        l = d(i),
        u;
      if (e === `chipseal`) {
        let e = m[Math.floor(a() * m.length)],
          t =
            0.85 +
            (o[r] - 0.5) * 0.25 +
            (s[r] - 0.5) * 0.2 +
            (c[r] - 0.5) * 0.35,
          n = l * (0.35 + o[r] * 0.3);
        u = [
          e[0] * t * (1 - n) + 52 * n,
          e[1] * t * (1 - n) + 52 * n,
          e[2] * t * (1 - n) + 54 * n,
        ];
      } else {
        let e = (a() - 0.5) * 20 * (1 - l * 0.5),
          t =
            60 +
            (o[r] - 0.5) * 12 +
            (s[r] - 0.5) * 8 +
            (c[r] - 0.5) * 10 +
            e -
            l * 5 -
            f(i) * 7 * s[r];
        u = [t, t, t + 2];
      }
      p.set(
        [u[0], u[1], u[2], 255].map((e) => Math.max(0, Math.min(255, e))),
        r * 4,
      );
    }
  let h = (e, t, n) => {
      let i = Math.max(0, Math.min(511, Math.floor(e))),
        a = ((((Math.floor(t) % r) + r) % r) * 512 + i) * 4;
      for (let e = 0; e < 3; e++)
        p[a + e] = Math.max(0, Math.min(255, n(p[a + e])));
    },
    g = 1 + Math.floor(a() * 3);
  for (let t = 0; t < g; t++) {
    let t = l[Math.floor(a() * l.length)],
      n = (0.15 + a() * 0.25) * u * 512,
      i = ((1.5 + a() * 5) / 24) * r,
      o = (t - u * 0.4 + a() * u * 0.8) * 512 - n / 2,
      s = a() * r,
      c = e === `chipseal` ? -30 - a() * 15 : a() < 0.6 ? -9 : 8;
    for (let e = 0; e < i; e++)
      for (let t = 0; t < n; t++) {
        let r = t < 2 || e < 2 || t > n - 3 || e > i - 3;
        h(o + t, s + e, (e) => (r ? e * 0.55 : e + c + (a() - 0.5) * 6));
      }
  }
  let _ = e === `asphalt` ? 4 + Math.floor(a() * 4) : 1 + Math.floor(a() * 2);
  for (let e = 0; e < _; e++) {
    let n = a() < 0.7,
      i = t && e === 0 ? 256 : a() * 512,
      o = a() * r,
      s = n ? Math.PI / 2 + (a() - 0.5) * 0.4 : (a() - 0.5) * 0.6,
      c = n ? 200 + a() * 600 : 80 + a() * 200;
    for (let e = 0; e < c; e++) {
      ((s += (a() - 0.5) * 0.35),
        n && (s = Math.PI / 2 + Math.max(-0.5, Math.min(0.5, s - Math.PI / 2))),
        (i += Math.cos(s)),
        (o += Math.sin(s)));
      for (let e = -1.5; e <= 1.5; e++) h(i + e, o, () => 26 + a() * 8);
    }
  }
  return { dds: ht(p, 512, r), rgba: p, width: 512, height: r };
}
function Np() {
  let e = kp(301),
    t = Ap(64, 64, 8, 302);
  return Dp(
    jp(64, 64, (n, r, i) => {
      let a = 228 - Math.max(0, t[i] - 0.6) * 160 + (e() - 0.5) * 18;
      return [a, a, a - 3];
    }),
    64,
    64,
    { alpha: !1 },
  );
}
function Pp() {
  let e = Ap(256, 256, 16, 21),
    t = Ap(256, 256, 64, 22),
    n = kp(23);
  return Dp(
    jp(256, 256, (r, i, a) => {
      let o = n(),
        s = e[a] * 0.6 + t[a] * 0.4;
      return [96 + s * 40 + o * 30, 90 + s * 36 + o * 26, 70 + s * 24 + o * 20];
    }),
    256,
    256,
    { alpha: !1 },
  );
}
function Fp() {
  let e = Ap(512, 512, 8, 31),
    t = Ap(512, 512, 48, 32),
    n = kp(33);
  return Dp(
    jp(512, 512, (r, i, a) => {
      let o = e[a] * 0.55 + t[a] * 0.45,
        s = n();
      return [52 + o * 40 + s * 18, 78 + o * 46 + s * 22, 36 + o * 22 + s * 12];
    }),
    512,
    512,
    { alpha: !1 },
  );
}
function Ip() {
  let e = Ap(64, 256, 4, 41),
    t = Ap(64, 256, 16, 42),
    n = kp(43);
  return Dp(
    jp(64, 256, (r, i, a) => {
      let o = e[a] * 0.6 + t[a] * 0.4,
        s = i < 2 ? 0.55 : 1,
        c = 150 + o * 34 + (n() - 0.5) * 16;
      return [c * s, c * s, (c - 4) * s];
    }),
    64,
    256,
    { alpha: !1 },
  );
}
function Lp(e) {
  return Dp(
    jp(4, 4, () => e),
    4,
    4,
    { alpha: !1 },
  );
}
var Rp = class {
    width;
    height;
    px;
    constructor(e, t, n = [0, 0, 0, 0]) {
      ((this.width = e),
        (this.height = t),
        (this.px = new Uint8Array(e * t * 4)));
      for (let r = 0; r < e * t; r++) this.px.set(n, r * 4);
    }
    blend(e, t, n, r) {
      let i = (t * this.width + e) * 4,
        a = (n[3] / 255) * r,
        o = this.px[i + 3] / 255,
        s = a + o * (1 - a);
      if (!(s <= 0)) {
        for (let e = 0; e < 3; e++)
          this.px[i + e] = Math.round(
            (n[e] * a + this.px[i + e] * o * (1 - a)) / s,
          );
        this.px[i + 3] = Math.round(s * 255);
      }
    }
    line(e, t, n) {
      let r = t / 2,
        i = new Float32Array(this.width * this.height);
      for (let t = 1; t < e.length; t++) {
        let [n, a] = e[t - 1],
          [o, s] = e[t],
          c = Math.max(0, Math.floor(Math.min(n, o) - r - 1)),
          l = Math.min(this.width - 1, Math.ceil(Math.max(n, o) + r + 1)),
          u = Math.max(0, Math.floor(Math.min(a, s) - r - 1)),
          d = Math.min(this.height - 1, Math.ceil(Math.max(a, s) + r + 1)),
          f = o - n,
          p = s - a,
          m = f * f + p * p || 1e-9;
        for (let e = u; e <= d; e++)
          for (let t = c; t <= l; t++) {
            let o = t + 0.5,
              s = e + 0.5,
              c = Math.max(0, Math.min(1, ((o - n) * f + (s - a) * p) / m)),
              l = Math.hypot(o - (n + f * c), s - (a + p * c)),
              u = Math.max(0, Math.min(1, r + 0.5 - l)),
              d = e * this.width + t;
            u > i[d] && (i[d] = u);
          }
      }
      for (let e = 0; e < i.length; e++)
        i[e] > 0 &&
          this.blend(e % this.width, Math.floor(e / this.width), n, i[e]);
    }
    dot(e, t, n, r) {
      for (let i = Math.floor(t - n - 1); i <= Math.ceil(t + n + 1); i++)
        for (let a = Math.floor(e - n - 1); a <= Math.ceil(e + n + 1); a++) {
          if (a < 0 || i < 0 || a >= this.width || i >= this.height) continue;
          let o = Math.max(
            0,
            Math.min(1, n + 0.5 - Math.hypot(a + 0.5 - e, i + 0.5 - t)),
          );
          o > 0 && this.blend(a, i, r, o);
        }
    }
    png() {
      return Dp(this.px, this.width, this.height);
    }
  },
  zp = [
    { u0: 0, u1: 0.25, kind: `broadleaf`, height: 12, width: 10.2 },
    { u0: 0.25, u1: 0.5, kind: `conifer`, height: 15, width: 8.25 },
    { u0: 0.5, u1: 0.75, kind: `eucalypt`, height: 16, width: 9.6 },
    { u0: 0.75, u1: 1, kind: `palm`, height: 10, width: 7 },
  ];
function Bp() {
  let e = 1024,
    t = new Uint8Array(e * 512 * 4),
    n = kp(41),
    r = (n, r, i) => {
      if (n < 0 || r < 0 || n >= e || r >= 512) return;
      let a = (Math.floor(r) * e + Math.floor(n)) * 4;
      ((t[a] = i[0]), (t[a + 1] = i[1]), (t[a + 2] = i[2]), (t[a + 3] = 255));
    },
    i = [34, 70, 30],
    a = (e, t, a, o, s, c, l = i, u = 0.55) => {
      for (let i = t - a; i <= t + a; i++)
        for (let d = Math.max(s, e - a); d <= Math.min(c - 1, e + a); d++) {
          let s = Math.hypot(d - e, i - t) / a;
          if (s > 1 || n() < s * s * u) continue;
          let c = o * (0.75 + 0.35 * (1 - s)) * (0.85 + n() * 0.3);
          r(d, i, [l[0] * c + 8, l[1] * c + 14, l[2] * c + 6]);
        }
    },
    o = (e, t, n, i, a, o) => {
      let s = Math.ceil(Math.hypot(n - e, i - t));
      for (let c = 0; c <= s; c++) {
        let l = c / Math.max(1, s),
          u = e + (n - e) * l,
          d = t + (i - t) * l,
          f = typeof a == `number` ? a : 1;
        for (let e = -f / 2; e <= f / 2; e++) r(u + e, d, o(l));
      }
    };
  for (let e = 330; e < 512; e++) {
    let t = 3.5 + (512 - e) * 0.008;
    for (let i = 128 - t; i < 128 + t; i++)
      r(i, e, [92 + n() * 25, 78 + n() * 20, 62 + n() * 15]);
  }
  for (let e = 0; e < 110; e++) {
    let e = n() * Math.PI * 2,
      t = Math.sqrt(n());
    a(
      128 + Math.cos(e) * t * 92,
      215 + Math.sin(e) * t * 150,
      16 + n() * 24,
      0.7 + n() * 0.6,
      0,
      256,
    );
  }
  for (let e = 380; e < 512; e++)
    for (let t = 378; t < 390; t++) r(t, e, [78 + n() * 20, 60 + n() * 15, 45]);
  for (let e = 0; e < 9; e++) {
    let t = 40 + e * 40,
      r = 18 + e * 11;
    for (let e = 0; e < 26; e++)
      a(
        384 + (n() * 2 - 1) * r,
        t + n() * 30,
        10 + n() * 10,
        0.55 + n() * 0.45,
        256,
        512,
      );
  }
  let s = (e) => {
    let t = n() < 0.15 ? 0.82 : 1;
    return [
      (208 - e * 20) * t + n() * 10,
      (200 - e * 22) * t + n() * 10,
      (184 - e * 26) * t + n() * 8,
    ];
  };
  for (let e = 300; e < 512; e++) {
    let t = 3.5 + (e - 300) * 0.02;
    for (let n = 640 - t; n < 640 + t; n++) r(n, e, s((512 - e) / 212));
  }
  for (let [e, t, r] of [
    [300, -95, 95],
    [318, 82, 120],
    [342, -55, 175],
    [360, 100, 205],
    [305, 20, 55],
    [330, -20, 120],
  ]) {
    let i = 640 + t * 0.55,
      c = (e + r) / 2 + 25,
      l = e > 320 ? 4 : 5;
    (o(640, e, i, c, l, (e) => s(0.55 + e * 0.2)),
      o(i, c, 640 + t, r, l - 2, (e) => s(0.75 + e * 0.25)));
    for (let e = 0; e < 12; e++) {
      let e = 0.45 + n() * 0.65;
      a(
        i + t * 0.45 * (e - 0.5) * 2 + (n() - 0.5) * 40,
        c + (r - c) * Math.min(1, e) - n() * 25,
        10 + n() * 15,
        0.75 + n() * 0.5,
        512,
        768,
        [92, 104, 72],
        0.75,
      );
    }
  }
  for (let e = 150; e < 512; e++) {
    let t = 896 + Math.sin((e - 150) / 120) * 6,
      i = e % 9 < 2 ? 0.8 : 1;
    for (let a = -4; a <= 4; a++)
      r(t + a, e, [118 * i + n() * 12, 104 * i + n() * 10, 86 * i]);
  }
  for (let e = 0; e < 18; e++) {
    let t = (e / 18) * Math.PI * 2 + n() * 0.3,
      r = 80 + n() * 40,
      i = 0.2 + n() * 0.8,
      a = 0.5 + n() * 0.7,
      s = Math.cos(t),
      c = 896,
      l = 150;
    for (let e = 1; e <= 30; e++) {
      let t = e / 30,
        u = 896 + s * r * t,
        d = 150 - i * r * t * 0.9 + a * r * t * t;
      o(c, l, u, d, 3, () => [74 + n() * 15, 100 + n() * 20, 48]);
      let f = -(d - l),
        p = u - c,
        m = Math.hypot(f, p) || 1,
        h = 22 * (1 - t * 0.55);
      for (let e of [1, -1])
        o(
          u,
          d,
          u + (f / m) * h * e + (u - c) * 0.8,
          d + (p / m) * h * e + h * 0.6,
          2,
          () => [50 + n() * 22, 96 + n() * 28, 38 + n() * 12],
        );
      ((c = u), (l = d));
    }
  }
  return Dp(t, e, 512);
}
function Vp() {
  let e = kp(51);
  return Dp(
    jp(64, 64, (t, n) => {
      let r = n / 64,
        i = 150 + 45 * Math.cos(r * Math.PI * 4) + (e() - 0.5) * 12;
      return [i, i + 2, i + 6];
    }),
    64,
    64,
    { alpha: !1 },
  );
}
function Hp() {
  return Dp(
    jp(16, 64, (e, t) =>
      t < 6
        ? [30, 30, 30]
        : t >= 8 && t < 16
          ? e < 8
            ? [230, 40, 30]
            : [240, 170, 30]
          : t < 22
            ? [25, 25, 25]
            : [232, 232, 226],
    ),
    16,
    64,
    { alpha: !1 },
  );
}
function Up() {
  let e = kp(91);
  return Dp(
    jp(64, 64, (t, n) => {
      let r = (e() - 0.5) * 6;
      if (n > 60) return [120 + r, 122 + r, 120 + r];
      let i = 0.92 + 0.08 * Math.sin((n / 64) * Math.PI * 2 * 14);
      return [214 * i + r, 212 * i + r, 200 * i + r];
    }),
    64,
    64,
    { alpha: !1 },
  );
}
var Wp = [`colorbond`, `paling`, `brickwall`, `hedge`];
function Gp(e) {
  let t = kp(201 + e.length),
    n = e === `hedge` ? Ap(128, 128, 24, 77) : null;
  return Dp(
    jp(128, 128, (r, i, a) => {
      let o = (t() - 0.5) * 10;
      if (e === `colorbond`) {
        if (r < 3 || i < 4) return [70 + o, 72 + o, 66 + o];
        let e = 0.88 + 0.12 * Math.sin((r / 128) * Math.PI * 2 * 28);
        return [96 * e + o, 99 * e + o, 90 * e + o];
      }
      if (e === `paling`) {
        if (r % 6.4 < 0.8) return [62 + o, 50 + o, 40 + o];
        if (i > 30 && i < 36) return [96 + o, 80 + o, 62 + o];
        let e = ((r * 7 + Math.floor(i / 9) * 3) % 11) * 2;
        return [150 + e + o, 124 + e + o, 94 + o];
      }
      if (e === `brickwall`) {
        if (i < 6) return [182 + o, 176 + o, 166 + o];
        let e = Math.floor(i / 5);
        if (i % 5 < 1 || (r + (e % 2) * 8) % 16 < 1)
          return [196 + o, 188 + o, 172 + o];
        let t = ((e * 7 + Math.floor((r + (e % 2) * 8) / 16) * 13) % 5) * 6;
        return [150 + t + o, 78 + t / 2 + o, 58 + o];
      }
      let s = 0.55 + n[a] * 0.7;
      return [36 * s + o / 2, 78 * s + o, 32 * s + o / 2];
    }),
    128,
    128,
    { alpha: !1 },
  );
}
function Kp(e) {
  let t = kp(301 + e.length * 7),
    n = Ap(256, 256, 8, 302),
    r = new Float32Array(65536).fill(1),
    i = e === `chipseal` ? 2600 : 5200,
    a = e === `chipseal` ? 4.5 : 2.4;
  for (let e = 0; e < i; e++) {
    let e = t() * 256,
      n = t() * 256,
      i = a * (0.6 + t() * 0.8),
      o = t() < 0.55 ? 0.72 + t() * 0.12 : 0.97 + t() * 0.03;
    for (let t = -Math.ceil(i / 3); t <= Math.ceil(i / 3); t++)
      for (let a = -Math.ceil(i); a <= Math.ceil(i); a++) {
        if ((a / i) ** 2 + ((t * 3) / i) ** 2 > 1) continue;
        let s = (Math.floor(e) + a + 256) % 256,
          c = (Math.floor(n) + t + 256) % 256;
        r[c * 256 + s] = Math.min(r[c * 256 + s], o);
      }
  }
  return Dp(
    jp(256, 256, (e, t, i) => {
      let a = 255 * r[i] * (0.94 + n[i] * 0.06);
      return [a, a, a];
    }),
    256,
    256,
    { alpha: !1 },
  );
}
function qp() {
  return Dp(
    jp(4, 4, () => [128, 128, 255]),
    4,
    4,
    { alpha: !1 },
  );
}
function Jp(e, t, n) {
  return Dp(
    jp(4, 4, () => [e * 255, t * 255, n * 255]),
    4,
    4,
    { alpha: !1 },
  );
}
function Yp(e, t, n) {
  let r = new Float32Array(t * n),
    i = new Float32Array(t * n);
  for (let a = 0; a < t * n; a++) {
    let t = e[a * 4] / 255,
      n = e[a * 4 + 1] / 255,
      o = e[a * 4 + 2] / 255,
      s = (t + n + o) / 3,
      c = Math.max(t, n, o),
      l = c > 0 ? (c - Math.min(t, n, o)) / c : 0,
      u = (2 * n - t - o) / (t + n + o + 1e-4),
      d = s > 0.08 && s < 0.6 ? Math.min(1, Math.max(0, u / 0.08)) : 0,
      f = +(
        s > 0.16 &&
        s < 0.7 &&
        t > o * 1.12 &&
        n > o * 1.02 &&
        l > 0.1 &&
        l < 0.6
      ),
      p = Math.min(1, Math.max(0, (0.86 - n / Math.max(t, 1e-4)) / 0.08)),
      m = f * p;
    ((r[a] = Math.max(d, f * (1 - p))), (i[a] = Math.min(m, 1 - r[a])));
  }
  let a = (e) => {
    let r = new Float32Array(t * n);
    for (let i = 0; i < n; i++)
      for (let a = 0; a < t; a++) {
        let o = 0,
          s = 0;
        for (let r = -1; r <= 1; r++)
          for (let c = -1; c <= 1; c++) {
            let l = a + c,
              u = i + r;
            l < 0 || u < 0 || l >= t || u >= n || ((o += e[u * t + l]), s++);
          }
        r[i * t + a] = o / s;
      }
    return r;
  };
  return { grass: a(r), dirt: a(i) };
}
function Xp(e, t, n, r = 256) {
  let { grass: i, dirt: a } = Yp(e, t, n),
    o = Math.min(r, t),
    s = Math.min(r, n),
    c = new Uint8Array(o * s * 4);
  for (let e = 0; e < s; e++) {
    let r = Math.floor((e * n) / s),
      l = Math.max(r + 1, Math.floor(((e + 1) * n) / s));
    for (let n = 0; n < o; n++) {
      let s = Math.floor((n * t) / o),
        u = Math.max(s + 1, Math.floor(((n + 1) * t) / o)),
        d = 0,
        f = 0;
      for (let e = r; e < l; e++)
        for (let n = s; n < u; n++) ((d += i[e * t + n]), (f += a[e * t + n]));
      let p = (l - r) * (u - s),
        m = Math.round((255 * d) / p),
        h = Math.min(255 - m, Math.round((255 * f) / p));
      c.set([m, h, 255 - m - h, 255], (e * o + n) * 4);
    }
  }
  return { rgba: c, width: o, height: s };
}
var Zp = { grass: 1.6, dirt: 2.4, plain: 2 };
function Qp(e) {
  let t = kp(e === `grass` ? 411 : e === `dirt` ? 412 : 413),
    n = new Float32Array(262144),
    r = new Float32Array(786432).fill(1),
    i = (e, t) =>
      (((Math.floor(t) % 512) + 512) % 512) * 512 +
      (((Math.floor(e) % 512) + 512) % 512);
  if (e === `grass`) {
    let e = Ap(512, 512, 8, 421),
      a = Ap(512, 512, 64, 422);
    for (let t = 0; t < 262144; t++) n[t] = 0.14 + 0.12 * e[t] + 0.06 * a[t];
    for (let e = 0; e < 26e3; e++) {
      let e = t() * 512,
        a = t() * 512,
        o = t() * Math.PI * 2,
        s = 6 + t() * 16,
        c = 0.45 + t() * 0.35,
        l = t() < 0.2;
      for (let t = 0; t < s; t++) {
        let u = t / s,
          d = c * (0.8 + 0.35 * u),
          f = e + Math.cos(o) * t,
          p = a + Math.sin(o) * t;
        for (let [e, t] of u < 0.6
          ? [
              [0, 0],
              [1, 0],
            ]
          : [[0, 0]]) {
          let a = i(f + e, p + t);
          ((n[a] = d),
            l
              ? r.set([1.06, 1.02, 0.86], a * 3)
              : r.set([0.97, 1.02, 0.95], a * 3));
        }
      }
    }
  } else if (e === `dirt`) {
    let e = Ap(512, 512, 4, 431),
      r = Ap(512, 512, 16, 432),
      a = Ap(512, 512, 64, 433),
      o = Ap(512, 512, 160, 434);
    for (let t = 0; t < 262144; t++)
      n[t] = Math.max(
        0.05,
        0.5 +
          1.6 * (0.26 * e[t] + 0.3 * r[t] + 0.22 * a[t] + 0.16 * o[t] - 0.47),
      );
    for (let e = 0; e < 700; e++) {
      let e = t() * 512,
        r = t() * 512,
        a = 1 + t() * t() * 4,
        o = 0.45 + t() * 0.35;
      for (let t = -Math.ceil(a) - 1; t <= Math.ceil(a) + 1; t++)
        for (let s = -Math.ceil(a) - 1; s <= Math.ceil(a) + 1; s++) {
          let c = Math.hypot(s, t * 1.2),
            l = i(e + s, r + t);
          c <= a
            ? (n[l] = o * (1 - (0.25 * (s + t)) / (2 * a)))
            : c <= a + 1.2 && s + t > 0 && (n[l] *= 0.65);
        }
    }
    for (let e = 0; e < 14; e++) {
      let e = t() * 512,
        r = t() * 512,
        a = t() * Math.PI * 2;
      for (let o = 0; o < 60 + t() * 120; o++)
        ((a += (t() - 0.5) * 0.6),
          (e += Math.cos(a)),
          (r += Math.sin(a)),
          (n[i(e, r)] *= 0.45));
    }
  } else {
    let e = Ap(512, 512, 32, 441),
      r = Ap(512, 512, 128, 442);
    for (let i = 0; i < 262144; i++)
      n[i] = 0.46 + 0.04 * e[i] + 0.04 * r[i] + (t() - 0.5) * 0.04;
  }
  let a = 0;
  for (let e = 0; e < 262144; e++) a += n[e];
  let o = 0.5 / (a / 262144),
    s = new Uint8Array(1048576);
  for (let e = 0; e < 262144; e++) {
    for (let t = 0; t < 3; t++)
      s[e * 4 + t] = Math.max(
        0,
        Math.min(255, Math.round(255 * n[e] * o * r[e * 3 + t])),
      );
    s[e * 4 + 3] = 255;
  }
  return s;
}
function $p() {
  let e = kp(411);
  return Dp(
    jp(64, 64, (t, n) => {
      let r = n / 64,
        i = (e() - 0.5) * 6,
        a = [150 - r * 95, 165 - r * 100, 180 - r * 100],
        o = (t < 10 || t > 54) && r < 0.85 ? 0.35 : 0;
      return [
        a[0] + (214 - a[0]) * o + i,
        a[1] + (204 - a[1]) * o + i,
        a[2] + (184 - a[2]) * o + i,
      ];
    }),
    64,
    64,
    { alpha: !1 },
  );
}
function em(e, t, n, r = 2) {
  let i = new Float32Array(t * n);
  for (let r = 0; r < t * n; r++)
    i[r] = (e[r * 4] + e[r * 4 + 1] + e[r * 4 + 2]) / 765;
  let a = (e, r) => i[((r + n) % n) * t + ((e + t) % t)],
    o = new Uint8Array(t * n * 4);
  for (let e = 0; e < n; e++)
    for (let n = 0; n < t; n++) {
      let i = (a(n + 1, e) - a(n - 1, e)) * r,
        s = (a(n, e + 1) - a(n, e - 1)) * r,
        c = Math.hypot(i, s, 1),
        l = (e * t + n) * 4;
      ((o[l] = Math.round(((-i / c) * 0.5 + 0.5) * 255)),
        (o[l + 1] = Math.round(((s / c) * 0.5 + 0.5) * 255)),
        (o[l + 2] = Math.round(((1 / c) * 0.5 + 0.5) * 255)),
        (o[l + 3] = 255));
    }
  return o;
}
function tm(e) {
  return (
    e
      .normalize(`NFKD`)
      .replace(/[̀-ͯ]/g, ``)
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, `_`)
      .replace(/^_+|_+$/g, ``)
      .slice(0, 40) || `real_road`
  );
}
function nm() {
  return (
    [
      {
        KEY: `ROAD`,
        FRICTION: 0.99,
        DAMPING: 0,
        WAV: ``,
        WAV_PITCH: 0,
        FF_EFFECT: `NULL`,
        DIRT_ADDITIVE: 0,
        IS_VALID_TRACK: 1,
        BLACK_FLAG_TIME: 0,
        SIN_HEIGHT: 0,
        SIN_LENGTH: 0,
        IS_PITLANE: 0,
        VIBRATION_GAIN: 0,
        VIBRATION_LENGTH: 0,
      },
      {
        KEY: `STREET`,
        FRICTION: 0.99,
        DAMPING: 0,
        WAV: ``,
        WAV_PITCH: 0,
        FF_EFFECT: `NULL`,
        DIRT_ADDITIVE: 0,
        IS_VALID_TRACK: 0,
        BLACK_FLAG_TIME: 0,
        SIN_HEIGHT: 0,
        SIN_LENGTH: 0,
        IS_PITLANE: 0,
        VIBRATION_GAIN: 0,
        VIBRATION_LENGTH: 0,
      },
      {
        KEY: `GRASS`,
        FRICTION: 0.6,
        DAMPING: 0.1,
        WAV: `grass.wav`,
        WAV_PITCH: 0,
        FF_EFFECT: `NULL`,
        DIRT_ADDITIVE: 1,
        IS_VALID_TRACK: 0,
        BLACK_FLAG_TIME: 0,
        SIN_HEIGHT: 0.03,
        SIN_LENGTH: 0.5,
        IS_PITLANE: 0,
        VIBRATION_GAIN: 0.2,
        VIBRATION_LENGTH: 0.4,
      },
      {
        KEY: `KERB`,
        FRICTION: 0.92,
        DAMPING: 0,
        WAV: ``,
        WAV_PITCH: 0,
        FF_EFFECT: `NULL`,
        DIRT_ADDITIVE: 0,
        IS_VALID_TRACK: 1,
        BLACK_FLAG_TIME: 0,
        SIN_HEIGHT: 0,
        SIN_LENGTH: 0,
        IS_PITLANE: 0,
        VIBRATION_GAIN: 0.3,
        VIBRATION_LENGTH: 0.2,
      },
      {
        KEY: `WALL`,
        FRICTION: 0.3,
        DAMPING: 0,
        WAV: ``,
        WAV_PITCH: 0,
        FF_EFFECT: `NULL`,
        DIRT_ADDITIVE: 0,
        IS_VALID_TRACK: 0,
        BLACK_FLAG_TIME: 0,
        SIN_HEIGHT: 0,
        SIN_LENGTH: 0,
        IS_PITLANE: 0,
        VIBRATION_GAIN: 0,
        VIBRATION_LENGTH: 0,
      },
    ].map(
      (e, t) =>
        `[SURFACE_${t}]\n` +
        Object.entries(e).map(([e, t]) => `${e}=${t}`).join(`
`),
    ).join(`

`) +
    `
`
  );
}
function rm(e) {
  let [t, n] = e;
  return [
    `${Math.abs(n).toFixed(5)} ${n >= 0 ? `N` : `S`}`,
    `${Math.abs(t).toFixed(5)} ${t >= 0 ? `E` : `W`}`,
  ];
}
function im(e, t) {
  let n = {
    name: e.name,
    description:
      e.description ??
      `${e.name}, built from the real road with OpenStreetMap and open elevation data.`,
    tags: [
      `real road`,
      t.closed ? `circuit` : `point to point`,
      `street`,
      `osm`,
    ],
    geotags: rm(t.centre),
    country: e.country ?? ``,
    city: e.city ?? ``,
    length: String(Math.round(t.length)),
    width: String(Math.round(t.width)),
    pitboxes: String(t.pitboxes),
    run: t.closed ? `clockwise` : `A to B`,
    author: e.author ?? `AC Track Builder`,
    version: `1.0`,
  };
  return (
    JSON.stringify(n, null, 2) +
    `
`
  );
}
var am = 20;
function om(e) {
  let t = e.map((e) => e[0]),
    n = e.map((e) => e[1]),
    r = Math.min(...t),
    i = Math.max(...t),
    a = Math.min(...n),
    o = Math.max(...n),
    s = Math.max(i - r, o - a, 1),
    c = Math.max(1, s / 2008),
    l = Math.ceil((i - r) / c) + 40,
    u = Math.ceil((o - a) / c) + 40,
    d = -r + am * c,
    f = -a + am * c,
    p = new Rp(l, u);
  p.line(
    e.map(([e, t]) => [(e + d) / c, (t + f) / c]),
    8,
    [255, 255, 255, 255],
  );
  let m = [
    `[PARAMETERS]`,
    `WIDTH=${l}`,
    `HEIGHT=${u}`,
    `MARGIN=${am}`,
    `SCALE_FACTOR=${c.toFixed(6)}`,
    `X_OFFSET=${d.toFixed(4)}`,
    `Z_OFFSET=${f.toFixed(4)}`,
    `DRAWING_SIZE=10`,
    ``,
  ].join(`
`);
  return { png: p.png(), ini: m };
}
function sm(e, t, n, r) {
  let i = e.map((e) => e[0]),
    a = e.map((e) => e[1]),
    o = Math.min(...i),
    s = Math.max(...i),
    c = Math.min(...a),
    l = Math.max(...a),
    u = Math.min(
      (t - r * 2) / Math.max(1, s - o),
      (n - r * 2) / Math.max(1, l - c),
    ),
    d = (t - (s - o) * u) / 2,
    f = (n - (l - c) * u) / 2;
  return e.map(([e, t]) => [d + (e - o) * u, f + (t - c) * u]);
}
function cm(e) {
  let t = new Rp(512, 512),
    n = sm(e, 512, 512, 24);
  return (t.line(n, 10, [255, 255, 255, 255]), t.png());
}
function lm(e, t) {
  let n = new Rp(1024, 576, [24, 26, 32, 255]),
    r = sm(e, 1024, 576, 48);
  return (
    n.line(r, 14, [70, 74, 84, 255]),
    n.line(r, 6, [245, 196, 66, 255]),
    n.dot(r[0][0], r[0][1], 12, [80, 220, 120, 255]),
    t || n.dot(r[r.length - 1][0], r[r.length - 1][1], 12, [235, 80, 80, 255]),
    n.png()
  );
}
function um(e, t) {
  return [
    `${e.name}`,
    ``,
    `Install: copy this folder into assettocorsa/content/tracks/ (or drag the zip onto Content Manager).`,
    ``,
    `Data sources:`,
    `- Road network (c) OpenStreetMap contributors, ODbL. https://www.openstreetmap.org/copyright`,
    `- Routing by OSRM (project-osrm.org) on OpenStreetMap data.`,
    `- Elevation: Terrain Tiles on AWS Open Data (Mapzen/Tilezen), from SRTM, USGS 3DEP, GMTED and national datasets.`,
    t
      ? `- Aerial imagery: ${t}. For personal use only; do not redistribute this track.`
      : `- Terrain textures are procedural.`,
    ``,
    `Assetto Corsa is a trademark of Kunos Simulazioni. This track is not affiliated with or endorsed by Kunos.`,
    ``,
  ].join(`
`);
}
var dm = {
    "supercheap auto": [`#e2231a`, `#ffffff`],
    repco: [`#0b3b8c`, `#ffffff`],
    "bob jane t-marts": [`#ffd200`, `#141414`],
    penrite: [`#141414`, `#f5c400`],
    nulon: [`#0057a8`, `#ffffff`],
    ampol: [`#ffffff`, `#e4002b`],
    autobarn: [`#d71920`, `#ffffff`],
    coates: [`#ffcd00`, `#141414`],
    castrol: [`#00843d`, `#ffffff`],
    "shell v-power": [`#ffd500`, `#dd1d21`],
    racq: [`#003b71`, `#ffffff`],
    nrma: [`#003b71`, `#ffffff`],
    mobil: [`#ffffff`, `#0b4ea2`],
    valvoline: [`#00205b`, `#ffffff`],
    pirtek: [`#141414`, `#ffd100`],
    "gulf western oil": [`#0d2c6c`, `#f28c00`],
  },
  fm = `Supercheap Auto, Repco, Bob Jane T-Marts, Penrite, Nulon, Ampol, Autobarn, Coates, Castrol, Shell V-Power`;
function pm(e) {
  return e
    .split(`,`)
    .map((e) => e.trim())
    .filter(Boolean)
    .slice(0, 24)
    .map((e) => {
      let t = dm[e.toLowerCase()];
      if (t) return { name: e, bg: t[0], ink: t[1] };
      let n = 0;
      for (let t of e) n = (n * 31 + t.charCodeAt(0)) >>> 0;
      return { name: e, bg: `hsl(${n % 360}, 70%, 38%)`, ink: `#ffffff` };
    });
}
var mm = {
  name: `My road`,
  defaultWidth: 6.5,
  widthOverride: 0,
  spacing: 2,
  lineSmoothing: 4,
  elevationSmoothing: 15,
  vergeWidth: 1.5,
  corridor: 90,
  terrainStep: 3,
  terrainUnderRoad: 0.6,
  terrainBlend: 20,
  chunkSize: 200,
  wallOffset: 10,
  banking: !1,
  maxBank: 0.06,
  crown: 0,
  pitCount: 8,
  runUp: 60,
  runOff: 150,
  imageryZoom: 18,
  textureSize: 1024,
  demZoom: 14,
  horizon: 1500,
  horizonZoom: 16,
  trees: 1,
  maxTrees: Infinity,
  guardRails: !0,
  guidePosts: !0,
  buildings: !0,
  detectBuildings: !0,
  buildingRadius: 250,
  roadSurface: `auto`,
  markings: !0,
  sideStreets: !0,
  streetSigns: !0,
  landmarks: !0,
  traceRoads: !0,
  noTrace: [],
  kerbs: !0,
  proceduralGround95: !0,
  worldgenProps95: !0, grassGeometry95: !0, grassBudget95: 12000, vehicleEvidence95: [],
  detailShaders: !0,
  raceDress: !0,
  sponsors: fm,
};
function hm(e) {
  return { ...mm, ...e };
}
function gm(e) {
  let t = [0];
  for (let n = 1; n < e.length; n++)
    t.push(t[n - 1] + Math.hypot(e[n][0] - e[n - 1][0], e[n][1] - e[n - 1][1]));
  return t;
}
function _m(e, t = 0.05) {
  let n = [];
  for (let r of e) {
    let e = n[n.length - 1];
    (!e || Math.hypot(r[0] - e[0], r[1] - e[1]) > t) && n.push(r);
  }
  return n;
}
function vm(e, t) {
  let n = gm(e),
    r = n[n.length - 1],
    i = Math.max(1, Math.round(r / t)),
    a = r / i,
    o = [],
    s = 1;
  for (let t = 0; t <= i; t++) {
    let r = t * a;
    for (; s < e.length - 1 && n[s] < r;) s++;
    let i = (r - n[s - 1]) / (n[s] - n[s - 1] || 1),
      c = e[s - 1],
      l = e[s];
    o.push([c[0] + (l[0] - c[0]) * i, c[1] + (l[1] - c[1]) * i]);
  }
  return o;
}
function ym(e, t, n) {
  if (t < 0.5) return e.slice();
  let r = Math.ceil(t * 3),
    i = [];
  for (let e = -r; e <= r; e++) i.push(Math.exp(-(e * e) / (2 * t * t)));
  let a = e.length,
    o = Array(a);
  for (let t = 0; t < a; t++) {
    let s = 0,
      c = 0;
    for (let o = -r; o <= r; o++) {
      let l = t + o;
      if (n) l = ((l % a) + a) % a;
      else if (l < 0 || l >= a) continue;
      let u = i[o + r];
      ((s += e[l] * u), (c += u));
    }
    o[t] = s / c;
  }
  return o;
}
function bm(e, t, n, r) {
  let i = t / n,
    a = ym(
      e.map((e) => e[0]),
      i,
      r,
    ),
    o = ym(
      e.map((e) => e[1]),
      i,
      r,
    ),
    s = e.length;
  return e.map((e, t) => {
    if (r) return [a[t], o[t]];
    let n = Math.min(t, s - 1 - t),
      c = Math.min(1, n / Math.max(1, i * 2));
    return [e[0] + (a[t] - e[0]) * c, e[1] + (o[t] - e[1]) * c];
  });
}
function xm(e, t) {
  let n = e.length,
    r = gm(e),
    i = (e) => (t ? ((e % n) + n) % n : Math.max(0, Math.min(n - 1, e)));
  return e.map((a, o) => {
    let s = e[i(o - 1)],
      c = e[i(o + 1)],
      l = c[0] - s[0],
      u = c[1] - s[1],
      d = Math.hypot(l, u) || 1;
    ((l /= d), (u /= d));
    let f = 0;
    if (t || (o > 0 && o < n - 1)) {
      let e = a[0] - s[0],
        t = a[1] - s[1],
        n = c[0] - a[0],
        r = c[1] - a[1],
        i = e * r - t * n,
        o = Math.hypot(e, t),
        l = Math.hypot(n, r),
        u = Math.hypot(c[0] - s[0], c[1] - s[1]);
      o * l * u > 1e-9 && (f = (2 * i) / (o * l * u));
    }
    return { pos: a, tan: [l, u], left: [-u, l], curvature: f, s: r[o] };
  });
}
function Sm(e, t) {
  if (e.length < 3) return e.slice();
  let n = new Uint8Array(e.length);
  n[0] = n[e.length - 1] = 1;
  let r = [[0, e.length - 1]];
  for (; r.length;) {
    let [i, a] = r.pop(),
      [o, s] = e[i],
      [c, l] = e[a],
      u = c - o,
      d = l - s,
      f = Math.hypot(u, d) || 1e-9,
      p = -1,
      m = t;
    for (let t = i + 1; t < a; t++) {
      let n = Math.abs((e[t][0] - o) * d - (e[t][1] - s) * u) / f;
      n > m && ((m = n), (p = t));
    }
    p > 0 && ((n[p] = 1), r.push([i, p], [p, a]));
  }
  return e.filter((e, t) => n[t]);
}
function Cm(e, t, n) {
  let r = 1 / 0;
  for (let [i, a] of Tm(e, t)) {
    let e = wm(a - i),
      o = wm(n - i);
    if (o <= e) return 0;
    r = Math.min(r, (o - e) * t, (2 * Math.PI - o) * t);
  }
  return r;
}
var wm = (e) => ((e % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI);
function Tm(e, t) {
  return e.openings?.length
    ? e.openings
    : e.crossings.map((n) => [n - (e.w / 2 + 2) / t, n + (e.w / 2 + 2) / t]);
}
var Em = 0.02,
  Dm = 0.15,
  Om = 5,
  km = 60,
  Am = (e) => e.r + e.w / 2,
  jm = (e) => Math.max(1.5, e.r - e.w / 2);
function Mm(e, t) {
  return e.hc + Em * (e.r - t);
}
function Nm(e) {
  if (e.length < 3) return null;
  let t = e.reduce((e, t) => e + t[0], 0) / e.length,
    n = e.reduce((e, t) => e + t[1], 0) / e.length,
    r = 0,
    i = 0,
    a = 0,
    o = 0,
    s = 0,
    c = 0,
    l = 0;
  for (let [u, d] of e) {
    let e = u - t,
      f = d - n;
    ((r += e * e),
      (i += f * f),
      (a += e * f),
      (o += e * e * e),
      (s += f * f * f),
      (c += e * f * f),
      (l += f * e * e));
  }
  let u = r * i - a * a;
  if (Math.abs(u) < 1e-9) return null;
  let d = (o + c) / 2,
    f = (s + l) / 2,
    p = (d * i - f * a) / u,
    m = (f * r - d * a) / u,
    h = [p + t, m + n],
    g = Math.sqrt(p * p + m * m + (r + i) / e.length);
  return {
    c: h,
    r: g,
    rms: Math.sqrt(
      e.reduce(
        (e, t) => e + (Math.hypot(t[0] - h[0], t[1] - h[1]) - g) ** 2,
        0,
      ) / e.length,
    ),
  };
}
function Pm(e, t) {
  let n = 0;
  for (let r = 1; r < e.length; r++) {
    let i = Math.atan2(e[r - 1][1] - t[1], e[r - 1][0] - t[0]),
      a = Math.atan2(e[r][1] - t[1], e[r][0] - t[0]) - i;
    for (; a > Math.PI;) a -= 2 * Math.PI;
    for (; a < -Math.PI;) a += 2 * Math.PI;
    n += a;
  }
  return Math.abs(n);
}
function Fm(e, t, n) {
  let r = t.map((e) =>
      Object.assign(
        e.pts.map((e) => n.toLocal(e)),
        { lanes: e.lanes },
      ),
    ),
    i = [];
  for (let t of e) {
    let e = n.toLocal(t.location),
      a = t.arc.map((e) => n.toLocal(e)),
      o = null,
      s = r.filter((t) =>
        t.some((t) => Math.hypot(t[0] - e[0], t[1] - e[1]) < 40),
      ),
      c = s.flat().filter((t) => Math.hypot(t[0] - e[0], t[1] - e[1]) < 120),
      l = c.length >= 5 ? Nm(c) : null;
    if (l && l.r >= Om && l.r <= km && l.rms < 2) {
      let e = Math.max(0, ...s.map((e) => e.lanes ?? 0));
      o = { c: l.c, r: l.r, ...(e ? { lanes: e } : {}) };
    }
    if (!o && a.length >= 4) {
      let e = Nm(a);
      e &&
        e.r >= Om &&
        e.r <= km &&
        e.rms < 1.5 &&
        Pm(a, e.c) > Math.PI / 3 &&
        (o = e);
    }
    if (!o && a.length >= 2) {
      let [e, t] = a,
        n = t[0] - e[0],
        r = t[1] - e[1],
        i = Math.hypot(n, r) || 1;
      o = { c: [e[0] + (r / i) * 12, e[1] - (n / i) * 12], r: 12 };
    }
    o &&
      !i.some((e) => Math.hypot(e.c[0] - o.c[0], e.c[1] - o.c[1]) < 8) &&
      i.push(o);
  }
  return i;
}
function Im(e, t) {
  let n = Array(e.length).fill(!1);
  for (let { c: r, r: i } of t) {
    let t = Math.max(4, i * 0.35),
      a = e.slice();
    e.forEach((o, s) => {
      let c = Math.hypot(o[0] - r[0], o[1] - r[1]),
        l = a[Math.max(0, s - 2)],
        u = a[Math.min(a.length - 1, s + 2)],
        d = u[0] - l[0],
        f = u[1] - l[1],
        p = Math.hypot(d, f) || 1,
        m = Math.abs((d * (o[0] - r[0]) + f * (o[1] - r[1])) / (p * (c || 1)));
      Math.abs(c - i) < t &&
        c > 1e-6 &&
        m < 0.5 &&
        ((e[s] = [
          r[0] + ((o[0] - r[0]) / c) * i,
          r[1] + ((o[1] - r[1]) / c) * i,
        ]),
        (n[s] = !0));
    });
  }
  return n;
}
function Lm(e, t, n, r) {
  let i = Am(e),
    a = jm(e),
    o = Math.max(48, Math.ceil((2 * Math.PI * i) / 1.5)),
    s = (t, n, r) => [e.c[0] + Math.cos(n) * t, e.c[1] + Math.sin(n) * t, r],
    c = 2 * Math.PI * e.r,
    l = new Mf(),
    u = [a, e.r, i];
  for (let t = 0; t <= o; t++) {
    let n = (t / o) * 2 * Math.PI;
    u.forEach((r, i) => l.vertex(s(r, n, Mm(e, r)), i / 2, ((t / o) * c) / 24));
  }
  for (let e = 0; e < o; e++)
    for (let t = 0; t < 2; t++) {
      let n = e * 3 + t,
        r = n + 3;
      l.quad(n, n + 1, r + 1, r);
    }
  let d = new Mf(),
    f = Mm(e, a),
    p = Math.max(0.5, a - 0.3),
    m = [
      [a, f],
      [p, f + Dm],
      [p * 0.5, f + Dm + Math.min(0.8, a * 0.08)],
    ],
    h = d.vertex([e.c[0], e.c[1], f + Dm + Math.min(1, a * 0.1)], 0.5, 0.5);
  for (let e = 0; e <= o; e++) {
    let t = (e / o) * 2 * Math.PI;
    for (let [e, n] of m) {
      let r = s(e, t, n);
      d.vertex(r, r[0] / 8, -r[1] / 8);
    }
  }
  for (let e = 0; e < o; e++) {
    let t = 1 + e * 3,
      n = t + 3;
    for (let e = 0; e < 2; e++) d.quad(t + e, n + e, n + e + 1, t + e + 1);
    d.tri(t + 2, n + 2, h);
  }
  let g = new Mf(),
    _ = 0.5,
    v = (t) => Cm(e, i, t),
    y = i + n.vergeWidth,
    b = Mm(e, i),
    x = [];
  if (e.kerbed) {
    let e = new Mf(),
      n = new Mf(),
      r = (t) => [
        { mb: e, p: [i, b], q: [i + 0.3 * t, b - 0.03 * t] },
        {
          mb: n,
          p: [i + 0.3 * t, b - 0.03 * t],
          q: [i + 0.35 * t, b + Dm * t],
        },
        { mb: n, p: [i + 0.35 * t, b + Dm * t], q: [i + 0.5 * t, b + Dm * t] },
        {
          mb: g,
          p: [i + 0.5 * t, b + Dm * t],
          q: [y, b + 0.16999999999999998 * t - 0.2 * (1 - t)],
        },
        {
          mb: g,
          p: [y, b + 0.16999999999999998 * t - 0.2 * (1 - t)],
          q: [y, b + 0.16999999999999998 * t - 1],
        },
      ];
    for (let e = 0; e < o; e++) {
      let t = (e / o) * 2 * Math.PI,
        n = ((e + 1) / o) * 2 * Math.PI,
        a = Math.max(0, Math.min(1, (v(t) - _) / 2)),
        c = Math.max(0, Math.min(1, (v(n) - _) / 2));
      if (a === 0 && c === 0) continue;
      let l = r(a),
        u = r(c);
      l.forEach((e, r) => {
        let a = u[r],
          o = (t * i) / 3,
          c = (n * i) / 3,
          l = e.mb.vertexCount;
        (e.mb.vertex(s(e.p[0], t, e.p[1]), 0, o),
          e.mb.vertex(s(e.q[0], t, e.q[1]), 1, o),
          e.mb.vertex(s(a.q[0], n, a.q[1]), 1, c),
          e.mb.vertex(s(a.p[0], n, a.p[1]), 0, c),
          e.mb.quad(l, l + 1, l + 2, l + 3));
      });
    }
    (e.indices.length && x.push(e.toKn5(`1ROAD_RBGUTTER${t}`, `concrete`)),
      n.indices.length && x.push(n.toKn5(`1KERB_RB${t}`, `concrete`)));
  } else
    for (let e = 0; e < o; e++) {
      let t = (e / o) * 2 * Math.PI,
        n = ((e + 1) / o) * 2 * Math.PI;
      if (v(t) < _ || v(n) < _) continue;
      let r = b - 0.2,
        a = g.vertexCount;
      (g.vertex(s(i, t, b), 1, 0),
        g.vertex(s(y, t, r), 0.1, 0),
        g.vertex(s(y, n, r), 0.1, 1),
        g.vertex(s(i, n, b), 1, 1),
        g.vertex(s(y, t, r - 0.8), 0, 0),
        g.vertex(s(y, n, r - 0.8), 0, 1),
        g.quad(a, a + 1, a + 2, a + 3),
        g.quad(a + 1, a + 4, a + 5, a + 2));
    }
  return {
    road: l.toKn5(`1ROAD_RB${t}`, r),
    island: d.toKn5(`1GRASS_RBISLAND${t}`, `grass`),
    verge: g.toKn5(`1GRASS_RBVERGE${t}`, e.kerbed ? `grass` : `verge`),
    kerb: x,
  };
}
var Rm = { dash: 0.6, gap: 0.6, width: 0.3 },
  zm = { dash: 3, gap: 6, width: 0.1 },
  Bm = 0.015;
function Vm(e, t) {
  let n = Am(e),
    r = jm(e),
    i = new Mf(),
    a = (t, n, r, a) => {
      let o = Math.max(1, Math.ceil(((a - r) * n) / 1)),
        s = i.vertexCount;
      for (let s = 0; s <= o; s++) {
        let c = r + ((a - r) * s) / o;
        for (let r of [t, n])
          i.vertex(
            [e.c[0] + Math.cos(c) * r, e.c[1] + Math.sin(c) * r, Mm(e, r) + Bm],
            0,
            0,
          );
      }
      for (let e = 0; e < o; e++) {
        let t = s + e * 2,
          n = t + 2;
        i.quad(t, t + 1, n + 1, n);
      }
    },
    o = (e, t, n, r, i, o) => {
      for (let s = 0; s + i <= r + 1e-6; s += i + o)
        a(e - t / 2, e + t / 2, n + s / e, n + (s + i) / e);
    };
  for (let t = 1; t < e.lanes; t++) {
    let i = r + ((n - r) * t) / e.lanes,
      a = 2 * Math.PI * i,
      s = zm.dash + zm.gap;
    o(i, zm.width, 0, Math.floor(a / s) * s - zm.gap, zm.dash, zm.gap);
  }
  let s = Tm(e, n)
      .map(([e, t]) => ({ a0: wm(e), span: wm(t - e) }))
      .sort((e, t) => e.a0 - t.a0),
    c = [];
  for (let e of s) {
    let t = c[c.length - 1];
    t && e.a0 <= t.a0 + t.span
      ? (t.span = Math.max(t.span, e.a0 + e.span - t.a0))
      : c.push({ ...e });
  }
  let l = 2.5 / n;
  for (let { a0: e, span: t } of c) {
    let r = (t / 2 - l) * n - 0.3;
    r < 2 || o(n - Rm.width / 2 - 0.05, Rm.width, e + l, r, Rm.dash, Rm.gap);
  }
  return i.indices.length
    ? i.toKn5(`MARKINGS_RB${t}`, `paint`, { castShadows: !1 })
    : null;
}
function Hm(e, t, n, r) {
  if (n.wallOffset <= 0) return null;
  let i = Am(e) + Math.max(n.vergeWidth + 1, n.wallOffset),
    a = Math.max(32, Math.ceil((2 * Math.PI * i) / 3)),
    o = (e.w / 2 + Math.max(n.vergeWidth + 1, n.wallOffset)) / i,
    s = (t) =>
      e.crossings.some((e) => {
        let n = Math.abs(t - e) % (2 * Math.PI);
        return (n > Math.PI && (n = 2 * Math.PI - n), n < o);
      }),
    c = new Mf();
  for (let t = 0; t < a; t++) {
    let n = (t / a) * 2 * Math.PI,
      o = ((t + 1) / a) * 2 * Math.PI;
    if (s(n) || s(o)) continue;
    let l = [e.c[0] + Math.cos(n) * i, e.c[1] + Math.sin(n) * i],
      u = [e.c[0] + Math.cos(o) * i, e.c[1] + Math.sin(o) * i],
      d = Math.min(e.hc, r(...l), r(...u)) - 5,
      f = Math.max(e.hc, r(...l), r(...u)) + 4;
    for (let e of [!1, !0]) {
      let t = c.vertexCount;
      (c.vertex([l[0], l[1], d], 0, 1),
        c.vertex([u[0], u[1], d], 1, 1),
        c.vertex([u[0], u[1], f], 1, 0),
        c.vertex([l[0], l[1], f], 0, 0),
        e ? c.quad(t, t + 3, t + 2, t + 1) : c.quad(t, t + 1, t + 2, t + 3));
    }
  }
  return c.indices.length
    ? c.toKn5(`1WALL_RB${t}`, `wall`, { renderable: !1, castShadows: !1 })
    : null;
}
function Um(e) {
  let t = e[0],
    n = e[e.length - 1];
  return e.length > 3 && Math.hypot(t[0] - n[0], t[1] - n[1]) < 30;
}
function Wm(e, t, n, r = []) {
  let i = _m(e);
  if (i.length < 2) throw Error(`Route has fewer than two distinct points`);
  let a = Um(i);
  a && (i = i.slice(0, -1).concat([i[0]]));
  let o = vm(i, 1);
  a && (o = o.slice(0, -1));
  let s = Im(o, r),
    c = o.map((e) => [e[0], e[1]]);
  if (((o = bm(o, t.lineSmoothing, 1, a)), s.some(Boolean))) {
    let e = Math.max(1, t.lineSmoothing * 2),
      n = Gm(s, a);
    o = o.map((t, r) => {
      let i = Math.min(1, n[r] / e);
      return [c[r][0] + (t[0] - c[r][0]) * i, c[r][1] + (t[1] - c[r][1]) * i];
    });
  }
  a && o.push(o[0]);
  let l = vm(o, t.spacing);
  a && (l = l.slice(0, -1));
  let u = xm(l, a),
    d = a
      ? u[u.length - 1].s +
        Math.hypot(l[0][0] - l[l.length - 1][0], l[0][1] - l[l.length - 1][1])
      : u[u.length - 1].s,
    f = u.map((e) => {
      if (t.widthOverride > 0) return t.widthOverride;
      let r = n?.(e.pos[0], e.pos[1]);
      return r && r > 2 && r < 30 ? r : t.defaultWidth;
    });
  f = ym(f, 20 / t.spacing, a);
  let p = ym(
      u.map((e) => e.curvature),
      8 / t.spacing,
      a,
    ),
    m = t.banking
      ? ym(
          p.map((e) => -Math.max(-t.maxBank, Math.min(t.maxBank, e * 3))),
          10 / t.spacing,
          a,
        )
      : u.map(() => 0),
    h = u.map((e, t) => ({
      ...e,
      curvature: p[t],
      width: f[t],
      h: 0,
      bank: m[t],
    }));
  return { closed: a, samples: h, length: d, roundabouts: qm(h, r, a, d) };
}
function Gm(e, t) {
  let n = e.length,
    r = e.map((e) => (e ? 0 : 1 / 0));
  for (let e = 0; e < (t ? 2 : 1); e++) {
    for (let e = 0; e < n; e++) {
      let i = e > 0 ? r[e - 1] : t ? r[n - 1] : 1 / 0;
      r[e] = Math.min(r[e], i + 1);
    }
    for (let e = n - 1; e >= 0; e--) {
      let i = e < n - 1 ? r[e + 1] : t ? r[0] : 1 / 0;
      r[e] = Math.min(r[e], i + 1);
    }
  }
  return r;
}
var Km = 4.6;
function qm(e, t, n, r) {
  let i = [];
  for (let { c: a, r: o, lanes: s } of t) {
    let t = e.map(
      (e) => Math.abs(Math.hypot(e.pos[0] - a[0], e.pos[1] - a[1]) - o) < 1,
    );
    if (!t.some(Boolean)) continue;
    let c = t.map((e, t) => (e ? t : -1)).filter((e) => e >= 0),
      l = Math.max(7, (s ?? 0) >= 2 ? s * Km : 0, ...c.map((t) => e[t].width)),
      u = s ?? (l >= 9.5 ? 2 : 1),
      d = o + l / 2;
    for (let t of c) ((e[t].width = l), (e[t].bank = 0));
    let f = [];
    for (let t = 0; t < e.length; t++) {
      let r = t + 1 < e.length ? t + 1 : n ? 0 : -1;
      if (r < 0) break;
      let i = Math.hypot(e[t].pos[0] - a[0], e[t].pos[1] - a[1]),
        o = Math.hypot(e[r].pos[0] - a[0], e[r].pos[1] - a[1]);
      (i - d) * (o - d) <= 0 &&
        f.push(Math.atan2(e[t].pos[1] - a[1], e[t].pos[0] - a[0]));
    }
    let p = e[c[0]].s,
      m = e[c[c.length - 1]].s;
    i.push({
      c: a,
      r: o,
      w: l,
      lanes: u,
      hc: 0,
      sIn: p,
      sOut: Math.min(r, m),
      crossings: f,
    });
  }
  return i;
}
function Jm(e, t, n, r = 0) {
  return e.roundabouts.find(
    (e) => Math.hypot(t - e.c[0], n - e.c[1]) < e.r + e.w / 2 + r,
  );
}
function Ym(e, t, n, profile) {
  let r = ym(
    profile ?? e.samples.map((e) => t(e.pos[0], e.pos[1])),
    n.elevationSmoothing / n.spacing,
    e.closed,
  );
  e.samples.forEach((e, t) => (e.h = r[t]));
  for (let n of e.roundabouts) {
    n.hc = t(n.c[0], n.c[1]);
    let r = n.r + n.w / 2;
    for (let t of e.samples) {
      let e = Math.hypot(t.pos[0] - n.c[0], t.pos[1] - n.c[1]),
        i = Mm(n, Math.max(n.r - n.w / 2, Math.min(r, e))),
        a = Math.min(1, Math.max(0, (e - r) / 30)),
        o = 1 - a * a * (3 - 2 * a);
      t.h += (i - t.h) * o;
    }
  }
}
function Xm(e, t, n) {
  let r = e.width / 2,
    i = Math.max(-r, Math.min(r, t));
  return e.h + e.bank * i - n * Math.abs(i);
}
var Zm = class {
    plan;
    cell;
    cells = new Map();
    constructor(e, t = 25) {
      ((this.plan = e), (this.cell = t));
      let n = this.segmentCount;
      for (let e = 0; e < n; e++) {
        let [n, r] = this.ends(e),
          i = Math.floor(Math.min(n[0], r[0]) / t),
          a = Math.floor(Math.max(n[0], r[0]) / t),
          o = Math.floor(Math.min(n[1], r[1]) / t),
          s = Math.floor(Math.max(n[1], r[1]) / t);
        for (let t = i; t <= a; t++)
          for (let n = o; n <= s; n++) {
            let r = t + `,` + n,
              i = this.cells.get(r);
            (i || this.cells.set(r, (i = [])), i.push(e));
          }
      }
    }
    get segmentCount() {
      let e = this.plan.samples.length;
      return this.plan.closed ? e : e - 1;
    }
    ends(e) {
      let t = this.plan.samples;
      return [t[e].pos, t[(e + 1) % t.length].pos];
    }
    nearest(e, t, n, r) {
      let i = this.cell,
        a = Math.ceil(n / i),
        o = Math.floor(e / i),
        s = Math.floor(t / i),
        c = null,
        l = n * n,
        u = new Set();
      for (let n = 0; n <= a && !(c && (n - 1) * i > Math.sqrt(l)); n++)
        for (let i = o - n; i <= o + n; i++)
          for (let a = s - n; a <= s + n; a++) {
            if (Math.max(Math.abs(i - o), Math.abs(a - s)) !== n) continue;
            let d = this.cells.get(i + `,` + a);
            if (d)
              for (let n of d) {
                if (u.has(n) || (u.add(n), r?.(n))) continue;
                let [i, a] = this.ends(n),
                  o = a[0] - i[0],
                  s = a[1] - i[1],
                  d = o * o + s * s || 1e-12,
                  f = Math.max(
                    0,
                    Math.min(1, ((e - i[0]) * o + (t - i[1]) * s) / d),
                  ),
                  p = i[0] + o * f,
                  m = i[1] + s * f,
                  h = (e - p) ** 2 + (t - m) ** 2;
                if (h < l) {
                  l = h;
                  let r = Math.sqrt(d),
                    a = (o * (t - i[1]) - s * (e - i[0])) / r;
                  c = { dist: Math.sqrt(h), seg: n, frac: f, t: a };
                }
              }
          }
      return c;
    }
    at(e) {
      let t = this.plan.samples,
        n = t[e.seg],
        r = t[(e.seg + 1) % t.length],
        i = e.frac,
        a = e.t >= 0 ? 0 : 1,
        o = n.kerb?.[a] ?? 0,
        s = r.kerb?.[a] ?? 0;
      return {
        h: n.h + (r.h - n.h) * i,
        bank: n.bank + (r.bank - n.bank) * i,
        width: n.width + (r.width - n.width) * i,
        kerb: o + (s - o) * i,
      };
    }
  },
  Qm = 10,
  $m = 4,
  eh = 2;
function th(e, t) {
  return Math.hypot(t[0] - e[0], t[1] - e[1]);
}
function nh(e, t) {
  let n = th(e, t) || 1;
  return [(t[0] - e[0]) / n, (t[1] - e[1]) / n];
}
function rh(e, t) {
  let n = 0;
  for (let r = e.length - 1; r > 0; r--) {
    let i = th(e[r], e[r - 1]);
    if (n + i >= t) {
      let a = (t - n) / i;
      return [
        e[r][0] + (e[r - 1][0] - e[r][0]) * a,
        e[r][1] + (e[r - 1][1] - e[r][1]) * a,
      ];
    }
    n += i;
  }
  return e[0];
}
function ih(e, t, n) {
  let r = [],
    i = e[e.length - 1],
    a = nh(rh(e, Math.min(15, ah(e))), i),
    o = 0,
    s = new Set(),
    c = Qm;
  for (; o < n - 1e-6;) {
    let e = null;
    for (let n of t)
      if (!s.has(n))
        for (let t = 1; t < n.length; t++) {
          let r = n[t - 1],
            o = n[t],
            s = th(r, o);
          if (s < 1e-6) continue;
          let l = Math.max(
              0,
              Math.min(
                1,
                ((i[0] - r[0]) * (o[0] - r[0]) +
                  (i[1] - r[1]) * (o[1] - r[1])) /
                  (s * s),
              ),
            ),
            u = Math.hypot(
              i[0] - (r[0] + (o[0] - r[0]) * l),
              i[1] - (r[1] + (o[1] - r[1]) * l),
            );
          if (u > c) continue;
          let d = nh(r, o),
            f = d[0] * a[0] + d[1] * a[1];
          if (Math.abs(f) < 0.8) continue;
          let p = u + (1 - Math.abs(f)) * 20;
          (!e || p < e.score) &&
            (e = { line: n, seg: t, f: l, fwd: f > 0, score: p });
        }
    if (!e) break;
    s.add(e.line);
    let { line: l, seg: u, f: d, fwd: f } = e,
      p = l[u - 1],
      m = l[u],
      h = [[p[0] + (m[0] - p[0]) * d, p[1] + (m[1] - p[1]) * d]];
    if (f) for (let e = u; e < l.length; e++) h.push(l[e]);
    else for (let e = u - 1; e >= 0; e--) h.push(l[e]);
    let g = i;
    for (let e of h) {
      let t = th(g, e);
      if (!(t < 1e-6)) {
        if (o + t >= n) {
          let i = (n - o) / t,
            s = [g[0] + (e[0] - g[0]) * i, g[1] + (e[1] - g[1]) * i];
          ((a = nh(g, s)), r.push(s), (o = n), (g = s));
          break;
        }
        ((a = nh(g, e)), r.push(e), (o += t), (g = e));
      }
    }
    ((i = g), (c = $m));
  }
  for (let e = eh; o < n - 1e-6; e += eh) {
    let e = Math.min(eh, n - o);
    ((i = [i[0] + a[0] * e, i[1] + a[1] * e]), r.push(i), (o += e));
  }
  return r;
}
function ah(e) {
  let t = 0;
  for (let n = 1; n < e.length; n++) t += th(e[n - 1], e[n]);
  return t;
}
function oh(e, t, n, r) {
  let i = n > 0 ? ih(e.slice().reverse(), t, n).reverse() : [],
    a = r > 0 ? ih(e, t, r) : [],
    o = [...i, ...e, ...a],
    s = ah([...i, e[0]]);
  return { path: o, startAt: s, finishAt: s + ah(e) };
}
var sh =
  /^1(KERB|GRASS_STRIP|ROAD_GUTTER|STREET_GUTTER|STREET_PATH|STREET_DRIVE|WALL_RAIL|WALL_FENCE)/;
function ch(e, t, n = 0.15) {
  return (r, i) => {
    let a = t.nearest(r, i, 25);
    return a && a.dist < t.at(a).width / 2 - n
      ? !0
      : e.roundabouts.some((e) => {
          let t = Math.hypot(r - e.c[0], i - e.c[1]);
          return t > jm(e) && t < Am(e) - n;
        });
  };
}
function lh(e, t) {
  let n = e.positions,
    r = e.indices,
    i = [],
    a = 0;
  for (let e = 0; e < r.length; e += 3) {
    let o = r[e] * 3,
      s = r[e + 1] * 3,
      c = r[e + 2] * 3;
    t((n[o] + n[s] + n[c]) / 3, -(n[o + 2] + n[s + 2] + n[c + 2]) / 3)
      ? a++
      : i.push(r[e], r[e + 1], r[e + 2]);
  }
  return a
    ? i.length
      ? { node: { ...e, indices: Uint16Array.from(i) }, dropped: a }
      : { node: null, dropped: a }
    : { node: e, dropped: a };
}
function uh(e, t) {
  let n = 0,
    r = [];
  for (let i of e) {
    if (!sh.test(i.name)) {
      r.push(i);
      continue;
    }
    let e = lh(i, t);
    ((n += e.dropped), e.node && r.push(e.node));
  }
  return { nodes: r, dropped: n };
}
var dh = new Set(),
  fh = !1;
function ph(e, t, n = 2) {
  let r = t && t.length,
    i = r ? t[0] * n : e.length;
  dh.size && dh.clear();
  let a = mh(e, 0, i, n, !0),
    o = [];
  if (!a || a.next === a.prev) return o;
  let s = 0,
    c = 0,
    l = 0;
  if ((r && (a = Sh(e, t, a, n)), e.length > 80 * n)) {
    ((s = e[0]), (c = e[1]));
    let t = s,
      r = c;
    for (let a = n; a < i; a += n) {
      let n = e[a],
        i = e[a + 1];
      (n < s && (s = n), i < c && (c = i), n > t && (t = n), i > r && (r = i));
    }
    ((l = Math.max(t - s, r - c)), (l = l === 0 ? 0 : 32767 / l));
  }
  return (gh(a, o, s, c, l), o);
}
function mh(e, t, n, r, i) {
  let a = null;
  if (i === og(e, t, n, r) > 0)
    for (let i = t; i < n; i += r) a = rg((i / r) | 0, e[i], e[i + 1], a);
  else
    for (let i = n - r; i >= t; i -= r) a = rg((i / r) | 0, e[i], e[i + 1], a);
  return (a && Xh(a, a.next) && (ig(a), (a = a.next)), a);
}
function hh(e, t = e) {
  let n = t === e,
    r = e,
    i;
  do
    ((i = !1),
      r !== r.next &&
      (dh.size === 0 || !dh.has(r)) &&
      (Xh(r, r.next) || Yh(r.prev, r, r.next) === 0)
        ? ((n || r === t) && (t = r.prev),
          (fh = !0),
          ig(r),
          (r = r.prev),
          (i = !0))
        : (n || r !== t) && ((r = r.next), (i = !n)));
  while (i || r !== t);
  return t;
}
function gh(e, t, n, r, i) {
  i && Hh(e, n, r, i);
  let a = e,
    o = !1;
  for (; e.prev !== e.next;) {
    let s = e.prev,
      c = e.next;
    if (Yh(s, e, c) < 0 && (i ? vh(e, n, r, i) : _h(e)))
      (t.push(s.i, e.i, c.i), ig(e), (e = c), (a = c));
    else if (((e = c), e === a)) {
      if (((fh = !1), (e = hh(e)), fh)) {
        a = e;
        continue;
      }
      if (!o) {
        ((e = yh(e, t)), (a = e), (o = !0));
        continue;
      }
      bh(e, t, n, r, i);
      break;
    }
  }
}
function _h(e) {
  let t = e.prev,
    n = e,
    r = e.next,
    i = t.x,
    a = n.x,
    o = r.x,
    s = t.y,
    c = n.y,
    l = r.y,
    u = Math.min(i, a, o),
    d = Math.min(s, c, l),
    f = Math.max(i, a, o),
    p = Math.max(s, c, l),
    m = r.next;
  for (; m !== t;) {
    if (
      m.x >= u &&
      m.x <= f &&
      m.y >= d &&
      m.y <= p &&
      (i !== m.x || s !== m.y) &&
      qh(i, s, a, c, o, l, m.x, m.y) &&
      Yh(m.prev, m, m.next) >= 0
    )
      return !1;
    m = m.next;
  }
  return !0;
}
function vh(e, t, n, r) {
  let i = e.prev,
    a = e,
    o = e.next,
    s = i.x,
    c = a.x,
    l = o.x,
    u = i.y,
    d = a.y,
    f = o.y,
    p = Math.min(s, c, l),
    m = Math.min(u, d, f),
    h = Math.max(s, c, l),
    g = Math.max(u, d, f),
    _ = Gh(p, m, t, n, r),
    v = Gh(h, g, t, n, r),
    y = e.prevZ;
  for (; y && y.z >= _;) {
    if (
      y.x >= p &&
      y.x <= h &&
      y.y >= m &&
      y.y <= g &&
      y !== o &&
      (s !== y.x || u !== y.y) &&
      qh(s, u, c, d, l, f, y.x, y.y) &&
      Yh(y.prev, y, y.next) >= 0
    )
      return !1;
    y = y.prevZ;
  }
  let b = e.nextZ;
  for (; b && b.z <= v;) {
    if (
      b.x >= p &&
      b.x <= h &&
      b.y >= m &&
      b.y <= g &&
      b !== o &&
      (s !== b.x || u !== b.y) &&
      qh(s, u, c, d, l, f, b.x, b.y) &&
      Yh(b.prev, b, b.next) >= 0
    )
      return !1;
    b = b.nextZ;
  }
  return !0;
}
function yh(e, t) {
  let n = e,
    r = !1;
  do {
    let i = n.prev,
      a = n.next.next;
    (Zh(i, n, n.next, a, !1) &&
      eg(i, a) &&
      eg(a, i) &&
      (t.push(i.i, n.i, a.i), ig(n), ig(n.next), (n = e = a), (r = !0)),
      (n = n.next));
  } while (n !== e);
  return r ? hh(n) : n;
}
function bh(e, t, n, r, i) {
  let a = e;
  do {
    let e = a.next.next;
    for (; e !== a.prev;) {
      if (a.i !== e.i && Jh(a, e)) {
        let o = ng(a, e);
        ((a = hh(a, a.next)),
          (o = hh(o, o.next)),
          gh(a, t, n, r, i),
          gh(o, t, n, r, i));
        return;
      }
      e = e.next;
    }
    a = a.next;
  } while (a !== e);
}
var xh = !1;
function Sh(e, t, n, r) {
  let i = [];
  for (let n = 0, a = t.length; n < a; n++) {
    let o = mh(e, t[n] * r, n < a - 1 ? t[n + 1] * r : e.length, r, !1);
    (o === o.next && dh.add(o), i.push(Kh(o)));
  }
  (i.sort(Ch), Ah(e.length / r, t.length), jh(n, n), (xh = !0));
  for (let e = 0; e < i.length; e++) n = wh(i[e], n);
  return ((xh = !1), hh(n));
}
function Ch(e, t) {
  return (
    e.x - t.x ||
    e.y - t.y ||
    (e.next.y - e.y) / (e.next.x - e.x) - (t.next.y - t.y) / (t.next.x - t.x)
  );
}
function wh(e, t) {
  let n = Fh(e, t);
  if (!n) return t;
  let r = ng(n, e),
    i = r.next;
  return (jh(n, i.next), hh(r, r.next), hh(n, n.next));
}
var Th = 16,
  Eh = new Float64Array(),
  Dh = 0,
  Oh = [],
  kh = [];
function Ah(e, t) {
  let n = Math.ceil((e + 2 * t) / Th) + t + 2;
  (Eh.length < n * 4 && (Eh = new Float64Array(n * 4)), (Dh = 0));
}
function jh(e, t) {
  let n = e;
  do {
    let e = Dh++;
    Oh[e] = n;
    let r = n.x,
      i = n.y,
      a = n.x,
      o = n.y,
      s = 0;
    do {
      let t = n.next;
      ((n.z = e),
        t.x < r && (r = t.x),
        t.x > a && (a = t.x),
        t.y < i && (i = t.y),
        t.y > o && (o = t.y),
        (n = t));
    } while (++s < Th && n !== t);
    kh[e] = n;
    let c = e * 4;
    ((Eh[c] = r), (Eh[c + 1] = i), (Eh[c + 2] = a), (Eh[c + 3] = o));
  } while (n !== t);
}
function Mh(e, t) {
  let n = e.z * 4;
  (t.x < Eh[n] && (Eh[n] = t.x),
    t.y < Eh[n + 1] && (Eh[n + 1] = t.y),
    t.x > Eh[n + 2] && (Eh[n + 2] = t.x),
    t.y > Eh[n + 3] && (Eh[n + 3] = t.y));
}
function Nh(e) {
  let t = kh[e];
  for (; t.prev.next !== t;) t = t.next;
  return ((kh[e] = t), t);
}
function Ph(e) {
  let t = Oh[e];
  for (; t.prev.next !== t;) t = t.next;
  return ((Oh[e] = t), t);
}
function Fh(e, t) {
  let n = t,
    r = e.x,
    i = e.y,
    a = -1 / 0,
    o;
  if (Xh(e, n)) return n;
  for (let t = 0, s = 0; t < Dh; t++, s += 4) {
    if (i < Eh[s + 1] || i > Eh[s + 3] || Eh[s] > r || Eh[s + 2] <= a) continue;
    let c = Nh(t);
    n = Ph(t);
    do {
      if (n.prev.next === n) {
        if (Xh(e, n.next)) return n.next;
        if (i <= n.y && i >= n.next.y && n.next.y !== n.y) {
          let e = n.x + ((i - n.y) * (n.next.x - n.x)) / (n.next.y - n.y);
          if (
            e <= r &&
            e > a &&
            ((a = e), (o = n.x < n.next.x ? n : n.next), e === r)
          )
            return o;
        }
      }
      n = n.next;
    } while (n !== c);
  }
  if (!o) return null;
  let s = o.x,
    c = o.y,
    l = Math.min(i, c),
    u = Math.max(i, c),
    d = 1 / 0;
  for (let t = 0, f = 0; t < Dh; t++, f += 4) {
    if (Eh[f + 2] < s || Eh[f] > r || Eh[f + 3] < l || Eh[f + 1] > u) continue;
    let p = Nh(t);
    n = Ph(t);
    do {
      if (
        n.prev.next === n &&
        r >= n.x &&
        n.x >= s &&
        r !== n.x &&
        qh(i < c ? r : a, i, s, c, i < c ? a : r, i, n.x, n.y)
      ) {
        let t = Math.abs(i - n.y) / (r - n.x);
        (eg(n, e) || (n.y === i && n.next.y === i && n.next.x > r)) &&
          (t < d || (t === d && (n.x > o.x || (n.x === o.x && Ih(o, n))))) &&
          ((o = n), (d = t));
      }
      n = n.next;
    } while (n !== p);
  }
  return o;
}
function Ih(e, t) {
  return Yh(e.prev, e, t.prev) < 0 && Yh(t.next, e, e.next) < 0;
}
var Lh = [],
  Rh = [],
  zh = new Uint32Array(),
  Bh = new Uint32Array(),
  Vh = new Uint32Array(256);
function Hh(e, t, n, r) {
  let i = e,
    a = 0;
  do ((i.z = Gh(i.x, i.y, t, n, r)), (Lh[a++] = i), (i = i.next));
  while (i !== e);
  Uh(a);
  let o = null;
  for (let e = 0; e < a; e++) {
    let t = Lh[e];
    ((t.prevZ = o), o && (o.nextZ = t), (o = t));
  }
  ((o.nextZ = null), Lh.fill(null, 0, a), Rh.fill(null, 0, a));
}
function Uh(e) {
  if (e <= 32)
    for (let t = 1; t < e; t++) {
      let e = Lh[t],
        n = e.z,
        r = t - 1;
      for (; r >= 0 && Lh[r].z > n;) ((Lh[r + 1] = Lh[r]), r--);
      Lh[r + 1] = e;
    }
  else {
    zh.length < e &&
      ((zh = new Uint32Array(e)), (Bh = new Uint32Array(e)), (Rh = Array(e)));
    for (let t = 0; t < e; t++) zh[t] = Lh[t].z;
    (Wh(e, Lh, zh, Rh, Bh, 0),
      Wh(e, Rh, Bh, Lh, zh, 8),
      Wh(e, Lh, zh, Rh, Bh, 16),
      Wh(e, Rh, Bh, Lh, zh, 24));
  }
}
function Wh(e, t, n, r, i, a) {
  Vh.fill(0);
  for (let t = 0; t < e; t++) Vh[(n[t] >>> a) & 255]++;
  let o = 0;
  for (let e = 0; e < 256; e++) {
    let t = Vh[e];
    ((Vh[e] = o), (o += t));
  }
  for (let o = 0; o < e; o++) {
    let e = n[o],
      s = Vh[(e >>> a) & 255]++;
    ((r[s] = t[o]), (i[s] = e));
  }
}
function Gh(e, t, n, r, i) {
  return (
    (e = ((e - n) * i) | 0),
    (t = ((t - r) * i) | 0),
    (e = (e | (e << 8)) & 16711935),
    (e = (e | (e << 4)) & 252645135),
    (e = (e | (e << 2)) & 858993459),
    (e = (e | (e << 1)) & 1431655765),
    (t = (t | (t << 8)) & 16711935),
    (t = (t | (t << 4)) & 252645135),
    (t = (t | (t << 2)) & 858993459),
    (t = (t | (t << 1)) & 1431655765),
    e | (t << 1)
  );
}
function Kh(e) {
  let t = e,
    n = e;
  do ((t.x < n.x || (t.x === n.x && t.y < n.y)) && (n = t), (t = t.next));
  while (t !== e);
  return n;
}
function qh(e, t, n, r, i, a, o, s) {
  return (
    (i - o) * (t - s) >= (e - o) * (a - s) &&
    (e - o) * (r - s) >= (n - o) * (t - s) &&
    (n - o) * (a - s) >= (i - o) * (r - s)
  );
}
function Jh(e, t) {
  let n = Xh(e, t) && Yh(e.prev, e, e.next) > 0 && Yh(t.prev, t, t.next) > 0;
  return (
    e.next.i !== t.i &&
    (n ||
      (eg(e, t) &&
        eg(t, e) &&
        (Yh(e.prev, e, t.prev) !== 0 || Yh(e, t.prev, t) !== 0))) &&
    !$h(e, t) &&
    (n || tg(e, t))
  );
}
function Yh(e, t, n) {
  return (t.y - e.y) * (n.x - t.x) - (t.x - e.x) * (n.y - t.y);
}
function Xh(e, t) {
  return e.x === t.x && e.y === t.y;
}
function Zh(e, t, n, r, i = !0) {
  let a = Yh(e, t, n),
    o = Yh(e, t, r),
    s = Yh(n, r, e),
    c = Yh(n, r, t);
  return ((a > 0 && o < 0) || (a < 0 && o > 0)) &&
    ((s > 0 && c < 0) || (s < 0 && c > 0))
    ? !0
    : i
      ? !!(
          (a === 0 && Qh(e, n, t)) ||
          (o === 0 && Qh(e, r, t)) ||
          (s === 0 && Qh(n, e, r)) ||
          (c === 0 && Qh(n, t, r))
        )
      : !1;
}
function Qh(e, t, n) {
  return (
    t.x <= Math.max(e.x, n.x) &&
    t.x >= Math.min(e.x, n.x) &&
    t.y <= Math.max(e.y, n.y) &&
    t.y >= Math.min(e.y, n.y)
  );
}
function $h(e, t) {
  let n = Math.min(e.x, t.x),
    r = Math.max(e.x, t.x),
    i = Math.min(e.y, t.y),
    a = Math.max(e.y, t.y),
    o = e;
  do {
    let s = o.next;
    if (
      (o.x > r && s.x > r) ||
      (o.x < n && s.x < n) ||
      (o.y > a && s.y > a) ||
      (o.y < i && s.y < i)
    )
      o = s;
    else {
      if (
        o.i !== e.i &&
        s.i !== e.i &&
        o.i !== t.i &&
        s.i !== t.i &&
        Zh(o, s, e, t)
      )
        return !0;
      o = s;
    }
  } while (o !== e);
  return !1;
}
function eg(e, t) {
  return Yh(e.prev, e, e.next) < 0
    ? Yh(e, t, e.next) >= 0 && Yh(e, e.prev, t) >= 0
    : Yh(e, t, e.prev) < 0 || Yh(e, e.next, t) < 0;
}
function tg(e, t) {
  let n = e,
    r = !1,
    i = (e.x + t.x) / 2,
    a = (e.y + t.y) / 2;
  do {
    let e = n.next;
    (n.y > a != e.y > a &&
      i < ((e.x - n.x) * (a - n.y)) / (e.y - n.y) + n.x &&
      (r = !r),
      (n = e));
  } while (n !== e);
  return r;
}
function ng(e, t) {
  let n = ag(e.i, e.x, e.y),
    r = ag(t.i, t.x, t.y),
    i = e.next,
    a = t.prev;
  return (
    (e.next = t),
    (t.prev = e),
    (n.next = i),
    (i.prev = n),
    (r.next = n),
    (n.prev = r),
    (a.next = r),
    (r.prev = a),
    r
  );
}
function rg(e, t, n, r) {
  let i = ag(e, t, n);
  return (
    r
      ? ((i.next = r.next), (i.prev = r), (r.next.prev = i), (r.next = i))
      : ((i.prev = i), (i.next = i)),
    i
  );
}
function ig(e) {
  ((e.next.prev = e.prev),
    (e.prev.next = e.next),
    e.prevZ && (e.prevZ.nextZ = e.nextZ),
    e.nextZ && (e.nextZ.prevZ = e.prevZ),
    xh && Mh(e.prev, e.next));
}
function ag(e, t, n) {
  return {
    i: e,
    x: t,
    y: n,
    prev: null,
    next: null,
    z: 0,
    prevZ: null,
    nextZ: null,
  };
}
function og(e, t, n, r) {
  let i = 0;
  for (let a = t, o = n - r; a < n; a += r)
    ((i += (e[o] - e[a]) * (e[a + 1] + e[o + 1])), (o = a));
  return i;
}
var sg = 0.2,
  cg = 0.8,
  lg = 120;
function ug(e, t, n) {
  return [e.pos[0] + e.left[0] * t, e.pos[1] + e.left[1] * t, n];
}
function dg(e) {
  let t = e.samples.length,
    n = e.closed ? t : t - 1,
    r = [];
  for (let e = 0; e < n; e += lg) r.push([e, Math.min(n, e + lg)]);
  return r;
}
function fg(e, t, n, r = () => !1) {
  let i = e.samples,
    a = i.length,
    o = (e) => i[e % a],
    s = [],
    c = [],
    l = e.roundabouts.map(() => []),
    u = (t) => (t >= a ? e.length : i[t].s),
    d = (t) => !!Jm(e, o(t).pos[0], o(t).pos[1], 0.3);
  return (
    dg(e).forEach(([e, i], a) => {
      let l = new Mf(),
        f = [0.5, 0.25, 0, -0.25, -0.5],
        p = 0;
      for (let t = e; t <= i; t++) p += o(t).width;
      let m = n(a, p / (i - e + 1), o(Math.floor((e + i) / 2)), e, i),
        h = typeof m != `string`,
        g = u(e),
        _ = u(i);
      for (let n = e; n <= i; n++) {
        let e = o(n),
          r = h ? (u(n) - g) / Math.max(1e-6, _ - g) : u(n) / 24;
        f.forEach((n, i) => {
          let a = n * e.width;
          l.vertex(ug(e, a, Xm(e, a, t.crown)), i / (f.length - 1), r);
        });
      }
      let v = f.length;
      for (let t = 0; t < i - e; t++)
        for (let n = 0; n < v - 1; n++) {
          let r = t * v + n;
          d(e + t) || d(e + t + 1) || l.quad(r, r + 1, r + v + 1, r + v);
        }
      if (
        (s.push(
          l.toKn5(`1ROAD_${mg(a)}`, typeof m == `string` ? m : m.material),
        ),
        t.vergeWidth > 0)
      ) {
        let n = new Mf();
        for (let r = e; r <= i; r++) {
          let e = o(r),
            i = e.width / 2,
            a = u(r) / 4,
            s = Xm(e, i, t.crown),
            c = Xm(e, -i, t.crown),
            l = i + t.vergeWidth,
            d = -i - t.vergeWidth;
          (n.vertex(ug(e, l, s - sg - cg), 0, a),
            n.vertex(ug(e, l, s - sg), 0.1, a),
            n.vertex(ug(e, i, s), 1, a),
            n.vertex(ug(e, -i, c), 1, a),
            n.vertex(ug(e, d, c - sg), 0.1, a),
            n.vertex(ug(e, d, c - sg - cg), 0, a));
        }
        for (let t = 0; t < i - e; t++) {
          if (d(e + t) || d(e + t + 1)) continue;
          let i = t * 6,
            a = i + 6;
          (!r(e + t, 1) &&
            !r(e + t + 1, 1) &&
            (n.quad(i, i + 1, a + 1, a), n.quad(i + 1, i + 2, a + 2, a + 1)),
            !r(e + t, -1) &&
              !r(e + t + 1, -1) &&
              (n.quad(i + 3, i + 4, a + 4, a + 3),
              n.quad(i + 4, i + 5, a + 5, a + 4)));
        }
        c.push(n.toKn5(`1GRASS_VERGE_${mg(a)}`, `verge`));
      }
    }),
    e.roundabouts.forEach((r, i) => {
      let c = Am(r),
        f = e.closed ? a : a - 1,
        p = 0;
      for (let e = 0; e < f; e++) {
        let a = d(e);
        if (a === d(e + 1)) continue;
        let f = a ? e + 1 : e,
          m = o(f);
        if (Math.hypot(m.pos[0] - r.c[0], m.pos[1] - r.c[1]) > c + 6) continue;
        let h = m.width / 2,
          g = ug(m, h, Xm(m, h, t.crown)),
          _ = ug(m, -h, Xm(m, -h, t.crown)),
          v = (e) => Math.atan2(e[1] - r.c[1], e[0] - r.c[0]),
          y = v(g),
          b = v(_) - y;
        for (; b > Math.PI;) b -= 2 * Math.PI;
        for (; b < -Math.PI;) b += 2 * Math.PI;
        let x = 2.5 / c;
        l[i].push(b >= 0 ? [y - x, y + b + x] : [y + b - x, y + x]);
        let S = Math.max(2, Math.ceil((Math.abs(b) * c) / 1.5)),
          C = [];
        for (let e = 0; e <= S; e++) {
          let t = y + (b * e) / S;
          C.push([
            r.c[0] + Math.cos(t) * c,
            r.c[1] + Math.sin(t) * c,
            Mm(r, c),
          ]);
        }
        let w = [-0.5, 0, 0.5].map((e) => ug(m, e * h, Xm(m, e * h, t.crown))),
          T = [g, ...C, _, ...w],
          E = 0;
        for (let e = 0; e < T.length; e++) {
          let t = T[e],
            n = T[(e + 1) % T.length];
          E += t[0] * n[1] - n[0] * t[1];
        }
        E < 0 && (T = T.reverse());
        let D = new Mf();
        for (let e of T)
          D.vertex(
            e,
            Math.hypot(e[0] - _[0], e[1] - _[1]) / m.width,
            u(f) / 24,
          );
        let O = ph(T.flatMap((e) => [e[0], e[1]]));
        for (let e = 0; e < O.length; e += 3) {
          let [t, n, r] = [T[O[e]], T[O[e + 1]], T[O[e + 2]]];
          (n[0] - t[0]) * (r[1] - t[1]) - (n[1] - t[1]) * (r[0] - t[0]) >= 0
            ? D.tri(O[e], O[e + 1], O[e + 2])
            : D.tri(O[e], O[e + 2], O[e + 1]);
        }
        let k = n(Math.floor(f / lg), m.width, m, -1, -1);
        D.indices.length &&
          s.push(
            D.toKn5(
              `1ROAD_RBC${i}_${p++}`,
              typeof k == `string` ? k : k.material,
            ),
          );
      }
    }),
    { road: s, verge: c, openings: l }
  );
}
function pg(e, t, n, r, streets) {
  if (t.wallOffset <= 0) return [];
  let i = e.samples,
    a = i.length,
    o = r.segmentCount,
    s = (e) => e.width / 2 + Math.max(t.vergeWidth + 1, t.wallOffset),
    c = i.map((n, a) => {
      let c = [s(n), s(n)];
      for (let l of [0, 1]) {
        let u = l === 0 ? 1 : -1,
          d = s(n) * 2 + 10,
          f = Math.ceil((d * 2) / t.spacing),
          p = r.nearest(
            n.pos[0] + n.left[0] * u * d * 0.5,
            n.pos[1] + n.left[1] * u * d * 0.5,
            d,
            (t) => {
              let n = Math.abs(t - a);
              return Math.min(n, e.closed ? o - n : n) <= f;
            },
          );
        if (p) {
          let e = i[p.seg].pos,
            t =
              ((e[0] - n.pos[0]) * n.left[0] + (e[1] - n.pos[1]) * n.left[1]) *
              u;
          t > 0 && (c[l] = Math.min(c[l], Math.max(n.width / 2 + 0.5, t / 2)));
        }
        let m = n.curvature * u;
        m > 1e-4 &&
          (c[l] = Math.min(c[l], Math.max(n.width / 2 + 0.5, 0.85 / m)));
      }
      return c;
    }),
    l = [];
  for (let r of [0, 1]) {
    let o = r === 0 ? 1 : -1,
      s = e.closed ? a : a - 1;
    for (let u = 0, d = 0; u < s; u += lg, d++) {
      let f = Math.min(s, u + lg),
        p = new Mf();
      for (let e = u; e <= f; e++) {
        let t = i[e % a],
          s = ug(t, c[e % a][r] * o, 0),
          l = Math.min(n(s[0], s[1]), t.h),
          u = Math.max(n(s[0], s[1]), t.h) + 4;
        for (let e = 0; e < 2; e++)
          (p.vertex([s[0], s[1], l - 5], 0, 1),
            p.vertex([s[0], s[1], u], 0, 0));
      }
      let m = (n) => {
        let r = i[n % a].pos;
        return !!Jm(
          e,
          r[0],
          r[1],
          Math.max(t.vergeWidth + 1, t.wallOffset) + 4,
        );
      };
      for (let e = 0; e < f - u; e++) {
        if (m(u + e) || m(u + e + 1)) continue;
        // Open both collision faces wherever a side street passes through.
        const offset=e*12,xyz=p.positions;
        const x=xyz[offset],y=xyz[offset+1],dx=xyz[offset+12]-x,dy=xyz[offset+13]-y;
        const steps=Math.max(1,Math.ceil(Math.hypot(dx,dy)));
        let blocked=false;
        for(let j=0;j<=steps;j++)if(streets.clearance(x+dx*j/steps,y+dy*j/steps)<1){blocked=true;break}
        if(blocked)continue;
        let t = e * 4,
          n = t + 4;
        (p.quad(t, n, n + 1, t + 1), p.quad(t + 2, t + 3, n + 3, n + 2));
      }
      if(p.indices.length)l.push(
        p.toKn5(`1WALL_${r === 0 ? `L` : `R`}_${mg(d)}`, `wall`, {
          renderable: !1,
          castShadows: !1,
        }),
      );
    }
  }
  if (!e.closed)
    for (let [e, t, n] of [
      [0, -1, `A`],
      [a - 1, 1, `B`],
    ]) {
      let r = i[e],
        a = new Mf(),
        o = r.pos[0] + r.tan[0] * t * 6,
        s = r.pos[1] + r.tan[1] * t * 6,
        u = c[e][0] + 2,
        d = c[e][1] + 2,
        f = [o + r.left[0] * u, s + r.left[1] * u, 0],
        p = [o - r.left[0] * d, s - r.left[1] * d, 0],
        m = r.h - 6,
        h = r.h + 5;
      for (let e = 0; e < 2; e++) {
        let t = a.vertex([f[0], f[1], m], 0, 1),
          n = a.vertex([f[0], f[1], h], 0, 0),
          r = a.vertex([p[0], p[1], m], 1, 1),
          i = a.vertex([p[0], p[1], h], 1, 0);
        e === 0 ? a.quad(t, r, i, n) : a.quad(t, n, i, r);
      }
      l.push(
        a.toKn5(`1WALL_END_${n}`, `wall`, { renderable: !1, castShadows: !1 }),
      );
    }
  return l;
}
function mg(e) {
  return String(e).padStart(3, `0`);
}
var hg = 0.3,
  gg = 0.15,
  _g = 0.03,
  vg = 1.5,
  yg = 0.8,
  bg = 0.2,
  xg = 3,
  Sg = 0.65,
  Cg = 0.5,
  wg = 0.05;
function Tg(e, t, n) {
  let r = [[], []];
  for (let [i, a] of [
    [0, 1],
    [1, -1],
  ])
    for (let o = 0; o < e.samples.length; o++)
      n(o) ? r[i].push(+!!Eg(e.samples[o], a, t)) : r[i].push(NaN);
  return r;
}
function Eg(e, t, n) {
  let r = e.width / 2,
    i = r - 1.6,
    a = r + 1.4,
    o = Math.round((a - i) / wg) + 1,
    s = new Float32Array(o),
    c = new Float32Array(o),
    l = new Float32Array(o);
  for (let r = 0; r < o; r++) {
    let a = (i + r * wg) * t,
      o = n(e.pos[0] + e.left[0] * a, e.pos[1] + e.left[1] * a);
    if (!o) return !1;
    let [u, d, f] = o,
      p = Math.max(u, d, f),
      m = Math.min(u, d, f);
    ((s[r] = (u + d + f) / 3),
      (c[r] = p > 0 ? (p - m) / p : 0),
      (l[r] = (2 * d - u - f) / (u + d + f + 1e-4)));
  }
  let u = [];
  for (let e = 0; i + e * wg < r - 0.7; e++) u.push(s[e]);
  u.sort((e, t) => e - t);
  let d = u[u.length >> 1];
  if (!(d > 0.02)) return !1;
  let f = (e) => s[e] > d * 1.25 + 0.03 && c[e] < 0.2 && l[e] < 0.03,
    p = (e) => Math.abs(s[e] / d - 1) < 0.3 && c[e] < 0.22 && l[e] < 0.04;
  for (let e = 1; e < o;) {
    if (!f(e)) {
      e++;
      continue;
    }
    let t = e;
    for (; t < o && (f(t) || (t + 1 < o && f(t + 1)));) t++;
    let n = i + e * wg,
      a = (t - e) * wg;
    if (n > r + 0.6) break;
    if (n >= r - 0.8 && a >= 0.1 && a <= 1.2) {
      let n = 0,
        r = 0,
        i = 0,
        a = 0;
      for (let t = e - 6; t <= e - 2; t++) t >= 0 && (r++, p(t) && n++);
      for (let e = t + 3; e <= t + 12 && e < o; e++) (a++, p(e) && i++);
      if (r && n / r >= 0.6 && a >= 4 && i / a < 0.5) return !0;
    }
    e = t;
  }
  return !1;
}
function Dg(e, t, n, r) {
  let i = e.samples.length,
    a = (t) => (e.closed ? ((t % i) + i) % i : t),
    o = [[], []];
  for (let [s, c] of [
    [0, 1],
    [1, -1],
  ]) {
    let l = t?.[s],
      u = [];
    for (let t = 0; t < i; t++) {
      let o = 0,
        s = 0;
      if (l)
        for (let e = -10; e <= 10; e++) {
          let n = a(t + e);
          n < 0 || n >= i || Number.isNaN(l[n]) || (o++, (s += l[n]));
        }
      let d = o ? s / o : 0,
        f = n(t),
        p = f >= 2 || (o >= 6 && d >= (f === 1 ? 0.1 : 0.4));
      u.push(
        p && !r(t, c) && !Jm(e, e.samples[t].pos[0], e.samples[t].pos[1], 3),
      );
    }
    let d = (e, t, n) => {
      for (let a = 0; a < i;) {
        if (u[a] !== e) {
          a++;
          continue;
        }
        let o = a;
        for (; o < i && u[o] === e;) o++;
        if ((e || (a > 0 && o < i)) && o - a < t)
          for (let e = a; e < o; e++) (n || !r(e, c)) && (u[e] = n);
        a = o;
      }
    };
    d(!1, 8, !0);
    for (let e = 0; e < i; e++) r(e, c) && (u[e] = !1);
    (d(!0, 8, !1), (o[s] = u.map((e) => +!!e)));
  }
  return o;
}
function Og(e, t, n, r, i, a = 0) {
  let o = e.width / 2,
    s = Xm(e, o * t, r.crown),
    c = s + gg * n * (1 - Sg * a),
    l = s - _g * n,
    u = s + gg * n,
    d = o + r.vergeWidth + vg,
    f = u + 0.02 * n - bg * (1 - n),
    p = o + Cg * n,
    m = o + (0.35 + 0.13 * a) * n,
    h = o + hg * n,
    g = i ? (t === 1 ? 0 : 1) : 0,
    _ = i ? 0.5 : (r.vergeWidth + vg - Cg) / 4,
    v = [
      { mesh: `strip`, a: [d, f - yg], b: [d, f], ua: g, ub: g },
      { mesh: `strip`, a: [d, f], b: [p, c], ua: g, ub: _ },
      { mesh: `kerb`, a: [p, c], b: [m, c], ua: 0, ub: 0.25 },
      { mesh: `kerb`, a: [m, c], b: [h, l], ua: 0.25, ub: 0.5 },
      { mesh: `gutter`, a: [h, l], b: [o, s], ua: 0.5, ub: 1 },
    ];
  return t === 1
    ? v
    : v.reverse().map((e) => ({
        ...e,
        a: [-e.b[0], e.b[1]],
        b: [-e.a[0], e.a[1]],
        ua: e.ub,
        ub: e.ua,
      }));
}
function kg(e, t, n, r, i = new Set(), a) {
  let o = e.samples,
    s = o.length,
    c = (e) => o[e % s],
    l = (t) => (t >= s ? e.length : o[t].s),
    u = { gutter: [], kerb: [], strip: [] };
  return (
    dg(e).forEach(([e, o], d) => {
      let f = !1;
      for (let t = e; t <= o && !f; t++) f = n[0][t % s] > 0 || n[1][t % s] > 0;
      if (!f) return;
      let p = r(d, e, o),
        m = l(e),
        h = l(o),
        g = { gutter: new Mf(), kerb: new Mf(), strip: new Mf() };
      for (let [r, u] of [
        [0, 1],
        [1, -1],
      ]) {
        let d = !1;
        for (let t = e; t <= o && !d; t++) d = n[r][t % s] > 0;
        if (!d) continue;
        let f = [];
        for (let i = e; i <= o; i++)
          f.push({
            segs: Og(c(i), u, n[r][i % s], t, p.photo, a?.[r][i % s] ?? 0),
            v: l(i) / xg,
            vs: p.photo ? (l(i) - m) / Math.max(1e-6, h - m) : l(i) / 4,
          });
        let _ = f[0].segs.length;
        for (let t = 0; t < _; t++) {
          let a = f[0].segs[t].mesh,
            o = g[a],
            l = o.vertexCount;
          f.forEach((n, r) => {
            let i = n.segs[t],
              s = c(e + r),
              l = a === `strip` ? n.vs : n.v;
            for (let [[e, t], n] of [
              [i.a, i.ua],
              [i.b, i.ub],
            ])
              o.vertex(
                [s.pos[0] + s.left[0] * e, s.pos[1] + s.left[1] * e, t],
                n,
                l,
              );
          });
          for (let t = 0; t < f.length - 1; t++) {
            let a = e + t;
            if (
              !(n[r][a % s] > 0 || n[r][(a + 1) % s] > 0) ||
              i.has(`${a % s}:${u}`)
            )
              continue;
            let c = l + t * 2,
              d = c + 2;
            o.quad(c, c + 1, d + 1, d);
          }
        }
      }
      let _ = mg(d);
      (g.gutter.indices.length &&
        u.gutter.push(g.gutter.toKn5(`1ROAD_GUTTER_${_}`, `concrete`)),
        g.kerb.indices.length &&
          u.kerb.push(g.kerb.toKn5(`1KERB_${_}`, `concrete`)),
        g.strip.indices.length &&
          u.strip.push(g.strip.toKn5(`1GRASS_STRIP_${_}`, p.material)));
    }),
    u
  );
}
function Ag(e, t, n, r, i, a = 2048) {
  let o = e.samples,
    s = o.length,
    c = (t) => (t >= s ? e.length : o[t].s),
    l = c(r),
    u = c(i),
    d = new Uint8Array(64 * a * 4),
    f = n.vergeWidth + vg - Cg,
    p = r;
  for (let e = 0; e < a; e++) {
    let n = l + ((e + 0.5) / a) * (u - l);
    for (; p < i - 1 && c(p + 1) <= n;) p++;
    let r = o[p % s],
      m = o[(p + 1) % s],
      h = Math.max(
        0,
        Math.min(1, (n - c(p)) / Math.max(1e-6, c(p + 1) - c(p))),
      ),
      g = r.pos[0] + (m.pos[0] - r.pos[0]) * h,
      _ = r.pos[1] + (m.pos[1] - r.pos[1]) * h,
      v = (r.width + (m.width - r.width) * h) / 2;
    for (let n = 0; n < 64; n++) {
      let i =
          n < 32
            ? v + Cg + f * (1 - (n + 0.5) / 32)
            : -(v + Cg + f * ((n - 32 + 0.5) / 32)),
        a = t(g + r.left[0] * i, _ + r.left[1] * i) ?? [0.33, 0.4, 0.24],
        o = (e * 64 + n) * 4;
      ((d[o] = a[0] * 255),
        (d[o + 1] = a[1] * 255),
        (d[o + 2] = a[2] * 255),
        (d[o + 3] = 255));
    }
  }
  return { rgba: d, width: 64, height: a };
}
function jg(e, t, n, r, i, a, o, s) {
  let c = s ? new Uint8Array(4194304) : void 0,
    l = 0,
    u = new Set(),
    d = 1024,
    f = a ? new Uint8Array(d * d * 4) : void 0,
    p = 0,
    m = e.samples.length,
    h = m > 1 ? e.samples[1].s - e.samples[0].s : 2,
    g = new Mf(),
    _ = new Mf(),
    v = new Mf(),
    y = new Mf(),
    b = new Mf(),
    x = new Mf(),
    S = new Mf();
  n.forEach((n, i) => {
    if(n.service)return; // Keep a flush driveway opening instead of a raised intersection apron.
    let C = e.samples[n.seg],
      w = n.side,
      T = w === 1 ? 0 : 1,
      E = [C.left[0] * w, C.left[1] * w],
      D = C.tan;
    if (
      n.dir[0] * E[0] + n.dir[1] * E[1] < 0.8 ||
      Jm(e, C.pos[0], C.pos[1], 15)
    )
      return;
    let O = C.width / 2,
      k = Xm(C, O * w, t.crown),
      A = [C.pos[0] + E[0] * O, C.pos[1] + E[1] * O];
    for (let t of [-1, 1]) {
      let O = n.seg + t * Math.ceil(n.width / 2 / h);
      for (
        ;
        O >= 0 &&
        O < m &&
        !(r[T][O] > 0) &&
        Math.abs(O - n.seg) * h < n.width / 2 + 12;
      )
        O += t;
      if (O < 0 || O >= m || !(r[T][O] > 0)) continue;
      let j = Math.abs(e.samples[O].s - C.s) - n.width / 2;
      if (j < 2 || j > 12) continue;
      u.add(`${t > 0 ? O - 1 : O}:${w}`);
      let M = [
          A[0] + D[0] * t * (n.width / 2 + j) + E[0] * j,
          A[1] + D[1] * t * (n.width / 2 + j) + E[1] * j,
        ],
        N = [A[0] + (D[0] * t * n.width) / 2, A[1] + (D[1] * t * n.width) / 2],
        P = (e, n) => {
          let r = -E[0] * Math.cos(e) - D[0] * t * Math.sin(e),
            i = -E[1] * Math.cos(e) - D[1] * t * Math.sin(e);
          return [M[0] + r * n, M[1] + i * n];
        },
        F = f && p < 256 ? p++ : -1,
        I = F % 16,
        R = Math.floor(F / 16);
      if (f && F >= 0)
        for (let e = 0; e < 64; e++)
          for (let t = 0; t < 64; t++) {
            let n = a(
                M[0] - j + ((t + 0.5) / 64) * 2 * j,
                M[1] + j - ((e + 0.5) / 64) * 2 * j,
              ) ?? [0.33, 0.4, 0.24],
              r = ((R * 64 + e) * d + I * 64 + t) * 4;
            ((f[r] = n[0] * 255),
              (f[r + 1] = n[1] * 255),
              (f[r + 2] = n[2] * 255),
              (f[r + 3] = 255));
          }
      let z = (e) =>
          F < 0
            ? [0, 0]
            : [
                (I + (e[0] - (M[0] - j)) / (2 * j)) / 16,
                (R + (M[1] + j - e[1]) / (2 * j)) / 16,
              ],
        B = o?.(i, t, j) ?? null,
        V = (e) => (B && B.length > 1 ? 1 : Math.min(1, (1 - e) / 0.25)),
        H = (e) => {
          let t = V(e),
            n = k + gg * t;
          return [
            { mb: g, r0: j, z0: k, r1: j - hg * t, z1: k - _g * t },
            { mb: _, r0: j - hg * t, z1: n, r1: j - 0.35 * t, z0: k - _g * t },
            { mb: _, r0: j - 0.35 * t, z0: n, r1: j - Cg * t, z1: n },
            { mb: v, r0: j - Cg * t, z0: n, r1: 1, z1: n + 0.02 },
          ];
        };
      for (let e = 0; e < 8; e++) {
        let t = e / 8,
          n = (e + 1) / 8,
          r = (t * Math.PI) / 2,
          i = (n * Math.PI) / 2,
          a = H(t),
          o = H(n);
        a.forEach((e, t) => {
          let n = o[t],
            a = e.mb.vertexCount,
            s = (e) => (e * j) / xg,
            c = (t, n, r, i) => {
              let a = P(t, n),
                [o, c] = e.mb === v && F >= 0 ? z(a) : [i, s(t)];
              e.mb.vertex([...a, r], o, c);
            };
          (c(r, e.r0, e.z0, 0),
            c(r, e.r1, e.z1, 1),
            c(i, n.r1, n.z1, 1),
            c(i, n.r0, n.z0, 0));
          let l = P((r + i) / 2, j);
          Fg(e.mb, a, t === 1 ? [l[0] - M[0], l[1] - M[1], 0.3] : [0, 0, 1]);
        });
        let s = y.vertexCount;
        (y.vertex([...N, k - 0.01], 0, 0),
          y.vertex([...P(r, j), k - 0.01], 1, 0),
          y.vertex([...P(i, j), k - 0.01], 1, 1),
          Ig(y, s));
      }
      if (B && B.length > 1) {
        let e = c && l < 64 ? l++ : -1;
        (e >= 0 && Ng(B, s, c, e, 32, 512, 64),
          Pg(
            B,
            { gutter: b, kb: _, strip: e >= 0 ? x : S },
            e >= 0 ? { col: e, cols: 64 } : void 0,
          ));
      }
    }
  });
  let C = [];
  return (
    g.indices.length && C.push(g.toKn5(`1ROAD_GUTTER_RET`, `concrete`)),
    _.indices.length && C.push(_.toKn5(`1KERB_RET`, `concrete`)),
    v.indices.length &&
      C.push(v.toKn5(`1GRASS_STRIP_RET`, f && p ? `returns_photo` : `grass`)),
    y.indices.length && C.push(y.toKn5(`1STREET_RETFILL`, i)),
    b.indices.length && C.push(b.toKn5(`1STREET_GUTTER_SIDE`, `concrete`)),
    x.indices.length &&
      C.push(x.toKn5(`1GRASS_STRIP_SIDE`, `sidestrips_photo`)),
    S.indices.length && C.push(S.toKn5(`1GRASS_STRIP_SIDEG`, `grass`)),
    {
      nodes: C,
      noRamp: u,
      atlas: f && p ? { rgba: f, width: d, height: d } : void 0,
      sideAtlas: c && l ? { rgba: c, width: 2048, height: 512 } : void 0,
    }
  );
}
var Mg = 2;
function Ng(e, t, n, r, i, a, o) {
  let s = [0];
  for (let t = 1; t < e.length; t++)
    s.push(
      s[t - 1] +
        Math.hypot(
          e[t].pos[0] - e[t - 1].pos[0],
          e[t].pos[1] - e[t - 1].pos[1],
        ),
    );
  let c = s[s.length - 1] || 1,
    l = 0;
  for (let u = 0; u < a; u++) {
    let d = ((u + 0.5) / a) * c;
    for (; l < e.length - 2 && s[l + 1] < d;) l++;
    let f = Math.max(
        0,
        Math.min(1, (d - s[l]) / Math.max(1e-6, s[l + 1] - s[l])),
      ),
      p = e[l],
      m = e[l + 1],
      h = p.pos[0] + (m.pos[0] - p.pos[0]) * f,
      g = p.pos[1] + (m.pos[1] - p.pos[1]) * f;
    for (let e = 0; e < i; e++) {
      let a = Cg + ((e + 0.5) / i) * Mg,
        s = t(h + p.out[0] * a, g + p.out[1] * a) ?? [0.33, 0.4, 0.24],
        c = (u * i * o + r * i + e) * 4;
      ((n[c] = s[0] * 255),
        (n[c + 1] = s[1] * 255),
        (n[c + 2] = s[2] * 255),
        (n[c + 3] = 255));
    }
  }
}
function Pg(e, t, n) {
  let r = [0];
  for (let t = 1; t < e.length; t++)
    r.push(
      r[t - 1] +
        Math.hypot(
          e[t].pos[0] - e[t - 1].pos[0],
          e[t].pos[1] - e[t - 1].pos[1],
        ),
    );
  let i = r[r.length - 1],
    a = (n) => {
      let { pos: a, out: o, z: s } = e[n],
        c = Math.max(0, Math.min(1, (i - r[n]) / 4)),
        l = s + gg * c,
        u = (e) => [a[0] + o[0] * e, a[1] + o[1] * e];
      return [
        { mb: t.gutter, a: u(0), za: s, b: u(hg * c), zb: s - _g * c },
        { mb: t.kb, a: u(hg * c), za: s - _g * c, b: u(0.35 * c), zb: l },
        { mb: t.kb, a: u(0.35 * c), za: l, b: u(Cg * c), zb: l },
        { mb: t.strip, a: u(Cg * c), za: l, b: u(2.5), zb: l + 0.02 },
      ];
    };
  for (let t = 0; t < e.length - 1; t++) {
    let o = a(t),
      s = a(t + 1);
    o.forEach((a, o) => {
      let c = s[o],
        l = a.mb.vertexCount,
        u = n && o === 3,
        d = u ? n.col / n.cols : 0,
        f = u ? (n.col + 1) / n.cols : 1,
        p = u ? r[t] / i : r[t] / xg,
        m = u ? r[t + 1] / i : r[t + 1] / xg;
      (a.mb.vertex([...a.a, a.za], d, p),
        a.mb.vertex([...a.b, a.zb], f, p),
        a.mb.vertex([...c.b, c.zb], f, m),
        a.mb.vertex([...c.a, c.za], d, m));
      let h = e[t].out;
      Fg(a.mb, l, o === 1 ? [-h[0], -h[1], 0.3] : [0, 0, 1]);
    });
  }
}
function Fg(e, t, n) {
  let r = e.positions,
    i = t * 3,
    a = [r[i + 3] - r[i], r[i + 4] - r[i + 1], r[i + 5] - r[i + 2]],
    o = [r[i + 6] - r[i], r[i + 7] - r[i + 1], r[i + 8] - r[i + 2]],
    s = [
      a[1] * o[2] - a[2] * o[1],
      a[2] * o[0] - a[0] * o[2],
      a[0] * o[1] - a[1] * o[0],
    ];
  s[0] * n[0] + s[1] * n[1] + s[2] * n[2] >= 0
    ? e.quad(t, t + 1, t + 2, t + 3)
    : e.quad(t, t + 3, t + 2, t + 1);
}
function Ig(e, t) {
  let n = e.positions,
    r = n[(t + 1) * 3] - n[t * 3],
    i = n[(t + 1) * 3 + 1] - n[t * 3 + 1],
    a = n[(t + 2) * 3] - n[t * 3];
  r * (n[(t + 2) * 3 + 1] - n[t * 3 + 1]) - i * a >= 0
    ? e.tri(t, t + 1, t + 2)
    : e.tri(t, t + 2, t + 1);
}
var Lg = 4096,
  Rg = 0.3;
function zg(e) {
  let t = e >>> 0;
  return () => {
    t = (t + 1831565813) >>> 0;
    let e = t;
    return (
      (e = Math.imul(e ^ (e >>> 15), e | 1)),
      (e ^= e + Math.imul(e ^ (e >>> 7), e | 61)),
      ((e ^ (e >>> 14)) >>> 0) / 4294967296
    );
  };
}
function Bg(e, t, n, r, i, a = 256, o = Lg) {
  let s = e.samples.length,
    c = (t) => e.samples[Math.min(s - 1, t % s)],
    l = c(n).s,
    u = r >= s ? e.length : c(r).s,
    d = new Float32Array(a * o * 3),
    f = new Uint8Array(o),
    p = n;
  for (let n = 0; n < o; n++) {
    let m = l + ((n + 0.5) / o) * (u - l);
    for (; p < r && (p + 1 >= s ? e.length : c(p + 1).s) <= m;) p++;
    let h = c(p),
      g = c(p + 1),
      _ = p + 1 >= s ? e.length : g.s,
      v = _ > h.s ? Math.max(0, Math.min(1, (m - h.s) / (_ - h.s))) : 0,
      y = h.pos[0] + (g.pos[0] - h.pos[0]) * v,
      b = h.pos[1] + (g.pos[1] - h.pos[1]) * v,
      x = h.left[0] + (g.left[0] - h.left[0]) * v,
      S = h.left[1] + (g.left[1] - h.left[1]) * v,
      C = h.width + (g.width - h.width) * v;
    f[n] = +!!i(p % s);
    for (let e = 0; e < a; e++) {
      let r = (C / 2 - 0.25) * (1 - (2 * (e + 0.5)) / a),
        i = f[n] ? t(y + x * r, b + S * r) : null,
        o = (n * a + e) * 3;
      i ? ((d[o] = i[0]), (d[o + 1] = i[1]), (d[o + 2] = i[2])) : (f[n] = 0);
    }
  }
  let m = new Float32Array(o * 3).fill(NaN),
    h = [[], [], []];
  for (let e = 0; e < o; e++) {
    if (!f[e]) continue;
    let t = [];
    for (let n = 0; n < a; n += 2) {
      let r = (e * a + n) * 3;
      t.push([(d[r] + d[r + 1] + d[r + 2]) / 3, n]);
    }
    t.sort((e, t) => e[0] - t[0]);
    let n = t.slice(Math.floor(t.length * 0.25), Math.floor(t.length * 0.75));
    for (let t = 0; t < 3; t++)
      ((h[t] = n.map(([, n]) => d[(e * a + n) * 3 + t]).sort((e, t) => e - t)),
        (m[e * 3 + t] = h[t][h[t].length >> 1]));
  }
  let g = [0, 1, 2].map((e) => {
    let t = [];
    for (let n = 0; n < o; n += 4) f[n] && t.push(m[n * 3 + e]);
    return (
      t.sort((e, t) => e - t),
      t.length ? t[t.length >> 1] : [0.27, 0.27, 0.28][e]
    );
  });
  for (let e = 0; e < o; e++)
    if (!f[e]) for (let t = 0; t < 3; t++) m[e * 3 + t] = g[t];
  let _ = Math.max(1, Math.round((6 / Math.max(1, u - l)) * o)),
    v = new Float32Array(o * 3);
  for (let e = 0; e < 3; e++) {
    let t = 0,
      n = 0;
    for (let r = -_; r < o + _; r++) {
      let i = r + _,
        a = r - _ - 1;
      (i >= 0 && i < o && ((t += m[i * 3 + e]), n++),
        a >= 0 && a < o && ((t -= m[a * 3 + e]), n--),
        r >= 0 && r < o && (v[r * 3 + e] = t / Math.max(1, n)));
    }
  }
  let y = (g[0] + g[1] + g[2]) / 3,
    b = zg(n * 977 + 13),
    x = Math.max(1, u - l) / o,
    S = Math.max(0.5, e.samples[n % s].width) / a,
    C = new Uint8Array(a * o);
  for (let e = 0; e < o; e++) {
    let t = v[e * 3],
      n = v[e * 3 + 1],
      r = v[e * 3 + 2],
      i = (t + n + r) / 3;
    for (let o = 0; o < a; o++) {
      let s = (e * a + o) * 3,
        c = d[s],
        l = d[s + 1],
        u = d[s + 2],
        p = (c + l + u) / 3,
        m = c + l + u + 1e-4,
        h = Math.hypot(
          c / m - t / (i * 3 + 1e-4),
          l / m - n / (i * 3 + 1e-4),
          u / m - r / (i * 3 + 1e-4),
        );
      (!f[e] || p > i * 1.3 + 0.05 || h > 0.06) && (C[e * a + o] = 1);
    }
  }
  let w = Math.max(1, Math.round(0.4 / x)),
    T = Math.max(1, Math.round(0.4 / S)),
    E = new Uint8Array(a * o);
  for (let e = 0; e < a; e++) {
    let t = -1 / 0;
    for (let n = 0; n < o; n++)
      (C[n * a + e] && (t = n), n - t <= w && (E[n * a + e] = 1));
    t = 1 / 0;
    for (let n = o - 1; n >= 0; n--)
      (C[n * a + e] && (t = n), t - n <= w && (E[n * a + e] = 1));
  }
  let D = new Uint8Array(a * o);
  for (let e = 0; e < o; e++) {
    let t = -1 / 0;
    for (let n = 0; n < a; n++)
      (E[e * a + n] && (t = n), n - t <= T && (D[e * a + n] = 1));
    t = 1 / 0;
    for (let n = a - 1; n >= 0; n--)
      (E[e * a + n] && (t = n), t - n <= T && (D[e * a + n] = 1));
  }
  let O = new Float32Array(a * o);
  for (let e = 0; e < a * o; e++) O[e] = +!D[e];
  for (let e of [1, 3]) {
    let t = Math.max(1, Math.round(e / x)),
      n = Math.max(1, Math.round(e / S)),
      r = Vg(O, a, o, n, t),
      i = [0, 1, 2].map((e) => {
        let r = new Float32Array(a * o);
        for (let t = 0; t < a * o; t++) r[t] = d[t * 3 + e] * O[t];
        return Vg(r, a, o, n, t);
      });
    for (let e = 0; e < a * o; e++)
      if (!(O[e] || r[e] < 0.08)) {
        for (let t = 0; t < 3; t++) d[e * 3 + t] = i[t][e] / r[e];
        O[e] = 1;
      }
  }
  for (let e = 0; e < a * o; e++) {
    if (O[e]) continue;
    let t = Math.floor(e / a);
    for (let n = 0; n < 3; n++) d[e * 3 + n] = v[t * 3 + n];
  }
  let k = new Float32Array(a * o);
  for (let e = 0; e < a * o; e++)
    k[e] = (d[e * 3] + d[e * 3 + 1] + d[e * 3 + 2]) / 3;
  let A = Vg(
      k,
      a,
      o,
      Math.max(1, Math.round(0.75 / S)),
      Math.max(1, Math.round(0.75 / x)),
    ),
    j = Rg / Math.max(0.05, y),
    M = new Uint8Array(a * o * 4);
  for (let e = 0; e < o; e++)
    for (let t = 0; t < a; t++) {
      let n = (e * a + t) * 3,
        r = e * a + t,
        i = Math.max(0.6, Math.min(2.4, y / Math.max(0.02, A[r]))) ** 0.85 * j,
        o = (b() - 0.5) * 0.07 + (b() - 0.5) * 0.03,
        s = r * 4;
      ((M[s] = Math.max(0, Math.min(255, (d[n] * i + o) * 255))),
        (M[s + 1] = Math.max(0, Math.min(255, (d[n + 1] * i + o) * 255))),
        (M[s + 2] = Math.max(
          0,
          Math.min(255, (d[n + 2] * i + o * 1.02) * 255),
        )),
        (M[s + 3] = 255));
    }
  return { rgba: M, width: a, height: o };
}
function Vg(e, t, n, r, i) {
  let a = new Float32Array(t * n),
    o = new Float32Array(t * n);
  for (let i = 0; i < n; i++) {
    let n = 0,
      o = 0;
    for (let s = -r; s < t + r; s++)
      (s + r >= 0 && s + r < t && ((n += e[i * t + s + r]), o++),
        s - r - 1 >= 0 && s - r - 1 < t && ((n -= e[i * t + s - r - 1]), o--),
        s >= 0 && s < t && (a[i * t + s] = n / Math.max(1, o)));
  }
  for (let e = 0; e < t; e++) {
    let r = 0,
      s = 0;
    for (let c = -i; c < n + i; c++)
      (c + i >= 0 && c + i < n && ((r += a[(c + i) * t + e]), s++),
        c - i - 1 >= 0 && c - i - 1 < n && ((r -= a[(c - i - 1) * t + e]), s--),
        c >= 0 && c < n && (o[c * t + e] = r / Math.max(1, s)));
  }
  return o;
}
function Hg(e) {
  let t = e >>> 0;
  return () => {
    t = (t + 1831565813) >>> 0;
    let e = t;
    return (
      (e = Math.imul(e ^ (e >>> 15), e | 1)),
      (e ^= e + Math.imul(e ^ (e >>> 7), e | 61)),
      ((e ^ (e >>> 14)) >>> 0) / 4294967296
    );
  };
}
var Ug = class {
  perItem;
  current = new Mf();
  done = [];
  constructor(e) {
    this.perItem = e;
  }
  next(e = this.perItem) {
    return (
      this.current.vertexCount + e > 65535 &&
        (this.done.push(this.current),
        (this.current = new Mf()),
        (this.current.normals = [])),
      this.current.normals || (this.current.normals = []),
      this.current
    );
  }
  all() {
    return [...this.done, this.current].filter((e) => e.indices.length > 0);
  }
};
function Wg(data,size,chunk) {
  // Aggregate colour and texture at metre scale. Peak suppression spans tile edges in qg.
  const span=chunk.maxX-chunk.minX, step=Math.max(1,Math.round(size/span)), w=Math.ceil(size/step);
  if(w<4 || span/size>1.8)return [];
  const scores=new Float32Array(w*w), sites=[], metres=span/size;
  for(let j=0;j<w;j++)for(let i=0;i<w;i++){
    let s=0,ss=0,g=0,k=0;
    for(let y=j*step;y<Math.min(size,(j+1)*step);y++)
      for(let x=i*step;x<Math.min(size,(i+1)*step);x++){
        const p=4*(y*size+x),r=data[p],b=data[p+2],green=data[p+1],v=(r+b+green)/3;
        if(data[p+3]<128)continue;
        s+=v;ss+=v*v;g+=2*green-r-b;k++;
      }
    if(!k)continue;
    const v=s/k, excess=g/(3*s+1);
    if(v>13&&v<126&&excess>.065)scores[j*w+i]=Math.min(.3,excess)*(145-v)*(1+Math.min(1,Math.sqrt(Math.max(0,ss/k-v*v))/18));
  }
  const rad=Math.max(1,Math.round(2.5/(step*metres)));
  for(let j=0;j<w;j++)for(let i=0;i<w;i++){
    const idx=j*w+i,score=scores[idx]; if(score<6)continue;
    let mass=0,x=0,y=0,count=0,lo=score,hi=score,peak=true;
    for(let b=Math.max(0,j-rad);b<=Math.min(w-1,j+rad);b++)
      for(let a=Math.max(0,i-rad);a<=Math.min(w-1,i+rad);a++){
        if((a-i)**2+(b-j)**2>rad*rad)continue;
        const key=b*w+a,v=scores[key];
        if(v>score||v===score&&key<idx)peak=false;
        lo=Math.min(lo,v);hi=Math.max(hi,v);
        if(v>3){mass+=v;x+=v*a;y+=v*b;count++}
      }
    if(!peak||hi-lo<4||count<Math.max(3,rad*rad*.75))continue;
    // Refine the peak using only the stronger crown pixels above the local background.
    let cx=x/mass,cy=y/mass;
    for(let pass=0;pass<3;pass++){
      let sx=0,sy=0,weight=0;
      const r=rad*1.45;
      for(let v=Math.max(0,Math.ceil(cy-r));v<=Math.min(w-1,cy+r);v++)
        for(let u=Math.max(0,Math.ceil(cx-r));u<=Math.min(w-1,cx+r);u++){
          if((u-cx)**2+(v-cy)**2>r*r)continue;
          const a=Math.max(0,scores[v*w+u]-(lo+hi)*.5);
          sx+=a*u;sy+=a*v;weight+=a;
        }
      if(!weight)break;
      cx=sx/weight;cy=sy/weight;
    }
    if(!scores[Math.round(cy)*w+Math.round(cx)])continue;
    sites.push({x:chunk.minX+(cx+.5)*step*metres,y:chunk.maxY-(cy+.5)*step*metres,
      variant:Kg(Math.min(.99,score/55)),scale:Math.max(.48,Math.min(1.1,Math.sqrt(count)*step*metres/5)),score});
  }
  return sites;
}
function mappedStreet(osm,local,route,road,opt,side,footprints,terrain){
 const meshes=[],stats={sidewalkM:0,kerbM:0,grassM2:0,manholes:0,drains:0};
 const buffers=new Map();
 function mesh(key,material){
   let item=buffers.get(key);
   if(!item||item.m.vertexCount>60000){
     item={m:new Mf(),key,material};buffers.set(key,item);meshes.push(item);
   }
   return item.m;
 }
 const hit=(x,y)=>road.nearest(x,y,opt.corridor-1);
 function surface(x,y){
   const a=hit(x,y);if(!a||route.samples[a.seg]?.structure||opt.protectedRoad?.[a.seg])return null;
   const s=road.at(a),edge=a.dist-s.width/2;
   return {edge,h:edge<=0?Xm(s,a.t,opt.crown):terrain(x,y)};
 }
 function clear(x,y){
   const g=surface(x,y);
   return g&&g.edge>.04&&side.clearance(x,y)>.05&&!footprints.some(b=>cv(x,y,b.ring));
 }
 function point(x,y,d){return [x,y,surface(x,y).h+d]}
 function quad(m,a,b,c,d){
   const i=m.vertexCount;
   for(const p of [a,b,c,d])m.vertex(p,p[0]/2,p[1]/2);
   m.quad(i,i+1,i+2,i+3);
 }
 for(const f of osm?.streetFeatures||[]){
   const pts=f.pts.map(p=>local.toLocal(p)),t=f.tags;
   if(t.layer&&Number(t.layer)!==0||t.bridge==='yes'||t.tunnel==='yes')continue;
   if(f.kind==='grass'){
     if(pts.length<4||pts.length>500||Math.hypot(pts[0][0]-pts.at(-1)[0],pts[0][1]-pts.at(-1)[1])>.01)continue;
     pts.pop();if(Math.abs(sv(pts))>12000||!pts.every(p=>hit(...p)))continue;
     const tr=ph(pts.flat()),mid=(a,b)=>[(a[0]+b[0])/2,(a[1]+b[1])/2];
     let budget=25000;
     function fill(a,b,c){
       if(--budget<0)return;
       const ab=mid(a,b),bc=mid(b,c),ca=mid(c,a);
       if(Math.max(...[[a,b],[b,c],[c,a]].map(([u,v])=>Math.hypot(u[0]-v[0],u[1]-v[1])))>2){
         fill(a,ab,ca);fill(ab,b,bc);fill(ca,bc,c);fill(ab,bc,ca);return;
       }
       if(![a,b,c,ab,bc,ca].every(p=>clear(...p)))return;
       const area=sv([a,b,c]),m=mesh('1GRASS_MAPPED','grass'),i=m.vertexCount;
       for(const p of area>0?[a,b,c]:[a,c,b])m.vertex(point(...p,.024),p[0]/3,p[1]/3);
       m.tri(i,i+1,i+2);stats.grassM2+=Math.abs(area);
     }
     for(let j=0;j<tr.length;j+=3)fill(pts[tr[j]],pts[tr[j+1]],pts[tr[j+2]]);
     continue;
   }
   if(pts.length===1){
     const [x,y]=pts[0],g=surface(x,y);
     if(t.source&&(opt.throughLanes||route.samples[hit(x,y)?.seg]?.structure))continue;
     if(!g||!Number.isFinite(g.h)||footprints.some(b=>cv(x,y,b.ring)))continue;
     const drain=f.kind==='drain',m=mesh(drain?'DRAIN':'MANHOLE','steel');
     const p=(a,b)=>[x+a,y+b,g.h+.022];
     if(drain){
       for(let k=0;k<9;k++){const a=k*.06-.26;quad(m,p(a,-.18),p(a+.04,-.18),p(a+.04,.18),p(a,.18))}
       stats.drains++;
     }else{
       const radius=Math.min(.65,Math.max(.15,(geo.metres(t.diameter)||.62)/2));
       const v=(a,b)=>m.vertex(p(a,b),a+.5,b+.5),center=v(0,0);
       for(let i=0;i<=24;i++){let a=i*Math.PI/12,k=v(radius*Math.cos(a),radius*Math.sin(a));if(i)m.tri(center,k-1,k)}
       stats.manholes++;
     }
     continue;
   }
   const curb=f.kind==="kerb",width=curb?.16:Math.min(6,Math.max(.5,geo.metres(t.width)||opt.region.walk));
   const h=curb?Math.min(.25,geo.metres(t.height)||(['lowered','flush'].includes(t.kerb)?.02:.14)):.085;
   for(let j=1;j<pts.length;j++){
     const [x,y]=pts[j-1],dx=pts[j][0]-x,dy=pts[j][1]-y,len=Math.hypot(dx,dy);
     if(!len||len>2000)continue;
     const steps=Math.ceil(len/.65),xy=(k,w)=>[x+dx*k/steps-dy*w/len,y+dy*k/steps+dx*w/len];
     for(let k=0;k<steps;k++){
       const a=xy(k,-width/2),b=xy(k+1,-width/2),c=xy(k+1,width/2),d=xy(k,width/2);
       if(![a,b,c,d,xy(k+.5,0)].every(p=>clear(...p)))continue;
       const m=mesh(curb?'1KERB_MAPPED':'1STREET_PATH_MAPPED','concrete');
       const [A,B,C,D]=[a,b,c,d].map(p=>point(...p,h));
       quad(m,A,B,C,D);quad(m,point(...a,-.03),point(...b,-.03),B,A);quad(m,point(...c,-.03),point(...d,-.03),D,C);
       stats[curb?'kerbM':'sidewalkM']+=len/steps;
       if(curb&&t.gutter!=='no'){
         const sign=surface(...a).edge<surface(...d).edge?-1:1;
         const u=xy(k,sign*.35),v=xy(k+1,sign*.35);
         if(clear(...u)&&clear(...v)){
           const gutter=mesh('1ROAD_GUTTER_MAPPED','concrete');
           const strip=sign<0?[u,v,b,a]:[d,c,v,u];quad(gutter,...strip.map(p=>point(...p,.016)));
         }
       }
     }
   }
 }
 for(const k in stats)stats[k]=Math.round(stats[k]);
 return {stats,nodes:meshes.map(({m,key,material},i)=>m.toKn5(key+'_'+i,material))};
}
var Gg = zp.map((e) => e.width / 2);
function Kg(e) {
  return e < 0.45 ? 2 : e < 0.75 ? 0 : e < 0.9 ? 3 : 1;
}
function qg(e, t, n, r) {
  let i = [],cells=new Map();
  for (let r of e.sort((a,b)=>b.score-a.score)) {
    let x=Math.floor(r.x/3),y=Math.floor(r.y/3),skip=false;
    for(let a=x-1;a<=x+1;a++)for(let b=y-1;b<=y+1;b++)
      if(cells.get(a+","+b)?.some(p=>Math.hypot(p.x-r.x,p.y-r.y)<3))skip=true;
    if(skip)continue;
    const key=x+","+y;if(!cells.has(key))cells.set(key,[]);cells.get(key).push(r);
    let e = t.nearest(r.x, r.y, n.corridor);
    if (!e || e.dist > n.corridor - 3) continue;
    let a = e.dist - (t.at(e).width / 2 + n.vergeWidth + 1.5);
    a <= 0 ||
      (Gg[r.variant] * r.scale * 0.6 <= a
        ? i.push(r)
        : a / (Gg[r.variant] * 0.6) >= 0.5 &&
          i.push({ ...r, scale: a / (Gg[r.variant] * 0.6) }));
  }
  if (i.length <= r) return i;
  let a = i.length / r;
  return Array.from({ length: r }, (e, t) => i[Math.floor(t * a)]);
}
var Jg = [0.4, 0.32, 0.45, 0.3];
function Yg(e, t) {
  let n = new Ug(20);
  for (let r of e) {
    let e = Math.max(0.2, Jg[r.variant] * r.scale),
      i = t(r.x, r.y);
    $g(n.next(), [r.x, r.y], [1, 0], e, e, i - 0.5, i + 3);
  }
  return n.all().map((e, t) =>
    e.toKn5(`1WALL_TREE_${mg(t)}`, `wall`, {
      renderable: !1,
      castShadows: !1,
    }),
  );
}
var Xg = 3,
  Zg = 24;
function Qg(e, t, n = `TREES`) {
  let r = Hg(99),
    i = new Ug(Zg);
  for (let n of e) {
    let e = i.next(),
      a = zp[n.variant],
      o = a.height * n.scale,
      s = Gg[n.variant] * 2 * n.scale,
      c = t(n.x, n.y) - 0.3,
      l = r() * Math.PI;
    for (let t = 0; t < Xg; t++) {
      let r = l + (t * Math.PI) / Xg,
        i = (Math.cos(r) * s) / 2,
        u = (Math.sin(r) * s) / 2,
        d = Math.sin(r),
        f = -Math.cos(r);
      for (let t of [1, -1]) {
        let r = d * t * 0.35,
          s = f * t * 0.35,
          l = Math.hypot(r, s, 1),
          p = e.vertexCount,
          m = [
            [[n.x - i, n.y - u, c], a.u0, 1],
            [[n.x + i, n.y + u, c], a.u1, 1],
            [[n.x + i, n.y + u, c + o], a.u1, 0],
            [[n.x - i, n.y - u, c + o], a.u0, 0],
          ];
        for (let [t, n, i] of m)
          (e.vertex(t, n, i), e.normals.push(r / l, s / l, 1 / l));
        t === 1
          ? e.quad(p, p + 1, p + 2, p + 3)
          : e.quad(p, p + 3, p + 2, p + 1);
      }
    }
  }
  return i
    .all()
    .map((e, t) => e.toKn5(`${n}_${mg(t)}`, `trees`, { castShadows: !0 }));
}
function $g(e, t, n, r, i, a, o) {
  let s = (n[0] * r) / 2,
    c = (n[1] * r) / 2,
    l = (-n[1] * i) / 2,
    u = (n[0] * i) / 2,
    d = [
      [t[0] - s - l, t[1] - c - u],
      [t[0] + s - l, t[1] + c - u],
      [t[0] + s + l, t[1] + c + u],
      [t[0] - s + l, t[1] - c + u],
    ];
  for (let t = 0; t < 4; t++) {
    let n = d[t],
      r = d[(t + 1) % 4],
      i = r[0] - n[0],
      s = r[1] - n[1],
      c = Math.hypot(i, s) || 1,
      l = [s / c, -i / c, 0],
      u = e.vertexCount;
    (e.vertex([n[0], n[1], a], 0, 1),
      e.vertex([r[0], r[1], a], 1, 1),
      e.vertex([r[0], r[1], o], 1, 0),
      e.vertex([n[0], n[1], o], 0, 0));
    for (let t = 0; t < 4; t++) e.normals.push(...l);
    e.quad(u, u + 1, u + 2, u + 3);
  }
  let f = e.vertexCount;
  for (let t of d) (e.vertex([t[0], t[1], o], 0, 0), e.normals.push(0, 0, 1));
  e.quad(f, f + 1, f + 2, f + 3);
}
var e_ = 0.45,
  t_ = 0.8;
function n_(e, t, n, r, i) {
  let a = e.samples.length,
    o = [Array(a).fill(!1), Array(a).fill(!1)];
  e.samples.forEach((e, r) => {
    let i = e.width / 2;
    for (let a of [0, 1]) {
      let s = a === 0 ? 1 : -1,
        c = Xm(e, s * i, t.crown),
        l = 1 / 0;
      for (let r of [3, 7]) {
        let a = s * (i + t.vergeWidth + r);
        l = Math.min(l, n(e.pos[0] + e.left[0] * a, e.pos[1] + e.left[1] * a));
      }
      c - l > 1.8 && (o[a][r] = !0);
    }
  });
  for (let e of r)
    for (let t of e) {
      let e = i.nearest(t[0], t[1], 12);
      if (!e) continue;
      let n = e.t >= 0 ? 0 : 1;
      for (let t = -3; t <= 3; t++) {
        let r = e.seg + t;
        r >= 0 && r < a && (o[n][r] = !0);
      }
    }
  for (let e of o) {
    let n = Math.round(10 / t.spacing),
      r = Math.round(24 / t.spacing),
      i = -1;
    for (let t = 0; t < a; t++)
      if (e[t]) {
        if (i >= 0 && t - i > 1 && t - i <= n)
          for (let n = i; n < t; n++) e[n] = !0;
        i = t;
      }
    for (let t = 0; t < a;) {
      if (!e[t]) {
        t++;
        continue;
      }
      let n = t;
      for (; n < a && e[n];) n++;
      if (n - t < r) for (let r = t; r < n; r++) e[r] = !1;
      t = n;
    }
  }
  return o;
}
function r_(e, t, n) {
  let r = [],
    i = new Ug(20),
    a = e.samples,
    o = Math.max(1, Math.round(4 / t.spacing));
  for (let e of [0, 1]) {
    let s = e === 0 ? 1 : -1,
      c = n[e],
      l = 0;
    for (let n = 0; n < a.length;) {
      if (!c[n]) {
        n++;
        continue;
      }
      let u = n;
      for (; u < a.length && c[u];) u++;
      let d = new Mf();
      const beam=[0,.035,.060,.018,0,.018,.060,.035,0];
      for (let e = n; e < u; e++) {
        let r = a[e],
          c = r.width / 2,
          l = s * (c + t.vergeWidth * 0.55),
          u = Xm(r, s * c, t.crown) - 0.2 * 0.55,
          f = r.pos[0] + r.left[0] * l,
          p = r.pos[1] + r.left[1] * l,
          m = r.s / 4,
          h = [-r.left[0] * s, -r.left[1] * s, 0];
        for(const back of [0,.004])beam.forEach((depth,j)=>{
          const t=j/8;
          d.vertex([f+h[0]*(depth-back),p+h[1]*(depth-back),u+e_+(t_-e_)*t],m,1-t);
        });
        if ((e - n) % o === 0) {
          let e = 0.08 * s;
          $g(
            i.next(),
            [f + r.left[0] * e, p + r.left[1] * e],
            r.tan,
            0.1,
            0.1,
            u - 0.4,
            u + t_ - 0.03,
          );
        }
      }
      for(let row=0;row<u-n-1;row++)for(let j=0;j<8;j++){
        const t=row*18+j,v=t+18;
        if(s<0){d.quad(t,t+1,v+1,v);d.quad(t+9,v+9,v+10,t+10)}
        else{d.quad(t,v,v+1,t+1);d.quad(t+9,t+10,v+10,v+9)}
      }
      (u - n > 1 &&
        r.push(
          d.toKn5(`1WALL_RAIL_${e === 0 ? `L` : `R`}_${mg(l++)}`, `rail`, {
            castShadows: !0,
          }),
        ),
        (n = u));
    }
  }
  return {
    rails: r,
    posts: i.all().map((e, t) => e.toKn5(`RAILPOSTS_${mg(t)}`, `steel`)),
  };
}
function i_(e, t, n) {
  let r = new Ug(20),
    i = Math.max(1, Math.round(50 / t.spacing)),
    a = Math.round(30 / t.spacing),
    o = e.samples;
  for (let e = a; e < o.length - a; e += i) {
    let i = o[e];
    for (let a of [0, 1]) {
      if (n[a].slice(Math.max(0, e - 5), e + 6).some(Boolean)) continue;
      let o = a === 0 ? 1 : -1,
        s = i.width / 2,
        c = o * (s + t.vergeWidth * 0.75),
        l = Xm(i, o * s, t.crown) - 0.2 * 0.75;
      $g(
        r.next(),
        [i.pos[0] + i.left[0] * c, i.pos[1] + i.left[1] * c],
        i.tan,
        0.1,
        0.05,
        l - 0.3,
        l + 1,
      );
    }
  }
  return r.all().map((e, t) => e.toKn5(`GUIDEPOSTS_${mg(t)}`, `guidepost`));
}
var a_ = 0.015,
  o_ = 0.1,
  s_ = 1.15,
  c_ = 5.5;
function l_(e, t = 300) {
  let n = e.samples,
    r = n.length,
    i = r > 1 ? n[1].s - n[0].s : 2,
    a = Math.max(1, Math.round(4 / i)),
    o = Math.ceil(t / i),
    s = (t) => (e.closed ? ((t % r) + r) % r : t),
    c = (c, l) => {
      let u = n[c],
        d = 0;
      for (let f = a; f <= o; f += a) {
        let o = c + l * f;
        if (!e.closed && (o < 0 || o >= r)) return t;
        let p = n[s(o)],
          m = p.pos[0] - u.pos[0],
          h = p.pos[1] - u.pos[1],
          g = Math.hypot(m, h) || 1,
          _ = !1;
        for (let e = a; e < f && !_; e += a) {
          let t = n[s(c + l * e)];
          Math.abs((t.pos[0] - u.pos[0]) * h - (t.pos[1] - u.pos[1]) * m) / g >
            t.width / 2 + 1.5 && (_ = !0);
          let r = e / f;
          t.h > u.h + s_ + (p.h - u.h) * r && (_ = !0);
        }
        if (_) return d;
        d = f * i;
      }
      return t;
    };
  return { fwd: n.map((e, t) => c(t, 1)), back: n.map((e, t) => c(t, -1)) };
}
function u_(e, t, n, r) {
  let i = e.slice(),
    a = i.length,
    o = Math.round(n / t),
    s = Math.round(r / t),
    c = -1;
  for (let e = 0; e < a; e++)
    if (i[e]) {
      if (c >= 0 && e - c > 1 && e - c <= o)
        for (let t = c; t < e; t++) i[t] = !0;
      c = e;
    }
  for (let e = 0; e < a;) {
    if (!i[e]) {
      e++;
      continue;
    }
    let t = e;
    for (; t < a && i[t];) t++;
    if (t - e < s) for (let n = e; n < t; n++) i[n] = !1;
    e = t;
  }
  return i;
}
function d_(e) {
  let t = e.samples.length > 1 ? e.samples[1].s - e.samples[0].s : 2,
    { fwd: n, back: r } = l_(e);
  return {
    barrierFwd: u_(
      n.map((e) => e < 250),
      t,
      40,
      30,
    ),
    barrierBack: u_(
      r.map((e) => e < 250),
      t,
      40,
      30,
    ),
  };
}
function f_(e, t) {
  let n = e.samples,
    r = 0,
    i = n.length - 1;
  for (; r < i;) {
    let e = (r + i + 1) >> 1;
    n[e].s <= t ? (r = e) : (i = e - 1);
  }
  return r;
}
function p_(e, t) {
  let n = e.samples,
    r = f_(e, t),
    i = Math.min(n.length - 1, r + 1),
    a = n[r],
    o = n[i],
    s = i === r ? 0 : Math.max(0, Math.min(1, (t - a.s) / (o.s - a.s))),
    c = (e, t) => e + (t - e) * s,
    l = c(a.tan[0], o.tan[0]),
    u = c(a.tan[1], o.tan[1]),
    d = Math.hypot(l, u) || 1;
  return {
    ...a,
    pos: [c(a.pos[0], o.pos[0]), c(a.pos[1], o.pos[1])],
    tan: [l / d, u / d],
    left: [-u / d, l / d],
    s: t,
    h: c(a.h, o.h),
    bank: c(a.bank, o.bank),
    width: c(a.width, o.width),
  };
}
function m_(e, t, n = () => !1, r = () => !1, i, a = []) {
  let o = new Ug(0),
    s = new Ug(0),
    c = new Ug(0),
    l = e.samples,
    u = e.closed ? e.length : l[l.length - 1].s,
    d = (n, r, i, a = o_, s = o) => {
      if (r - n < 0.2) return;
      let c = [n];
      for (let t = f_(e, n) + 1; t < l.length && l[t].s < r; t++)
        c.push(l[t].s);
      c.push(r);
      let u = s.next(c.length * 2),
        d = u.vertexCount;
      for (let n of c) {
        let r = p_(e, n),
          o = i(r);
        for (let e of [a / 2, -a / 2]) {
          let i = o + e;
          (u.vertex(
            [
              r.pos[0] + r.left[0] * i,
              r.pos[1] + r.left[1] * i,
              Xm(r, i, t.crown) + a_,
            ],
            e > 0 ? 0 : 1,
            n,
          ),
            u.normals.push(0, 0, 1));
        }
      }
      for (let e = 0; e < c.length - 1; e++) {
        let t = d + e * 2,
          n = t + 2;
        u.quad(t, t + 1, n + 1, n);
      }
    },
    f = (e) => {
      let t = [],
        r = -1;
      for (let i = 0; i <= l.length; i++) {
        let a = i < l.length && e(i) && !n(l[i].s);
        (a && r < 0 && (r = l[i].s),
          !a && r >= 0 && (t.push([r, i < l.length ? l[i].s : u]), (r = -1)));
      }
      return t;
    },
    p = (e) => !i?.covered(e),
    m = (e) => l[e].width >= c_ && p(e) && !(/^(living_street|residential)$/.test(t.localTags?.[e]?.cls) && l[e].width<8),
    centerPaint=t.region?.yellow?s:o;
  for (let t of i?.lines ?? []) {
    let n = (n) => {
        let r = Math.max(t.i0, Math.min(t.i1, f_(e, n.s)));
        return t.t[r - t.i0];
      },
      r = t.colour === `yellow` ? s : o;
    for (let [e, i] of f((e) => e >= t.i0 && e <= t.i1))
      if (t.kind === `solid`) d(e, i, n, o_, r);
      else
        for (
          let a = Math.floor((e - t.phase) / 12) * 12 + t.phase;
          a < i;
          a += 12
        )
          d(Math.max(e, a), Math.min(i, a + 3), n, o_, r);
  }
  for (let e of [1, -1])
    for (let [t, n] of f((t) => m(t) && !r(e, l[t].s)))
      d(t, n, (t) => e * (t.width / 2 - 0.2));
  let h = d_(e),
    g = (e, t, n) => {
      for (let r = Math.ceil(e / 12) * 12 - 12; r < t; r += 12)
        d(Math.max(e, r), Math.min(t, r + 3), () => n,o_,centerPaint);
    },
    _ = (forwardBarrier, backwardBarrier) => (n) =>
      m(n) && !t.localTags?.[n]?.one && h.barrierFwd[n] === forwardBarrier && h.barrierBack[n] === backwardBarrier;
  if(t.throughLanes){
    for(let lane=1;lane<t.throughLanes;lane++)for(const [start,end] of f(m))
      for(let x=start;x<end;x+=12)d(x,Math.min(end,x+3),q=>q.width*(lane/t.throughLanes-.5));
  }else{
  for (let [e, t] of f(_(!1, !1))) g(e, t, 0);
  for (let [e, t] of f(_(!0, !0))) (d(e, t, () => o_,o_,centerPaint), d(e, t, () => -0.1,o_,centerPaint));
  for (let [e, t] of f(_(!0, !1))) (d(e, t, () => o_,o_,centerPaint), g(e, t, -0.1));
  for (let [e, t] of f(_(!1, !0))) (d(e, t, () => -0.1,o_,centerPaint), g(e, t, o_));
  }
  let v = (n, r, i, a) => {
      let s = Math.max(i, a),
        c = Math.min(i, a),
        l = Math.max(1, Math.ceil((s - c) / 0.5)),
        u = o.next(4 * (l + 1)),
        d = u.vertexCount;
      for (let i = 0; i <= 3; i++) {
        let a = p_(e, n + ((r - n) * i) / 3);
        for (let e = 0; e <= l; e++) {
          let n = s - ((s - c) * e) / l;
          (u.vertex(
            [
              a.pos[0] + a.left[0] * n,
              a.pos[1] + a.left[1] * n,
              Xm(a, n, t.crown) + a_,
            ],
            0,
            0,
          ),
            u.normals.push(0, 0, 1));
        }
      }
      let f = l + 1;
      for (let e = 0; e < 3; e++)
        for (let t = 0; t < l; t++) {
          let n = d + e * f + t,
            r = n + f;
          u.quad(n, n + 1, r + 1, r);
        }
    },
    y = (t, n) => {
      let r = f_(e, t),
        a = l[r].width / 2,
        o = n >= 0 ? 1 : -1,
        s = [0, o * a];
      for (let e of i?.lines ?? []) {
        if (r < e.i0 || r > e.i1) continue;
        let t = e.t[r - e.i0];
        t * o > 0.5 && t * o < a - 0.5 && s.push(t);
      }
      s.sort((e, t) => e - t);
      for (let e = 0; e < s.length - 1; e++)
        if (n >= s[e] && n <= s[e + 1] && s[e + 1] - s[e] < 4.6)
          return (s[e] + s[e + 1]) / 2;
      let c = Math.max(1, Math.round(a / 3.4)),
        u = a / c;
      return (
        o *
        (Math.max(0, Math.min(c - 1, Math.floor(Math.abs(n) / u))) + 0.5) *
        u
      );
    },
    b = (n, r, i) => {
      let a = r >= 0 ? 1 : -1,
        s = (i, o, s) => {
          let c = p_(e, n + a * o),
            l = r + a * s;
          (i.vertex(
            [
              c.pos[0] + c.left[0] * l,
              c.pos[1] + c.left[1] * l,
              Xm(c, l, t.crown) + a_,
            ],
            0,
            0,
          ),
            i.normals.push(0, 0, 1));
        };
      for (let e of i.lines)
        for (let t = 0; t < e.length - 1; t++) {
          let [n, r] = e[t],
            [a, c] = e[t + 1],
            l = Math.hypot(a - n, c - r) || 1,
            u = (a - n) / l,
            d = (c - r) / l,
            f = i.width / 2,
            p = -d * f,
            m = u * f,
            h = n - u * f,
            g = r - d * f,
            _ = a + u * f,
            v = c + d * f,
            y = o.next(4),
            b = y.vertexCount;
          (s(y, h - p, g - m),
            s(y, _ - p, v - m),
            s(y, _ + p, v + m),
            s(y, h + p, g + m),
            y.quad(b, b + 1, b + 2, b + 3));
        }
      for (let e of i.heads) {
        let [t, n] = e.at,
          [r, i] = e.dir,
          a = o.next(3),
          c = a.vertexCount;
        (s(a, t + i * g_, n - r * g_),
          s(a, t + r * h_, n + i * h_),
          s(a, t - i * g_, n + r * g_),
          a.tri(c, c + 1, c + 2));
      }
    };
  for (let t of a) {
    if (n(t.s) || t.s < 1 || t.s > u - 1) continue;
    let r = p_(e, t.s).width / 2 - 0.2,
      i = t.t >= 0 ? 1 : -1;
    if (t.kind === `start`) v(t.s - 0.2, t.s + 0.2, -r, r);
    else if (t.kind === `finish`)
      for (let e = 0; e < 2; e++)
        for (let n = -r, i = 0; n < r - 0.05; n += 0.5, i++)
          (i + e) % 2 == 0 &&
            v(t.s - 0.5 + e * 0.5, t.s + e * 0.5, n, Math.min(r, n + 0.5));
    else if (t.kind === `stop`) v(t.s - 0.15, t.s + 0.15, 0, i * r);
    else if (t.kind === `giveway`)
      for (let e = 0.1; e < r; e += 1.2)
        v(t.s - 0.15, t.s + 0.15, i * e, i * Math.min(r, e + 0.6));
    else if (t.kind === `zebra`)
      for (let e = -r; e < r - 0.4; e += 1) v(t.s - 1.5, t.s + 1.5, e, e + 0.5);
    else {
      let e =
        t.kind === `arrow`
          ? v_(t.shape)
          : t.kind === `symbol`
            ? S_(t.shape)
            : x_(t.shape);
      if (!e) continue;
      let n = Math.max(1, Math.min(u - 1 - e.length, t.s - e.length / 2));
      b(i > 0 ? n : n + e.length, y(t.s, t.t), e);
    }
  }
  for (let r = 24; !t.throughLanes&&r < u - 12; r += 24) {
    if (!m(f_(e, r)) || n(r)) continue;
    let i = p_(e, r);
    C_(c.next(20), i, Xm(i, 0, t.crown));
  }
  return [
    ...o
      .all()
      .map((e, t) =>
        e.toKn5(`MARKINGS_${mg(t)}`, `paint`, { castShadows: !1 }),
      ),
    ...s
      .all()
      .map((e, t) =>
        e.toKn5(`MARKINGS_Y_${mg(t)}`, `paint_yellow`, { castShadows: !1 }),
      ),
    ...c
      .all()
      .map((e, t) => e.toKn5(`RRPM_${mg(t)}`, `rrpm`, { castShadows: !1 })),
  ];
}
var h_ = 1.2,
  g_ = 0.36,
  __ = (e, t) => {
    let n = Math.hypot(e, t) || 1;
    return [e / n, t / n];
  };
function v_(e = `straight`) {
  let t = {
      line: [
        [0, 0],
        [3.8, 0],
      ],
      head: { at: [3.8, 0], dir: [1, 0] },
    },
    n = (e, t) => {
      let n = [t + 1, e * 0.55];
      return { line: [[t, 0], n], head: { at: n, dir: __(1, e * 0.55) } };
    },
    r = {
      straight: [t],
      left: [
        {
          line: [
            [0, 0],
            [2.4, 0],
          ],
          head: null,
        },
        n(1, 2.4),
      ],
      right: [
        {
          line: [
            [0, 0],
            [2.4, 0],
          ],
          head: null,
        },
        n(-1, 2.4),
      ],
      "split-left-or-straight": [t, n(1, 1.6)],
      "split-right-or-straight": [t, n(-1, 1.6)],
      "split-left-or-right": [
        {
          line: [
            [0, 0],
            [2.4, 0],
          ],
          head: null,
        },
        n(1, 2.4),
        n(-1, 2.4),
      ],
    }[e];
  return r
    ? {
        lines: r.map((e) => e.line),
        heads: r.flatMap((e) => (e.head ? [e.head] : [])),
        width: 0.2,
        length: 5,
      }
    : null;
}
var y_ = {
    0: [
      [
        [0, 0],
        [1, 0],
        [1, 1],
        [0, 1],
        [0, 0],
      ],
    ],
    1: [
      [
        [0.5, 0],
        [0.5, 1],
        [0.2, 0.8],
      ],
    ],
    2: [
      [
        [0, 1],
        [1, 1],
        [1, 0.5],
        [0, 0.5],
        [0, 0],
        [1, 0],
      ],
    ],
    3: [
      [
        [0, 1],
        [1, 1],
        [1, 0],
        [0, 0],
      ],
      [
        [0.2, 0.5],
        [1, 0.5],
      ],
    ],
    4: [
      [
        [0, 1],
        [0, 0.45],
        [1, 0.45],
      ],
      [
        [0.75, 1],
        [0.75, 0],
      ],
    ],
    5: [
      [
        [1, 1],
        [0, 1],
        [0, 0.5],
        [1, 0.5],
        [1, 0],
        [0, 0],
      ],
    ],
    6: [
      [
        [1, 1],
        [0, 1],
        [0, 0],
        [1, 0],
        [1, 0.5],
        [0, 0.5],
      ],
    ],
    7: [
      [
        [0, 1],
        [1, 1],
        [0.35, 0],
      ],
    ],
    8: [
      [
        [0, 0],
        [1, 0],
        [1, 1],
        [0, 1],
        [0, 0],
      ],
      [
        [0, 0.5],
        [1, 0.5],
      ],
    ],
    9: [
      [
        [1, 0.5],
        [0, 0.5],
        [0, 1],
        [1, 1],
        [1, 0],
        [0, 0],
      ],
    ],
  },
  b_ = {
    A: [
      [
        [0, 0],
        [0.5, 1],
        [1, 0],
      ],
      [
        [0.2, 0.4],
        [0.8, 0.4],
      ],
    ],
    B: [
      [
        [0, 0],
        [0, 1],
        [0.8, 1],
        [1, 0.85],
        [1, 0.62],
        [0.8, 0.5],
        [0, 0.5],
      ],
      [
        [0.8, 0.5],
        [1, 0.38],
        [1, 0.12],
        [0.8, 0],
        [0, 0],
      ],
    ],
    C: [
      [
        [1, 1],
        [0, 1],
        [0, 0],
        [1, 0],
      ],
    ],
    D: [
      [
        [0, 0],
        [0, 1],
        [0.65, 1],
        [1, 0.7],
        [1, 0.3],
        [0.65, 0],
        [0, 0],
      ],
    ],
    E: [
      [
        [1, 1],
        [0, 1],
        [0, 0],
        [1, 0],
      ],
      [
        [0, 0.5],
        [0.75, 0.5],
      ],
    ],
    F: [
      [
        [1, 1],
        [0, 1],
        [0, 0],
      ],
      [
        [0, 0.5],
        [0.75, 0.5],
      ],
    ],
    G: [
      [
        [1, 1],
        [0, 1],
        [0, 0],
        [1, 0],
        [1, 0.5],
        [0.5, 0.5],
      ],
    ],
    H: [
      [
        [0, 0],
        [0, 1],
      ],
      [
        [1, 0],
        [1, 1],
      ],
      [
        [0, 0.5],
        [1, 0.5],
      ],
    ],
    I: [
      [
        [0.5, 0],
        [0.5, 1],
      ],
    ],
    J: [
      [
        [1, 1],
        [1, 0],
        [0, 0],
        [0, 0.3],
      ],
    ],
    K: [
      [
        [0, 0],
        [0, 1],
      ],
      [
        [1, 1],
        [0, 0.45],
        [1, 0],
      ],
    ],
    L: [
      [
        [0, 1],
        [0, 0],
        [1, 0],
      ],
    ],
    M: [
      [
        [0, 0],
        [0, 1],
        [0.5, 0.5],
        [1, 1],
        [1, 0],
      ],
    ],
    N: [
      [
        [0, 0],
        [0, 1],
        [1, 0],
        [1, 1],
      ],
    ],
    O: [
      [
        [0, 0],
        [1, 0],
        [1, 1],
        [0, 1],
        [0, 0],
      ],
    ],
    P: [
      [
        [0, 0],
        [0, 1],
        [1, 1],
        [1, 0.5],
        [0, 0.5],
      ],
    ],
    R: [
      [
        [0, 0],
        [0, 1],
        [1, 1],
        [1, 0.5],
        [0, 0.5],
        [1, 0],
      ],
    ],
    S: [
      [
        [1, 1],
        [0, 1],
        [0, 0.5],
        [1, 0.5],
        [1, 0],
        [0, 0],
      ],
    ],
    T: [
      [
        [0, 1],
        [1, 1],
      ],
      [
        [0.5, 1],
        [0.5, 0],
      ],
    ],
    U: [
      [
        [0, 1],
        [0, 0],
        [1, 0],
        [1, 1],
      ],
    ],
    V: [
      [
        [0, 1],
        [0.5, 0],
        [1, 1],
      ],
    ],
    W: [
      [
        [0, 1],
        [0.25, 0],
        [0.5, 0.6],
        [0.75, 0],
        [1, 1],
      ],
    ],
    X: [
      [
        [0, 0],
        [1, 1],
      ],
      [
        [0, 1],
        [1, 0],
      ],
    ],
    Y: [
      [
        [0, 1],
        [0.5, 0.5],
        [1, 1],
      ],
      [
        [0.5, 0.5],
        [0.5, 0],
      ],
    ],
    Z: [
      [
        [0, 1],
        [1, 1],
        [0, 0],
        [1, 0],
      ],
    ],
  };
function x_(e = ``) {
  let t = e
    .toUpperCase()
    .split(/[-\s]+/)
    .filter(Boolean);
  if (!t.length || t.length > 2) return null;
  let n = (e) => y_[e] ?? b_[e];
  if (t.some((e) => e.length > 8 || [...e].some((e) => !n(e)))) return null;
  let r = [],
    i = 0.75;
  return (
    t.forEach((e, t) => {
      let a = [...e],
        o = /^\d+$/.test(e) ? 0.35 : 0.2,
        s = Math.min(0.75, (2.8 - o * (a.length - 1)) / a.length);
      i = Math.min(i, s);
      let c = a.length * s + (a.length - 1) * o,
        l = t * 4.5;
      a.forEach((e, t) => {
        let i = t * (s + o);
        for (let t of n(e))
          r.push(t.map(([e, t]) => [l + t * 3, c / 2 - (i + e * s)]));
      });
    }),
    {
      lines: r,
      heads: [],
      width: i < 0.5 ? 0.12 : 0.18,
      length: 3 * t.length + 1.5 * (t.length - 1),
    }
  );
}
function S_(e = ``) {
  if (e !== `bicycle`) return null;
  let t = ([e, t]) => [t * 1.6, -e * 0.62],
    n = (e) =>
      Array.from({ length: 17 }, (n, r) =>
        t([
          e + Math.cos((r / 16) * Math.PI * 2) * 0.38,
          0.38 + Math.sin((r / 16) * Math.PI * 2) * 0.38,
        ]),
      ),
    r = [-0.62, 0.38],
    i = [0.62, 0.38],
    a = [0, 0.38],
    o = [-0.18, 0.95],
    s = [0.48, 1],
    c = [
      n(-0.62),
      n(0.62),
      [r, a, o, r].map(t),
      [o, s, a].map(t),
      [s, i].map(t),
      [
        [-0.32, 1],
        [-0.04, 1],
      ].map((e) => t(e)),
      [s, [0.36, 1.14]].map((e) => t(e)),
    ];
  return {
    lines: c,
    heads: [],
    width: 0.08,
    length: Math.max(...c.flat().map((e) => e[0])),
  };
}
function C_(e, t, n) {
  let r = t.tan[0] * 0.05,
    i = t.tan[1] * 0.05,
    a = t.left[0] * 0.05,
    o = t.left[1] * 0.05,
    s = [
      [t.pos[0] - r - a, t.pos[1] - i - o],
      [t.pos[0] + r - a, t.pos[1] + i - o],
      [t.pos[0] + r + a, t.pos[1] + i + o],
      [t.pos[0] - r + a, t.pos[1] - i + o],
    ];
  for (let t = 0; t < 4; t++) {
    let r = s[t],
      i = s[(t + 1) % 4],
      a = i[0] - r[0],
      o = i[1] - r[1],
      c = Math.hypot(a, o) || 1,
      l = [o / c, -a / c, 0.3],
      u = e.vertexCount;
    (e.vertex([r[0], r[1], n], 0, 1),
      e.vertex([i[0], i[1], n], 1, 1),
      e.vertex([i[0], i[1], n + 0.02], 1, 0),
      e.vertex([r[0], r[1], n + 0.02], 0, 0));
    for (let t = 0; t < 4; t++) e.normals.push(...l);
    e.quad(u, u + 1, u + 2, u + 3);
  }
  let c = e.vertexCount;
  for (let t of s)
    (e.vertex([t[0], t[1], n + 0.02], 0, 0), e.normals.push(0, 0, 1));
  e.quad(c, c + 1, c + 2, c + 3);
}
var w_ = 0.25;
function T_(e, t, n) {
  let r = n.chunkSize,
    i = n.corridor + r * 0.75,
    a = e.samples.map((e) => e.pos[0]),
    o = e.samples.map((e) => e.pos[1]),
    s = Math.floor((Math.min(...a) - n.corridor) / r),
    c = Math.floor((Math.max(...a) + n.corridor) / r),
    l = Math.floor((Math.min(...o) - n.corridor) / r),
    u = Math.floor((Math.max(...o) + n.corridor) / r),
    d = [];
  for (let e = l; e <= u; e++)
    for (let n = s; n <= c; n++) {
      let a = n * r,
        o = e * r;
      t.nearest(a + r / 2, o + r / 2, i) &&
        d.push({
          key: `t${String(d.length).padStart(3, `0`)}`,
          minX: a,
          minY: o,
          maxX: a + r,
          maxY: o + r,
        });
    }
  return d;
}
var E_ = (e) => {
  let t = Math.max(0, Math.min(1, e));
  return t * t * (3 - 2 * t);
};
function D_(e, t, n, r) {
  let i = k_(e, t, n, r, t.segmentCount - 1);
  return (t, a) => {
    let o = i(t, a);
    for (let i of e.roundabouts) {
      let e = Math.hypot(t - i.c[0], a - i.c[1]),
        s = Am(i) + r.vergeWidth;
      if (e > s + r.terrainBlend) continue;
      let c = Mm(i, Am(i)) - w_ + (i.kerbed ? w_ + gg - 0.03 : 0);
      if (e <= s)
        return {
          h: O_(Mm(i, Math.min(e, Am(i))), c, s - e, r),
          dist: Math.min(o.dist, 0),
        };
      if (o.dist <= o.inner) return o;
      let l = E_((e - s) / r.terrainBlend),
        u = c + (n(t, a) - c) * l,
        d = n(t, a);
      return Math.abs(u - d) > Math.abs(o.h - d)
        ? { h: u, dist: Math.min(o.dist, e) }
        : o;
    }
    return o;
  };
}
function O_(e, t, n, r) {
  let i = Math.min(1, Math.max(0, n) / (2 * r.terrainStep));
  return t + (e - r.terrainUnderRoad - t) * i;
}
function k_(e, t, n, r, i) {
  return (a, o) => {
    let s = n(a, o),
      c = t.nearest(a, o, r.corridor + r.terrainBlend + 10);
    if (!c) return { h: s, dist: 1 / 0, inner: 0 };
    const structure=e.samples[c.seg].structure;
    if(structure==="bridge"&&s<e.samples[c.seg].h-1.2)return {h:s,dist:c.dist,inner:0};
    let l = t.at(c),
      u = l.width / 2,
      d = u + r.vergeWidth + (l.kerb > 0 ? vg : 0),
      f = Math.max(-u, Math.min(u, c.t)),
      p = l.h + l.bank * f - r.crown * Math.abs(f),
      m =
        !e.closed &&
        ((c.seg === 0 && c.frac === 0) || (c.seg === i && c.frac === 1)),
      h = p - w_ + (w_ + gg - 0.03) * l.kerb;
    if((structure==="tunnel"||structure==="underpass")&&c.dist<=u+5)
      return {h:Math.min(p-.24,h),dist:c.dist,inner:d};
    if (!m && c.dist <= d)
      return { h: O_(p, h, d - c.dist, r), dist: c.dist, inner: d };
    let g = E_((c.dist - d) / r.terrainBlend);
    // Near adjacent switchbacks, taper each cut to the original hillside.
    if(g<1 && c.dist>d && !structure){
      const other=t.nearest(a,o,c.dist+8,j=>{
        let delta=Math.abs(e.samples[j].s-e.samples[c.seg].s);
        return (e.closed?Math.min(delta,e.length-delta):delta)<Math.max(35,c.dist*2.5);
      });
      if(other&&Math.abs(t.at(other).h-l.h)>2){
        const taper=E_(Math.min(1,(c.dist-d)/3))*E_(Math.max(0,1-(other.dist-c.dist)/8));
        g+=taper*(1-g);
      }
    }
    return { h: h + (s - h) * g, dist: c.dist, inner: d };
  };
}
function A_(e, t, n, r) {
  let i = e.maxX - e.minX,
    a = Math.max(1, Math.round(i / n.terrainStep)),
    o = i / a,
    s = a + 1,
    c = s + 2,
    l = new Float32Array(c * c),
    dist95=new Float32Array(s*s),
    u = new Uint8Array(c * c);
  for (let r = 0; r < c; r++)
    for (let i = 0; i < c; i++) {
      let a = t(e.minX + (i - 1) * o, e.minY + (r - 1) * o);
      if(i&&r&&i<=s&&r<=s)dist95[(r-1)*s+i-1]=a.dist;
      ((l[r * c + i] = a.h), (u[r * c + i] = +(a.dist <= n.corridor)));
    }
  let d = (e, t) => (t + 1) * c + (e + 1),
    f = new Uint8Array(s * s),
    p = [];
  for (let e = 0; e < a; e++)
    for (let t = 0; t < a; t++)
      u[d(t, e)] &&
        u[d(t + 1, e)] &&
        u[d(t, e + 1)] &&
        u[d(t + 1, e + 1)] &&
        (p.push(t, e),
        (f[e * s + t] =
          f[e * s + t + 1] =
          f[(e + 1) * s + t] =
          f[(e + 1) * s + t + 1] =
            1));
  if (!p.length) return null;
  let m = new Mf();
  m.normals = [];
  let h = new Int32Array(s * s).fill(-1);
  for (let t = 0; t < s; t++)
    for (let n = 0; n < s; n++) {
      if (!f[t * s + n]) continue;
      let i = e.minX + n * o,
        c = e.minY + t * o,
        u = r ? n / a : i / 10,
        p = r ? 1 - t / a : -c / 10;
      h[t * s + n] = m.vertex([i, c, l[d(n, t)]], u, p);
      let g = (l[d(n + 1, t)] - l[d(n - 1, t)]) / (2 * o),
        _ = (l[d(n, t + 1)] - l[d(n, t - 1)]) / (2 * o),
        v = Math.hypot(g, _, 1);
      m.normals.push(-g / v, -_ / v, 1 / v);
    }
  const reduced=architecture.reduceGround(m,s,h,dist95);
  for (let e = 0; e < p.length; e += 2) {
    let t = p[e],
      n = p[e + 1],
      r = h[n * s + t],
      i = h[n * s + t + 1],
      a = h[(n + 1) * s + t + 1],
      o = h[(n + 1) * s + t];
    if(reduced[n*s+t])continue;
    (t + n) % 2 == 0 ? m.quad(r, i, a, o) : m.quad(i, a, o, r);
  }
  let g = r ? `terrain_${e.key}` : `grass`;
  const out=m.toKn5(`1GRASS_${e.key}`, g);out.originalTriangles=p.length;return out;
}
var j_ = {
    house: {
      period: 8,
      storey: 3,
      openings: [
        { x0: 1.125, x1: 3.375, z0: 0.94, z1: 2.25 },
        { x0: 5.31, x1: 6.56, z0: 1.44, z1: 2.25 },
      ],
      panes: !0,
      plain: [0.1, 0.85],
    },
    modern: {
      period: 8,
      storey: 3,
      openings: [
        { x0: 0.8, x1: 3.8, z0: 0.15, z1: 2.45 },
        { x0: 5.6, x1: 6.2, z0: 0.6, z1: 2.45 },
      ],
      panes: !0,
      plain: [2.5, 2.95],
    },
    queenslander: {
      period: 4,
      storey: 3,
      openings: [
        { x0: 0.9, x1: 1.75, z0: 0.75, z1: 2.3 },
        { x0: 2.25, x1: 3.1, z0: 0.75, z1: 2.3 },
      ],
      panes: !0,
      plain: [0.1, 0.7],
      band: `hood`,
    },
    flats: {
      period: 6,
      storey: 2.8,
      openings: [
        { x0: 0.8, x1: 2.6, z0: 0.9, z1: 2.2 },
        { x0: 4, x1: 4.9, z0: 1.3, z1: 2.2 },
      ],
      panes: !0,
      plain: [0.1, 0.85],
    },
    apartment: {
      period: 7,
      storey: 3,
      openings: [
        { x0: 0.4, x1: 5, z0: 0.25, z1: 2.7 },
        { x0: 5.6, x1: 6.6, z0: 0.9, z1: 2.4 },
      ],
      panes: !0,
      plain: [2.75, 2.95],
      band: `balcony`,
    },
    office: {
      period: 3,
      storey: 3.6,
      openings: [{ x0: 0.08, x1: 2.92, z0: 0.95, z1: 3.15 }],
      panes: !0,
      plain: [0.1, 0.9],
    },
    curtain: {
      period: 1.5,
      storey: 3.6,
      openings: [{ x0: 0.04, x1: 1.46, z0: 0.06, z1: 3.54 }],
      panes: !1,
      plain: [0, 0.05],
    },
    shopfront: {
      period: 6,
      storey: 4,
      openings: [
        { x0: 0.3, x1: 2.6, z0: 0.35, z1: 3, kind: `shop` },
        { x0: 2.8, x1: 3.9, z0: 0, z1: 2.4, kind: `door` },
        { x0: 4.1, x1: 5.7, z0: 0.35, z1: 3, kind: `shop` },
      ],
      panes: !0,
      plain: [3.9, 4],
      band: `sign`,
    },
    shopupper: {
      period: 5,
      storey: 3.2,
      openings: [
        { x0: 0.9, x1: 2.1, z0: 0.9, z1: 2.5 },
        { x0: 2.9, x1: 4.1, z0: 0.9, z1: 2.5 },
      ],
      panes: !0,
      plain: [0.1, 0.85],
    },
    industrial: {
      period: 12,
      storey: 6,
      openings: [{ x0: 1, x1: 4, z0: 3.6, z1: 4.2 }],
      panes: !1,
      plain: [0, 3.5],
    },
    hall: {
      period: 4,
      storey: 4.5,
      openings: [{ x0: 1.4, x1: 2.6, z0: 1, z1: 3.6 }],
      panes: !0,
      plain: [0.1, 0.95],
    },
    blank: { period: 4, storey: 3, openings: [], panes: !1, plain: [0, 3] },
  },
  M_ = [236, 236, 230],
  N_ = [52, 54, 56],
  Q = (e, t, n, r, i = M_, a) => ({
    name: e,
    wall: t,
    colour: n,
    trim: i,
    layout: r,
    ...(a ? { sign: a } : {}),
  }),
  P_ = [
    Q(`brick_red`, `brick`, [150, 78, 58], `house`),
    Q(`brick_cream`, `brick`, [214, 190, 148], `house`),
    Q(`brick_brown`, `brick`, [118, 74, 56], `house`),
    Q(`brick_tan`, `brick`, [186, 128, 86], `house`),
    Q(`brick_dark`, `brick`, [86, 74, 72], `house`),
    Q(`brick_painted`, `brick`, [226, 223, 215], `house`, [70, 72, 74]),
    Q(`wb_white`, `weatherboard`, [238, 236, 226], `house`),
    Q(`wb_cream`, `weatherboard`, [236, 224, 190], `house`),
    Q(`wb_grey`, `weatherboard`, [196, 200, 200], `house`),
    Q(`wb_sage`, `weatherboard`, [168, 182, 156], `house`),
    Q(`wb_blue`, `weatherboard`, [186, 202, 214], `house`),
    Q(`wb_yellow`, `weatherboard`, [234, 218, 160], `house`),
    Q(`fibro_white`, `fibro`, [226, 224, 214], `house`),
    Q(`fibro_mint`, `fibro`, [204, 220, 200], `house`),
    Q(`fibro_blue`, `fibro`, [196, 212, 224], `house`),
    Q(`fibro_pink`, `fibro`, [228, 204, 198], `house`),
    Q(`render_white`, `render`, [238, 236, 230], `modern`, N_),
    Q(`render_grey`, `render`, [178, 180, 180], `modern`, N_),
    Q(`render_charcoal`, `render`, [86, 88, 90], `modern`, [30, 30, 32]),
    Q(`render_sand`, `render`, [216, 198, 164], `modern`, N_),
    Q(`render_terracotta`, `render`, [196, 142, 112], `modern`, M_),
    Q(`clad_timber`, `cladding`, [146, 112, 80], `modern`, N_),
    Q(`clad_black`, `cladding`, [58, 58, 60], `modern`, [200, 200, 196]),
    Q(
      `qld_white`,
      `weatherboard`,
      [240, 238, 230],
      `queenslander`,
      [60, 96, 72],
    ),
    Q(
      `qld_cream`,
      `weatherboard`,
      [236, 226, 196],
      `queenslander`,
      [128, 44, 40],
    ),
    Q(`qld_blue`, `weatherboard`, [200, 214, 222], `queenslander`, M_),
    Q(
      `qld_yellow`,
      `weatherboard`,
      [238, 224, 170],
      `queenslander`,
      [60, 80, 110],
    ),
    Q(`flats_red`, `brick`, [150, 78, 58], `flats`),
    Q(`flats_cream`, `brick`, [214, 190, 148], `flats`),
    Q(`flats_brown`, `brick`, [118, 74, 56], `flats`),
    Q(`flats_render`, `render`, [232, 228, 218], `flats`, N_),
    Q(`apt_white`, `render`, [238, 238, 234], `apartment`, N_),
    Q(`apt_grey`, `render`, [176, 178, 178], `apartment`, N_),
    Q(`apt_sand`, `render`, [220, 204, 172], `apartment`, N_),
    Q(`apt_charcoal`, `panel`, [96, 98, 100], `apartment`, [210, 210, 206]),
    Q(`office_grey`, `panel`, [176, 176, 172], `office`, [60, 64, 70]),
    Q(`office_brick`, `brick`, [118, 74, 56], `office`, [50, 50, 52]),
    Q(`office_white`, `render`, [232, 232, 228], `office`, [70, 76, 84]),
    Q(`glass_blue`, `glass`, [70, 100, 125], `curtain`, [150, 156, 162]),
    Q(`glass_green`, `glass`, [70, 110, 105], `curtain`, [160, 164, 160]),
    Q(`glass_silver`, `glass`, [130, 140, 150], `curtain`, [190, 194, 198]),
    Q(`glass_bronze`, `glass`, [110, 95, 80], `curtain`, [70, 62, 54]),
    Q(
      `shop_red`,
      `render`,
      [236, 234, 228],
      `shopfront`,
      [60, 60, 62],
      [170, 40, 40],
    ),
    Q(
      `shop_blue`,
      `brick`,
      [150, 78, 58],
      `shopfront`,
      [50, 50, 52],
      [40, 70, 140],
    ),
    Q(
      `shop_green`,
      `render`,
      [230, 220, 192],
      `shopfront`,
      [60, 60, 62],
      [40, 110, 70],
    ),
    Q(
      `shop_black`,
      `render`,
      [86, 88, 90],
      `shopfront`,
      [30, 30, 32],
      [30, 30, 30],
    ),
    Q(
      `shop_yellow`,
      `panel`,
      [200, 196, 186],
      `shopfront`,
      [60, 60, 62],
      [220, 170, 30],
    ),
    Q(`upper_brick`, `brick`, [150, 78, 58], `shopupper`),
    Q(`upper_cream`, `render`, [230, 220, 192], `shopupper`),
    Q(`upper_blue`, `render`, [196, 210, 216], `shopupper`),
    Q(
      `shed_surfmist`,
      `corrugated`,
      [228, 226, 213],
      `industrial`,
      [120, 122, 120],
    ),
    Q(
      `shed_shale`,
      `corrugated`,
      [189, 191, 186],
      `industrial`,
      [120, 122, 120],
    ),
    Q(
      `shed_woodland`,
      `corrugated`,
      [75, 76, 70],
      `industrial`,
      [140, 140, 136],
    ),
    Q(`shed_ocean`, `corrugated`, [54, 66, 82], `industrial`, [150, 150, 150]),
    Q(
      `shed_cream`,
      `corrugated`,
      [233, 220, 184],
      `industrial`,
      [120, 122, 120],
    ),
    Q(`tiltup`, `panel`, [196, 192, 182], `industrial`, [110, 110, 108]),
    Q(`hall_brick`, `brick`, [150, 78, 58], `hall`),
    Q(`hall_cream`, `brick`, [214, 190, 148], `hall`),
    Q(`lattice_white`, `lattice`, [236, 236, 230], `blank`),
    Q(`lattice_green`, `lattice`, [60, 96, 72], `blank`),
  ],
  F_ = new Map(P_.map((e, t) => [e.name, t])),
  I_ = (e) => F_.get(e),
  L_ = (e, t, n) => ({
    name: e,
    rgb: t,
    kind: n,
    ...(n === `tile` || n === `ctile` ? { tile: !0 } : {}),
  }),
  R_ = [
    L_(`surfmist`, [228, 226, 213], `metal`),
    L_(`shalegrey`, [189, 191, 186], `metal`),
    L_(`windspray`, [136, 139, 138], `metal`),
    L_(`woodland`, [75, 76, 70], `metal`),
    L_(`monument`, [50, 50, 51], `metal`),
    L_(`cream`, [233, 220, 184], `metal`),
    L_(`terracotta`, [181, 88, 58], `tile`),
    L_(`paperbark`, [203, 194, 173], `metal`),
    L_(`jasper`, [108, 97, 88], `metal`),
    L_(`manorred`, [104, 44, 34], `metal`),
    L_(`deepocean`, [54, 66, 82], `metal`),
    L_(`basalt`, [109, 108, 110], `metal`),
    L_(`dune`, [177, 173, 163], `metal`),
    L_(`zinc`, [170, 172, 170], `metal`),
    L_(`terracotta_aged`, [150, 84, 60], `tile`),
    L_(`tile_charcoal`, [72, 72, 74], `ctile`),
    L_(`tile_slate`, [112, 114, 118], `ctile`),
    L_(`tile_brown`, [118, 84, 62], `ctile`),
    L_(`tile_red`, [150, 70, 52], `ctile`),
    L_(`tile_sand`, [196, 170, 130], `ctile`),
    L_(`membrane`, [196, 196, 192], `membrane`),
    L_(`gravel`, [150, 146, 138], `gravel`),
  ],
  z_ = (e) => R_.findIndex((t) => t.name === e),
  B_ = R_.map((e, t) =>
    e.kind === `membrane` || e.kind === `gravel` ? -1 : t,
  ).filter((e) => e >= 0),
  V_ = 32;
function H_(e, t) {
  let n = Math.imul(e | 0, 374761393) ^ Math.imul(t | 0, 668265263);
  return (
    (n = Math.imul(n ^ (n >>> 13), 1274126177)),
    ((n ^ (n >>> 16)) >>> 0) / 4294967296
  );
}
function U_(e, t, n, r, i) {
  let [a, o, s] = e.colour,
    c = (e) => [a * e + r, o * e + r, s * e + r];
  switch (e.wall) {
    case `brick`: {
      let e = Math.floor(n / 0.086),
        a = (e % 2) * 0.12;
      return n % 0.086 < 0.024 || (t + a) % 0.24 < 0.028
        ? [196 + r, 190 + r, 176 + r]
        : c(
            (0.86 + H_(e, Math.floor((t + a) / 0.24)) * 0.26) *
              (0.96 + i * 0.08),
          );
    }
    case `weatherboard`: {
      let e = (n % 0.15) / 0.15;
      return c(e < 0.12 ? 0.74 : 0.95 + e * 0.05);
    }
    case `fibro`:
      return t % 1.2 < 0.06 ? c(0.9) : c(0.98 + i * 0.04);
    case `render`:
      return c(0.95 + i * 0.05);
    case `cladding`:
      return c(
        (t % 0.14) / 0.14 < 0.1
          ? 0.7
          : 0.92 + H_(Math.floor(t / 0.14), 7) * 0.12,
      );
    case `corrugated`:
      return c(0.86 + 0.14 * Math.sin((t / 0.152) * Math.PI * 2) + i * 0.04);
    case `panel`:
      return t % 3 < 0.03 || n % 3 < 0.03 ? c(0.72) : c(0.92 + i * 0.12);
    case `glass`:
      return e.trim;
    case `lattice`: {
      let e = ((t + n) / 0.15) % 1,
        i = ((t - n + 100) / 0.15) % 1;
      return e < 0.3 || i < 0.3 ? c(1) : [34 + r, 32 + r, 30 + r];
    }
  }
}
function W_(e, t, n, r = [110, 128, 146]) {
  let i = 1.25 - e * 0.6,
    a = t < 0.12 || t > 0.88 ? 0.25 : 0;
  return [
    r[0] * i + (214 - r[0] * i) * a + n,
    r[1] * i + (204 - r[1] * i) * a + n,
    r[2] * i + (184 - r[2] * i) * a + n,
  ];
}
function G_(e) {
  let t = j_[e.layout],
    n = Math.round((t.period * V_) / 4) * 4,
    r = Math.round((t.storey * V_) / 4) * 4,
    i = Hg(61 + e.name.length * 31 + e.colour[0]),
    a = Ap(n, r, Math.max(2, Math.round(t.period)), 81 + e.name.length),
    o = 0.06;
  return Dp(
    jp(n, r, (s, c, l) => {
      let u = ((s + 0.5) / n) * t.period,
        d = ((r - c - 0.5) / r) * t.storey,
        f = (i() - 0.5) * 10;
      if (t.band === `sign` && d > 3.1 && d < 3.85) {
        let t = e.sign ?? [120, 40, 40];
        return d > 3.3 &&
          d < 3.65 &&
          u > 1.2 &&
          u < 4.8 &&
          H_(Math.floor(u / 0.22), 3) > 0.3 &&
          u % 0.22 < 0.16
          ? [240, 238, 230]
          : [t[0] + f, t[1] + f, t[2] + f];
      }
      if (t.band === `balcony`) {
        if (d < 0.22)
          return [
            Math.min(255, e.colour[0] * 1.05) + f,
            Math.min(255, e.colour[1] * 1.05) + f,
            Math.min(255, e.colour[2] * 1.05) + f,
          ];
        if (d < 1.15 && u > 0.2 && u < 5.2) {
          if (d > 1.08 || u < 0.25 || u > 5.15)
            return [e.trim[0] + f, e.trim[1] + f, e.trim[2] + f];
          let n = t.openings.some(
            (e) => u > e.x0 && u < e.x1 && d > e.z0 && d < e.z1,
          )
            ? W_((d - 0.25) / 2.45, (u - 0.4) / 4.6, f)
            : U_(e, u, d, f, a[l]);
          return [n[0] * 0.7 + 51, n[1] * 0.7 + 57, n[2] * 0.7 + 58.8];
        }
      }
      for (let n of t.openings) {
        let r = u > n.x0 && u < n.x1 && d > n.z0 && d < n.z1,
          i = u > n.x0 - o && u < n.x1 + o && d > n.z0 - o && d < n.z1 + o;
        if (
          t.band === `hood` &&
          u > n.x0 - 0.12 &&
          u < n.x1 + 0.12 &&
          d > n.z1 + 0.08 &&
          d < n.z1 + 0.3
        ) {
          let t = d < n.z1 + 0.12 ? 0.6 : 1;
          return [e.trim[0] * t + f, e.trim[1] * t + f, e.trim[2] * t + f];
        }
        if (!i) continue;
        if (!r) return [e.trim[0] + f, e.trim[1] + f, e.trim[2] + f];
        let a = (u - n.x0) / (n.x1 - n.x0),
          s = (n.z1 - d) / (n.z1 - n.z0);
        if (
          (n.x1 - n.x0 > 1.6 && Math.abs(a - 0.5) * (n.x1 - n.x0) < 0.03) ||
          (e.layout === `queenslander` &&
            Math.abs(s - 0.5) * (n.z1 - n.z0) < 0.03)
        )
          return [e.trim[0] + f, e.trim[1] + f, e.trim[2] + f];
        if (e.wall === `glass`) {
          let t = d < 0.9 ? 0.65 : 1;
          return [
            e.colour[0] * t * (1.2 - s * 0.4) + f,
            e.colour[1] * t * (1.2 - s * 0.4) + f,
            e.colour[2] * t * (1.2 - s * 0.4) + f,
          ];
        }
        if (n.kind === `shop` || n.kind === `door`) {
          let e = n.kind === `shop` && s > 0.35 && (s * 6) % 1 < 0.12,
            t =
              n.kind === `shop` &&
              s > 0.35 &&
              H_(Math.floor(u / 0.18), Math.floor(s * 6)) > 0.55;
          if (e) return [90 + f, 90 + f, 92 + f];
          if (t) {
            let e = H_(Math.floor(u / 0.18), Math.floor(s * 6) + 9);
            return [120 + e * 120 + f, 90 + (1 - e) * 100 + f, 80 + e * 60 + f];
          }
          return [196 - s * 40 + f, 198 - s * 40 + f, 196 - s * 30 + f];
        }
        return W_(s, a, f);
      }
      return U_(e, u, d, f, a[l]);
    }),
    n,
    r,
    { alpha: !1 },
  );
}
function K_(e) {
  let t = Hg(71 + e.rgb[0] + e.name.length),
    [n, r, i] = e.rgb,
    a = Ap(128, 128, 8, 91 + e.name.length);
  return Dp(
    jp(128, 128, (o, s, c) => {
      let l;
      if (e.kind === `tile`) {
        let e = Math.floor(s / 21),
          t = (s % 21) / 21,
          n = (o + (e % 2) * 16) % 32 < 2,
          r = 0.9 + 0.12 * Math.sin(((o + (e % 2) * 16) / 32) * Math.PI * 2);
        l =
          (0.78 + t * 0.3) *
            r *
            (0.9 + H_(e, Math.floor((o + (e % 2) * 16) / 32)) * 0.2) -
          (n ? 0.25 : 0);
      } else if (e.kind === `ctile`) {
        let e = Math.floor(s / 22),
          t = (s % 22) / 22,
          n = (o + (e % 2) * 13) % 26 < 1.5;
        l =
          (t > 0.86 ? 0.62 : 0.92 + t * 0.08) *
            (0.93 + H_(e, Math.floor((o + (e % 2) * 13) / 26)) * 0.14) -
          (n ? 0.2 : 0);
      } else
        l =
          e.kind === `membrane`
            ? (o % 64 < 2 ? 0.86 : 1) * (0.88 + a[c] * 0.18)
            : e.kind === `gravel`
              ? 0.75 + t() * 0.45
              : 0.9 +
                0.12 * Math.sin((o / 128) * Math.PI * 2 * 26) +
                (a[c] - 0.5) * 0.05;
      return ((l += (t() - 0.5) * 0.06), [n * l, r * l, i * l]);
    }),
    128,
    128,
    { alpha: !1 },
  );
}
var q_ =
  /^(shop|grocery|clothing_store|cafe|restaurant|fast_food|bar|pub|bank|pharmacy|alcohol_shop|bakery|butcher|hairdresser|beauty|ice_cream|florist|optician|newsagent|books|convenience|supermarket|hardware|furniture|jewelry|mobile_phone|post|library|cinema|laundry|car|bicycle|toys|sports|shoes|gift|music|pet|doctors|dentist|veterinary|fuel)$/;
function J_(e, t) {
  return t[Math.floor(e() * t.length) % t.length];
}
function Y_(e, t) {
  let n = t.reduce((e, [, t]) => e + t, 0),
    r = e() * n;
  for (let [e, n] of t) if ((r -= n) <= 0) return e;
  return t[t.length - 1][0];
}
var X_ = [
    `brick_red`,
    `brick_cream`,
    `brick_brown`,
    `brick_tan`,
    `brick_dark`,
    `brick_painted`,
  ],
  Z_ = [`wb_white`, `wb_cream`, `wb_grey`, `wb_sage`, `wb_blue`, `wb_yellow`],
  Q_ = [`fibro_white`, `fibro_mint`, `fibro_blue`, `fibro_pink`],
  $_ = [
    `render_white`,
    `render_grey`,
    `render_charcoal`,
    `render_sand`,
    `render_terracotta`,
    `clad_timber`,
    `clad_black`,
  ],
  ev = [`qld_white`, `qld_cream`, `qld_blue`, `qld_yellow`],
  tv = [
    `surfmist`,
    `shalegrey`,
    `windspray`,
    `woodland`,
    `monument`,
    `cream`,
    `paperbark`,
    `jasper`,
    `manorred`,
    `deepocean`,
    `basalt`,
    `dune`,
  ],
  nv = [
    `terracotta`,
    `terracotta_aged`,
    `tile_charcoal`,
    `tile_slate`,
    `tile_brown`,
    `tile_red`,
    `tile_sand`,
  ];
function rv(e) {
  let t = Hg(e.seed),
    n = e.height,
    r = e.kind ?? ``,
    i = e.poi ?? ``,
    a = (n) => (e.photoRoof === void 0 ? z_(J_(t, n)) : e.photoRoof),
    o = () => z_(t() < 0.65 ? `membrane` : `gravel`),
    s = (e, t) => Math.max(1, Math.round((n ?? t * e) / e));
  if (
    /^(church|chapel|cathedral|school|civic|public|hall)$/.test(r) ||
    /^(place_of_worship|school|college|kindergarten|community_centre|town_hall)$/.test(
      i,
    )
  )
    return {
      type: `hall`,
      facade: I_(J_(t, [`hall_brick`, `hall_cream`])),
      roof: e.rectangle ? `gable` : `flat`,
      roofColour: e.rectangle
        ? a([`terracotta`, `tile_red`, `manorred`, `zinc`])
        : o(),
      pitch: 30,
      height: Math.min(n ?? 5.5, 9),
    };
  if ((n ?? 0) >= 30 || (/^(office|commercial)$/.test(r) && (n ?? 0) >= 18)) {
    let e = /^(office|commercial)$/.test(r) || t() < 0.45,
      i = e
        ? J_(t, [`glass_blue`, `glass_green`, `glass_silver`, `glass_bronze`])
        : J_(t, [`apt_white`, `apt_grey`, `apt_sand`, `apt_charcoal`]);
    return {
      type: e ? `tower` : `apartments`,
      facade: I_(i),
      roof: `flat`,
      roofColour: o(),
      pitch: 0,
      height: n ?? 40,
      parapet: 1.2,
    };
  }
  if (
    (n ?? 0) >= 9 ||
    (/^(apartments|residential|dormitory|hotel|office)$/.test(r) &&
      e.area > 300)
  ) {
    let c = /^(office)$/.test(r)
        ? `office`
        : /^(apartments|residential|dormitory)$/.test(r)
          ? t() < 0.6
            ? `apartments`
            : `flats`
          : Y_(t, [
              [`apartments`, 5],
              [`office`, 3],
              [`flats`, 2],
            ]),
      l = q_.test(i) || (c !== `flats` && e.fronted && t() < 0.35),
      u =
        c === `office`
          ? J_(t, [`office_grey`, `office_brick`, `office_white`])
          : c === `flats`
            ? J_(t, [`flats_red`, `flats_cream`, `flats_brown`, `flats_render`])
            : J_(t, [`apt_white`, `apt_grey`, `apt_sand`, `apt_charcoal`]),
      d = j_[P_[I_(u)].layout].storey,
      f = c === `flats` && e.rectangle && t() < 0.5;
    return {
      type: c,
      facade: I_(u),
      ...(l
        ? {
            groundFacade: I_(
              J_(t, [
                `shop_red`,
                `shop_blue`,
                `shop_green`,
                `shop_black`,
                `shop_yellow`,
              ]),
            ),
            awning: e.fronted,
          }
        : {}),
      roof: f ? `hip` : `flat`,
      roofColour: f ? a(nv) : o(),
      pitch: 20,
      height: n ?? s(d, c === `flats` ? 3 : 5) * d + +!!l,
      ...(f ? {} : { parapet: 0.9 }),
    };
  }
  if (q_.test(i) || /^(retail|commercial|kiosk|supermarket)$/.test(r)) {
    let r = (n ?? 0) > 6.5 || t() < 0.3;
    return {
      type: `shop`,
      facade: I_(
        r
          ? J_(t, [`upper_brick`, `upper_cream`, `upper_blue`])
          : J_(t, [
              `shop_red`,
              `shop_blue`,
              `shop_green`,
              `shop_black`,
              `shop_yellow`,
            ]),
      ),
      groundFacade: r
        ? I_(
            J_(t, [
              `shop_red`,
              `shop_blue`,
              `shop_green`,
              `shop_black`,
              `shop_yellow`,
            ]),
          )
        : void 0,
      roof: `flat`,
      roofColour: a([`zinc`, `surfmist`, `shalegrey`]),
      pitch: 0,
      height: r ? 7.2 : 4.2,
      parapet: 1.1,
      awning: e.fronted,
    };
  }
  if (
    /^(industrial|warehouse|manufacture|factory|hangar|barn|farm_auxiliary)$/.test(
      r,
    ) ||
    e.area > 700
  )
    return {
      type: `warehouse`,
      facade: I_(
        J_(t, [
          `shed_surfmist`,
          `shed_shale`,
          `shed_woodland`,
          `shed_ocean`,
          `shed_cream`,
          `tiltup`,
          `tiltup`,
        ]),
      ),
      roof: e.rectangle ? `gable` : `flat`,
      roofColour: e.rectangle
        ? a([`zinc`, `surfmist`, `shalegrey`, `windspray`])
        : o(),
      pitch: 6,
      height: Math.max(5, Math.min(n ?? 7, 10)),
      garage: !0,
    };
  if (/^(garage|garages|shed|carport|hut|cabin|roof)$/.test(r) || e.area < 30)
    return {
      type: `shed`,
      facade: I_(
        J_(t, [`shed_surfmist`, `shed_shale`, `shed_woodland`, `shed_cream`]),
      ),
      roof: e.rectangle ? J_(t, [`gable`, `skillion`]) : `flat`,
      roofColour: a([`zinc`, `surfmist`, `shalegrey`, `woodland`]),
      pitch: 10,
      height: 2.4,
    };
  if (e.area > 350 && e.fronted && t() < 0.5)
    return {
      type: `shop`,
      facade: I_(
        J_(t, [
          `shop_red`,
          `shop_blue`,
          `shop_green`,
          `shop_black`,
          `shop_yellow`,
        ]),
      ),
      roof: `flat`,
      roofColour: o(),
      pitch: 0,
      height: 4.2,
      parapet: 1.1,
      awning: !0,
    };
  let c = Y_(t, [
      [`brick`, 34],
      [`modern`, 16],
      [`weatherboard`, 14],
      [`fibro`, 7],
      [`queenslander`, e.queensland ? 16 : 0],
      [`townhouse`, e.area > 140 ? 9 : 0],
    ]),
    l =
      c === `townhouse` ||
      (c !== `queenslander` && c !== `fibro` && e.area > 150 && t() < 0.25)
        ? 5.7
        : 2.7;
  if (c === `queenslander`)
    return {
      type: `queenslander`,
      facade: I_(J_(t, ev)),
      roof: e.rectangle ? (t() < 0.7 ? `hip` : `gable`) : `flat`,
      roofColour:
        e.photoRoof !== void 0 && R_[e.photoRoof].kind === `metal`
          ? e.photoRoof
          : z_(J_(t, tv)),
      pitch: 30,
      height: 2.9,
      stumps: 1.6 + t() * 0.8,
      under: I_(t() < 0.7 ? `lattice_white` : `lattice_green`),
      verandah: e.fronted,
    };
  if (c === `modern` || c === `townhouse`) {
    let n = e.rectangle
      ? Y_(t, [
          [`skillion`, 4],
          [`flat`, 3],
          [`hip`, 2],
          [`gable`, 1],
        ])
      : `flat`;
    return {
      type: c === `townhouse` ? `townhouse` : `house`,
      facade: I_(J_(t, $_)),
      roof: n,
      roofColour: n === `flat` ? o() : a(tv),
      pitch: n === `skillion` ? 6 : 20,
      height: l,
      ...(n === `flat` ? { parapet: 0.5 } : {}),
    };
  }
  return {
    type: `house`,
    facade: I_(J_(t, c === `brick` ? X_ : c === `weatherboard` ? Z_ : Q_)),
    roof: e.rectangle ? (t() < 0.68 ? `hip` : `gable`) : `flat`,
    roofColour: e.rectangle
      ? a(c === `brick` ? [...nv, ...tv.slice(0, 6)] : tv)
      : o(),
    pitch:
      c === `brick` && e.photoRoof !== void 0 && R_[e.photoRoof].tile ? 22 : 20,
    height: l,
    verandah: c === `weatherboard` && e.fronted && t() < 0.4,
  };
}
function iv(e, t, n) {
  return {
    type: `house`,
    facade: 0,
    roof: e,
    roofColour: t,
    pitch: 22,
    height: n,
  };
}
function av(e) {
  return e() < 0.68 ? `hip` : `gable`;
}
var ov = (e) =>
  e.type === `queenslander`
    ? 0.6
    : e.type === `warehouse` || e.type === `shed`
      ? 0.2
      : 0.45;
function sv(e) {
  let t = 0;
  for (let n = 0; n < e.length; n++) {
    let r = e[n],
      i = e[(n + 1) % e.length];
    t += r[0] * i[1] - i[0] * r[1];
  }
  return t / 2;
}
function cv(e, t, n) {
  let r = !1;
  for (let i = 0, a = n.length - 1; i < n.length; a = i++) {
    let [o, s] = n[i],
      [c, l] = n[a];
    s > t != l > t && e < ((c - o) * (t - s)) / (l - s) + o && (r = !r);
  }
  return r;
}
function lv(e) {
  let t = e.length;
  return [
    e.reduce((e, t) => e + t[0], 0) / t,
    e.reduce((e, t) => e + t[1], 0) / t,
  ];
}
function uv(e) {
  let t = geo.metres(e.height ?? e.render_height);
  if (t > 2) return Math.min(80, t);
  let n = parseFloat(e[`building:levels`] ?? ``);
  if (n > 0) return Math.min(80, n * 3 + 1);
  let r = e.building ?? `yes`;
  return /^(garage|garages|shed|carport|hut|cabin|roof)$/.test(r)
    ? 3.5
    : /^(house|detached|residential|semidetached_house|bungalow|farm)$/.test(r)
      ? 3
      : 6;
}
function dv(e) {
  let t = 0,
    n = 1 / 0;
  return (
    R_.forEach((r, i) => {
      if (!B_.includes(i)) return;
      let a = r.rgb.reduce(
        (t, n, r) => t + (n - Math.min(255, e[r] * 1.12 + 8)) ** 2,
        0,
      );
      a < n && ((n = a), (t = i));
    }),
    t
  );
}
function fv(e) {
  if (e.length !== 4) return !1;
  for (let t = 0; t < 4; t++) {
    let n = e[(t + 3) % 4],
      r = e[t],
      i = e[(t + 1) % 4],
      a = n[0] - r[0],
      o = n[1] - r[1],
      s = i[0] - r[0],
      c = i[1] - r[1],
      l = (a * s + o * c) / (Math.hypot(a, o) * Math.hypot(s, c) || 1);
    if (Math.abs(l) > 0.26) return !1;
  }
  return !0;
}
function pv(e, t, n) {
  let r = Hg(n),
    i = uv(t),
    a = Math.abs(sv(e)) < 400 && i <= 7,
    o = t[`roof:colour`] ? dv(mv(t[`roof:colour`])) : -1;
  return {
    ring: e,
    ...iv(
      !a || !fv(e)
        ? `flat`
        : t[`roof:shape`] === `gabled`
          ? `gable`
          : t[`roof:shape`] === `hipped`
            ? `hip`
            : av(r),
      o >= 0 ? o : B_[Math.floor(r() * B_.length)],
      i,
    ),
    source: `osm`,
    tags: t,
  };
}
function mv(e) {
  let t = {
      red: [170, 70, 50],
      grey: [140, 140, 140],
      gray: [140, 140, 140],
      white: [230, 230, 225],
      black: [45, 45, 45],
      brown: [120, 80, 50],
      green: [70, 100, 70],
      blue: [70, 90, 120],
    },
    n = /^#?([0-9a-f]{6})$/i.exec(e.trim());
  return n
    ? [0, 2, 4].map((e) => parseInt(n[1].slice(e, e + 2), 16))
    : (t[e.trim().toLowerCase()] ?? [140, 140, 140]);
}
function hv(e, t, n) {
  let r = n.maxX - n.minX,
    i = Math.max(1, Math.round((0.8 * t) / r)),
    a = Math.floor(t / i),
    o = r / a,
    s = new Uint8Array(a * a),
    c = new Float32Array(a * a * 3);
  for (let n = 0; n < a; n++)
    for (let r = 0; r < a; r++) {
      let o = 0,
        l = 0,
        u = 0;
      for (let a = n * i; a < (n + 1) * i; a++)
        for (let n = r * i; n < (r + 1) * i; n++) {
          let r = (a * t + n) * 4;
          ((o += e[r]), (l += e[r + 1]), (u += e[r + 2]));
        }
      let d = i * i;
      ((o /= d * 255), (l /= d * 255), (u /= d * 255));
      let f = Math.max(o, l, u),
        p = f > 0 ? (f - Math.min(o, l, u)) / f : 0,
        m = (o + l + u) / 3,
        h = (2 * l - o - u) / (o + l + u + 1e-6),
        g = p < 0.16 && m > 0.5 && h < 0.03,
        _ = o > l * 1.3 && o > u * 1.5 && p > 0.35 && m > 0.25 && m < 0.65,
        v = n * a + r;
      ((g || _) && (s[v] = 1),
        (c[v * 3] = o * 255),
        (c[v * 3 + 1] = l * 255),
        (c[v * 3 + 2] = u * 255));
    }
  let l = new Uint8Array(a * a),
    u = new Uint8Array(a * a);
  for (let e = 1; e < a - 1; e++)
    for (let t = 1; t < a - 1; t++) {
      let n = e * a + t;
      l[n] = s[n] & s[n - 1] & s[n + 1] & s[n - a] & s[n + a];
    }
  for (let e = 1; e < a - 1; e++)
    for (let t = 1; t < a - 1; t++) {
      let n = e * a + t;
      u[n] = s[n] & (l[n] | l[n - 1] | l[n + 1] | l[n - a] | l[n + a]);
    }
  let d = new Int32Array(a * a).fill(-1),
    f = [],
    p = Hg(Math.round(n.minX * 3 + n.minY * 5) | 0);
  for (let e = 0; e < a * a; e++) {
    if (!u[e] || d[e] >= 0) continue;
    let t = [],
      r = [e];
    for (d[e] = e; r.length;) {
      let n = r.pop();
      t.push(n);
      let i = n % a,
        o = (n / a) | 0;
      for (let t of [
        i > 0 ? n - 1 : -1,
        i < a - 1 ? n + 1 : -1,
        o > 0 ? n - a : -1,
        o < a - 1 ? n + a : -1,
      ])
        t >= 0 && u[t] && d[t] < 0 && ((d[t] = e), r.push(t));
    }
    let i = t.length * o * o;
    if (i < 40 || i > 700) continue;
    let s = 0,
      l = 0,
      m = t.map((e) => {
        let t = n.minX + ((e % a) + 0.5) * o,
          r = n.maxY - (((e / a) | 0) + 0.5) * o;
        return ((s += t), (l += r), [t, r]);
      });
    ((s /= m.length), (l /= m.length));
    let h = 0,
      g = 0,
      _ = 0;
    for (let [e, t] of m)
      ((h += (e - s) ** 2), (g += (t - l) ** 2), (_ += (e - s) * (t - l)));
    let v = 0.5 * Math.atan2(2 * _, h - g),
      y = Math.cos(v),
      b = Math.sin(v),
      x = 1 / 0,
      S = -1 / 0,
      C = 1 / 0,
      w = -1 / 0;
    for (let [e, t] of m) {
      let n = (e - s) * y + (t - l) * b,
        r = -(e - s) * b + (t - l) * y;
      ((x = Math.min(x, n)),
        (S = Math.max(S, n)),
        (C = Math.min(C, r)),
        (w = Math.max(w, r)));
    }
    let T = S - x + o,
      E = w - C + o;
    if (Math.min(T, E) < 4 || T / E > 4 || i / (T * E) < 0.55) continue;
    let D = (x + S) / 2,
      O = (C + w) / 2,
      k = s + D * y - O * b,
      A = l + D * b + O * y,
      j = T / 2,
      M = E / 2,
      N = [
        [k - y * j + b * M, A - b * j - y * M],
        [k + y * j + b * M, A + b * j - y * M],
        [k + y * j - b * M, A + b * j + y * M],
        [k - y * j - b * M, A - b * j + y * M],
      ],
      P = 0,
      F = 0,
      I = 0;
    for (let e of t)
      ((P += c[e * 3]), (F += c[e * 3 + 1]), (I += c[e * 3 + 2]));
    let R = [P / t.length, F / t.length, I / t.length];
    f.push({
      ring: N,
      ...iv(av(p), dv(R), i > 250 ? 3.6 : 2.8),
      source: `detected`,
    });
  }
  return f;
}
function gv(e, t, n, r) {
  let i = e.filter((e) => e.source === `osm`);
  return e.filter((e) => {
    if (e.ring.length < 3 || Math.abs(sv(e.ring)) < 6) return !1;
    if (e.source !== `osm`) {
      let [t, n] = lv(e.ring);
      if (
        i.some(
          (r) => cv(t, n, r.ring) || e.ring.some(([e, t]) => cv(e, t, r.ring)),
        )
      )
        return !1;
    }
    let a = !1;
    for (let [i, o] of e.ring) {
      let e = t.nearest(i, o, r);
      if (e && ((a = !0), e.dist < t.at(e).width / 2 + (e.source==="osm"?.15:n.vergeWidth+2)))
        return !1;
    }
    return a;
  });
}
function _v(e, t, n, r, i, a, o, s) {
  let c = Math.hypot(n[0] - t[0], n[1] - t[1]),
    l = [(n[1] - t[1]) / (c || 1), -(n[0] - t[0]) / (c || 1), 0],
    u = e.vertexCount,
    d = a + c / s.period,
    f = (e) => 1 - (e - o) / s.storey;
  (e.vertex([t[0], t[1], r], a, f(r)),
    e.vertex([n[0], n[1], r], d, f(r)),
    e.vertex([n[0], n[1], i], d, f(i)),
    e.vertex([t[0], t[1], i], a, f(i)));
  for (let t = 0; t < 4; t++) e.normals.push(...l);
  return (e.quad(u, u + 1, u + 2, u + 3), d);
}
var vv = (e, t) => Math.hypot(e[0] - t[0], e[1] - t[1]) < 0.05;
function yv(e, t) {
  return e.front
    ? t.findIndex((n, r) => {
        let i = t[(r + 1) % t.length];
        return (
          (vv(n, e.front[0]) && vv(i, e.front[1])) ||
          (vv(n, e.front[1]) && vv(i, e.front[0]))
        );
      })
    : -1;
}
var bv = (e) =>
  /^(house|townhouse|warehouse)$/.test(e.type) && !(e.stumps && e.stumps > 0);
function xv(e, t) {
  if (e.type === `warehouse`)
    return t >= 8 ? { garage: [t / 3, 4.5, 4.2] } : {};
  let n = e.garage && t >= 6;
  return {
    ...(n ? { garage: [0.6, 2.6, 2.1] } : {}),
    door: [n ? Math.min(t - 1.4, 4.2) : t / 3, 0.85],
  };
}
function Sv(e, t, n, r, i) {
  let a = t[n],
    o = t[(n + 1) % t.length],
    s = Math.hypot(o[0] - a[0], o[1] - a[1]);
  if (s < 5) return;
  let c = [(o[0] - a[0]) / s, (o[1] - a[1]) / s],
    l = [c[1], -c[0]],
    u = (e, t = 0.02) => [
      a[0] + c[0] * e + l[0] * t,
      a[1] + c[1] * e + l[1] * t,
    ],
    d = (e, t, n, i) => {
      let a = u(t),
        o = u(t + n),
        s = Math.min(r(a[0], a[1]), r(o[0], o[1]));
      Tv(
        e,
        [
          [a[0], a[1], s],
          [o[0], o[1], s],
          [o[0], o[1], s + i],
          [a[0], a[1], s + i],
        ],
        (e) => [Math.hypot(e[0] - a[0], e[1] - a[1]) / n, 1 - (e[2] - s) / i],
      );
    },
    f = xv(e, s);
  if (f.garage) {
    let [t, n, a] = f.garage;
    d(i.garage, t, n, a);
    let o = (e.setback ?? 0) - 3.5;
    if (o > 1) {
      let e = [];
      for (let [i, a] of [
        [t - 0.2, 0.05],
        [t + n + 0.2, 0.05],
        [t + n + 0.2, o],
        [t - 0.2, o],
      ]) {
        let t = u(i, a);
        e.push([t[0], t[1], r(t[0], t[1]) + 0.03]);
      }
      Tv(i.drive, e.reverse(), (e) => [e[0] / 3, e[1] / 3]);
    }
  }
  f.door && d(i.door, f.door[0], f.door[1], 2.05);
}
function Cv(e, t, n) {
  if (n < 0 || !bv(e)) return [];
  let r = t[n],
    i = t[(n + 1) % t.length],
    a = xv(e, Math.hypot(i[0] - r[0], i[1] - r[1]));
  return [
    ...(a.garage ? [[a.garage[0] - 0.2, a.garage[0] + a.garage[1] + 0.2]] : []),
    ...(a.door ? [[a.door[0] - 0.3, a.door[0] + a.door[1] + 0.3]] : []),
  ];
}
// Local facade coordinates run along the wall, up, and outward.
function facadeFrame(origin,end,buf) {
 const dx=end[0]-origin[0],dy=end[1]-origin[1],len=Math.hypot(dx,dy)||1;
 const P=([x,z,d])=>[origin[0]+(dx*x+dy*d)/len,origin[1]+(dy*x-dx*d)/len,z];
 function face(vertices,glass){
   const points=vertices.map(P),A=points[0],B=points[1],D=points.at(-1);
   const dist=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i]));
   const w=glass?1:dist(A,B)/1.6,h=glass?1:dist(A,D)/1.6;
   const uv=[[0,h],[w,h],[w,0],[0,0]];
   Tv((glass||buf).next(4),points,v=>uv[points.indexOf(v)]);
 }
 function beam(x,X,z,Z,d,D){
   const A=[x,z,D],B=[X,z,D],C=[X,Z,D],E=[x,Z,D],a=[x,z,d],b=[X,z,d],c=[X,Z,d],e=[x,Z,d];
   face([A,B,C,E]);face([E,C,c,e]);face([a,b,B,A]);face([a,A,E,e]);face([B,b,c,C]);
 }
 return {beam,face};
}
function wv(e, t, n, r, i, a, o, s, detail) {const endPoint=n;
  let c = Math.hypot(n[0] - t[0], n[1] - t[1]);
  if (c < 1) return;
  let l = [(n[0] - t[0]) / c, (n[1] - t[1]) / c],
    u = [l[1], -l[0]],
    d = r * s.period;
  for (let n = i; n < a; n += s.storey)
    for (let r = Math.floor(d / s.period) * s.period; r < d + c; r += s.period)
      for (let i of s.openings) {
        if (i.kind === `door`) continue;
        let s = r + i.x0 - d,
          f = r + i.x1 - d;
        if (
          s < 0.15 ||
          f > c - 0.15 ||
          n + i.z1 > a - 0.05 ||
          o.some(([e, t]) => s < t && f > e)
        )
          continue;
        if(detail && detail.budget.remaining>0 && f-s>.44){
          const {beam,face}=facadeFrame(t,endPoint,detail.trim);
          const z=n+i.z0,Z=n+i.z1;
          const bay=detail.bay && n===detail.base && f-s>1.05 && !detail.house.hasBay;
          const depth=bay?.38:.015;
          if(bay){
            detail.house.hasBay=true;
            const inset=Math.min(.24,(f-s)*.17);
            face([[s,z,.008],[s+inset,z,depth],[s+inset,Z,depth],[s,Z,.008]],e);
            face([[f-inset,z,depth],[f,z,.008],[f,Z,.008],[f-inset,Z,depth]],e);
            face([[s+inset,z,depth],[f-inset,z,depth],[f-inset,Z,depth],[s+inset,Z,depth]],e);
            beam(s-.08,f+.08,z-.15,z,.001,depth+.075);
            beam(s-.08,f+.08,Z,Z+.12,.001,depth+.075);
            s+=inset;f-=inset;
          } else {
            beam(s-.08,f+.08,z-.085,z,.001,.145);
            beam(s-.055,f+.055,Z,Z+.055,.001,.078);
          }
          beam(s-.05,s+.012,z,Z,depth-.012,depth+.05);
          beam(f-.012,f+.05,z,Z,depth-.012,depth+.05);
          if(f-s>.86){
            const mid=(s+f)/2;
            facadeFrame(t,endPoint,detail.metal).beam(mid-.019,mid+.019,z,Z,depth+.001,depth+.032);
          }
          detail.budget.remaining--;detail.house.trimCount=(detail.house.trimCount||0)+1;
          if(bay)continue;
        }
        let p = (e, n) => [
          t[0] + l[0] * e + u[0] * 0.015,
          t[1] + l[1] * e + u[1] * 0.015,
          n,
        ];
        Tv(
          e.next(4),
          [p(s, n + i.z0), p(f, n + i.z0), p(f, n + i.z1), p(s, n + i.z1)],
          (e) => [
            +(Math.hypot(e[0] - t[0], e[1] - t[1]) - s > (f - s) / 2),
            e[2] > n + (i.z0 + i.z1) / 2 ? 0 : 1,
          ],
        );
      }
}
function Tv(e, t, n) {
  let [r, i, a] = t,
    o = [i[0] - r[0], i[1] - r[1], i[2] - r[2]],
    s = [a[0] - r[0], a[1] - r[1], a[2] - r[2]],
    c = o[1] * s[2] - o[2] * s[1],
    l = o[2] * s[0] - o[0] * s[2],
    u = o[0] * s[1] - o[1] * s[0],
    d = Math.hypot(c, l, u) || 1,
    f = e.vertexCount;
  for (let r of t) {
    let [t, i] = n(r);
    (e.vertex(r, t, i), e.normals.push(c / d, l / d, u / d));
  }
  for (let n = 1; n < t.length - 1; n++) e.tri(f, f + n, f + n + 1);
}
function Ev(e, t, n, r, i, a = 0.06) {
  let o = [
    [t - a, n - a],
    [t + a, n - a],
    [t + a, n + a],
    [t - a, n + a],
  ];
  for (let t = 0; t < 4; t++) {
    let n = o[t],
      a = o[(t + 1) % 4];
    Tv(
      e,
      [
        [n[0], n[1], r],
        [a[0], a[1], r],
        [a[0], a[1], i],
        [n[0], n[1], i],
      ],
      (e) => [e[0] + e[1], e[2]],
    );
  }
}
function Dv(e) {
  let t = new Set(),
    n = new Set();
  for (let r of e)
    (t.add(r.facade),r.plainWall!==undefined&&t.add(r.plainWall),
      r.groundFacade !== void 0 && t.add(r.groundFacade),
      r.under !== void 0 && r.stumps && t.add(r.under),
      n.add(r.roofColour));
  return { facades: t, roofs: n };
}
function Ov(e, t) {
  const trim=new Ug(0),metal=new Ug(0),budget={remaining:3600};
  let n = new Map(),
    r = new Map(),
    i = (e, t) => {
      let n = e.get(t);
      return (n || e.set(t, (n = new Ug(0))), n);
    },
    a = new Ug(0),
    o = new Ug(0),
    s = new Ug(0),
    c = new Ug(0),
    l = new Ug(0),
    u = new Ug(0),
    d = new Ug(0),
    f = new Ug(0);
  const plainBatch=id=>i(n,id).next(4);
  for (let p of e) {
    let e = sv(p.ring) < 0 ? p.ring.slice().reverse() : p.ring,
      m = e.map(([e, n]) => t(e, n)),
      h = Math.min(...m),
      g = h - 0.4,
      _ = p.stumps ?? 0,
      v = h + _,
      y = Math.max(...m) + _ + p.height,
      b = p.roof !== `flat` && e.length === 4,
      x = b ? y : y + (p.parapet ?? 0),
      S = yv(p, e),
      C = j_[P_[p.facade].layout],
      w = p.groundFacade === void 0 ? null : P_[p.groundFacade],
      T = w ? j_[w.layout] : null,
      E = [];
    _ > 0 &&
      p.under !== void 0 &&
      E.push({
        facade: p.under,
        L: j_.blank,
        z0: g,
        z1: v,
        floor: h,
        panes: !1,
        front: !1,
      });
    let D = _ > 0 ? v : g;
    if (T) {
      let e = Math.min(v + T.storey, x);
      (E.push({
        facade: p.groundFacade,
        L: T,
        z0: D,
        z1: e,
        floor: v,
        panes: T.panes,
        front: !0,
      }),
        (D = e));
    }
    D < y - 0.01 &&
      E.push({
        facade: p.facade,
        L: C,
        z0: D,
        z1: y,
        floor: T ? v + T.storey : v,
        panes: C.panes,
        front: !T,
      });
    let O = Cv(p, e, S);
    for (let t of E) {
      let r = i(n, t.facade).next(e.length * 4 + 8),
        a = 0;
      for (let n = 0; n < e.length; n++) {
        let i = e[n],
          o = e[(n + 1) % e.length];
        const separate=p.plainWall!==undefined && t.facade===p.facade && t.panes && (n===S||S<0||e.length<=12);
        if(separate){
          const length=Math.hypot(o[0]-i[0],o[1]-i[1]),openings=[];
          let left=.26;
          const spans=n===S&&length>=5?[...O].sort((a,b)=>a[0]-b[0]):[];
          for(const [end,next] of [...spans,[length-.26,length]]){
            const gap=end-left;
            if(gap>1.06){
              const count=Math.max(1,Math.round(gap/3.35)),spacing=gap/count;
              for(let k=0;k<count;k++){
                const center=left+spacing*(k+.5),w=Math.min(spacing-.34,1.25+((p.siteSeed+k)%4)*.24);
                openings.push({x0:center-w/2,x1:center+w/2,z0:.88,z1:2.21});
              }
            }
            left=Math.max(left,next);
          }
          if(openings.length)wv(l,i,o,0,t.floor,Math.min(t.z1,y),[],{period:length+.01,openings,storey:t.L.storey},
             {trim,metal,budget,house:p,base:t.floor,bay:n===S&&p.setback>1.4&&!p.verandah&&p.siteSeed%3!==0});
          _v(plainBatch(p.plainWall),i,o,t.z0,t.z1,0,t.floor,j_.blank);
          continue;
        }
        (t.panes && p.rich && (n===S || S<0 && p.near || p.rich && e.length<=12) &&
          wv(
            l,
            i,
            o,
            a,
            t.floor,
            Math.min(t.z1, y),
            t.front && n === S ? O : [],
            t.L,
            p.rich && (n===S || p.distanceToRoad<20) ?
              {trim,metal,budget,house:p,base:t.floor,bay:n===S && p.setback>1.4 && !p.verandah && /^(house|townhouse)$/.test(p.type) && p.siteSeed%3!==0} : null,
          ),
          (a = _v(r, i, o, t.z0, t.z1, a, t.floor, t.L)));
      }
    }
    let k = (e, t = y) => [e[0], e[1], t],
      A = (e, t) => (n) => [
        (n[0] + n[1]) / C.period,
        1 -
          (C.plain[0] +
            ((n[2] - e) / Math.max(0.01, t - e)) * (C.plain[1] - C.plain[0])) /
            C.storey,
      ],
      j = i(r, p.roofColour).next(e.length * 12 + 32);
    if(p.compound && architecture.pitched(e,ph(e.flat()),y,p.pitch,
      face=>Tv(j,face,([x,z])=>[x/2,-z/2]))){
      p.builtCompound=true;
    } else if (b) {
      let t = Math.tan((p.pitch * Math.PI) / 180),
        r = ov(p),
        o = Math.hypot(e[1][0] - e[0][0], e[1][1] - e[0][1]),
        s = Math.hypot(e[2][0] - e[1][0], e[2][1] - e[1][1]),
        c = o >= s ? e : [e[1], e[2], e[3], e[0]],
        l = Math.min(o, s),
        u = Math.max(o, s),
        d = lv(c),
        f = [(c[1][0] - c[0][0]) / u, (c[1][1] - c[0][1]) / u],
        m = [-f[1], f[0]],
        h = p.roof === `skillion`,
        g = (e) => (e[0] - d[0]) * m[0] + (e[1] - d[1]) * m[1],
        _ = (e) => y + (l / 2 - g(e)) * t,
        v = c.map((e) => {
          let n = (e[0] - d[0]) * f[0] + (e[1] - d[1]) * f[1],
            i = g(e),
            a = n + Math.sign(n) * r,
            o = i + Math.sign(i) * r,
            s = [d[0] + f[0] * a + m[0] * o, d[1] + f[1] * a + m[1] * o];
          return [s[0], s[1], h ? _(s) : y - r * t];
        }),
        b = c.map((e) => (h ? _(e) : y)),
        x = (e) => [e[0] / 2, -e[1] / 2],
        S = i(n, p.facade).next(16);
      if (h)
        (Tv(j, [v[0], v[1], v[2], v[3]], x),
          Tv(S, [k(c[0]), k(c[1]), k(c[1], b[1]), k(c[0], b[0])], A(y, b[0])),
          Tv(S, [k(c[1]), k(c[2]), k(c[1], b[1])], A(y, b[1])),
          Tv(S, [k(c[3]), k(c[0]), k(c[0], b[0])], A(y, b[0])));
      else {
        let e = y + (l / 2) * t,
          n = p.roof === `hip` ? Math.min(u / 2, l / 2) : -r,
          i = (t) => [
            d[0] + f[0] * t * (u / 2 - n),
            d[1] + f[1] * t * (u / 2 - n),
            e,
          ],
          a = i(-1),
          o = i(1);
        if (
          (Tv(j, [v[0], v[1], o, a], x),
          Tv(j, [v[2], v[3], a, o], x),
          p.roof === `hip`)
        )
          (Tv(j, [v[1], v[2], o], x), Tv(j, [v[3], v[0], a], x));
        else {
          let t = (t) => [
            d[0] + (f[0] * t * u) / 2,
            d[1] + (f[1] * t * u) / 2,
            e,
          ];
          (Tv(S, [k(c[1]), k(c[2]), t(1)], A(y, e)),
            Tv(S, [k(c[3]), k(c[0]), t(-1)], A(y, e)));
        }
      }
      let C = a.next(16);
      for (let e = 0; e < 4; e++) {
        let t = (e + 1) % 4;
        Tv(C, [k(c[e], b[e]), k(c[t], b[t]), v[t], v[e]], (e) => [
          e[0] / 4,
          e[1] / 4,
        ]);
      }
    } else {
      let t = ph(e.flatMap((e) => e)),
        r = j.vertexCount;
      for (let [t, n] of e)
        (j.vertex([t, n, y], t / 2, -n / 2), j.normals.push(0, 0, 1));
      for (let n = 0; n < t.length; n += 3) {
        let [i, a, o] = [t[n], t[n + 1], t[n + 2]];
        (e[a][0] - e[i][0]) * (e[o][1] - e[i][1]) -
          (e[a][1] - e[i][1]) * (e[o][0] - e[i][0]) >=
        0
          ? j.tri(r + i, r + a, r + o)
          : j.tri(r + i, r + o, r + a);
      }
      if (x > y + 0.05) {
        let t = i(n, p.facade).next(e.length * 8);
        for (let n = 0; n < e.length; n++) {
          let r = e[n],
            i = e[(n + 1) % e.length];
          (Tv(t, [k(r), k(i), k(i, x), k(r, x)], A(y, x)),
            Tv(t, [k(i), k(r), k(r, x), k(i, x)], A(y, x)));
        }
      }
    }
    if (S >= 0 && p.near) {
      let r = e[S],
        l = e[(S + 1) % e.length],
        m = Math.hypot(l[0] - r[0], l[1] - r[1]),
        x = [(l[0] - r[0]) / m, (l[1] - r[1]) / m],
        C = [x[1], -x[0]],
        w = (e, t) => [r[0] + x[0] * e + C[0] * t, r[1] + x[1] * e + C[1] * t];
      if(p.rich && m>=5 && p.height>2.5 && budget.remaining>0){
        const {beam}=facadeFrame(r,l,trim);
        const top=y-(b?ov(p)*Math.tan((p.pitch*Math.PI)/180):0);
        beam(.01,m-.01,top-.13,top-.02,.002,.125);
        const door=bv(p)&&xv(p,m).door;
        if(door){
          const [a,b0]=door,base=Math.min(t(...w(a,.02)),t(...w(a+b0,.02)));
          beam(a-.085,a,base,base+2.05,.002,.09);
          beam(a+b0,a+b0+.085,base,base+2.05,.002,.09);
          beam(a-.085,a+b0+.085,base+2.05,base+2.16,.002,.13);
        }
        budget.remaining--;
      }
      // Shallow entry hood and fascia on street-facing houses only.
      if(p.rich&&bv(p)&&!p.verandah&&p.setback>2&&m>5&&p.height>2.9){
        const door=xv(p,m).door;
        if(door){
          const lo=Math.max(.1,door[0]-.34),hi=Math.min(m-.1,door[0]+door[1]+.34);
          const cap=a.next(16),uv=([x,y,z])=>[(x+y)/2,z/2];
          const A=[...w(lo,0),v+2.5],B=[...w(hi,0),v+2.5],D=[...w(lo,.8),v+2.36],C=[...w(hi,.8),v+2.36];
          const low=q=>[q[0],q[1],q[2]-.1];
          Tv(cap,[A,D,C,B],uv);Tv(cap,[D,low(D),low(C),C],uv);
          Tv(cap,[A,low(A),low(D),D],uv);Tv(cap,[B,C,low(C),low(B)],uv);p.hood=true;
        }
      }
      bv(p) &&
        Sv(p, e, S, t, {
          garage: o.next(8),
          door: s.next(4),
          drive: c.next(16),
        });
      let T = Math.min(2.6, (p.setback ?? 6) - 1.2);
      if (p.verandah && m >= 5 && T >= 1.5) {
        let e =
            y - (b ? ov(p) * Math.tan((p.pitch * Math.PI) / 180) : 0) - 0.15,
          r = e - (T + 0.3) * Math.tan((10 * Math.PI) / 180),
          o = [
            [...w(-0.2, T + 0.3), r],
            [...w(m + 0.2, T + 0.3), r],
            [...w(m + 0.2, 0), e],
            [...w(-0.2, 0), e],
          ];
        (Tv(j, o, (e) => [e[0] / 2, -e[1] / 2]),
          Tv(a.next(4), o.slice().reverse(), (e) => [e[0] / 4, e[1] / 4]));
        let s = u.next(128);
        for (
          let e = 0.15;
          e <= m - 0.1;
          e += Math.max(2, (m - 0.3) / Math.max(1, Math.round((m - 0.3) / 2.6)))
        ) {
          let [n, i] = w(e, T);
          Ev(s, n, i, t(n, i) - 0.2, r + 0.3 * Math.tan((10 * Math.PI) / 180));
        }
        if (_ > 0.3) {
          let e = [
            [...w(0, T + 0.1), v],
            [...w(m, T + 0.1), v],
            [...w(m, 0), v],
            [...w(0, 0), v],
          ];
          if (
            (Tv(d.next(4), e, (e) => [e[0] / 2, e[1] / 2]), p.under !== void 0)
          ) {
            let e = i(n, p.under).next(12),
              t = [w(0, 0), w(0, T + 0.1), w(m, T + 0.1), w(m, 0)];
            for (let n = 0; n < 3; n++)
              _v(e, t[n], t[n + 1], g, v, 0, h, j_.blank);
          }
        }
      }
      let E = Math.min(3, (p.setback ?? 3.4) - 0.4);
      if (p.awning && m >= 4 && E >= 1.2) {
        let e = v + 3,
          t = 0.35,
          n = f.next(24),
          r = w(0, 0),
          i = w(m, 0),
          a = w(m, E),
          o = w(0, E);
        (Tv(
          n,
          [
            [...r, e + t],
            [...o, e + t],
            [...a, e + t],
            [...i, e + t],
          ],
          (e) => [e[0] / 4, e[1] / 4],
        ),
          Tv(
            n,
            [
              [...r, e],
              [...i, e],
              [...a, e],
              [...o, e],
            ],
            (e) => [e[0] / 4, e[1] / 4],
          ),
          Tv(
            n,
            [
              [...o, e],
              [...a, e],
              [...a, e + t],
              [...o, e + t],
            ],
            (e) => [e[0] / 4, e[2]],
          ),
          Tv(
            n,
            [
              [...r, e],
              [...o, e],
              [...o, e + t],
              [...r, e + t],
            ],
            (e) => [e[0] / 4, e[2]],
          ),
          Tv(
            n,
            [
              [...a, e],
              [...i, e],
              [...i, e + t],
              [...a, e + t],
            ],
            (e) => [e[0] / 4, e[2]],
          ));
      }
    }
  }
  let p = [];
  return (
    n.forEach((e, t) =>
      e
        .all()
        .forEach((e, n) =>
          p.push(
            e.toKn5(`1WALL_BLD_${P_[t].name}_${mg(n)}`, `facade_${P_[t].name}`),
          ),
        ),
    ),
    r.forEach((e, t) =>
      e
        .all()
        .forEach((e, n) =>
          p.push(e.toKn5(`ROOF_${R_[t].name}_${mg(n)}`, `roof_${R_[t].name}`)),
        ),
    ),
    a
      .all()
      .forEach((e, t) =>
        p.push(e.toKn5(`SOFFIT_${mg(t)}`, `canopy`, { castShadows: !1 })),
      ),
    l
      .all()
      .forEach((e, t) =>
        p.push(e.toKn5(`WINDOWS_${mg(t)}`, `window`, { castShadows: !1 })),
      ),
    o
      .all()
      .forEach((e, t) =>
        p.push(e.toKn5(`GARAGE_${mg(t)}`, `garage`, { castShadows: !1 })),
      ),
    s
      .all()
      .forEach((e, t) =>
        p.push(e.toKn5(`DOOR_${mg(t)}`, `door`, { castShadows: !1 })),
      ),
    c
      .all()
      .forEach((e, t) =>
        p.push(e.toKn5(`DRIVEWAY_${mg(t)}`, `concrete`, { castShadows: !1 })),
      ),
    trim.all().forEach((e,t)=>p.push(e.toKn5("BUILDING_TRIM_"+mg(t),"concrete"))),
    metal.all().forEach((e,t)=>p.push(e.toKn5("BUILDING_MULLIONS_"+mg(t),"steel"))),
    u.all().forEach((e, t) => p.push(e.toKn5(`POSTS_${mg(t)}`, `canopy`))),
    d.all().forEach((e, t) => p.push(e.toKn5(`DECK_${mg(t)}`, `timber`))),
    f.all().forEach((e, t) => p.push(e.toKn5(`AWNING_${mg(t)}`, `canopy`))),
    p
  );
}
var kv = 160,
  Av = 4,
  jv = 7;
function Mv(e, t, n, r = () => !1) {
  let i = e.length;
  if (i < 50 || e.samples.length < 2) return [];
  let a = Math.max(1, Math.round(i / kv)),
    o = [];
  for (let s = 0; s < a; s++) {
    let c = (s * i) / a,
      l = ((s + 1) * i) / a,
      u = Nv(e, c + (l - c) * 0.65),
      d = e.samples[u],
      f = 0;
    for (let t of e.samples) t.s >= c && t.s <= l && (f += t.curvature);
    let p = f > 0 ? -1 : f < 0 || s % 2 ? 1 : -1,
      m = [p, -p]
        .map((e) => {
          let n = (d.width / 2 + t.vergeWidth + jv) * e;
          return [d.pos[0] + d.left[0] * n, d.pos[1] + d.left[1] * n];
        })
        .find(([e, t]) => !r(e, t));
    if (!m) continue;
    let h = n(m[0], m[1]) + Av,
      g = e.samples[Nv(e, c + (l - c) * 0.3)],
      _ = [g.pos[0] - m[0], g.h + 1 - h, -(g.pos[1] - m[1])],
      v = Math.hypot(_[0], _[1], _[2]) || 1;
    o.push({
      pos: [m[0], h, -m[1]],
      forward: [_[0] / v, _[1] / v, _[2] / v],
      in: c / i,
      out: l / i,
    });
  }
  for (let e = 0; e < o.length; e++)
    ((o[e].in = e === 0 ? 0 : o[e - 1].out),
      e === o.length - 1 && (o[e].out = 1));
  return o;
}
function Nv(e, t) {
  let n = 0,
    r = e.samples.length - 1;
  for (; n < r;) {
    let i = (n + r) >> 1;
    e.samples[i].s < t ? (n = i + 1) : (r = i);
  }
  return n;
}
var Pv = (e) => e.map((e) => e.toFixed(3)).join(`, `);
function Fv(e, t = `Trackside`) {
  let n = [
    `[HEADER]`,
    `VERSION=3`,
    `CAMERA_COUNT=${e.length}`,
    `SET_NAME=${t}`,
    ``,
  ];
  return (
    e.forEach((e, t) => {
      n.push(
        `[CAMERA_${t}]`,
        `NAME=Camera ${t + 1}`,
        `POSITION=${Pv(e.pos)}`,
        `FORWARD=${Pv(e.forward)}`,
        `UP=0, 1, 0`,
        `MIN_FOV=8`,
        `MAX_FOV=50`,
        `IN_POINT=${e.in.toFixed(4)}`,
        `OUT_POINT=${e.out.toFixed(4)}`,
        `SHADOW_SPLIT0=50`,
        `SHADOW_SPLIT1=250`,
        `SHADOW_SPLIT2=1800`,
        `NEAR_PLANE=1`,
        `FAR_PLANE=2500`,
        `MIN_EXPOSURE=0`,
        `MAX_EXPOSURE=10000`,
        `DOF_FACTOR=10`,
        `DOF_RANGE=10000`,
        `DOF_FOCUS=0`,
        `DOF_MANUAL=0`,
        `SPLINE=`,
        `SPLINE_ROTATION=0`,
        `FOV_GAMMA=0`,
        `SPLINE_ANIMATION_LENGTH=0`,
        `IS_FIXED=0`,
        ``,
      );
    }),
    n.join(`\r
`)
  );
}
var Iv = 1500,
  Lv = [
    [/^(MARKINGS|RRPM)/, 450],
    [/^FURNITURE/, 600],
    [/^(GUIDEPOSTS|RAILPOSTS)/, 500],
    [/^WIRES/, 350],
  ];
function Rv(e) {
  let t = e.positions,
    n = [1 / 0, 1 / 0, 1 / 0],
    r = [-1 / 0, -1 / 0, -1 / 0];
  for (let e = 0; e < t.length; e += 3)
    for (let i = 0; i < 3; i++)
      ((n[i] = Math.min(n[i], t[e + i])), (r[i] = Math.max(r[i], t[e + i])));
  return t.length ? Math.hypot(r[0] - n[0], r[1] - n[1], r[2] - n[2]) / 2 : 0;
}
function zv(e, t = 120) {
  if (e.indices.length / 3 < Iv || Rv(e) <= t * 2) return [e];
  let n = e.positions,
    r = e.indices,
    i = new Map();
  for (let e = 0; e < r.length; e += 3) {
    let a = r[e] * 3,
      o = r[e + 1] * 3,
      s = r[e + 2] * 3,
      c = `${Math.floor((n[a] + n[o] + n[s]) / 3 / t)},${Math.floor((n[a + 2] + n[o + 2] + n[s + 2]) / 3 / t)}`,
      l = i.get(c);
    (l || i.set(c, (l = [])), l.push(e));
  }
  if (i.size < 2) return [e];
  let a = [],
    o = 0;
  for (let t of i.values()) {
    let n = new Map(),
      i = new Uint16Array(t.length * 3);
    t.forEach((e, t) => {
      for (let a = 0; a < 3; a++) {
        let o = r[e + a],
          s = n.get(o);
        (s === void 0 && n.set(o, (s = n.size)), (i[t * 3 + a] = s));
      }
    });
    let s = (e, t) => {
      let r = new Float32Array(n.size * t);
      for (let [i, a] of n)
        for (let n = 0; n < t; n++) r[a * t + n] = e[i * t + n];
      return r;
    };
    a.push({
      ...e,
      name: `${e.name}_T${o++}`,
      positions: s(e.positions, 3),
      normals: s(e.normals, 3),
      uvs: s(e.uvs, 2),
      tangents: e.tangents ? s(e.tangents, 3) : void 0,
      indices: i,
    });
  }
  return a;
}
function Bv(e) {
  return Lv.find(([t]) => t.test(e))?.[1];
}
function Vv(e, t = 120) {
  return e.flatMap((e) =>
    e.kind === `mesh`
      ? e.renderable === !1
        ? [e]
        : zv(e, t).map((e) => {
            let t = Bv(e.name);
            return t && !e.lodOut && Rv(e) < t / 4 ? { ...e, lodOut: t } : e;
          })
      : [{ ...e, children: Vv(e.children, t) }],
  );
}
var Hv = (e) => e.toFixed(2);
function Uv(e, t = {}) {
  let n = [
    `; Generated by AC Track Builder. Read by Custom Shaders Patch; ignored without it.`,
    ``,
    `[INCLUDE]`,
    `INCLUDE = common/materials_track.ini`,
    ``,
    `[CONDITION_0]`,
    `NAME = NIGHT_SMOOTH`,
    `INPUT = SUN`,
    `LUT = (|0=0|88=0|88=1|180=1)`,
    `LAG = 0.97`,
    ``,
    `[GRASS_FX]`,
    `GRASS_MATERIALS = terrain_?, strip_photo_?, sidestrips_photo, returns_photo, grass, ground95_grass`,
    `OCCLUDING_MATERIALS = road_?, side_photo_?, concrete, paint?, rrpm, barrier_?`,
    `ORIGINAL_GRASS_MATERIALS =`,
    `MASK_MAIN_THRESHOLD = 0.35`,
    `MASK_RED_THRESHOLD = 0.15`,
    `MASK_MAX_LUMINANCE = 0.45`,
    `SHAPE_SIZE = 0.7`,
    `SHAPE_CUT = 0.8`,
    `SHAPE_TIDY = 0.7`,
    ``,
    `[RAIN_FX]`,
    `PUDDLES_MATERIALS = road_?, side_photo_?`,
    `SOAKING_MATERIALS = road_?, side_photo_?, concrete`,
    `ROUGH_MATERIALS = terrain_?, backdrop_?, strip_photo_?, sidestrips_photo, returns_photo, grass, verge, trees, barrier_hedge`,
    `SMOOTH_MATERIALS = window, glass, signart, steel, lamp`,
    `LINES_MATERIALS = paint, paint_yellow`,
    ``,
    `[SHADER_REPLACEMENT_0]`,
    `MATERIALS = barrier_colorbond, barrier_paling, signart, trees, race_fence, race_crowd, race_spectators`,
    `DOUBLE_FACE_SHADOW_BIASED = 1`,
    ``,
    `[Material_RoomWindows]`,
    `Materials = window`,
    `EmissiveMode = ONE`,
    `SnapToTexCoords = 1`,
    `TexCoordsSnapScale = 1.0`,
    `RoomDepth = 4.0`,
    `ShapeChance = 0.6`,
    `NormalsFactor = 0.8`,
    ``,
    `[MATERIAL_ADJUSTMENT_1]`,
    `ACTIVE = 1`,
    `DESCRIPTION = Lit rooms behind house windows at night`,
    `MATERIALS = window`,
    `CONDITION = NIGHT_SMOOTH`,
    `KEY_0 = ksEmissive`,
    `VALUE_0 = 255, 190, 120, 0.008`,
    `OFF_VALUE_0 = 0, 0, 0`,
    ``,
  ];
  return (
    t.builtUp &&
      n.push(
        `[LIGHT_POLLUTION]`,
        `RELATIVE_POSITION = 0.5, 0, 0.5`,
        `DENSITY = 0.15`,
        `RADIUS_KM = ${Hv(Math.max(0.8, t.radiusKm ?? 1))}`,
        `COLOR = 1.0, 0.72, 0.45`,
        `ACTIVE = 1`,
        ``,
      ),
    e.length &&
      n.push(
        `[LIGHT_SERIES_0]`,
        `DESCRIPTION = Street lights`,
        `CONDITION = NIGHT_SMOOTH`,
        `COLOR = 255, 236, 210, 0.06`,
        `SPOT = 140`,
        `SPOT_SHARPNESS = 0.3`,
        `RANGE = 30`,
        `RANGE_GRADIENT_OFFSET = 0.1`,
        `DIFFUSE_CONCENTRATION = 0.7`,
        `FADE_AT = 450`,
        `FADE_SMOOTH = 60`,
        ...e.map(
          ([e, t, n], r) => `POSITION_${r} = ${Hv(e)}, ${Hv(n)}, ${Hv(-t)}`,
        ),
        ``,
        `[Material_DistantEmissive]`,
        `Materials = lamp`,
        ``,
        `[MATERIAL_ADJUSTMENT_0]`,
        `ACTIVE = 1`,
        `DESCRIPTION = Street light lanterns glow at night`,
        `MATERIALS = lamp`,
        `CONDITION = NIGHT_SMOOTH`,
        `KEY_0 = ksEmissive`,
        `VALUE_0 = 255, 236, 210, 0.4`,
        `OFF_VALUE_0 = 0, 0, 0`,
        ``,
      ),
    n.join(`\r
`)
  );
}
function Wv(e) {
  let t = e.height && e.height > 0.3 && e.height < 4 ? e.height : void 0;
  if (e.kind === `hedge`)
    return { look: `hedge`, height: t ?? 1.5, thick: 0.8 };
  if (e.kind === `wall` || e.kind === `retaining_wall`)
    return {
      look: `brickwall`,
      height: t ?? (e.kind === `retaining_wall` ? 0.8 : 1.2),
      thick: 0.23,
    };
  let n = `${e.fenceType ?? ``} ${e.material ?? ``}`;
  return /wood|paling|timber|picket/.test(n)
    ? { look: `paling`, height: t ?? 1.8, thick: 0.05 }
    : { look: `colorbond`, height: t ?? 1.8, thick: 0.05 };
}
var Gv = 2;
function Kv(e, t, n, r, i) {
  let a = new Map(),
    o = (e, t) => {
      let n = a.get(e) ?? [];
      return (
        (!n.length || n[n.length - 1].vertexCount + t > 6e4) &&
          n.push(new Mf()),
        a.set(e, n),
        n[n.length - 1]
      );
    },
    s = (e, r) => {
      let i = t.nearest(e, r, 30);
      return !i || i.dist > t.at(i).width / 2 + n.vergeWidth + 2.5;
    },
    c = (e, r) => !!t.nearest(e, r, n.corridor - 2);
  for (let t of e) {
    let e = Wv(t);
    for (let n = 1; n < t.pts.length; n++) {
      let a = t.pts[n - 1],
        l = t.pts[n],
        u = Math.hypot(l[0] - a[0], l[1] - a[1]);
      if (u < 0.2) continue;
      let d = Math.max(1, Math.ceil(u / Gv));
      for (let t = 0; t < d; t++) {
        let n = qv(a, l, t / d),
          f = qv(a, l, (t + 1) / d);
        [n, f, qv(n, f, 0.5)].every(
          ([e, t]) => i(e, t) && s(e, t) && c(e, t),
        ) &&
          Jv(o(e.look, 24), n, f, e.thick, e.height, r, u, t / d, (t + 1) / d);
      }
    }
  }
  let l = [];
  for (let [e, t] of a)
    t.forEach((t, n) => {
      t.indices.length &&
        l.push(
          t.toKn5(`1WALL_FENCE_${e.toUpperCase()}_${mg(n)}`, `barrier_${e}`),
        );
    });
  return l;
}
function qv(e, t, n) {
  return [e[0] + (t[0] - e[0]) * n, e[1] + (t[1] - e[1]) * n];
}
function Jv(e, t, n, r, i, a, o, s, c) {
  let l = n[0] - t[0],
    u = n[1] - t[1],
    d = Math.hypot(l, u) || 1,
    f = ((u / d) * r) / 2,
    p = ((-l / d) * r) / 2,
    m = a(t[0], t[1]),
    h = a(n[0], n[1]),
    g = (s * o) / 2,
    _ = (c * o) / 2,
    v = 1 - i / 2,
    y = (t, n) => {
      let r = e.vertexCount;
      (t.forEach((t, r) => e.vertex(t, n[r][0], n[r][1])),
        e.quad(r, r + 1, r + 2, r + 3));
    },
    b = (e, t) => [e[0] + f, e[1] + p, t],
    x = (e, t) => [e[0] - f, e[1] - p, t];
  (y(
    [b(t, m - 0.2), b(n, h - 0.2), b(n, h + i), b(t, m + i)],
    [
      [g, 1.1],
      [_, 1.1],
      [_, v],
      [g, v],
    ],
  ),
    y(
      [x(n, h - 0.2), x(t, m - 0.2), x(t, m + i), x(n, h + i)],
      [
        [_, 1.1],
        [g, 1.1],
        [g, v],
        [_, v],
      ],
    ),
    r > 0.1 &&
      y(
        [b(t, m + i), b(n, h + i), x(n, h + i), x(t, m + i)],
        [
          [g, 0],
          [_, 0],
          [_, 0.05],
          [g, 0.05],
        ],
      ));
}
function Yv(e) {
  if (!e.length) return null;
  let t = e[0].chunk.maxX - e[0].chunk.minX,
    n = new Map();
  for (let r of e)
    n.set(`${Math.round(r.chunk.minX / t)},${Math.round(r.chunk.minY / t)}`, r);
  return (e, r) => {
    let i = n.get(`${Math.floor(e / t)},${Math.floor(r / t)}`);
    if (!i) return null;
    let { chunk: a, rgba: o, size: s } = i,
      c = Math.floor(((e - a.minX) / t) * s),
      l = Math.floor(((a.maxY - r) / t) * s);
    if (c < 0 || l < 0 || c >= s || l >= s) return null;
    let u = (l * s + c) * 4;
    return [o[u] / 255, o[u + 1] / 255, o[u + 2] / 255];
  };
}
function Xv([e, t, n]) {
  let r = (e + t + n) / 3,
    i = e + t + n + 1e-4,
    a = Math.max(e, t, n),
    o = a > 0 ? (a - Math.min(e, t, n)) / a : 0;
  return !(
    (2 * t - e - n) / i > 0.025 ||
    (n > e * 1.1 && n > t && o > 0.25) ||
    r < 0.13 ||
    (r > 0.33 && e > n * 1.25 && t > n * 1.15 && e < t * 1.25 && o > 0.18)
  );
}
var Zv = 3,
  Qv = 28,
  $v = 14,
  ey = 1;
function ty(e, t, n, r, i, a = 1) {
  let o = [],
    s = Hg(a),
    c = (e) => {
      let t = lv(e);
      return [...i, ...o].some(
        (n) => cv(t[0], t[1], n.ring) || cv(...lv(n.ring), e),
      );
    };
  for (let i of e) {
    let e = ny(i);
    for (let i of [1, -1]) {
      let a = e.map(({ pos: e, tan: a, half: o }) => {
          let s = [-a[1] * i, a[0] * i],
            c = {
              ok: !1,
              d0: 0,
              d1: 0,
              rgb: [0, 0, 0],
              pos: e,
              tan: a,
              half: o,
            };
          if (!r(e[0], e[1])) return c;
          let l = -1,
            u = -1,
            d = 0,
            f = [0, 0, 0],
            p = 0;
          for (let r = o + Zv; r <= o + Qv; r += 1) {
            let i = e[0] + s[0] * r,
              c = e[1] + s[1] * r;
            if (n(i, c)) break;
            let m = ry(t, i, c, a, s);
            if (m && Xv(m)) {
              if (l < 0) {
                if (r > o + $v) break;
                l = r;
              }
              ((u = r),
                (d = 0),
                (f[0] += m[0]),
                (f[1] += m[1]),
                (f[2] += m[2]),
                p++);
            } else if (l >= 0 && ++d > 1) break;
          }
          return l < 0 || u - l < 6
            ? c
            : {
                ok: !0,
                d0: l - o,
                d1: u - o,
                rgb: [f[0] / p, f[1] / p, f[2] / p],
                pos: e,
                tan: a,
                half: o,
              };
        }),
        l = -1,
        u = (e, t) => {
          if (e < 0 || t - e + 1 < 7) return;
          let n = t - e + 1,
            r = n > 24 ? Math.round(n / 15) : 1;
          for (let t = 0; t < r; t++) {
            let l = e + Math.round((t * n) / r),
              u = e + Math.round(((t + 1) * n) / r) - 1,
              d = ay(a.slice(l, u + 1), i, s);
            d && !c(d.ring) && o.push(d);
          }
        },
        d = a.length,
        f = (e, t) =>
          a
            .slice(Math.max(0, e - t), Math.min(d, e + t + 1))
            .filter((e) => e.ok),
        p = a.map(
          (e, t) =>
            f(t, 2).length * 2 > Math.min(d, t + 3) - Math.max(0, t - 2),
        ),
        m = a.map((e, t) => {
          let n = f(t, 3);
          return n.length ? iy(n.map((e) => e.d1)) : NaN;
        }),
        h = a.map((e, t) => {
          let n = f(t, 2);
          return n.length
            ? [0, 1, 2].map((e) => iy(n.map((t) => t.rgb[e])))
            : null;
        }),
        g = (e) => {
          let t = e.filter((e) => !!e);
          return t.length
            ? [0, 1, 2].map((e) => t.reduce((t, n) => t + n[e], 0) / t.length)
            : null;
        },
        _ = a.map((e, t) => {
          let n = g(h.slice(Math.max(0, t - 3), t)),
            r = g(h.slice(t, t + 3));
          if (!n || !r) return 0;
          let i = (n[0] + n[1] + n[2]) / 3,
            a = (r[0] + r[1] + r[2]) / 3,
            o = Math.max(i, a) / Math.max(0.001, Math.min(i, a));
          return Math.max(
            Math.hypot(n[0] - r[0], n[1] - r[1], n[2] - r[2]) / 0.1,
            (o - 1) / 0.35,
          );
        });
      for (let e = 0; e < d; e++) {
        if (!p[e]) {
          (u(l, e - 1), (l = -1));
          continue;
        }
        if (l < 0) {
          l = e;
          continue;
        }
        let t = _[e] >= 1 && _[e] >= _[e - 1] && _[e] > (_[e + 1] ?? 0),
          n = Math.abs(m[e] - m[e - 1]) > 3;
        (t || n) && (u(l, e - 1), (l = e));
      }
      u(l, a.length - 1);
    }
  }
  return o;
}
function ny(e) {
  let t = [];
  for (let n = 1; n < e.pts.length; n++) {
    let r = e.pts[n - 1],
      i = e.pts[n],
      a = Math.hypot(i[0] - r[0], i[1] - r[1]);
    if (a < 1e-6) continue;
    let o = [(i[0] - r[0]) / a, (i[1] - r[1]) / a],
      s = t.length ? ey - ((t.length * ey) % 1) : 0;
    for (let c = s; c < a; c += ey) {
      let s = c / a;
      t.push({
        pos: [r[0] + (i[0] - r[0]) * s, r[1] + (i[1] - r[1]) * s],
        tan: o,
        half: e.half[n - 1] + (e.half[n] - e.half[n - 1]) * s,
      });
    }
  }
  return t;
}
function ry(e, t, n, r, i) {
  let a = [0, 0, 0],
    o = 0;
  for (let [s, c] of [
    [-0.25, -0.25],
    [0.25, -0.25],
    [-0.25, 0.25],
    [0.25, 0.25],
  ]) {
    let l = e(t + r[0] * s + i[0] * c, n + r[1] * s + i[1] * c);
    l && ((a[0] += l[0]), (a[1] += l[1]), (a[2] += l[2]), o++);
  }
  return o ? [a[0] / o, a[1] / o, a[2] / o] : null;
}
function iy(e) {
  let t = e.slice().sort((e, t) => e - t);
  return t[t.length >> 1];
}
function ay(e, t, n) {
  let r = e.filter((e) => e.ok);
  if (r.length < 5) return null;
  let i = iy(r.map((e) => e.d0)),
    a = Math.min(iy(r.map((e) => e.d1)), i + 22);
  if (a - i < 6) return null;
  let o = e[0],
    s = e[e.length - 1],
    c = e[e.length >> 1],
    l = s.pos[0] - o.pos[0],
    u = s.pos[1] - o.pos[1],
    d = Math.hypot(l, u);
  if (d < 5) return null;
  ((l /= d), (u /= d));
  let f = -u * t,
    p = l * t,
    m = (e) => (e[0] - c.pos[0]) * l + (e[1] - c.pos[1]) * u,
    h = m(o.pos),
    g = m(s.pos),
    _ = c.half + i,
    v = c.half + a,
    y = (e, t) => [c.pos[0] + l * e + f * t, c.pos[1] + u * e + p * t],
    b = [y(h, _), y(g, _), y(g, v), y(h, v)],
    x = [b[0], b[1]];
  t === -1 && b.reverse();
  let S = [0, 1, 2].map(
      (e) => (r.reduce((t, n) => t + n.rgb[e], 0) / r.length) * 255,
    ),
    C = (g - h) * (a - i);
  return {
    ring: b,
    ...iv(av(n), dv(S), C > 250 ? 3.6 : 2.8),
    source: `frontage`,
    front: x,
    setback: i,
    garage: g - h >= 8 && n() < 0.5,
  };
}
var oy = class {
    items = new Map();
    add(e) {
      return (this.items.has(e.key) || this.items.set(e.key, {...e,region:this.region}), e.key);
    }
    get list() {
      return [...this.items.values()];
    }
  },
  sy = (e) => `street:${e}`,
  cy = (e, t) => [-e.tan[0] * t, -e.tan[1] * t];
function ly(e, t, n) {
  let r = t >= 0 ? 1 : -1,
    i = e.width / 2,
    a = Math.min(
      1,
      Math.max(0, (Math.abs(t) - i) / Math.max(0.1, n.vergeWidth)),
    );
  return Xm(e, r * i, n.crown) - 0.2 * a;
}
function uy(e, t) {
  let n = e.samples,
    r = 0,
    i = n.length - 1;
  for (; r < i;) {
    let e = (r + i + 1) >> 1;
    n[e].s <= t ? (r = e) : (i = e - 1);
  }
  return r;
}
var dy = (e, t) => [e.pos[0] + e.left[0] * t, e.pos[1] + e.left[1] * t];
function fy(e, t, n, r) {
  let i = [];
  for (let a of e.junctions) {
    if (!a.name || n.protectedRoad?.[a.seg] || n.throughLanes) continue;
    let o = uy(t, Math.max(0, a.s - (a.width / 2 + 2.5) * a.side)),
      s = t.samples[o];
    if (Jm(t, s.pos[0], s.pos[1], 6)) continue;
    let c = a.side * (s.width / 2 + n.vergeWidth * 0.6),
      l = dy(s, c),
      u = ly(s, c, n);
    (i.push({
      kind: `box`,
      at: l,
      along: s.tan,
      length: 0.065,
      depth: 0.065,
      z0: u - 0.4,
      z1: u + 3,
      material: `steel`,
    }),
      i.push({
        kind: `blade`,
        at: l,
        dir: a.dir,
        z: u + 2.62,
        height: 0.2,
        art: r.add({ key: sy(a.name), kind: `street`, text: a.name }),
      }));
    let d = e.routeNames[a.seg];
    d &&
      d !== a.name &&
      i.push({
        kind: `blade`,
        at: l,
        dir: s.tan,
        z: u + 2.86,
        height: 0.2,
        art: r.add({ key: sy(d), kind: `street`, text: d }),
      });
  }
  return i;
}
var py = {
    fast_food: `#c8102e`,
    restaurant: `#7a2e1f`,
    cafe: `#6b4226`,
    ice_cream: `#d6457a`,
    bakery: `#a0522d`,
    grocery: `#1b7a3a`,
    shop: `#2d4a6b`,
    clothing_store: `#4a2d6b`,
    pharmacy: `#13874a`,
    bank: `#123a6b`,
    beer: `#7a5a12`,
    alcohol_shop: `#5a1f3a`,
    lodging: `#24456e`,
    car: `#3a3a3a`,
    hospital: `#0b5ea8`,
    school: `#1d4f91`,
    college: `#1d4f91`,
    place_of_worship: `#4b3a75`,
    library: `#2f5d50`,
    police: `#0a2a66`,
    post: `#d22630`,
    fire_station: `#b31b1b`,
    cinema: `#1a1a1a`,
    hairdresser: `#7a2f5e`,
    doctors: `#0b5ea8`,
    dentist: `#0b5ea8`,
    veterinary: `#2f7a4a`,
    sports_centre: `#215a8a`,
  },
  my = new Set(Object.keys(py).concat([`fuel`]));
function hy(e, t, n, r, i, a) {
  let o = [],
    s = [],
    c = (e, t) => !s.some((n) => n.side === t && Math.abs(n.s - e) < 12),
    l = 0;
  i.add({ key: `back`, kind: `back` });
  for (let u of e) {
    let e = n.nearest(u.at[0], u.at[1], 60);
    if (!e) continue;
    let d = t.samples[e.seg],
      f = e.t >= 0 ? 1 : -1,
      p = d.width / 2;
    if (Jm(t, d.pos[0], d.pos[1], 10)) continue;
    if (u.cls === `bus` && e.dist < 25 && c(d.s, f)) {
      s.push({ s: d.s, side: f });
      let e = f * (p + r.vergeWidth * 0.7),
        t = dy(d, e),
        n = ly(d, e, r);
      (o.push({
        kind: `box`,
        at: t,
        along: d.tan,
        length: 0.07,
        depth: 0.07,
        z0: n - 0.4,
        z1: n + 2.7,
        material: `steel`,
      }),
        o.push({
          kind: `face`,
          at: t,
          normal: cy(d, f),
          z0: n + 2,
          height: 0.6,
          art: i.add({ key: `bus`, kind: `bus` }),
        }));
      let c = dy(d, f * (p + r.vergeWidth + 2.3)),
        l = ly(d, f * (p + r.vergeWidth), r);
      if (a(c[0], c[1]) > 2.5) {
        let e = [c[0] + d.left[0] * f * 0.75, c[1] + d.left[1] * f * 0.75];
        (o.push({
          kind: `box`,
          at: c,
          along: d.tan,
          length: 3.6,
          depth: 1.7,
          z0: l + 2.35,
          z1: l + 2.45,
          material: `steel`,
        }),
          o.push({
            kind: `box`,
            at: e,
            along: d.tan,
            length: 3.6,
            depth: 0.06,
            z0: l - 0.2,
            z1: l + 2.35,
            material: `glass`,
          }));
        for (let t of [-1.75, 1.75])
          o.push({
            kind: `box`,
            at: [e[0] + d.tan[0] * t, e[1] + d.tan[1] * t],
            along: d.tan,
            length: 0.08,
            depth: 0.08,
            z0: l - 0.2,
            z1: l + 2.4,
            material: `steel`,
          });
        o.push({
          kind: `box`,
          at: [c[0] + d.left[0] * f * 0.4, c[1] + d.left[1] * f * 0.4],
          along: d.tan,
          length: 2.2,
          depth: 0.4,
          z0: l + 0.4,
          z1: l + 0.48,
          material: `steel`,
        });
      }
      continue;
    }
    if (
      u.cls === `fuel` &&
      u.subclass === `fuel` &&
      e.dist > p + r.vergeWidth + 6
    ) {
      let e = ly(d, f * (p + r.vergeWidth), r),
        t = [d.left[0] * -1, d.left[1] * -1];
      for (let [n, r] of [
        [-4, -2.5],
        [4, -2.5],
        [-4, 2.5],
        [4, 2.5],
      ])
        o.push({
          kind: `box`,
          at: [
            u.at[0] + d.tan[0] * n + t[0] * r,
            u.at[1] + d.tan[1] * n + t[1] * r,
          ],
          along: d.tan,
          length: 0.35,
          depth: 0.35,
          z0: e - 0.5,
          z1: e + 5,
          material: `steel`,
        });
      o.push({
        kind: `box`,
        at: u.at,
        along: d.tan,
        length: 13,
        depth: 8,
        z0: e + 5,
        z1: e + 5.8,
        material: `canopy`,
      });
    }
    if (
      !(u.cls === `attraction` || my.has(u.cls)) ||
      e.dist > 60 ||
      l >= 80 ||
      !c(d.s, f)
    )
      continue;
    let m =
      u.name ??
      (u.cls === `fuel`
        ? `FUEL`
        : u.subclass === `viewpoint`
          ? `Lookout`
          : void 0);
    if (!m) continue;
    (s.push({ s: d.s, side: f }), l++);
    let h = dy(d, f * Math.min(e.dist, p + r.vergeWidth + 2.5)),
      g = ly(d, f * (p + r.vergeWidth), r);
    if (
      [-1.3, 0, 1.3]
        .map((e) => [h[0] + d.left[0] * e, h[1] + d.left[1] * e])
        .some(([e, t]) => a(e, t) < 1)
    )
      continue;
    let _ = i.add(
        u.cls === `attraction`
          ? { key: `tourist:${m}`, kind: `tourist`, text: m }
          : {
              key: `poi:${u.cls}:${m}`,
              kind: `poi`,
              text: m,
              colour: py[u.cls] ?? `#2d3a4a`,
            },
      ),
      v = u.cls === `fuel` ? 5.2 : 3.2,
      y = u.cls === `fuel` ? 1.6 : 0.9,
      b = cy(d, f);
    for (let e of [-0.75, 0.75]) {
      let t = [
        h[0] + d.left[0] * e - b[0] * 0.1,
        h[1] + d.left[1] * e - b[1] * 0.1,
      ];
      o.push({
        kind: `box`,
        at: t,
        along: d.tan,
        length: 0.12,
        depth: 0.12,
        z0: g - 0.5,
        z1: g + v,
        material: `steel`,
      });
    }
    o.push({
      kind: `face`,
      at: h,
      normal: b,
      z0: g + v - y,
      height: y,
      art: _,
      twoSided: !0,
    });
  }
  return o;
}
function gy(e, t) {
  let n = /maximum-speed-limit-(\d+)/.exec(e);
  if (n) return t.add({ key: `speed:${n[1]}`, kind: `speed`, text: n[1] });
  if (/^regulatory--stop/.test(e)) return t.add({ key: `stop`, kind: `stop` });
  if (/^regulatory--yield/.test(e))
    return t.add({ key: `giveway`, kind: `giveway` });
  if (/^regulatory--no-entry/.test(e))
    return t.add({ key: `noentry`, kind: `noentry` });
  if (/^regulatory--keep-left/.test(e))
    return t.add({ key: `keepleft`, kind: `keepleft` });
  let r = /^complementary--chevron-(left|right)/.exec(e);
  if (r) return t.add({ key: `chevron:${r[1]}`, kind: `chevron`, text: r[1] });
  let i = /^warning--([a-z-]+?)(--|$)/.exec(e);
  return i
    ? t.add({ key: `warning:${i[1]}`, kind: `warning`, text: i[1] })
    : null;
}
function _y(e) {
  return /^object--support--utility-pole/.test(e)
    ? { key: `pole`, radius: 5 }
    : /^object--street-light/.test(e)
      ? { key: `light`, radius: 5 }
      : /^object--traffic-light/.test(e)
        ? { key: `signal`, radius: 4 }
        : /^marking--/.test(e)
          ? { key: e, radius: 6 }
          : { key: e.replace(/--g\d+$/, ``), radius: 6 };
}
function vy(e) {
  let t = [];
  for (let n of e) {
    let e = _y(n.value),
      r = t.find(
        (t) =>
          t.key === e.key &&
          t.pts.some(
            (t) => Math.hypot(t[0] - n.at[0], t[1] - n.at[1]) < e.radius,
          ),
      );
    r ? r.pts.push(n.at) : t.push({ ...e, pts: [n.at], value: n.value });
  }
  return t.map((e) => ({
    value: e.value,
    at: [
      e.pts.reduce((e, t) => e + t[0], 0) / e.pts.length,
      e.pts.reduce((e, t) => e + t[1], 0) / e.pts.length,
    ],
  }));
}
function yy(e, t, n, r, i) {
  let a = [];
  i.add({ key: `back`, kind: `back` });
  for (let o of vy(e)) {
    if (
      /^marking--/.test(o.value) ||
      /^object--(support--utility-pole|street-light)/.test(o.value)
    )
      continue;
    let e = n.nearest(o.at[0], o.at[1], r.corridor - 2);
    if (!e) continue;
    let s = t.samples[e.seg],
      c = e.t >= 0 ? 1 : -1,
      l = s.width / 2;
    if (Jm(t, o.at[0], o.at[1], 2)) continue;
    let u = e.dist < l + r.vergeWidth * 0.6,
      d = u ? c * (l + r.vergeWidth * 0.7) : e.t,
      f = u ? dy(s, d) : o.at,
      p =
        Math.abs(d) < l + r.vergeWidth + 0.5
          ? ly(s, d, r)
          : Xm(s, c * l, r.crown) - 0.2;
    if (/^object--traffic-light/.test(o.value)) {
      a.push({
        kind: `box`,
        at: f,
        along: s.tan,
        length: 0.14,
        depth: 0.14,
        z0: p - 0.4,
        z1: p + 3.5,
        material: `steel`,
      });
      let e = [f[0] + cy(s, c*(r.region?.side||1))[0] * 0.2, f[1] + cy(s, c*(r.region?.side||1))[1] * 0.2];
      a.push({
        kind: `box`,
        at: e,
        along: s.tan,
        length: 0.36,
        depth: 0.3,
        z0: p + 2.4,
        z1: p + 3.4,
        material: `signal`,
      });
      continue;
    }
    let m = gy(o.value, i);
    if (!m || e.dist > 40) continue;
    let h = m.startsWith(`speed`) || m.startsWith(`chevron`) ? 0.6 : 0.75;
    (a.push({
      kind: `box`,
      at: f,
      along: s.tan,
      length: 0.065,
      depth: 0.065,
      z0: p - 0.4,
      z1: p + 2.2 + h,
      material: `steel`,
    }),
      a.push({
        kind: `face`,
        at: [f[0] + cy(s, c*(r.region?.side||1))[0] * 0.05, f[1] + cy(s, c*(r.region?.side||1))[1] * 0.05],
        normal: cy(s, c*(r.region?.side||1)),
        z0: p + 2.1,
        height: h,
        art: m,
      }));
  }
  return a;
}
function by(e, t, n, r, i, a, o, s = !1) {
  let c = -n[1],
    l = n[0],
    u = e.vertexCount,
    [d, f] = s ? [o.u1, o.u0] : [o.u0, o.u1],
    p = [
      [[t[0] - (c * r) / 2, t[1] - (l * r) / 2, i], d, o.v1],
      [[t[0] + (c * r) / 2, t[1] + (l * r) / 2, i], f, o.v1],
      [[t[0] + (c * r) / 2, t[1] + (l * r) / 2, a], f, o.v0],
      [[t[0] - (c * r) / 2, t[1] - (l * r) / 2, a], d, o.v0],
    ];
  for (let [t, r, i] of p) (e.vertex(t, r, i), e.normals.push(n[0], n[1], 0));
  e.quad(u, u + 1, u + 2, u + 3);
}
function xy(e, t) {
  let n = new Map(),
    r = (e, t) => (n.has(e) || n.set(e, new Ug(0)), n.get(e).next(t));
  for (let n of e) {
    if (n.kind === `box`) {
      $g(r(n.material, 20), n.at, n.along, n.length, n.depth, n.z0, n.z1);
      continue;
    }
    let e = t?.cells[n.art];
    if (!e) continue;
    if (n.kind === `blade`) {
      let t = n.height * e.aspect,
        i = [-n.dir[1], n.dir[0]],
        a = r(`signart`, 8);
      (by(
        a,
        [n.at[0] + i[0] * 0.01, n.at[1] + i[1] * 0.01],
        i,
        t,
        n.z - n.height / 2,
        n.z + n.height / 2,
        e,
      ),
        by(
          a,
          [n.at[0] - i[0] * 0.01, n.at[1] - i[1] * 0.01],
          [-i[0], -i[1]],
          t,
          n.z - n.height / 2,
          n.z + n.height / 2,
          e,
        ));
      continue;
    }
    let i = n.height * e.aspect;
    by(r(`signart`, 4), n.at, n.normal, i, n.z0, n.z0 + n.height, e);
    let a = [n.at[0] - n.normal[0] * 0.01, n.at[1] - n.normal[1] * 0.01],
      o = [-n.normal[0], -n.normal[1]];
    n.twoSided
      ? by(r(`signart`, 4), a, o, i, n.z0, n.z0 + n.height, e)
      : t?.cells.back &&
        by(r(`signart`, 4), a, o, i, n.z0, n.z0 + n.height, t.cells.back, !0);
  }
  let i = [];
  for (let [e, t] of n)
    t.all().forEach((t, n) =>
      i.push(t.toKn5(`FURNITURE_${e.toUpperCase()}_${mg(n)}`, e)),
    );
  return i;
}
function Sy(e, t, n) {
  if (!e.timed) return [];
  let r = [];
  for (let [i, a] of [
    [e.timed.start, `START`],
    [e.timed.finish, `FINISH`],
  ]) {
    let o = e.samples[i];
    if (Jm(e, o.pos[0], o.pos[1], 8)) continue;
    let s = n.add({ key: `gate-${a}`, kind: `gate`, text: a });
    for (let e of [1, -1]) {
      let n = (o.width / 2 + t.vergeWidth + 1.8) * e,
        i = [o.pos[0] + o.left[0] * n, o.pos[1] + o.left[1] * n],
        a = ly(o, n, t);
      for (let e of [-0.75, 0.75])
        r.push({
          kind: `box`,
          at: [i[0] + o.left[0] * e, i[1] + o.left[1] * e],
          along: o.tan,
          length: 0.08,
          depth: 0.08,
          z0: a - 0.4,
          z1: a + 2.9,
          material: `steel`,
        });
      r.push({
        kind: `face`,
        at: i,
        normal: [-o.tan[0], -o.tan[1]],
        z0: a + 2.2,
        height: 0.62,
        art: s,
        twoSided: !0,
      });
    }
  }
  return r;
}
function Cy() {
  let e = Hg(501),
    t = Ap(256, 64, 6, 502);
  return Dp(
    jp(256, 64, (n, r, i) => {
      if (n < 2) return [96, 96, 94];
      let a = (e() - 0.5) * 10,
        o = 0.9 + t[i] * 0.12 - (r > 54 ? 0.12 : 0);
      return [218 * o + a, 216 * o + a, 210 * o + a];
    }),
    256,
    64,
    { alpha: !1 },
  );
}
function wy() {
  let e = jp(128, 128, () => [168, 172, 170]);
  for (let t = 0; t < 128; t++)
    for (let n = 0; n < 128; n++) {
      let r = (n + t) % 16,
        i = (n - t + 128) % 16,
        a = r < 1.6 || i < 1.6 || t < 3;
      e[(t * 128 + n) * 4 + 3] = a ? 255 : 0;
    }
  return Dp(e, 128, 128);
}
function Ty() {
  let e = Hg(511);
  return Dp(
    jp(128, 104, (t, n) => {
      let r = Math.floor(t / 64),
        i = Math.floor(n / 26),
        a = (t % 64) / 64,
        o = (n % 26) / 26,
        s =
          0.45 +
          0.55 * Math.sin(o * Math.PI) * (0.85 + 0.15 * Math.sin(a * Math.PI)),
        c = (r + i) % 4 == 0,
        l = (e() - 0.5) * 8;
      return a < 0.03 || a > 0.97
        ? [14, 14, 14]
        : c
          ? [210 * s + l, 210 * s + l, 206 * s + l]
          : [40 * s + l, 40 * s + l, 42 * s + l];
    }),
    128,
    104,
    { alpha: !1 },
  );
}
function Ey(e) {
  let t = 1024,
    n = e ? 160 : 96,
    r = n / (e ? 1.85 : 1),
    i = Hg(e ? 521 : 522),
    a = new Uint8Array(t * n * 4),
    o = [
      [234, 192, 160],
      [214, 166, 128],
      [176, 124, 90],
      [120, 82, 58],
      [92, 62, 44],
    ],
    s = (e, r, i) => {
      let o = ((Math.round(e) % t) + t) % t,
        s = Math.round(r);
      s < 0 || s >= n || a.set([i[0], i[1], i[2], 255], (s * t + o) * 4);
    },
    c = (e, t, n, r, i) => {
      for (let a = Math.floor(t - r); a <= t + r; a++)
        for (let o = Math.floor(e - n); o <= e + n; o++)
          ((o - e) / n) ** 2 + ((a - t) / r) ** 2 <= 1 && s(o, a, i);
    },
    l = (e, t, n, r, i) => {
      for (let a = Math.floor(t); a < r; a++)
        for (let t = Math.floor(e); t < n; t++) s(t, a, i);
    },
    u = (e ? 0.55 : 0.5) / 0.01171875;
  for (let a = u / 2; a < t; a += u * (0.85 + i() * 0.3)) {
    if (!e && i() < 0.12) continue;
    let t =
        i() < 0.25
          ? [30 + i() * 40, 40 + i() * 40, 90 + i() * 80]
          : i() < 0.15
            ? [230, 230, 228]
            : [60 + i() * 190, 50 + i() * 160, 40 + i() * 160],
      s = o[Math.floor(i() * o.length)],
      d =
        i() < 0.6
          ? [40 + i() * 30, 30 + i() * 20, 20]
          : [170 + i() * 60, 140 + i() * 50, 80],
      f = 0.92 + i() * 0.16,
      p = a + (i() - 0.5) * u * 0.2,
      m = n - 1,
      h = 0.125 * r,
      g = 0.22 * r,
      _ = 0.075 * r,
      v = e ? m - 1.6 * f * r : m - 0.74 * r,
      y = v + h * 1.25,
      b = e ? m - 0.92 * f * r : m;
    if (e) {
      let e =
        i() < 0.5
          ? [50 + i() * 20, 60 + i() * 20, 90 + i() * 30]
          : [200 * i() + 30, 180 * i() + 30, 140 * i() + 30];
      (l(p - g * 0.62, b, p - 1, m, e), l(p + 1, b, p + g * 0.62, m, e));
    }
    (l(p - g * 0.82, y + g * 0.25, p + g * 0.82, b, t),
      c(p, y + g * 0.28, g * 0.82, g * 0.3, t));
    let x = i() < 0.18;
    for (let n of [-1, 1]) {
      let i = p + n * (g * 0.82 + _ / 2);
      if (x && n === 1)
        (l(i - _ / 2, y - 0.5 * r, i + _ / 2, y + g * 0.3, s),
          l(i - _ / 2, y - 0.05 * r, i + _ / 2, y + g * 0.4, t));
      else {
        let n = e ? 0.62 * r : 0.4 * r;
        (l(i - _ / 2, y + g * 0.2, i + _ / 2, Math.min(m, y + n), t),
          l(
            i - _ / 2,
            Math.min(m, y + n * 0.45),
            i + _ / 2,
            Math.min(m, y + n),
            s,
          ));
      }
    }
    if (
      (l(p - h * 0.4, v + h * 0.6, p + h * 0.4, y + g * 0.3, s),
      c(p, v, h * 0.85, h, s),
      i() < 0.25)
    ) {
      let e = [i() * 220, i() * 200, i() * 200];
      (l(p - h * 1.4, v - h * 0.9, p + h * 1.4, v - h * 0.5, e),
        l(p - h * 0.9, v - h * 1.4, p + h * 0.9, v - h * 0.6, e));
    } else l(p - h * 0.85, v - h, p + h * 0.85, v - h * 0.35, d);
  }
  return Dp(a, t, n);
}
var Dy = 0.82,
  Oy = [
    [0, 0],
    [0.06, 0.08],
    [0.18, 0.3],
    [0.2, Dy],
    [0.42, Dy],
    [0.44, 0.3],
    [0.56, 0.08],
    [0.62, 0],
  ],
  ky = 2.8,
  Ay = 0.75;
function jy(e, t) {
  let n = e.samples,
    r = e.length;
  t = e.closed
    ? ((t % r) + r) % r
    : Math.max(0, Math.min(n[n.length - 1].s, t));
  let i = 0,
    a = n.length - 1;
  for (; i < a;) {
    let e = (i + a + 1) >> 1;
    n[e].s <= t ? (i = e) : (a = e - 1);
  }
  return n[i];
}
function My(e) {
  let t = e.samples[e.timed?.start ?? 0].s,
    n = [];
  for (let e of [1, -1]) n.push({ s0: t - 50, s1: t + 220, side: e });
  if (e.timed) {
    let r = e.samples[e.timed.finish].s;
    if (Math.abs(r - t) > 320)
      for (let e of [1, -1]) n.push({ s0: r - 150, s1: r + 40, side: e });
  }
  let r = e.samples.map(
      (t) => Math.abs(t.curvature) > 1 / 45 && !Jm(e, t.pos[0], t.pos[1], 4),
    ),
    i = 0;
  for (; i < e.samples.length;) {
    if (!r[i]) {
      i++;
      continue;
    }
    let t = i;
    for (
      ;
      t + 1 < e.samples.length &&
      (r[t + 1] ||
        (t + 6 < e.samples.length && r.slice(t + 1, t + 6).some(Boolean)));
    )
      t++;
    let a = e.samples.slice(i, t + 1),
      o = a.reduce((e, t) =>
        Math.abs(t.curvature) > Math.abs(e.curvature) ? t : e,
      ),
      s = a.reduce((e, t) => e + t.curvature, 0);
    (Math.abs(o.curvature) > 1 / 35 &&
      n.push({
        s0: a[0].s - 35,
        s1: a[a.length - 1].s + 25,
        side: s > 0 ? -1 : 1,
        tyres: [o.s - 15, o.s + 30],
      }),
      (i = t + 1));
  }
  return n;
}
function Ny(e, t, n, r, i) {
  let a = pm(i).map((e, t) => ({
      banner: n.add({
        key: `banner:${t}`,
        kind: `banner`,
        text: e.name,
        colour: e.bg,
        ink: e.ink,
      }),
      feather: n.add({
        key: `feather:${t}`,
        kind: `feather`,
        text: e.name,
        colour: e.bg,
        ink: e.ink,
      }),
    })),
    o = 0,
    s = () => a[o++ % Math.max(1, a.length)],
    c = [],
    l = new Ug(0),
    u = new Ug(0),
    d = new Ug(0),
    f = new Ug(0),
    p = new Ug(0),
    m = new Ug(0),
    h = 0,
    g = 0,
    _ = (e, t) => ((e.kerb?.[t === 1 ? 0 : 1] ?? 0) > 0 ? Cg + 0.25 : 0.9),
    v = (e, n) => Xm(e, (n * e.width) / 2, t.crown),
    y = [];
  for (let t of My(e)) {
    let n = [],
      i = () => {
        (n.length >= 4 && y.push({ pts: n, zone: t }), (n = []));
      };
    for (let a = t.s0; a <= t.s1; a += 2) {
      if (!e.closed && (a < 0 || a > e.length)) {
        i();
        continue;
      }
      let o = jy(e, a),
        s = t.side,
        c = t.tyres && a >= t.tyres[0] && a <= t.tyres[1],
        l = s * (o.width / 2 + _(o, s) + (t.tyres ? 0.85 : 0)),
        u = [o.pos[0] + o.left[0] * l, o.pos[1] + o.left[1] * l],
        d = [o.left[0] * s, o.left[1] * s],
        f = [u[0] + d[0] * 0.62, u[1] + d[1] * 0.62],
        p = c ? [u[0] - d[0] * Ay, u[1] - d[1] * Ay] : u;
      if (
        Jm(e, u[0], u[1], 2) ||
        r.blocked(u[0], u[1]) ||
        r.blocked(f[0], f[1]) ||
        r.blocked(p[0], p[1])
      ) {
        i();
        continue;
      }
      let m = Math.max(r.ground(u[0], u[1]), v(o, s)) - 0.05,
        h = n[n.length - 1];
      (!h || Math.hypot(u[0] - h.p[0], u[1] - h.p[1]) > 0.3) &&
        n.push({ p: u, out: d, z: m, s: a, sample: o });
    }
    i();
  }
  for (let { pts: e, zone: t } of y) {
    let i = l.next(e.length * Oy.length * 4),
      a = 0,
      o = i.vertexCount;
    (e.forEach((t, n) => {
      (n && (a += Math.hypot(t.p[0] - e[n - 1].p[0], t.p[1] - e[n - 1].p[1])),
        Oy.forEach(([e, n], r) =>
          i.vertex(
            [t.p[0] + t.out[0] * e, t.p[1] + t.out[1] * e, t.z + n],
            a / 3.6,
            r / (Oy.length - 1),
          ),
        ));
    }),
      (h += a));
    let f = Oy.length;
    for (let t = 0; t + 1 < e.length; t++) {
      let n = [e[t + 1].p[0] - e[t].p[0], e[t + 1].p[1] - e[t].p[1]],
        r = n[0] * e[t].out[1] - n[1] * e[t].out[0] > 0;
      for (let e = 0; e + 1 < f; e++) {
        let n = o + t * f + e,
          a = o + (t + 1) * f + e,
          s = a + 1,
          c = n + 1;
        r ? i.quad(n, a, s, c) : i.quad(n, c, s, a);
      }
    }
    let p = u.next(e.length * 8),
      m = 0;
    for (let t = 0; t + 1 < e.length; t++) {
      let n = e[t],
        r = e[t + 1],
        i = Math.hypot(r.p[0] - n.p[0], r.p[1] - n.p[1]),
        a = (e, t) => [
          e.p[0] + e.out[0] * 0.31,
          e.p[1] + e.out[1] * 0.31,
          e.z + t,
        ];
      for (let e of [!1, !0]) {
        let t = p.vertexCount;
        (p.vertex(a(n, Dy), m, 0),
          p.vertex(a(r, Dy), m + i, 0),
          p.vertex(a(r, 3.6199999999999997), m + i, -2.8),
          p.vertex(a(n, 3.6199999999999997), m, -2.8),
          e ? p.quad(t, t + 3, t + 2, t + 1) : p.quad(t, t + 1, t + 2, t + 3));
      }
      m += i;
    }
    for (let t = 0; t < e.length; t += 1.5) {
      let n = e[Math.floor(t)];
      Math.floor(t) === t &&
        c.push({
          kind: `box`,
          at: [n.p[0] + n.out[0] * 0.31, n.p[1] + n.out[1] * 0.31],
          along: [n.out[1], -n.out[0]],
          length: 0.06,
          depth: 0.06,
          z0: n.z + Dy,
          z1: n.z + Dy + ky,
          material: `steel`,
        });
    }
    for (let t = 2; t + 2 < e.length; t += 3) {
      let n = e[t],
        r = [-n.out[0], -n.out[1]],
        i = s();
      (c.push({
        kind: `face`,
        at: [n.p[0] + n.out[0] * 0.27, n.p[1] + n.out[1] * 0.27],
        normal: r,
        z0: n.z + Dy + 0.08,
        height: 0.9,
        art: i.banner,
      }),
        t % 6 == 2 &&
          c.push({
            kind: `face`,
            at: [n.p[0] + n.out[0] * 0.17, n.p[1] + n.out[1] * 0.17],
            normal: r,
            z0: n.z + 0.34,
            height: 0.45,
            art: i.banner,
            twoSided: !0,
          }));
    }
    if (t.tyres) {
      let i = e.filter((e) => e.s >= t.tyres[0] && e.s <= t.tyres[1]);
      if (i.length >= 2) {
        let e = d.next(i.length * 8),
          t = 0;
        for (let n = 0; n + 1 < i.length; n++) {
          let r = i[n],
            a = i[n + 1],
            o = Math.hypot(a.p[0] - r.p[0], a.p[1] - r.p[1]),
            s = (e, t, n) => [
              e.p[0] - e.out[0] * t,
              e.p[1] - e.out[1] * t,
              e.z + n,
            ],
            c = [a.p[0] - r.p[0], a.p[1] - r.p[1]],
            l = c[0] * r.out[1] - c[1] * r.out[0] > 0,
            u = (t, n) => {
              let r = e.vertexCount;
              (t.forEach((t, r) => e.vertex(t, n[r][0], n[r][1])),
                l
                  ? e.quad(r, r + 1, r + 2, r + 3)
                  : e.quad(r, r + 3, r + 2, r + 1));
            };
          (u(
            [s(r, Ay, 0), s(a, Ay, 0), s(a, Ay, 0.8), s(r, Ay, 0.8)],
            [
              [t, 1],
              [t + o, 1],
              [t + o, 0],
              [t, 0],
            ],
          ),
            u(
              [s(r, Ay, 0.8), s(a, Ay, 0.8), s(a, 0, 0.8), s(r, 0, 0.8)],
              [
                [t, 0],
                [t + o, 0],
                [t + o, 0.3],
                [t, 0.3],
              ],
            ),
            (t += o));
        }
      }
      let a = e[Math.min(3, e.length - 1)],
        o = [a.p[0] + a.out[0] * 2.2, a.p[1] + a.out[1] * 2.2];
      if (!r.blocked(o[0], o[1])) {
        let e = r.ground(o[0], o[1]),
          t = [a.out[1], -a.out[0]];
        c.push({
          kind: `box`,
          at: o,
          along: t,
          length: 1.6,
          depth: 1.2,
          z0: e - 0.2,
          z1: e + 1.15,
          material: `marshal`,
        });
        let i = [
          o[0] - a.out[0] * 0.4 + t[0] * 0.6,
          o[1] - a.out[1] * 0.4 + t[1] * 0.6,
        ];
        (c.push({
          kind: `box`,
          at: i,
          along: t,
          length: 0.05,
          depth: 0.05,
          z0: e + 1.15,
          z1: e + 3,
          material: `steel`,
        }),
          c.push({
            kind: `face`,
            at: [i[0] + t[0] * 0.42, i[1] + t[1] * 0.42],
            normal: [-a.out[0], -a.out[1]],
            z0: e + 2.35,
            height: 0.6,
            art: n.add({ key: `flag:yellow`, kind: `flag`, text: `yellow` }),
            twoSided: !0,
          }));
      }
    }
  }
  let b = (t, i) => {
      let a = e.samples[t];
      if (Jm(e, a.pos[0], a.pos[1], 10)) return;
      let o = a.width / 2 + Math.max(_(a, 1), _(a, -1)) + 1.4,
        l = a.h;
      for (let e of [1, -1]) {
        let t = [a.pos[0] + a.left[0] * o * e, a.pos[1] + a.left[1] * o * e];
        c.push({
          kind: `box`,
          at: t,
          along: a.tan,
          length: 0.9,
          depth: 0.9,
          z0: r.ground(t[0], t[1]) - 0.3,
          z1: l + 7.3,
          material: `canopy`,
        });
      }
      c.push({
        kind: `box`,
        at: a.pos,
        along: a.left,
        length: o * 2 + 0.9,
        depth: 0.9,
        z0: l + 6.2,
        z1: l + 7.3,
        material: `canopy`,
      });
      for (let e of [-1, 1]) {
        let t = [a.tan[0] * e, a.tan[1] * e],
          r = [a.pos[0] + t[0] * 0.46, a.pos[1] + t[1] * 0.46];
        i
          ? c.push({
              kind: `face`,
              at: r,
              normal: t,
              z0: l + 6.25,
              height: 1,
              art: n.add({ key: `gate-FINISH`, kind: `gate`, text: `FINISH` }),
            })
          : c.push({
              kind: `face`,
              at: r,
              normal: t,
              z0: l + 6.25,
              height: 1,
              art: s().banner,
            });
      }
      if (!i) {
        let e = [-a.tan[0], -a.tan[1]];
        (c.push({
          kind: `box`,
          at: a.pos,
          along: a.left,
          length: 2.6,
          depth: 0.3,
          z0: l + 5.25,
          z1: l + 6.2,
          material: `signal`,
        }),
          c.push({
            kind: `face`,
            at: [a.pos[0] + e[0] * 0.16, a.pos[1] + e[1] * 0.16],
            normal: e,
            z0: l + 5.3,
            height: 0.85,
            art: n.add({ key: `lights`, kind: `lights` }),
          }));
        let t = a.width / 2 + _(a, 1) + 2.4,
          i = [a.pos[0] + a.left[0] * t, a.pos[1] + a.left[1] * t];
        if (!r.blocked(i[0], i[1])) {
          let e = r.ground(i[0], i[1]);
          (c.push({
            kind: `box`,
            at: i,
            along: a.tan,
            length: 0.05,
            depth: 0.05,
            z0: e - 0.2,
            z1: e + 3.2,
            material: `steel`,
          }),
            c.push({
              kind: `face`,
              at: [i[0] - a.tan[0] * 0.45, i[1] - a.tan[1] * 0.45],
              normal: [-a.left[0], -a.left[1]],
              z0: e + 2.5,
              height: 0.65,
              art: n.add({
                key: `flag:chequered`,
                kind: `flag`,
                text: `chequered`,
              }),
              twoSided: !0,
            }));
        }
      }
    },
    x = e.timed?.start ?? 0;
  (b(x, !1),
    e.timed &&
      Math.abs(e.samples[e.timed.finish].s - e.samples[x].s) > 50 &&
      b(e.timed.finish, !0));
  let S = e.samples[x].s,
    C = !1,
    w = 0;
  for (let t of [48, 30])
    for (let n of [1, -1]) {
      if (C) break;
      let i = jy(e, S + 6),
        a = jy(e, S + 6 + t),
        o = jy(e, S + 6 + t / 2),
        l = o.width / 2 + _(o, n) + 2.2,
        u = a.pos[0] - i.pos[0],
        d = a.pos[1] - i.pos[1],
        p = Math.hypot(u, d);
      if (p < t * 0.9) continue;
      let h = [u / p, d / p],
        v = [-h[1] * n, h[0] * n],
        y = [
          (i.pos[0] + a.pos[0]) / 2 + v[0] * l,
          (i.pos[1] + a.pos[1]) / 2 + v[1] * l,
        ],
        b = (e, t) => [y[0] + h[0] * e + v[0] * t, y[1] + h[1] * e + v[1] * t],
        x = !0;
      for (let e = -p / 2; e <= p / 2 && x; e += 3)
        for (let t = 0; t <= 9 && x; t += 3) r.blocked(...b(e, t)) && (x = !1);
      if (!x) continue;
      ((C = !0), (w = n));
      let T =
          Math.min(
            ...[-p / 2, 0, p / 2].flatMap((e) =>
              [0, 9].map((t) => r.ground(...b(e, t))),
            ),
          ) - 0.3,
        E = 0.42,
        D = 0.85,
        O = 1.3,
        k = m.next(280),
        A = f.next(36),
        j = (e, t, n) => [...b(e, t), n],
        M = p / 2,
        N = n === -1,
        P = (e, t, n, r) => {
          let i = e.vertexCount;
          (t.forEach((t, r) => e.vertex(t, n[r][0], n[r][1])),
            r
              ? e.quad(i, i + 3, i + 2, i + 1)
              : e.quad(i, i + 1, i + 2, i + 3));
        },
        F = [
          [0, 0],
          [p / 4, 0],
          [p / 4, 0.25],
          [0, 0.25],
        ],
        I = [
          [0, 1],
          [p / 4, 1],
          [p / 4, 0],
          [0, 0],
        ];
      for (let e = 0; e < 9; e++) {
        let t = T + 0.3 + O + e * E,
          n = e * D,
          r = n + D;
        P(k, [j(-M, n, t), j(M, n, t), j(M, r, t), j(-M, r, t)], F, N);
        let i = e ? t - E : T;
        P(k, [j(-M, n, i), j(M, n, i), j(M, n, t), j(-M, n, t)], I, N);
        let a = t - 0.05,
          o = n + D * 0.55,
          s = (p - 0.8) / 12;
        (P(
          A,
          [
            j(-M + 0.4, o, a),
            j(M - 0.4, o, a),
            j(M - 0.4, o, a + 1),
            j(-M + 0.4, o, a + 1),
          ],
          [
            [0, 1],
            [s, 1],
            [s, 0],
            [0, 0],
          ],
          N,
        ),
          (g += Math.round(((p - 0.8) / 0.5) * 0.88)));
      }
      let R = T + 0.3 + O + 9 * E,
        z = 9 * D;
      P(
        k,
        [j(-M, z, T), j(M, z, T), j(M, z, R + 3.2), j(-M, z, R + 3.2)],
        I,
        !N,
      );
      for (let e of [-M, M])
        P(
          k,
          [j(e, 0, T), j(e, z, T), j(e, z, R + 3.2), j(e, 0, T + 0.3 + O)],
          [
            [0, 1],
            [2, 1],
            [2, 0],
            [0, 0.6],
          ],
          e < 0 == !N,
        );
      let B = 2.2,
        V = R + 2.4,
        H = [j(-M, B, V), j(M, B, V), j(M, z, R + 3.2), j(-M, z, R + 3.2)];
      (P(k, H, F, N), P(k, H, F, !N));
      for (let e = -M; e <= M + 0.01; e += Math.max(6, p / Math.round(p / 8))) {
        let t = b(e, 2.4000000000000004);
        c.push({
          kind: `box`,
          at: t,
          along: h,
          length: 0.2,
          depth: 0.2,
          z0: r.ground(t[0], t[1]) - 0.2,
          z1: V,
          material: `steel`,
        });
      }
      for (let e = -M + 3; e + 3 <= M; e += 6.2)
        c.push({
          kind: `face`,
          at: b(e, -0.02),
          normal: [-v[0], -v[1]],
          z0: T + 0.35,
          height: 0.9,
          art: s().banner,
        });
    }
  for (let t of [1, -1]) {
    if (t === w) continue;
    let n = [],
      i = () => {
        if (n.length >= 5) {
          let e = p.next(n.length * 8),
            t = 0;
          for (let r of [0, 0.7]) {
            t = r * 3;
            for (let i = 0; i + 1 < n.length; i++) {
              let a = n[i],
                o = n[i + 1],
                s = Math.hypot(o.p[0] - a.p[0], o.p[1] - a.p[1]),
                c = (e, t) => [
                  e.p[0] + e.out[0] * r,
                  e.p[1] + e.out[1] * r,
                  e.z + t,
                ],
                l = e.vertexCount;
              (e.vertex(c(a, 0), t / 12, 1),
                e.vertex(c(o, 0), (t + s) / 12, 1),
                e.vertex(c(o, 1.8), (t + s) / 12, 0),
                e.vertex(c(a, 1.8), t / 12, 0));
              let u = [o.p[0] - a.p[0], o.p[1] - a.p[1]];
              (u[0] * a.out[1] - u[1] * a.out[0] > 0
                ? e.quad(l, l + 1, l + 2, l + 3)
                : e.quad(l, l + 3, l + 2, l + 1),
                (t += s));
            }
            g += Math.round((t / 0.55) * 0.8);
          }
        }
        n = [];
      };
    for (let a = S - 30; a <= S + 160; a += 2) {
      let o = jy(e, a),
        l = t * (o.width / 2 + _(o, t) + 1.5),
        u = [o.pos[0] + o.left[0] * l, o.pos[1] + o.left[1] * l],
        d = [o.left[0] * t, o.left[1] * t],
        f = [u[0] + d[0], u[1] + d[1]];
      if (
        (!e.closed && (a < 0 || a > e.length)) ||
        r.blocked(u[0], u[1]) ||
        r.blocked(f[0], f[1])
      ) {
        i();
        continue;
      }
      let p = n[n.length - 1];
      if (
        ((!p || Math.hypot(u[0] - p.p[0], u[1] - p.p[1]) > 0.3) &&
          n.push({ p: u, z: r.ground(u[0], u[1]) - 0.02, out: d }),
        Math.round(a - S) % 16 == 0)
      ) {
        let e = [u[0] + d[0] * 1.6, u[1] + d[1] * 1.6];
        if (!r.blocked(e[0], e[1])) {
          let t = r.ground(e[0], e[1]);
          (c.push({
            kind: `box`,
            at: e,
            along: o.tan,
            length: 0.04,
            depth: 0.04,
            z0: t - 0.2,
            z1: t + 3.6,
            material: `steel`,
          }),
            c.push({
              kind: `face`,
              at: [e[0] - o.tan[0] * 0.42, e[1] - o.tan[1] * 0.42],
              normal: [-d[0], -d[1]],
              z0: t + 0.3,
              height: 3.2,
              art: s().feather,
              twoSided: !0,
            }));
        }
      }
    }
    i();
  }
  let T = [],
    E = (e, t, n, r = {}) =>
      e.all().forEach((e, i) => {
        ((e.normals = null), T.push(e.toKn5(`${t}_${mg(i)}`, n, r)));
      });
  return (
    E(l, `1WALL_RACE_BARRIER`, `race_concrete`),
    E(d, `1WALL_RACE_TYRES`, `race_tyres`),
    E(u, `RACE_FENCE`, `race_fence`, { castShadows: !1 }),
    E(m, `RACE_GRANDSTAND`, `concrete`),
    E(f, `RACE_CROWD`, `race_crowd`, { castShadows: !1 }),
    E(p, `RACE_SPECTATORS`, `race_spectators`, { castShadows: !1 }),
    {
      pieces: c,
      nodes: T,
      stats: { barrierMetres: Math.round(h), grandstand: C, spectators: g },
    }
  );
}
var Py = 1,
  Fy = 11,
  Iy = 10.3,
  Ly = 8.4,
  Ry = 8.2,
  zy = 50;
function By(e, t, n, r, i, a = () => !1) {
  let o = (e) => {
      let i = n.nearest(e[0], e[1], r.corridor - 2);
      if (!i || r.protectedRoad?.[i.seg] || t.samples[i.seg].structure || Jm(t, e[0], e[1], 2)) return null;
      let a = t.samples[i.seg],
        o = i.t >= 0 ? 1 : -1,
        s = a.width / 2,
        c = i.dist < s + Py ? o * (s + Py) : i.t;
      return Math.abs(c) > s + 25
        ? null
        : {
            at: [e[0] + a.left[0] * (c - i.t), e[1] + a.left[1] * (c - i.t)],
            i: i.seg,
            side: o,
            z: Vy(t, r, i.seg, o, c),
            out: [a.left[0] * o, a.left[1] * o],
          };
    },
    s = (e, t) => {
      let n = [];
      for (let r of e)
        n.some((e) => Math.hypot(e.at[0] - r.at[0], e.at[1] - r.at[1]) < t) ||
          n.push(r);
      return n;
    },
    // Check the final snapped position as well as the observed one.
    allowed=p=>{
      if(!p||a(...p.at))return false;
      const hit=n.nearest(...p.at,40);
      return hit && hit.dist>=n.at(hit).width/2+.65 && !t.samples[hit.seg].structure;
    },
    c = e.lines.flat(),
    l = s(
      [...e.poles, ...c].filter(p=>!a(...p)).map(o).filter(allowed),
      4,
    ),
    u = s(
      e.lamps.filter(p=>!a(...p)).map(o).filter(allowed),
      4,
    ),
    d = [...u],
    f = (e, t, n) =>
      e.find((e) => Math.hypot(e.at[0] - t[0], e.at[1] - t[1]) < n),
    p = 0;
  for (let e = zy / 2; !t.accuracy && e < t.length; e += zy, p++) {
    let n = Hy(t, e);
    if (i(n) < 1) continue;
    let o = t.samples[n],
      s = o.width >= 10 && p % 2 ? -1 : 1,
      c = s * (o.width / 2 + Py),
      m = dy(o, c);
    if (f(d, m, zy * 0.6) || a(m[0], m[1]) || Jm(t, m[0], m[1], 3)) continue;
    let h = f(l, m, 18) ?? {
      at: m,
      i: n,
      side: s,
      z: Vy(t, r, n, s, c),
      out: [o.left[0] * s, o.left[1] * s],
    };
    (d.push(h), u.push(h));
  }
  let m = [],
    h = [];
  for (let e of l) {
    let n = t.samples[e.i];
    (m.push({
      kind: `box`,
      at: e.at,
      along: n.tan,
      length: 0.28,
      depth: 0.28,
      z0: e.z - 1,
      z1: e.z + Fy,
      material: `timber`,
    }),
      m.push({
        kind: `box`,
        at: e.at,
        along: e.out,
        length: 2.2,
        depth: 0.1,
        z0: e.z + Iy,
        z1: e.z + Iy + 0.12,
        material: `timber`,
      }));
  }
  const fixtureHeight=r.region?.lamp??Ry;
  for (let e of u) {
    let n = t.samples[e.i],
      r = l.find((t) => Math.hypot(t.at[0] - e.at[0], t.at[1] - e.at[1]) < 3),
      i = r ?? e,
      a = [-i.out[0], -i.out[1]];
    r ||
      m.push({
        kind: `box`,
        at: i.at,
        along: n.tan,
        length: 0.16,
        depth: 0.16,
        z0: i.z - 0.6,
        z1: i.z + fixtureHeight + 0.3,
        material: `steel`,
      });
    let o = 2.2,
      s = [i.at[0] + (a[0] * o) / 2, i.at[1] + (a[1] * o) / 2],
      c = [i.at[0] + a[0] * o, i.at[1] + a[1] * o];
    (m.push({
      kind: `box`,
      at: s,
      along: a,
      length: o,
      depth: 0.07,
      z0: i.z + fixtureHeight + 0.15,
      z1: i.z + fixtureHeight + 0.24,
      material: `steel`,
    }),
      m.push({
        kind: `box`,
        at: c,
        along: a,
        length: 0.7,
        depth: 0.32,
        z0: i.z + fixtureHeight,
        z1: i.z + fixtureHeight + 0.16,
        material: `lamp`,
      }),
      h.push([c[0], c[1], i.z + fixtureHeight - 0.02]));
  }
  return {
    pieces: m,
    wires: Gy(Uy(l, e.lines, t)),
    lights: h,
    poles: l.length,
  };
}
function Vy(e, t, n, r, i) {
  let a = e.samples[n],
    o = (a.kerb?.[r === 1 ? 0 : 1] ?? 0) > 0;
  return (
    ly(a, i, t) +
    (o
      ? gg +
        0.2 *
          Math.min(1, (Math.abs(i) - a.width / 2) / Math.max(0.1, t.vergeWidth))
      : 0)
  );
}
function Hy(e, t) {
  let n = 0,
    r = e.samples.length - 1;
  for (; n < r;) {
    let i = (n + r) >> 1;
    e.samples[i].s < t ? (n = i + 1) : (r = i);
  }
  return n;
}
function Uy(e, t, n) {
  let r = [],
    i = (e, t) =>
      r.some(([n, r]) => (n === e && r === t) || (n === t && r === e)),
    a = (t) => e.find((e) => Math.hypot(e.at[0] - t[0], e.at[1] - t[1]) < 6);
  for (let e of t)
    for (let t = 1; t < e.length; t++) {
      let n = a(e[t - 1]),
        o = a(e[t]);
      n && o && n !== o && !i(n, o) && r.push([n, o]);
    }
  return r.filter(([e, t]) => {
    let n = Math.hypot(t.at[0] - e.at[0], t.at[1] - e.at[1]);
    return n >= 8 && n <= 90;
  });
}
var Wy = [
  { across: -0.9, h: 10.48, w: 0.025 },
  { across: 0, h: 10.48, w: 0.025 },
  { across: 0.9, h: 10.48, w: 0.025 },
  { across: 0.25, h: Ly, w: 0.05 },
];
function Gy(e) {
  let t = new Ug(0);
  for (let [n, r] of e) {
    let e = Math.hypot(r.at[0] - n.at[0], r.at[1] - n.at[1]),
      i = Math.min(1.2, 5e-4 * e * e);
    for (let e of Wy) {
      let a = [
          n.at[0] + n.out[0] * e.across,
          n.at[1] + n.out[1] * e.across,
          n.z + e.h,
        ],
        o = n.out[0] * r.out[0] + n.out[1] * r.out[1] < 0 ? -1 : 1,
        s = [
          r.at[0] + r.out[0] * e.across * o,
          r.at[1] + r.out[1] * e.across * o,
          r.z + e.h,
        ],
        c = [];
      for (let e = 0; e <= 10; e++) {
        let t = e / 10;
        c.push([
          a[0] + (s[0] - a[0]) * t,
          a[1] + (s[1] - a[1]) * t,
          a[2] + (s[2] - a[2]) * t - 4 * i * t * (1 - t),
        ]);
      }
      Ky(t.next(160), c, e.w);
    }
  }
  return t
    .all()
    .map((e, t) => e.toKn5(`WIRES_${mg(t)}`, `wire`, { castShadows: !1 }));
}
function Ky(e, t, n) {
  for (let r = 1; r < t.length; r++) {
    let i = t[r - 1],
      a = t[r],
      o = a[0] - i[0],
      s = a[1] - i[1],
      c = Math.hypot(o, s) || 1,
      l = [((-s / c) * n) / 2, ((o / c) * n) / 2, 0],
      u = [
        [i[0] - l[0], i[1] - l[1], i[2]],
        [a[0] - l[0], a[1] - l[1], a[2]],
        [a[0] + l[0], a[1] + l[1], a[2]],
        [i[0] + l[0], i[1] + l[1], i[2]],
      ],
      d = [
        [i[0], i[1], i[2] - n / 2],
        [a[0], a[1], a[2] - n / 2],
        [a[0], a[1], a[2] + n / 2],
        [i[0], i[1], i[2] + n / 2],
      ];
    (qy(e, u, [0, 0, 1]), qy(e, d, [s / c, -o / c, 0]));
  }
}
function qy(e, t, n) {
  for (let r of [1, -1]) {
    let i = e.vertexCount;
    (t.forEach((t, i) => {
      (e.vertex(t, +(i === 1 || i === 2), i >= 2 ? 0 : 1),
        e.normals.push(n[0] * r, n[1] * r, n[2] * r));
    }),
      r > 0 ? e.quad(i, i + 1, i + 2, i + 3) : e.quad(i, i + 3, i + 2, i + 1));
  }
}
var Jy = 0.1,
  Yy = 7,
  Xy = 0.9,
  Zy = 2.4,
  Qy = 20,
  $y = 8,
  eb = 0.75,
  tb = 2.5,
  nb = 9,
  rb = 0.04;
function ib(e) {
  if (!e) return !1;
  let [t, n, r] = e,
    i = (t + n + r) / 3,
    a = Math.max(t, n, r),
    o = a > 0 ? (a - Math.min(t, n, r)) / a : 0;
  return i > 0.5 && o < 0.16 && (2 * n - t - r) / (t + n + r + 1e-4) < 0.02;
}
function ab(e, t, n) {
  let r = e.width / 2,
    i = Math.round(Yy / Jy),
    a = [];
  for (let o = 0; o < i; o++) {
    let i = (r + o * Jy) * t,
      s = 0;
    for (let t of [-0.5, 0, 0.5])
      ib(
        n(
          e.pos[0] + e.left[0] * i + e.tan[0] * t,
          e.pos[1] + e.left[1] * i + e.tan[1] * t,
        ),
      ) && s++;
    a.push(s >= 2);
  }
  return a;
}
function ob(e, t, n, r, i = () => !1) {
  let a = e.samples.length,
    o = a > 1 ? e.samples[1].s - e.samples[0].s : 2,
    s = [Array(a).fill(null), Array(a).fill(null)],
    c = [],
    l = Math.ceil((Cg + 0.2) / Jy);
  for (let [u, d] of [
    [0, 1],
    [1, -1],
  ]) {
    let f = Array(a).fill(null),
      p = Array(a).fill(!1);
    for (let o = 0; o < a; o++) {
      if (!n[u][o]) continue;
      let a = e.samples[o];
      if (
        i(
          a.pos[0] + a.left[0] * (a.width / 2 + Yy) * d,
          a.pos[1] + a.left[1] * (a.width / 2 + Yy) * d,
        )
      )
        continue;
      let s = ab(a, d, t),
        c = s.slice(l, Math.round(r / Jy));
      p[o] = c.length > 4 && c.filter(Boolean).length / c.length >= eb;
      for (let e = l; e < s.length;) {
        if (!s[e]) {
          e++;
          continue;
        }
        let t = e;
        for (; t < s.length && (s[t] || (t + 1 < s.length && s[t + 1]));) t++;
        let n = (t - e) * Jy;
        if (n >= Xy && n <= Zy && t < s.length) {
          f[o] = { d0: e * Jy, d1: t * Jy };
          break;
        }
        e = t;
      }
    }
    for (let e = 0; e < a;) {
      if (!p[e]) {
        e++;
        continue;
      }
      let t = e;
      for (; t < a && p[t];) t++;
      let n = (t - e) * o;
      (n >= tb && n <= nb && c.push({ i0: e, i1: t - 1, side: d, d1: r }),
        (e = t));
    }
    let m = Math.round(Qy / 2 / o),
      h = f.map((e, t) => {
        if (!e) return null;
        let n = f.slice(Math.max(0, t - m), t + m + 1).filter((e) => !!e);
        if (n.length < m) return null;
        let r = cb(n.map((e) => (e.d0 + e.d1) / 2));
        return Math.abs((e.d0 + e.d1) / 2 - r) < 0.5 ? e : null;
      }),
      g = Math.round($y / o),
      _ = Math.round(Qy / o);
    for (let e = 0; e < a;) {
      if (!h[e]) {
        e++;
        continue;
      }
      let t = e,
        r = e;
      for (; t < a && (h[t] || (t - r <= g && n[u][t]));)
        (h[t] && (r = t), t++);
      if (r - e + 1 >= _) {
        let t = h.slice(e, r + 1).filter((e) => !!e),
          n = cb(t.map((e) => e.d0)),
          i = cb(t.map((e) => e.d1));
        for (let t = e; t <= r; t++) s[u][t] = { d0: n, d1: i };
      }
      e = r + 1;
    }
  }
  return { paths: s, drives: c };
}
function sb(e, t) {
  let n = [Array(e).fill(0), Array(e).fill(0)];
  for (let e of t.drives)
    for (let t = e.i0; t <= e.i1; t++) n[e.side === 1 ? 0 : 1][t] = 1;
  return n;
}
function cb(e) {
  let t = e.slice().sort((e, t) => e - t);
  return t[t.length >> 1];
}
function lb(e, t, n) {
  let r = [],
    i = (e, t, r) => {
      let i = (e.width / 2 + r) * t,
        a = e.pos[0] + e.left[0] * i,
        o = e.pos[1] + e.left[1] * i;
      return [a, o, n(a, o, r, e, t) + rb];
    };
  for (let [n, a] of dg(e)) {
    let o = new Mf();
    for (let [r, s] of [
      [0, 1],
      [1, -1],
    ]) {
      let c = null;
      for (let l = n; l <= a && l < e.samples.length; l++) {
        let n = t.paths[r][l];
        !n || c === null || !t.paths[r][c]
          ? (c = n ? l : null)
          : (ub(
              o,
              i(e.samples[c], s, n.d0),
              i(e.samples[c], s, n.d1),
              i(e.samples[l], s, n.d0),
              i(e.samples[l], s, n.d1),
              e.samples[c].s,
              e.samples[l].s,
              s,
            ),
            (c = l));
      }
    }
    o.indices.length &&
      r.push(o.toKn5(`1STREET_PATH_${mg(r.length)}`, `concrete`));
  }
  let a = new Mf();
  for (let n of t.drives) {
    let r = n.side === 1 ? 0 : 1;
    for (let o = n.i0; o < n.i1; o++) {
      let s = e.samples[o],
        c = e.samples[o + 1],
        l = Math.max(n.d1, t.paths[r][o]?.d0 ?? 0),
        u = (e) => {
          let t = i(e, n.side, Cg);
          return [t[0], t[1], t[2] - rb - gg * Sg + 0.005];
        };
      ub(a, u(s), i(s, n.side, l), u(c), i(c, n.side, l), s.s, c.s, n.side);
    }
  }
  return (
    a.indices.length && r.push(a.toKn5(`1STREET_DRIVE_000`, `concrete`)),
    r
  );
}
function ub(e, t, n, r, i, a, o, s) {
  let c = a / 3,
    l = o / 3,
    u = (t, n, r) => {
      let i = e.vertexCount;
      (t.forEach((t, r) => e.vertex(t, n[r][0], n[r][1])),
        r ? e.quad(i, i + 1, i + 2, i + 3) : e.quad(i, i + 3, i + 2, i + 1));
    },
    d = s === 1;
  u(
    [t, r, i, n],
    [
      [0, c],
      [0, l],
      [1, l],
      [1, c],
    ],
    d,
  );
  let f = (e) => [e[0], e[1], e[2] - rb - 0.03];
  (u(
    [f(n), f(i), i, n],
    [
      [1, c],
      [1, l],
      [1, l],
      [1, c],
    ],
    !d,
  ),
    u(
      [t, r, f(r), f(t)],
      [
        [0, c],
        [0, l],
        [0, l],
        [0, c],
      ],
      !d,
    ));
}
function db(e, t, n) {
  let r = [];
  for (let i of t.drives) {
    let a = i.side === 1 ? 0 : 1,
      o =
        i.side === 1
          ? Math.max(0, i.i0 - 1)
          : Math.min(e.samples.length - 1, i.i1 + 1),
      s = e.samples[o],
      c = Math.max(i.d1, t.paths[a][o]?.d1 ?? 0) + 0.4,
      l = (s.width / 2 + c) * i.side,
      u = [s.pos[0] + s.left[0] * l, s.pos[1] + s.left[1] * l],
      d = n(u[0], u[1], c, s, i.side);
    (r.push({
      kind: `box`,
      at: u,
      along: s.tan,
      length: 0.09,
      depth: 0.09,
      z0: d - 0.3,
      z1: d + 0.95,
      material: `timber`,
    }),
      r.push({
        kind: `box`,
        at: u,
        along: s.tan,
        length: 0.3,
        depth: 0.42,
        z0: d + 0.95,
        z1: d + 1.22,
        material: `letterbox`,
      }));
  }
  return r;
}
var fb = 0.25,
  pb = 0.05,
  mb = 60,
  hb = 20;
function gb(e, t, n) {
  let r = [],
    i = e.samples,
    a = i[i.length - 1].s,
    o = 0;
  for (let e = 0; e <= a; e += fb) {
    for (; o < i.length - 1 && i[o + 1].s <= e;) o++;
    if (!n(o)) continue;
    let a = i[o],
      s = i[Math.min(i.length - 1, o + 1)],
      c = s.s > a.s ? (e - a.s) / (s.s - a.s) : 0,
      l = a.pos[0] + (s.pos[0] - a.pos[0]) * c,
      u = a.pos[1] + (s.pos[1] - a.pos[1]) * c,
      d = a.left[0],
      f = a.left[1],
      p = a.width / 2,
      m = p + 1,
      h = Math.round((2 * m) / pb) + 1,
      g = new Float32Array(h),
      _ = new Uint8Array(h),
      v = new Float32Array(h);
    for (let e = 0; e < h; e++) {
      let n = -m + e * pb,
        r = t(l + d * n, u + f * n);
      if (!r) {
        g[e] = NaN;
        continue;
      }
      let [i, a, o] = r;
      g[e] = (i + a + o) / 3;
      let s = Math.max(i, a, o);
      ((v[e] = s > 0 ? (s - Math.min(i, a, o)) / s : 0),
        (_[e] = +(i > 0.45 && a > 0.38 && o < a * 0.7)));
    }
    let y = new Float32Array(h),
      b = Math.round(1 / pb);
    for (let e = 0; e < h; e++) {
      let t = [];
      for (let n = Math.max(0, e - b); n <= Math.min(h - 1, e + b); n += 2)
        Number.isNaN(g[n]) || t.push(g[n]);
      (t.sort((e, t) => e - t),
        (y[e] = t.length ? t[Math.floor(t.length * 0.4)] : NaN));
    }
    let x = (e) =>
      !Number.isNaN(g[e]) &&
      ((g[e] > y[e] * 1.18 + 0.03 && v[e] < 0.3) ||
        (_[e] === 1 && g[e] > y[e] * 1.2));
    for (let t = 8; t < h - 8;) {
      if (!x(t)) {
        t++;
        continue;
      }
      let n = t;
      for (; n < h - 8 && x(n);) n++;
      let i = (n - t) * pb,
        a = -m + ((t + n - 1) / 2) * pb,
        o = 0;
      for (let e = t; e < n; e++) o = Math.max(o, g[e]);
      let s = g[t - 6],
        c = g[n + 5];
      if (
        i >= 0.05 &&
        i <= 0.45 &&
        s < o * 0.85 &&
        c < o * 0.85 &&
        Math.abs(s - c) < 0.08 &&
        Math.abs(a) < p - 0.15
      ) {
        let i = 0;
        for (let e = t; e < n; e++) i += _[e];
        r.push({ s: e, t: a, yellow: i > (n - t) / 2 });
      }
      t = n;
    }
  }
  return r;
}
function _b(e, t, n) {
  let r = e.samples,
    i = r[r.length - 1].s,
    a = (e) => {
      let t = 0,
        n = r.length - 1;
      for (; t < n;) {
        let i = (t + n + 1) >> 1;
        r[i].s <= e ? (t = i) : (n = i - 1);
      }
      return t;
    };
  t.sort((e, t) => e.s - t.s);
  let o = [],
    s = 0;
  for (let e = 0; e < i; e += hb) {
    let r = Math.min(i, e + mb);
    if (r - e < 20) break;
    for (; s < t.length && t[s].s < e;) s++;
    let c = [];
    for (let e = s; e < t.length && t[e].s < r; e++) c.push(t[e]);
    let l = 0;
    for (let t = e; t < r; t += fb) n(a(t)) && l++;
    if (l < ((r - e) / fb) * 0.6) continue;
    let u = new Map();
    for (let e of c) {
      let t = Math.round(e.t / 0.1);
      u.set(t, (u.get(t) ?? 0) + 1);
    }
    let d = [];
    for (let [t] of [...u].sort((e, t) => t[1] - e[1])) {
      if (d.some((e) => Math.abs(e - t) <= 8)) continue;
      let n = c.filter((e) => Math.abs(e.t - t * 0.1) <= 0.15),
        i = new Set(n.map((e) => Math.round(e.s / fb))).size / l;
      if (i < 0.12) continue;
      d.push(t);
      let a = Array(48).fill(0);
      for (let e of n) a[Math.floor((((e.s % 12) + 12) % 12) / fb)]++;
      let s = 0,
        u = -1;
      for (let e = 0; e < 48; e++) {
        let t = 0;
        for (let n = 0; n < 12; n++) t += a[(e + n) % 48];
        t > u && ((u = t), (s = e));
      }
      let f = n.reduce((e, t) => e + t.t, 0) / n.length;
      o.push({
        s0: e,
        s1: r,
        t: f,
        cover: i,
        yellow: n.filter((e) => e.yellow).length > n.length / 2,
        phase: s * fb,
      });
    }
  }
  o.sort((e, t) => e.s0 - t.s0);
  let c = [];
  for (let e of o) {
    let t = c.find((t) => {
      let n = t[t.length - 1];
      return e.s0 <= n.s1 && e.s0 > n.s0 && Math.abs(n.t - e.t) < 0.5;
    });
    t ? t.push(e) : c.push([e]);
  }
  let l = [];
  for (let e of c) {
    let t = e[0].s0 + (e.length > 1 ? 0 : 10),
      n = e[e.length - 1].s1 - (e.length > 1 ? 0 : 10);
    if (n - t < 20) continue;
    let i = a(t),
      o = a(n),
      s = [];
    for (let t = i; t <= o; t++) {
      let n = r[t].s,
        i = e[0],
        a = e[e.length - 1];
      for (let t = 0; t < e.length - 1; t++) {
        let r = (e[t].s0 + e[t].s1) / 2,
          o = (e[t + 1].s0 + e[t + 1].s1) / 2;
        n >= r && n <= o && ((i = e[t]), (a = e[t + 1]));
      }
      let o = (i.s0 + i.s1) / 2,
        c = (a.s0 + a.s1) / 2,
        l = c > o ? Math.max(0, Math.min(1, (n - o) / (c - o))) : 0;
      s.push(i.t + (a.t - i.t) * l);
    }
    let c = e.reduce((e, t) => e + t.cover, 0) / e.length,
      u = e.map((e) => e.phase).sort((e, t) => e - t);
    l.push({
      i0: i,
      i1: o,
      t: s,
      kind: c > 0.5 ? `solid` : `dash`,
      phase: u[u.length >> 1],
      colour:
        e.filter((e) => e.yellow).length > e.length / 2 ? `yellow` : `white`,
      weight: (n - t) * c,
    });
  }
  l.sort((e, t) => t.weight - e.weight);
  let u = [];
  for (let e of l)
    if (
      !u.some((t) => {
        let n = Math.max(e.i0, t.i0),
          r = Math.min(e.i1, t.i1);
        if (r - n < (e.i1 - e.i0) * 0.3) return !1;
        let i = 0;
        for (let a = n; a <= r; a++)
          i += Math.abs(e.t[a - e.i0] - t.t[a - t.i0]);
        return i / (r - n + 1) < 1;
      })
    ) {
      let { weight: t, ...n } = e;
      u.push(n);
    }
  return u.sort((e, t) => e.i0 - t.i0);
}
function vb(e) {
  return e.display ?? e;
}
var yb = 0.1,
  bb = 6,
  xb = 5;
function Sb(e) {
  if (!e) return { l: 0, c: [0, 0, 0], exg: 0, sat: 0, ok: !1 };
  let [t, n, r] = e,
    i = t + n + r + 1e-4,
    a = Math.max(t, n, r),
    o = Math.min(t, n, r);
  return {
    l: i / 3,
    c: [t / i, n / i, r / i],
    exg: (2 * n - t - r) / i,
    sat: a > 0 ? (a - o) / a : 0,
    ok: !0,
  };
}
function Cb(e) {
  if (!e.length) return NaN;
  let t = e.slice().sort((e, t) => e - t),
    n = t.length >> 1;
  return t.length % 2 ? t[n] : (t[n - 1] + t[n]) / 2;
}
function wb(e, t, n) {
  let r = Math.round(n / yb);
  return {
    rows: e.samples.map((e) => {
      let n = [];
      for (let i = -r; i <= r; i++) {
        let r = i * yb;
        n.push(Sb(t(e.pos[0] + e.left[0] * r, e.pos[1] + e.left[1] * r)));
      }
      return n;
    }),
    half: r,
  };
}
function Tb(e, t, n) {
  let r = e.samples.length,
    i = n ?? e.samples.map((e) => e.width),
    { rows: a, half: o } = wb(e, t, Math.max(14, Math.max(...i) * 1.4)),
    s = a[0]?.length ?? 0,
    c = [],
    l = [],
    u = [];
  for (let e of a) {
    let t = e.slice(o - 12, o + 12 + 1),
      n = Cb(t.map((e) => e.l)),
      r = t.filter(
        (e) => e.ok && e.exg < 0.04 && e.sat < 0.25 && e.l < n + 0.12,
      );
    (u.push(r.length >= 18),
      c.push(Cb(r.map((e) => e.l))),
      l.push([0, 1, 2].map((e) => Cb(r.map((t) => t.c[e])))));
  }
  let d = [],
    f = [];
  for (let e = 0; e < r; e++) {
    let t = [];
    for (let n = Math.max(0, e - 25); n <= Math.min(r - 1, e + 25); n++)
      u[n] && t.push(n);
    t.length < 5
      ? (d.push(NaN), f.push([NaN, NaN, NaN]))
      : (d.push(Cb(t.map((e) => c[e]))),
        f.push([0, 1, 2].map((e) => Cb(t.map((t) => l[t][e])))));
  }
  let p = Array(r).fill(NaN),
    m = Array(r).fill(NaN),
    h = o;
  for (let e = 0; e < r; e++) {
    if (Number.isNaN(d[e])) continue;
    let t = a[e].map((t) => {
        if (!t.ok) return !1;
        let n = t.l / Math.max(0.001, d[e]);
        return (
          (n > 1.55 && t.sat < 0.22) ||
          (Math.hypot(t.c[0] - f[e][0], t.c[1] - f[e][1], t.c[2] - f[e][2]) <
            0.03 &&
            n > 0.4 &&
            n < 1.45 &&
            t.exg < 0.04)
        );
      }),
      n = -1;
    for (let e = 0; e <= 15 && n < 0; e++)
      t[h - e] ? (n = h - e) : t[h + e] && (n = h + e);
    if (n < 0) continue;
    let r = (e) => {
        let r = n,
          i = n;
        for (; r + e >= 0 && r + e < s;) {
          if (((r += e), t[r])) {
            i = r;
            continue;
          }
          let n = r;
          for (; n >= 0 && n < s && !t[n] && Math.abs(n - r) < 16;) n += e;
          let a = n >= 0 && n < s && t[n];
          for (let r = 1; a && r < 6; r++)
            a = !!t[Math.min(s - 1, Math.max(0, n + e * r))];
          if (!a) break;
          r = i = n;
        }
        return i;
      },
      c = r(-1),
      l = r(1),
      u = (l - c) * yb,
      g = 0;
    for (let e = c; e <= l; e++) t[e] && g++;
    let _ = c <= 1 || l >= s - 2,
      v = u > i[e] + bb;
    if (!_ && !v && u >= 3 && u <= 22 && g / (l - c + 1) > 0.75) {
      ((p[e] = (l - o) * yb), (m[e] = (c - o) * yb));
      let t = Math.round(xb / yb);
      h = Math.max(
        o - t,
        Math.min(o + t, Math.round(((c + l) / 2) * 0.3 + h * 0.7)),
      );
    }
  }
  for (let e = 0; e < r;) {
    if (Number.isNaN(p[e])) {
      e++;
      continue;
    }
    let t = e;
    for (; t < r && !Number.isNaN(p[t]);) t++;
    if (t - e < 10) for (let n = e; n < t; n++) p[n] = m[n] = NaN;
    e = t;
  }
  let g = p.map((e) => !Number.isNaN(e)),
    _ = g.filter(Boolean).length / Math.max(1, r),
    v = (t) => {
      let n = t.map((e, n) => {
          let i = [];
          for (let e = Math.max(0, n - 12); e <= Math.min(r - 1, n + 12); e++)
            g[e] && i.push(t[e]);
          return i.length >= 4 ? Cb(i) : NaN;
        }),
        i = NaN,
        a = n.map((e) => (Number.isNaN(e) ? i : (i = e)));
      i = NaN;
      for (let e = r - 1; e >= 0; e--)
        Number.isNaN(n[e]) ? Number.isNaN(a[e]) && (a[e] = i) : (i = n[e]);
      return ym(
        a.map((e) => (Number.isNaN(e) ? 0 : e)),
        4,
        e.closed,
      );
    },
    y = v(p),
    b = v(m),
    x = g.map((e) => (e ? 0 : 1 / 0));
  for (let e = 1; e < r; e++) x[e] = Math.min(x[e], x[e - 1] + 1);
  for (let e = r - 2; e >= 0; e--) x[e] = Math.min(x[e], x[e + 1] + 1);
  let S = ym(
      x.map((e) => Math.max(0, 1 - e / 10)),
      3,
      e.closed,
    ).map((e) => Math.max(0, Math.min(1, e))),
    C = y.map((e, t) => {
      let n = (e + b[t]) / 2;
      return Math.max(-6, Math.min(6, n)) * S[t];
    }),
    w = y.map((e, t) => (S[t] > 0 ? Math.max(3, Math.min(20, e - b[t])) : NaN)),
    T = ym(C, 8, e.closed),
    E = 0.06 * (r > 1 ? e.samples[1].s - e.samples[0].s : 2);
  for (let e = 1; e < r; e++)
    T[e] = Math.max(T[e - 1] - E, Math.min(T[e - 1] + E, T[e]));
  for (let e = r - 2; e >= 0; e--)
    T[e] = Math.max(T[e + 1] - E, Math.min(T[e + 1] + E, T[e]));
  return { offset: T, width: w, conf: S, coverage: _ };
}
function Eb(e, t, n) {
  let r = e.samples,
    i = xm(
      r.map((e, r) => {
        if (n(r)) return e.pos;
        let i = t.offset[r];
        return [e.pos[0] + e.left[0] * i, e.pos[1] + e.left[1] * i];
      }),
      e.closed,
    ),
    a = ym(
      i.map((e) => e.curvature),
      4,
      e.closed,
    );
  i.forEach((e, i) => {
    let o = r[i];
    ((o.pos = e.pos),
      (o.tan = e.tan),
      (o.left = e.left),
      (o.s = e.s),
      (o.curvature = a[i]),
      !n(i) &&
        !Number.isNaN(t.width[i]) &&
        (o.width += (t.width[i] - o.width) * t.conf[i]));
  });
  let o = r[r.length - 1];
  e.length = e.closed
    ? o.s + Math.hypot(r[0].pos[0] - o.pos[0], r[0].pos[1] - o.pos[1])
    : o.s;
  for (let t of e.roundabouts) {
    let e = (e) =>
      r.reduce((t, n) => (Math.abs(n.s - e) < Math.abs(t.s - e) ? n : t)).s;
    ((t.sIn = e(t.sIn)), (t.sOut = e(t.sOut)));
  }
}
var Db = {
    primary: 7.5,
    secondary: 7,
    tertiary: 6.5,
    minor: 6,
    service: 4,
    track: 3.5,
  },
  Ob = class {
    cell;
    cells = new Map();
    constructor(e, t = 20) {
      this.cell = t;
      for (let n of e)
        for (let e = 1; e < n.pts.length; e++) {
          let r = n.pts[e - 1],
            i = n.pts[e],
            a = Math.floor(Math.min(r[0], i[0]) / t),
            o = Math.floor(Math.max(r[0], i[0]) / t),
            s = Math.floor(Math.min(r[1], i[1]) / t),
            c = Math.floor(Math.max(r[1], i[1]) / t);
          for (let e = a; e <= o; e++)
            for (let t = s; t <= c; t++) {
              let a = e + `,` + t;
              (this.cells.has(a) || this.cells.set(a, []),
                this.cells.get(a).push([r, i, Math.max(n.width,n.widths?.[e-1]||0,n.widths?.[e]||0)]));
            }
        }
    }
    clearance(e, t) {
      let n = Math.floor(e / this.cell),
        r = Math.floor(t / this.cell),
        i = 1 / 0;
      for (let a = n - 1; a <= n + 1; a++)
        for (let n = r - 1; n <= r + 1; n++)
          for (let [r, o, s] of this.cells.get(a + `,` + n) ?? []) {
            let n = o[0] - r[0],
              a = o[1] - r[1],
              c = n * n + a * a || 1e-9,
              l = Math.max(
                0,
                Math.min(1, ((e - r[0]) * n + (t - r[1]) * a) / c),
              );
            i = Math.min(
              i,
              Math.hypot(e - r[0] - n * l, t - r[1] - a * l) - s / 2,
            );
          }
      return i;
    }
  };
function kb(e, t, n) {
  let r,
    i = n;
  for (let n of t)
    for (let t = 1; t < n.pts.length; t++) {
      let a = n.pts[t - 1],
        o = n.pts[t],
        s = o[0] - a[0],
        c = o[1] - a[1],
        l = s * s + c * c || 1e-9,
        u = Math.max(
          0,
          Math.min(1, ((e[0] - a[0]) * s + (e[1] - a[1]) * c) / l),
        ),
        d = Math.hypot(e[0] - a[0] - s * u, e[1] - a[1] - c * u);
      d < i && ((i = d), (r = n.name));
    }
  return r;
}
function Ab(e, t, n, r, i, a) {
  let o = t.map((e) => ({ name: e.name, pts: e.pts.map((e) => a.toLocal(e)) })),
    s = [],
    c = [];
  for (let t of e) {
    let e = Db[t.cls];
    const isService=t.cls==="service";
    if (
      !e ||
      t.brunnel === `bridge` ||
      t.brunnel === `tunnel` ||
      t.pts.length < 2
    )
      continue;
    let l = vm(
        t.pts.map((e) => a.toLocal(e)),
        2,
      ),
      u = l.map(([t, a]) => {
        const hit=r.nearest(t,a,24);
        if(hit&&n.samples[hit.seg].structure)return "far";
        if (Jm(n, t, a, i.vergeWidth + e / 2)) return `ring`;
        let o = r.nearest(t, a, i.corridor);
        return o
          ? o.dist < r.at(o).width / 2 + i.vergeWidth + (e / 2) * 0.2 + 0.3
            ? `route`
            : o.dist < i.corridor - 3
              ? `keep`
              : `far`
          : `far`;
      });
    for (let i = 0; i < l.length;) {
      if (u[i] !== `keep`) {
        i++;
        continue;
      }
      let a = i;
      for (; a < l.length && u[a] === `keep`;) a++;
      let d = l.slice(i, a),
        f = [],
        p = (t, i) => {
          let a = r.nearest(t[0], t[1], 30);
          if (!a) return null;
          let o = n.samples[a.seg],
            s = a.t >= 0 ? 1 : -1,
            l = r.at(a).width / 2,
            u = Math.abs(i[0] * o.left[0] + i[1] * o.left[1]),
            d = (a.dist - (l - 0.05)) / Math.max(0.35, u),
            f = [t[0] - i[0] * d, t[1] - i[1] * d];
          return (
            c.push({
              seg: a.seg,
              s: o.s,
              side: s,
              width: e,
              dir: i,
              service: isService,
              name: void 0,
            }),
            f
          );
        };
      if (i > 0 && u[i - 1] === `route` && d.length > 1) {
        let e = jb([d[1][0] - d[0][0], d[1][1] - d[0][1]]),
          t = p(d[0], e);
        t && ((d = [t, ...d]), f.push(0));
      }
      if (a < l.length && u[a] === `route` && d.length > 1) {
        let e = d.length - 1,
          t = jb([d[e - 1][0] - d[e][0], d[e - 1][1] - d[e][1]]),
          n = p(d[e], t);
        n && ((d = [...d, n]), f.push(d.length - 1));
      }
      if (
        d.reduce(
          (e, t, n) =>
            n ? e + Math.hypot(t[0] - d[n - 1][0], t[1] - d[n - 1][1]) : 0,
          0,
        ) >= 8
      ) {
        let n = kb(d[Math.floor(d.length / 2)], o, 8);
        s.push({ pts: d, width: e, cls: t.cls, surface:t.surface,name: n, joins: f });
        for (let e = c.length - f.length; e < c.length; e++) c[e].name = n;
      } else c.splice(c.length - f.length, f.length);
      i = a;
    }
  }
  let l = [];
  for (let e of c.sort((e, t) => e.s - t.s)) {
    let t = l.find(
      (t) =>
        t.side === e.side && Math.abs(t.s - e.s) < Math.max(t.width, e.width),
    );
    t ? (t.name ??= e.name) : l.push(e);
  }
  let u = n.samples.map(() => void 0);
  for (let e = 0; e < n.samples.length; e += 10) {
    let t = kb(n.samples[e].pos, o, 10);
    for (let r = e; r < Math.min(n.samples.length, e + 10); r++) u[r] = t;
  }
  return { streets: s, junctions: l, routeNames: u };
}
function jb(e) {
  let t = Math.hypot(e[0], e[1]) || 1;
  return [e[0] / t, e[1] / t];
}
function Mb(e, t, n, r) {
  let i = (i, a) => {
    let o = t.nearest(i, a, 40);
    if (!o) return r(i, a);
    let s = e.samples[o.seg];
    return Xm(s, o.t, n.crown);
  };
  return (e, t, n) => {
    let a = e.pts.length,
      o = e.pts[Math.max(0, t - 1)],
      s = e.pts[Math.min(a - 1, t + 1)],
      c = jb([s[0] - o[0], s[1] - o[1]]),
      l = e.pts[t][0] - c[1] * n,
      u = e.pts[t][1] + c[0] * n,
      d = r(l, u) + 0.1,
      f = 0,
      p = 1 / 0,
      m = [0];
    for (let t = 1; t < a; t++)
      m.push(
        m[t - 1] +
          Math.hypot(
            e.pts[t][0] - e.pts[t - 1][0],
            e.pts[t][1] - e.pts[t - 1][1],
          ),
      );
    f = m[t];
    for (let t of e.joins) p = Math.min(p, Math.abs(f - m[t]));
    if (p >= 10) return d;
    let h = i(l, u) - 0.02,
      g = p / 10;
    return h + (d - h) * g * g * (3 - 2 * g);
  };
}
function Nb(e, t, n, r, i, a) {
  let o = [],
    s = new Map(),
    c = Mb(t, n, r, i);
  e.forEach((e, t) => {
    let n = a(e, t),
      r = typeof n == `string` ? n : n.material;
    const alley=e.cls==="service"&&!/unpaved|gravel|dirt|grass|ground|sand/.test(e.surface||"");
    const id=(alley?"alley:":"road:")+r;
    if(!s.has(id))s.set(id,{material:r,alley,batch:new Ug(0)});
    let i = s.get(id).batch.next(e.pts.length * 2),
      o = e.pts.length,
      l = [0];
    for (let t = 1; t < o; t++)
      l.push(
        l[t - 1] +
          Math.hypot(
            e.pts[t][0] - e.pts[t - 1][0],
            e.pts[t][1] - e.pts[t - 1][1],
          ),
      );
    let u = i.vertexCount;
    for (let t = 0; t < o; t++) {
      let r = e.pts[Math.max(0, t - 1)],
        a = e.pts[Math.min(o - 1, t + 1)],
        s = jb([a[0] - r[0], a[1] - r[1]]),
        u = [-s[1], s[0]],
        d = e.widths?.[t] ?? e.width;
      for (let r of [1, -1]) {
        let a = e.pts[t][0] + (u[0] * r * d) / 2,
          s = e.pts[t][1] + (u[1] * r * d) / 2;
        i.vertex(
          [a, s, c(e, t, (r * d) / 2)],
          r > 0 ? 0 : 1,
          typeof n == `string` ? l[t] / 24 : l[t] / Math.max(1, l[o - 1]),
        );
      }
    }
    for (let e = 0; e < o - 1; e++) {
      let t = u + e * 2,
        n = t + 2;
      i.quad(t, t + 1, n + 1, n);
    }
  });
  let l = 0;
  for (let {material,alley,batch} of s.values())
    for (let n of batch.all())
      ((n.normals = null), o.push(n.toKn5(`1STREET_${alley?"ALLEY_":""}${mg(l++)}`, material)));
  return o;
}
function Pb(e, t, n) {
  let r = 0;
  for (let i of e) {
    if(i.cls==="service")continue;
    if (
      i.pts.reduce(
        (e, t, n) =>
          n
            ? e + Math.hypot(t[0] - i.pts[n - 1][0], t[1] - i.pts[n - 1][1])
            : 0,
        0,
      ) < 30 ||
      Um(i.pts)
    )
      continue;
    let e = Wm(i.pts, {
        ...n,
        widthOverride: i.width,
        lineSmoothing: 2,
        banking: !1,
      }),
      a = Tb(e, t);
    if (a.coverage < 0.2) continue;
    let o = e.samples.length,
      s = i.joins.map((e) => (e === 0 ? 0 : o - 1));
    ((a.offset = a.offset.map((t, n) => {
      let r = Math.min(
        1 / 0,
        ...s.map((t) => Math.abs(e.samples[n].s - e.samples[t].s)),
      );
      return t * Math.min(1, r / 12);
    })),
      Eb(e, a, () => !1),
      (i.pts = e.samples.map((e) => e.pos)),
      (i.widths = e.samples.map((e) => e.width)),
      (i.joins = s),
      (i.traced = { plan: e, conf: a.conf }),
      r++);
  }
  return r;
}
var Fb = new TextEncoder(),
  Ib = 300,
  Lb = 14;
function Rb(e, t, n) {
  let r = e.samples[e.samples.length - 1].s,
    i = n * r,
    a = Math.max(60, r * 0.05),
    o = -1,
    s = 1 / 0;
  for (let n of [a, 1 / 0])
    if (
      (e.samples.forEach((e, r) => {
        if (Math.abs(e.s - i) > n) return;
        let a = Math.hypot(e.pos[0] - t[0], e.pos[1] - t[1]);
        a < s && ((s = a), (o = r));
      }),
      o >= 0)
    )
      break;
  return Math.max(0, o);
}
function zb(e, t, n, r, i) {
  let a = e.samples.length,
    o = e.length;
  t = e.closed
    ? ((t % o) + o) % o
    : Math.max(0, Math.min(e.samples[a - 1].s, t));
  let s = Math.min(a - 1, Math.floor(t / (o / (e.closed ? a : a - 1))));
  for (; s > 0 && e.samples[s].s > t;) s--;
  for (; s < a - 1 && e.samples[s + 1].s <= t;) s++;
  let c = e.samples[s],
    l = Xm(c, n, i) + r;
  return {
    pos: jf(c.pos[0] + c.left[0] * n, c.pos[1] + c.left[1] * n, l),
    fwd: jf(c.tan[0], c.tan[1], 0),
    sample: c,
  };
}
function Bb(e, t) {
  return { kind: `node`, name: e, transform: t, children: [] };
}
function Vb(e, t) {
  let n = [],
    r = e.samples[0].width,
    i = Math.ceil(t.pitCount / 2),
    a = (e, t) => {
      let n = Math.floor(e / 2),
        i = ((e % 2 == 0 ? 1 : -1) * r) / 4;
      return { s: t - 8 - n * 8, t: i };
    },
    o = (r, i, a, o) => {
      let s = zb(e, i, a, o, t.crown);
      n.push(Bb(r, wf(s.pos, [-s.fwd[0], -s.fwd[1], -s.fwd[2]])));
    };
  if (e.closed) {
    for (let e = 0; e < t.pitCount; e++) {
      let { s: t, t: n } = a(e, 0);
      (o(`AC_START_${e}`, t, n, 0.5), o(`AC_PIT_${e}`, t, n, 0.5));
    }
    o(`AC_HOTLAP_START_0`, e.length - 150, 0, 0.5);
    let n = r / 2 + 1;
    (o(`AC_TIME_0_L`, 0, n, 1), o(`AC_TIME_0_R`, 0, -n, 1));
  } else {
    let n = e.samples[e.samples.length - 1].s,
      r = e.timed
        ? Math.max(Lb + i * 8, e.samples[e.timed.start].s)
        : Lb + i * 8;
    for (let e = 0; e < t.pitCount; e++) {
      let { s: t, t: n } = a(e, r);
      (o(`AC_START_${e}`, t, n, 0.5), o(`AC_PIT_${e}`, t, n, 0.5));
    }
    o(`AC_HOTLAP_START_0`, 4, 0, 0.5);
    let s = zb(e, r, 0, 0, 0).sample.width / 2 + 1;
    (o(`AC_AB_START_L`, r, s, 1), o(`AC_AB_START_R`, r, -s, 1));
    let c = e.timed ? Math.min(n - 25, e.samples[e.timed.finish].s) : n - 25,
      l = zb(e, c, 0, 0, 0).sample.width / 2 + 1;
    (o(`AC_AB_FINISH_L`, c, l, 1), o(`AC_AB_FINISH_R`, c, -l, 1));
  }
  return n;
}
function Hb(e, t, n) {
  return {
    name: e,
    shader: `ksPerPixel`,
    properties: [
      { name: `ksAmbient`, a: n.ambient },
      { name: `ksDiffuse`, a: n.diffuse },
      { name: `ksSpecular`, a: n.specular },
      { name: `ksSpecularEXP`, a: n.exp },
      { name: `ksEmissive`, c: [0, 0, 0] },
      { name: `ksAlphaRef`, a: 0 },
    ],
    textures: { txDiffuse: t },
  };
}
function Ub(e, t, n, r) {
  let i = Hb(e, t, r);
  return {
    ...i,
    shader: `ksPerPixelNM`,
    properties: [
      ...i.properties,
      { name: `fresnelC`, a: 0 },
      { name: `fresnelEXP`, a: 5 },
      { name: `fresnelMaxLevel`, a: 0 },
      { name: `nmObjectSpace`, a: 0 },
      { name: `isAdditive`, a: 0 },
    ],
    textures: { txDiffuse: t, txNormal: n },
  };
}
function Wb(e, t, n, r) {
  return {
    name: e,
    shader: `ksPerPixelMultiMap`,
    properties: [
      { name: `ksAmbient`, a: n.ambient },
      { name: `ksDiffuse`, a: n.diffuse },
      { name: `ksSpecular`, a: n.specular },
      { name: `ksSpecularEXP`, a: n.exp },
      { name: `ksEmissive`, c: [0, 0, 0] },
      { name: `ksAlphaRef`, a: 0 },
      { name: `fresnelC`, a: 0 },
      { name: `fresnelEXP`, a: 5 },
      { name: `fresnelMaxLevel`, a: 0 },
      { name: `isAdditive`, a: 0 },
      { name: `useDetail`, a: 1 },
      { name: `detailUVMultiplier`, a: r.detailUV },
      { name: `shadowBiasMult`, a: 0 },
      { name: `nmObjectSpace`, a: 0 },
      { name: `sunSpecular`, a: r.sunSpecular ?? 0 },
      { name: `sunSpecularEXP`, a: 40 },
    ],
    textures: {
      txDiffuse: t,
      txNormal: r.normal,
      txMaps: r.maps,
      txDetail: r.detail,
    },
  };
}
function Gb(e, t, n, r, [i, a, o, s], c) {
  return {
    name: e,
    shader: `ksMultilayer`,
    properties: [
      { name: `ksAmbient`, a: r.ambient },
      { name: `ksDiffuse`, a: r.diffuse },
      { name: `ksSpecular`, a: r.specular },
      { name: `ksSpecularEXP`, a: r.exp },
      { name: `ksEmissive`, c: [0, 0, 0] },
      { name: `ksAlphaRef`, a: 0 },
      { name: `multR`, a: 1 / i.metres },
      { name: `multG`, a: 1 / a.metres },
      { name: `multB`, a: 1 / o.metres },
      { name: `multA`, b: [1 / s.metres, 1 / s.metres] },
      { name: `magicMult`, a: c },
    ],
    textures: {
      txDiffuse: t,
      txMask: n,
      txDetailR: i.texture,
      txDetailG: a.texture,
      txDetailB: o.texture,
      txDetailA: s.texture,
    },
  };
}
var Kb = (e) => ({ texture: `ground_${e}.dds`, metres: Zp[e] });
function qb(e, t, n, r) {
  return Gb(
    e,
    t,
    n,
    r,
    [Kb(`grass`), Kb(`dirt`), Kb(`plain`), { texture: `black.png`, metres: 1 }],
    2,
  );
}
function Jb(e, t) {
  let n = /^(shop|grocery|clothing_store|cafe|restaurant|fast_food|bar|pub)$/;
  e.forEach((e, r) => {
    if (!e.front && e.ring.length >= 3) {
      let n = -1,
        r = 25,
        i = sv(e.ring) >= 0;
      (e.ring.forEach((a, o) => {
        let s = e.ring[(o + 1) % e.ring.length],
          c = Math.hypot(s[0] - a[0], s[1] - a[1]);
        if (c < 3) return;
        let l = [(a[0] + s[0]) / 2, (a[1] + s[1]) / 2],
          u = i
            ? [(s[1] - a[1]) / c, -(s[0] - a[0]) / c]
            : [-(s[1] - a[1]) / c, (s[0] - a[0]) / c],
          d = t.roadEdge(l[0], l[1]);
        d < r &&
          t.roadEdge(l[0] + u[0] * 2, l[1] + u[1] * 2) < d - 1 &&
          ((r = d), (n = o));
      }),
        n >= 0 &&
          ((e.front = [e.ring[n], e.ring[(n + 1) % e.ring.length]]),
          (e.setback = r)));
    }
    let i = t.pois.filter((t) => cv(t.at[0], t.at[1], e.ring)),
      a = i.find((e) => n.test(e.cls)) ?? i[0],
      o = e.tags ?? {},
      s = !!(
        o.height ||
        o[`building:levels`] ||
        (o.render_height && o.render_height !== `5`)
      ),
      c = rv({
        height: e.source === `osm` && s ? e.height : void 0,
        kind: o.building,
        area: Math.abs(sv(e.ring)),
        poi: a?.cls,
        photoRoof:
          e.source !== `osm` || o[`roof:colour`] ? e.roofColour : void 0,
        queensland: t.queensland,
        rectangle: fv(e.ring),
        fronted: e.setback !== void 0 && e.setback < 15,
        seed:e.siteSeed??7919+r*31,
      });
    Object.assign(e, c, { garage: c.garage ?? e.garage });
  });
}
function Yb(e) {
  return e.kind === `mesh`
    ? { v: e.positions.length / 3, t: e.indices.length / 3 }
    : e.children
        .map(Yb)
        .reduce((e, t) => ({ v: e.v + t.v, t: e.t + t.t }), { v: 0, t: 0 });
}
async function Xb(e, t, n, r = {}, i = () => {}) {
  let a = hm(t);
  if (e.length < 2) throw Error(`Pick a start and a finish on the map first`);
  await i(`Laying out the road`);
  let o = e.map((e) => e[0]),
    s = e.map((e) => e[1]),
    c = [
      (Math.min(...o) + Math.max(...o)) / 2,
      (Math.min(...s) + Math.max(...s)) / 2,
    ],
    l = new _(c),
    u = e.map((e) => l.toLocal(e)),
    d = n.widthAt ? (e, t) => n.widthAt(l.toLngLat([e, t])) : void 0,
    f = Fm(n.roundabouts ?? [], n.osm?.roundaboutRings ?? [], l),
    p = Math.ceil(a.pitCount / 2),
    m =
      !Um(u) && (a.runUp > 0 || a.runOff > 0)
        ? oh(
            u,
            (n.streets?.lines ?? []).map((e) => e.pts.map((e) => l.toLocal(e))),
            Lb + p * 8 + a.runUp,
            a.runOff,
          )
        : null,
    h = Wm(m?.path ?? u, a, d, f);
  // Reserve enough terrain for a whole narrow block, including a street
  // parallel to the route just beyond the requested corridor.
  const region=regionKit.profile(e[Math.floor(e.length/2)]);
  a.region=region;
  const src=n.osm?.regional||{ways:[],stops:[],walk:[]};
  if(src.walk.length)for(const pts of src.walk)n.osm.streetFeatures.push({kind:"walk",tags:{},pts});
  const requestedCorridor=a.corridor;
  // Include surrounding blocks on short urban builds without a distant mesh.
  if(!h.closed && a.buildings && !a.horizon && ah(u)<1200 && (n.osm?.buildings?.length??0)>100)
    a.corridor=Math.max(100,a.corridor);
  if(h.closed && a.sideStreets){
    const xs=u.map(p=>p[0]),ys=u.map(p=>p[1]);
    const half=Math.min(Math.max(...xs)-Math.min(...xs),Math.max(...ys)-Math.min(...ys))/2;
    if(half<=a.corridor+25)a.corridor=Math.max(a.corridor,Math.ceil(half)+7);
  }
  if (m) {
    let e = ah(m.path);
    h.timed = {
      start: Rb(h, u[0], m.startAt / e),
      finish: Rb(h, u[u.length - 1], m.finishAt / e),
    };
  }
  let g = () =>
    h.timed
      ? h.samples[h.timed.finish].s - h.samples[h.timed.start].s
      : h.length;
  if (g() < Ib)
    throw Error(`Road is ${Math.round(g())} m; make it at least ${Ib} m`);
  const roadIndex=new Zm(h);
  locate(h,l,n,roadIndex);
  // A 2D streetside detection has no reliable deck or carriageway assignment.
  // Protect the underpass, portal approaches and freeway mainline before all
  // sign, signal and paint generators consume the shared detection list.
  const protectedRoad=new Uint8Array(h.samples.length);
  for(const span of h.crossings){
    const margin=Math.ceil(22/a.spacing);
    protectedRoad.fill(1,Math.max(0,span.a-margin),span.b+margin+1);
  }
  if(a.throughLanes)protectedRoad.fill(1);
  for(const line of n.freewayLines??[]){
    let last=null;
    for(const pt of line){
      const [x,y]=l.toLocal(pt),hit=roadIndex.nearest(x,y,20);
      if(hit){
        const j=hit.seg,margin=Math.ceil(10/a.spacing);
        const k=last&&Math.abs(last.j-j)*a.spacing<Math.hypot(last.x-x,last.y-y)*1.6+30?last.j:j;
        protectedRoad.fill(1,Math.max(0,Math.min(j,k)-margin),Math.max(j,k)+margin+1);
        last={j,x,y};
      }else last=null;
    }
  }
  if(!src.ways.length && n.streets?.lines){
    for(const line of n.streets.lines){
      if(line.brunnel||!['minor','primary','secondary','tertiary','trunk','motorway'].includes(line.cls))continue;
      src.ways.push([[],line.pts,line.cls]);
    }
  }
  const matches=regionKit.match(src,q=>l.toLocal(q),h,roadIndex,protectedRoad,region);
  a.localTags=matches.tags;a.protectedRoad=protectedRoad;
  const observations=n.seen??[];
  const filtered=observations.filter(obj=>{
    const [x,y]=l.toLocal(obj.at),hit=roadIndex.nearest(x,y,a.corridor+2);
    if(!hit||!protectedRoad[hit.seg])return true;
    if(h.samples[hit.seg].structure)return false;
    return /^(object--support--utility-pole|object--street-light|regulatory--maximum-speed-limit-|complementary--chevron)/.test(obj.value);
  });
  n={...n,seen:filtered};
  if(n.coverage)n.coverage.excludedDetections=observations.length-filtered.length;
  const expected=e.some(([lon,lat])=>Math.abs(lon+117.10863)<.00009&&lat>32.75138&&lat<32.75339);
  if(expected&&n.coverage?.localI15&&!h.crossings.some(c=>c.park))throw Error("I-15 park crossing could not be matched. Check the routed line before exporting.");
  if(n.coverage){
    const status=$("coverage81");
    status.hidden=false;
    status.textContent=describe81(h,n.coverage);
  }
  let y = null,
    b = null;
  if (a.traceRoads && n.raster) {
    await i(`Tracing the road in the aerial photos`);
    let e = Math.max(16, Math.max(...h.samples.map((e) => e.width)) * 1.5);
    if (
      ((y = await n.raster(
        l,
        h.samples.map((e) => e.pos),
        e,
      )),
      y)
    ) {
      if (((b = Tb(h, y)), a.noTrace.length)) {
        let e = a.noTrace.map((e) => ({ c: l.toLocal(e.at), r: e.radius }));
        h.samples.forEach((t, n) => {
          let r = Math.min(
            1,
            ...e.map((e) =>
              Math.max(
                0,
                Math.min(
                  1,
                  (Math.hypot(t.pos[0] - e.c[0], t.pos[1] - e.c[1]) - e.r) / 30,
                ),
              ),
            ),
          );
          ((b.offset[n] *= r), (b.conf[n] *= r));
        });
      }
      for(const span of h.crossings)for(let j=Math.max(0,span.a-5);j<=Math.min(h.samples.length-1,span.b+5);j++){
        b.conf[j]=0;b.offset[j]=0;
      }
      if(a.throughLanes)b.width.fill(NaN);
      Eb(h, b, (e) => !!h.samples[e].structure||!!Jm(h, h.samples[e].pos[0], h.samples[e].pos[1], 0.5));
    }
  }
  await i(`Fetching elevation`);
  let x = v(
      h.samples.map((e) => e.pos),
      a.corridor + a.terrainBlend + 60,
    ),
    S = await n.dem(l, x, a.demZoom),
    C = v(
      h.samples.map((e) => e.pos),
      a.horizon + _p,
    ),
    w = a.horizon > 0 ? await n.dem(l, C, Math.min(a.demZoom, 12)) : S;
  const geoData=n.useGeo?await geo.refine(h,l,S,a,n,new Zm(h),studio,i):null;
  if(geoData){h.accuracy.raceDressingSkipped=!!(a.raceDress&&h.crossings.length);S=geoData.ground;if(!a.horizon)w=S;h.accuracy.coverage=n.coverage;h.accuracy.imagery=n.imageReport}
  Ym(h, S, a,geoData?.profile);
  // Preserve elevations explicitly supplied by the route file.
  const fit = !a.source && gradeRoad(h,a.roadGrade ?? 5);
  if(fit){
    const ground=S, distant=w;
    S=(x,y)=>fit.relief(ground(x,y));
    w=(x,y)=>fit.relief(distant(x,y));
    if(h.accuracy)h.accuracy.verticalAlignment={maxGrade:fit.percent,reliefScale:fit.scale};
  }
  touring.profile(h,a.source,S);
  const brushes=(a.brushes||[]).map(b=>({...b,p:l.toLocal(b.at)}));
  const cuts=brushes.filter(b=>b.mode==="clear");
  const edits=brushes.filter(b=>b.mode!=="clear");
  const original=S;
  if(edits.length)S=(x,y)=>{
    let z=original(x,y),delta=0;
    for(const b of edits){const r=Math.hypot(x-b.p[0],y-b.p[1])/15;if(r<1)delta+=(b.mode==="up"?1:-1)*(1-r*r)**2}
    if(!delta)return z;
    const hit=roadIndex.nearest(x,y,30);
    return z+delta*(hit?E_(Math.max(0,Math.min(1,(hit.dist-roadIndex.at(hit).width/2-a.vergeWidth-2)/4))):1);
  };
  let T = new Zm(h),
    E = D_(h, T, S, a),
    D = T_(h, T, a),
    O = bp(h, T, a),
    k = [
      { name: `verge.png`, data: Pp() },
      { name: `grass.png`, data: Fp() },
      { name: `wall.png`, data: Lp([128, 128, 128]) },
    ],
    A = [
      Hb(`verge`, `verge.png`, {
        ambient: 0.45,
        diffuse: 0.4,
        specular: 0,
        exp: 1,
      }),
      Hb(`grass`, `grass.png`, {
        ambient: 0.45,
        diffuse: 0.4,
        specular: 0,
        exp: 1,
      }),
      Hb(`wall`, `wall.png`, {
        ambient: 0.4,
        diffuse: 0.4,
        specular: 0,
        exp: 1,
      }),
    ],
    j = {},
    M = (e, t, n) => {
      (k.push({ name: e, data: t }), A.push(n));
    },
    N = (e, t, n, r) => {
      let i = Xp(t, n, r);
      return (
        k.push({ name: `${e}_mask.dds`, data: ht(i.rgba, i.width, i.height) }),
        `${e}_mask.dds`
      );
    },
    P = (e, t, n) => {
      let r = { ambient: 0.6, diffuse: 0.2, specular: 0, exp: 1 };
      return a.detailShaders
        ? qb(e, t, N(e, n.rgba, n.width, n.height), r)
        : Hb(e, t, r);
    };
  (M(`trees.png`, Bp(), {
    ...Hb(`trees`, `trees.png`, {
      ambient: 0.55,
      diffuse: 0.35,
      specular: 0,
      exp: 1,
    }),
    shader: `ksPerPixelAT`,
    alphaTested: !0,
  }),
    M(
      `paint.png`,
      Np(),
      Hb(`paint`, `paint.png`, {
        ambient: 0.5,
        diffuse: 0.5,
        specular: 0.1,
        exp: 15,
      }),
    ),
    M(
      `paint_yellow.png`,
      Lp([226, 182, 32]),
      Hb(`paint_yellow`, `paint_yellow.png`, {
        ambient: 0.5,
        diffuse: 0.5,
        specular: 0.1,
        exp: 15,
      }),
    ),
    M(
      `rrpm.png`,
      Lp([238, 238, 232]),
      Hb(`rrpm`, `rrpm.png`, {
        ambient: 0.6,
        diffuse: 0.5,
        specular: 0.6,
        exp: 40,
      }),
    ),
    M(
      `timber.png`,
      Lp([92, 74, 58]),
      Hb(`timber`, `timber.png`, {
        ambient: 0.45,
        diffuse: 0.45,
        specular: 0,
        exp: 1,
      }),
    ),
    M(
      `glass.png`,
      Lp([120, 140, 150]),
      Hb(`glass`, `glass.png`, {
        ambient: 0.4,
        diffuse: 0.3,
        specular: 0.6,
        exp: 60,
      }),
    ),
    M(
      `canopy.png`,
      Lp([236, 236, 232]),
      Hb(`canopy`, `canopy.png`, {
        ambient: 0.5,
        diffuse: 0.45,
        specular: 0.1,
        exp: 10,
      }),
    ),
    M(
      `lamp.png`,
      Lp([150, 152, 150]),
      Hb(`lamp`, `lamp.png`, {
        ambient: 0.45,
        diffuse: 0.45,
        specular: 0.3,
        exp: 30,
      }),
    ),
    M(
      `signal.png`,
      Lp([28, 30, 26]),
      Hb(`signal`, `signal.png`, {
        ambient: 0.4,
        diffuse: 0.4,
        specular: 0.2,
        exp: 20,
      }),
    ),
    M(
      `rail.png`,
      Vp(),
      Hb(`rail`, `rail.png`, {
        ambient: 0.4,
        diffuse: 0.45,
        specular: 0.3,
        exp: 30,
      }),
    ));
  let F = (e, t, n, r) => {
    if (!a.detailShaders) return M(`${e}.png`, t, Hb(e, `${e}.png`, n));
    let { rgba: i, width: o, height: s } = Op(t);
    (k.push(
      { name: `${e}.png`, data: t },
      { name: `${e}_nm.png`, data: Dp(em(i, o, s, r), o, s, { alpha: !1 }) },
    ),
      A.push(Ub(e, `${e}.png`, `${e}_nm.png`, n)));
  };
  for (let e of Wp)
    F(
      `barrier_${e}`,
      Gp(e),
      { ambient: 0.45, diffuse: 0.45, specular: 0.1, exp: 15 },
      e === `hedge` ? 2 : 3,
    );
  if (
    (M(
      `window.png`,
      $p(),
      Hb(`window`, `window.png`, {
        ambient: 0.35,
        diffuse: 0.3,
        specular: 0.6,
        exp: 80,
      }),
    ),
    M(
      `door.png`,
      Lp([92, 62, 44]),
      Hb(`door`, `door.png`, {
        ambient: 0.45,
        diffuse: 0.45,
        specular: 0.15,
        exp: 15,
      }),
    ),
    M(
      `garage.png`,
      Up(),
      Hb(`garage`, `garage.png`, {
        ambient: 0.45,
        diffuse: 0.45,
        specular: 0.2,
        exp: 20,
      }),
    ),
    M(
      `letterbox.png`,
      Lp([168, 52, 40]),
      Hb(`letterbox`, `letterbox.png`, {
        ambient: 0.45,
        diffuse: 0.45,
        specular: 0.25,
        exp: 25,
      }),
    ),
    a.detailShaders)
  ) {
    for (let e of [`asphalt`, `chipseal`])
      k.push({ name: `detail_${e}.png`, data: Kp(e) });
    for (let e of [`grass`, `dirt`, `plain`])
      k.push({ name: `ground_${e}.dds`, data: ht(Qp(e), 512, 512) });
    (k.push({ name: `black.png`, data: Lp([0, 0, 0]) }),
      k.push(
        { name: `mask_grass.png`, data: Lp([255, 0, 0]) },
        { name: `mask_dirt.png`, data: Lp([0, 255, 0]) },
      ));
    let e = (e) =>
      A.splice(
        A.findIndex((t) => t.name === e.name),
        1,
        e,
      );
    (e(
      qb(`grass`, `grass.png`, `mask_grass.png`, {
        ambient: 0.45,
        diffuse: 0.4,
        specular: 0,
        exp: 1,
      }),
    ),
      e(
        qb(`verge`, `verge.png`, `mask_dirt.png`, {
          ambient: 0.45,
          diffuse: 0.4,
          specular: 0,
          exp: 1,
        }),
      ),
      k.push({ name: `flat_nm.png`, data: qp() }),
      k.push({ name: `maps_ground.png`, data: Jp(0.1, 0.15, 0) }),
      k.push({ name: `maps_asphalt.png`, data: Jp(0.7, 0.5, 0.35) }));
  }
  (M(
    `wire.png`,
    Lp([38, 38, 40]),
    Hb(`wire`, `wire.png`, {
      ambient: 0.35,
      diffuse: 0.35,
      specular: 0.2,
      exp: 20,
    }),
  ),
    M(
      `steel.png`,
      Lp([120, 122, 126]),
      Hb(`steel`, `steel.png`, {
        ambient: 0.4,
        diffuse: 0.45,
        specular: 0.2,
        exp: 20,
      }),
    ),
    M(
      `concrete.png`,
      Ip(),
      Hb(`concrete`, `concrete.png`, {
        ambient: 0.45,
        diffuse: 0.45,
        specular: 0.05,
        exp: 10,
      }),
    ),
    M(
      `guidepost.png`,
      Hp(),
      Hb(`guidepost`, `guidepost.png`, {
        ambient: 0.45,
        diffuse: 0.45,
        specular: 0.1,
        exp: 10,
      }),
    ));
  if(a.proceduralGround95)for(const kind of Object.keys(groundSurface95.surfaceMetres)){
    const name=groundSurface95.materialFor(kind),{albedo,normal,size}=groundSurface95.texture(kind);
    const colorName=name+".png",normalName=name+"_nm.png";
    k.push({name:colorName,data:Dp(albedo,size,size,{alpha:false})},{name:normalName,data:Dp(normal,size,size,{alpha:false})});
    A.push(Ub(name,colorName,normalName,{ambient:.45,diffuse:.45,specular:.04,exp:12}));
  }
  const semanticTiles95=[];
  let I = [],
    R = [],
    z = [],
    B = new Set();
  if (n.imagery && a.imageryZoom > 0) {
    let e = [
      ...D.map((e) => ({
        chunk: e,
        zoom: a.imageryZoom,
        size: a.textureSize,
        prefix: `terrain`,
      })),
      ...O.map((e) => ({
        chunk: e,
        zoom: a.horizonZoom,
        size: 512,
        prefix: `backdrop`,
      })),
    ];
    for (let [t, r] of e.entries()) {
      await i(`Fetching aerial imagery`, t / e.length);
      let o = await n.imagery(l, r.chunk, r.zoom, r.size);
      if (!o) continue;
      if(a.proceduralGround95&&o.rgba)semanticTiles95.push(groundSurface95.makeTile(r.chunk,o.rgba,r.size,r.prefix===`terrain`?2:20));
      let s = `${r.prefix}_${r.chunk.key}.${o.ext}`,
        c = { ambient: 0.6, diffuse: 0.2, specular: 0, exp: 1 };
      (!a.proceduralGround95 && (a.detailShaders && o.rgba && r.prefix === `terrain`
        ? (k.push({ name: s, data: o.data }),
          A.push(
            qb(
              `${r.prefix}_${r.chunk.key}`,
              s,
              N(`${r.prefix}_${r.chunk.key}`, o.rgba, r.size, r.size),
              c,
            ),
          ))
        : (k.push({ name: s, data: o.data }),
          A.push(Hb(`${r.prefix}_${r.chunk.key}`, s, c)))),
        B.add(r.chunk.key),
        o.rgba &&
          r.prefix === `terrain` &&
          (R.push(...Wg(o.rgba, r.size, r.chunk, a.trees)),
          z.push({ canvas:o.canvas, file:s, chunk: r.chunk, rgba: o.rgba, size: r.size })));
    }
  }
  let V = Ab(
      a.sideStreets ? (n.streets?.lines ?? []) : [],
      n.streets?.names ?? [],
      h,
      T,
      a,
      l,
    ),
    H = y && a.traceRoads ? Pb(V.streets, y, a) : 0,
    ee = new Ob(V.streets),
    te = (e, t) =>
      V.junctions.some(
        (n) => n.side === e && Math.abs(n.s - t) < n.width / 2 + 1.5,
      ),
    U = a.buildings
      ? (n.osm?.buildings ?? []).map((e, t) =>
          ({...pv(e.ring.map(p=>l.toLocal(p)),e.tags,architecture.identity(e.ring)),siteSeed:architecture.identity(e.ring)}),
        )
      : [],
    ne = Yv(z), ie = gv([...U, ...I], T, a, a.buildingRadius)
      .filter((e) => !e.ring.some(([e, t]) => Jm(h, e, t, a.vergeWidth + 2)))
      .filter(
        (e) =>
          !e.ring.some(([x,y],j)=>{
            const [u,v]=e.ring[(j+1)%e.ring.length],steps=Math.ceil(Math.hypot(u-x,v-y));
            for(let k=0;k<steps;k++){
              const a=x+(u-x)*k/steps,b=y+(v-y)*k/steps,hit=T.nearest(a,b,24);
              if(ee.clearance(a,b)<.5 || (hit&&hit.dist<T.at(hit).width/2+.15))return true;
            }
            return false;
          }),
      );
  Jb(ie, {
    roadEdge: (e, t) => {
      let n = T.nearest(e, t, 40);
      return Math.min(
        n ? n.dist - T.at(n).width / 2 : 1 / 0,
        ee.clearance(e, t),
      );
    },
    pois: (n.pois ?? []).map((e) => ({
      at: l.toLocal(e.at),
      cls: e.cls,
      subclass: e.subclass,
    })),
    queensland: l.origin[1] > -29.2 && l.origin[1] < -10 && l.origin[0] > 138,
  });
  const palette=region.walls.length?region.walls:null;
  for(const b of ie){
    const shape=b.tags?.["roof:shape"],home=/^(house|townhouse|queenslander)$/.test(b.type);
    // Normalize signed or missing seeds before using them as palette indices.
    b.siteSeed=(Number.isFinite(b.siteSeed)?b.siteSeed:architecture.identity(b.ring))>>>0;
    const distance=Math.min(...b.ring.map(([x,y])=>T.nearest(x,y,110)?.dist??Infinity));
    b.near=distance<=75;
    b.rich=distance<=45;b.distanceToRoad=distance;
    if(home&&palette&&!b.tags?.["building:material"]&&!b.tags?.["building:colour"])b.facade=I_(palette[b.siteSeed%palette.length])??b.facade;
    if(home&&b.ring.length>=5&&b.ring.length<=48&&distance<=110&&(!shape||/^(hipped|gabled)$/.test(shape))){
      b.pitch=Number.parseFloat(b.tags?.["roof:angle"])||region.pitch-3+(b.siteSeed%7);
      b.compound=true;b.parapet=0;
      if(!b.tags?.["roof:colour"])b.roofColour=[15,16,17,6][b.siteSeed%4];
    }
    if(home&&region.roofs.length&&!b.tags?.["roof:colour"]&&!b.tags?.["roof:material"]&&(b.compound||b.roof!=="flat")){
      const roofId=z_(region.roofs[(b.siteSeed>>>7)%region.roofs.length]);
      if(roofId>=0)b.roofColour=roofId;
      if(!shape&&!b.compound&&fv(b.ring)){
        b.roof=b.siteSeed%3?"gable":"hip";
        b.pitch=Number.parseFloat(b.tags?.["roof:angle"])||region.pitch-3+(b.siteSeed%7);
      }
    }
    if(!b.tags?.["roof:colour"]&&distance<=110){
      const rgb=architecture.roofTone(b.ring,ne,cv);
      if(rgb){b.roofColour=dv(rgb);b.photoTone=true;}
    }
    // A separate textured substrate prevents baked openings under actual joinery.
    if(b.rich&&home&&b.groundFacade===undefined&&["house","modern"].includes(P_[b.facade].layout)&&["brick","render","fibro"].includes(P_[b.facade].wall)){
      const orig=P_[b.facade],id=orig.name+"_substrate";
      if(!F_.has(id)){F_.set(id,P_.length);P_.push({...orig,name:id,layout:"blank"});}
      b.plainWall=F_.get(id);
    }
    if(!b.near){b.verandah=false;b.awning=false;}
  }
  for(const b of ie)if(b.tags?.directOSM){
    if(geo.metres(b.tags.height)>2||Number(b.tags["building:levels"])>0)b.height=uv(b.tags);
    const roof=new Map([["flat","flat"],["gabled","gable"],["hipped","hip"]]).get(b.tags["roof:shape"]);
    if(roof&&(roof==="flat"||fv(b.ring)))b.roof=roof;
  }
  if(h.accuracy)h.accuracy.directFootprints=ie.filter(b=>b.tags?.directOSM).length;
  if(h.accuracy)Object.assign(h.accuracy,{requestedCorridor,terrainCorridor:a.corridor,regionalBuildings:ie.filter(b=>b.tags?.regional).length,mappedBuildings:ie.filter(b=>b.source==="osm").length,serviceSegments:V.streets.filter(r=>r.cls==="service").map(r=>({joins:r.joins.length,metres:Math.round(gm(r.pts).at(-1))}))});
  let ae = Dv(ie),
    oe = (e, t, n, r) => {
      let { rgba: i, width: o, height: s } = Op(t);
      (k.push({ name: `${e}.dds`, data: ht(i, o, s) }),
        (j[`${e}.dds`] = { rgba: i, width: o, height: s }),
        a.detailShaders
          ? (k.push({ name: `${e}_nm.dds`, data: ht(em(i, o, s, r), o, s) }),
            A.push(Ub(e, `${e}.dds`, `${e}_nm.dds`, n)))
          : A.push(Hb(e, `${e}.dds`, n)));
    };
  for (let e of ae.facades) {
    let t = P_[e];
    oe(
      `facade_${t.name}`,
      G_(t),
      t.wall === `glass`
        ? { ambient: 0.35, diffuse: 0.35, specular: 0.6, exp: 60 }
        : { ambient: 0.45, diffuse: 0.45, specular: 0.05, exp: 10 },
      t.wall === `glass` ? 1 : 3,
    );
  }
  for (let e of ae.roofs) {
    let t = R_[e];
    oe(
      `roof_${t.name}`,
      K_(t),
      {
        ambient: 0.45,
        diffuse: 0.45,
        specular: t.kind === `metal` ? 0.25 : 0.05,
        exp: 25,
      },
      4,
    );
  }
  await i(`Building road and terrain meshes`);
  let se = ie.map((e) => e.ring[0]),
    ce = new Set(),
    le = (e, t, r) => {
      let i;
      if (a.roadSurface === `asphalt` || a.roadSurface === `chipseal`)
        i = a.roadSurface;
      else {
        let e = n.roadClassAt?.(l.toLngLat(r.pos)),
          t = se.filter(
            ([e, t]) => Math.hypot(e - r.pos[0], t - r.pos[1]) < 150,
          ).length;
        i =
          /^(motorway|trunk|primary)/.test(e ?? ``) || t >= 8 || r.kerb
            ? `asphalt`
            : `chipseal`;
      }
      let o = t >= 5.5,
        s = `road_${i}_${o ? 2 : 1}_${e % 3}`;
      if (!ce.has(s)) {
        ce.add(s);
        let t = Mp(i, o, e % 3);
        j[`${s}.dds`] = { rgba: t.rgba, width: t.width, height: t.height };
        let n = {
          ambient: 0.4,
          diffuse: 0.45,
          specular: i === `asphalt` ? 0.08 : 0.04,
          exp: 20,
        };
        if (a.detailShaders) {
          let e = new Uint8Array(t.rgba);
          for (let t = 3; t < e.length; t += 4) e[t] = 0;
          (k.push({ name: `${s}.dds`, data: _t(e, t.width, t.height) }),
            k.push({
              name: `${s}_nm.dds`,
              data: ht(em(t.rgba, t.width, t.height, 3), t.width, t.height),
            }),
            A.push(
              Wb(s, `${s}.dds`, n, {
                normal: `${s}_nm.dds`,
                maps: `maps_asphalt.png`,
                detail: `detail_${i}.png`,
                detailUV: 9,
                sunSpecular: 0.15,
              }),
            ));
        } else
          (k.push({ name: `${s}.dds`, data: t.dds }),
            A.push(Hb(s, `${s}.dds`, n)));
      }
      return s;
    },
    ue = (e, t, n, r, i) => {
      if (a.roadSurface === `photo` && y && b && r >= 0) {
        let t = b,
          n = (e) => t.conf[e] > 0.7,
          a = 0;
        for (let e = r; e <= i; e++) n(e % h.samples.length) && a++;
        if (a / (i - r + 1) >= 0.3) {
          let t = `road_photo_${String(e).padStart(3, `0`)}`,
            a = Bg(h, vb(y), r, i, n);
          return (
            k.push({ name: `${t}.dds`, data: ht(a.rgba, a.width, a.height) }),
            (j[`${t}.dds`] = a),
            A.push(
              Hb(t, `${t}.dds`, {
                ambient: 0.42,
                diffuse: 0.45,
                specular: 0.06,
                exp: 20,
              }),
            ),
            { material: t, perChunk: !0 }
          );
        }
      }
      return le(e, t, n);
    },
    de = h.samples.length,
    fe = V.streets.filter((e) =>
      /^(primary|secondary|tertiary|minor)/.test(e.cls),
    ),
    pe = [];
  h.samples.forEach((e, t) => {
    if (t % 5) return pe.push(pe[t - 1]);
    let r =
        (t) =>
        ([n, r]) =>
          Math.hypot(n - e.pos[0], r - e.pos[1]) < t,
      i = n.roadClassAt?.(l.toLngLat(e.pos)) ?? ``;
    if (/^(motorway|trunk)/.test(i)) return pe.push(0);
    let a = se.filter(r(150)).length,
      o = fe.filter((e) => e.pts.some(r(120))).length;
    pe.push(a >= 20 || o >= 5 ? 2 : +(a >= 8 || o >= 3));
  });
  let me = [Array(de).fill(0), Array(de).fill(0)];
  if (a.kerbs&&!a.throughLanes) {
    let e = b;
    me = Dg(
      h,
      y && e ? Tg(h, y, (t) => e.conf[t] > 0.7) : null,
      (e) => matches.tags[e]?.sides.includes(true)?2:pe[e],
      (e, t) => {
        if(protectedRoad[e])return true;
        let n = h.samples[e];
        if (
          V.junctions.some(
            (e) => e.side === t && Math.abs(e.s - n.s) < e.width / 2 + 4,
          )
        )
          return !0;
        let r = n.width / 2,
          i = r + a.vergeWidth + vg,
          o = n.curvature * t;
        if (o > 0 && 1 / o < i + 3) return !0;
        for (let e of [r + 0.3, r + Cg, r + 1.5, i]) {
          let r = n.pos[0] + n.left[0] * e * t,
            i = n.pos[1] + n.left[1] * e * t;
          if (Jm(h, r, i, 1.5) || ee.clearance(r, i) < 0.5) return !0;
          let a = T.nearest(r, i, 30);
          if (a && a.dist < T.at(a).width / 2 - 0.2) return !0;
        }
        return !1;
      },
    );
    for (let e of h.roundabouts) {
      let t = Am(e) + 30;
      e.kerbed = h.samples.some(
        (n, r) =>
          (me[0][r] || me[1][r]) &&
          Math.hypot(n.pos[0] - e.c[0], n.pos[1] - e.c[1]) < t,
      );
    }
  }
  // Prefer surveyed lines on the matching side of the same road section.
  const mappedWalk=[new Set(),new Set()];
  for(const f of n.osm?.streetFeatures||[]){
    if(!['walk','kerb'].includes(f.kind)||f.tags.layer&&Number(f.tags.layer)!==0)continue;
    let prev;
    for(const at of f.pts){
      const next=l.toLocal(at);
      if(prev){
        const dx=next[0]-prev[0],dy=next[1]-prev[1],len=Math.hypot(dx,dy);
        for(let j=0;j<=len&&len>0&&len<2000;j++){
          const hit=T.nearest(prev[0]+dx*j/len,prev[1]+dy*j/len,18);
          if(!hit||hit.dist>T.at(hit).width/2+6)continue;
          const side=hit.t>=0?0:1;
          for(const idx of [hit.seg,hit.seg+1])if(idx<de){
            if(f.kind==='kerb')me[side][idx]=0;
            else mappedWalk[side].add(idx);
          }
        }
      }
      prev=next;
    }
  }
  h.samples.forEach((e, t) => {
    (me[0][t] > 0 || me[1][t] > 0) && (e.kerb = [me[0][t], me[1][t]]);
  });
  let W = (e, t) => me[t === 1 ? 0 : 1][((e % de) + de) % de] > 0,
    he = fg(h, a, ue, (e, t) => te(t, h.samples[e % de].s) || W(e, t));
  h.roundabouts.forEach((e, t) => {
    let n = [...he.openings[t]],
      r = Am(e);
    for (let t of V.streets)
      for (let i of [t.pts[0], t.pts[t.pts.length - 1]]) {
        if (Math.hypot(i[0] - e.c[0], i[1] - e.c[1]) > r + 6) continue;
        let a = Math.atan2(i[1] - e.c[1], i[0] - e.c[0]),
          o = (t.width / 2 + 2.5) / r;
        n.push([a - o, a + o]);
      }
    n.length && (e.openings = n);
  });
  let ge = (e, t, n) => {
      if (a.proceduralGround95 || !y || a.imageryZoom <= 0) return { material: `grass`, photo: !1 };
      let r = `strip_photo_${String(e).padStart(3, `0`)}`,
        i = Ag(h, vb(y), a, t, n);
      return (
        k.push({ name: `${r}.dds`, data: ht(i.rgba, i.width, i.height) }),
        (j[`${r}.dds`] = i),
        A.push(P(r, `${r}.dds`, i)),
        { material: r, photo: !0 }
      );
    },
    _e = Mb(h, T, a, (e, t) => E(e, t).h),
    G = V.junctions.map((e) => {
      let t = h.samples[e.seg],
        n = t.width / 2,
        r = [
          t.pos[0] + t.left[0] * e.side * n,
          t.pos[1] + t.left[1] * e.side * n,
        ];
      for (let e of V.streets)
        for (let t of e.joins)
          if (Math.hypot(e.pts[t][0] - r[0], e.pts[t][1] - r[1]) < 4)
            return { st: e, k: t };
      return null;
    }),
    ve = (e, t, n) => {
      let r = G[e];
      if (!r) return null;
      let { st: i, k: a } = r,
        o = i.pts.length,
        s = a === 0 ? 1 : -1,
        c = h.samples[V.junctions[e].seg].tan,
        l = (e) => {
          let t = i.pts[Math.max(0, e - 1)],
            n = i.pts[Math.min(o - 1, e + 1)],
            r = Math.hypot(n[0] - t[0], n[1] - t[1]) || 1;
          return [(n[0] - t[0]) / r, (n[1] - t[1]) / r];
        },
        u = l(a),
        d = c[0] * t * -u[1] + c[1] * t * u[0] >= 0 ? 1 : -1,
        f = [],
        p = 0;
      for (let e = a; e >= 0 && e < o; e += s) {
        if (
          (e !== a &&
            (p += Math.hypot(
              i.pts[e][0] - i.pts[e - s][0],
              i.pts[e][1] - i.pts[e - s][1],
            )),
          p < n)
        )
          continue;
        if (p > n + 40) break;
        let t = l(e),
          r = [-t[1] * d, t[0] * d],
          o = (i.widths?.[e] ?? i.width) / 2,
          c = [i.pts[e][0] + r[0] * o, i.pts[e][1] + r[1] * o],
          u = T.nearest(c[0], c[1], 30);
        if (
          (p > n + 4 && u && u.dist < T.at(u).width / 2 + 4) ||
          Jm(h, c[0], c[1], 4)
        )
          break;
        f.push({ pos: c, out: r, z: _e(i, e, d * o) });
      }
      return f.length > 4 ? f : null;
    },
    K = a.kerbs
      ? jg(
          h,
          a,
          V.junctions,
          me,
          le(0, 6, { ...h.samples[0], kerb: [1, 1] }),
          !a.proceduralGround95 && y && a.imageryZoom > 0 ? vb(y) : void 0,
          ve,
          a.proceduralGround95 ? void 0 : ne ?? void 0,
        )
      : null,
    ye = K?.nodes ?? [];
  (K?.sideAtlas &&
    (k.push({
      name: `sidestrips_photo.dds`,
      data: ht(K.sideAtlas.rgba, K.sideAtlas.width, K.sideAtlas.height),
    }),
    (j[`sidestrips_photo.dds`] = K.sideAtlas),
    A.push(P(`sidestrips_photo`, `sidestrips_photo.dds`, K.sideAtlas))),
    K?.atlas &&
      (k.push({
        name: `returns_photo.dds`,
        data: ht(K.atlas.rgba, K.atlas.width, K.atlas.height),
      }),
      (j[`returns_photo.dds`] = K.atlas),
      A.push(P(`returns_photo`, `returns_photo.dds`, K.atlas))));
  let be = a.vergeWidth + vg,
    xe =
      a.kerbs && y
        ? ob(h, y, me, be, (e, t) => ee.clearance(e, t) < 0.5)
        : a.kerbs && (n.osm?.walkEvidence?.length||matches.tags.some(q=>q?.sides.includes(true))) ? {paths:[Array(de).fill(null),Array(de).fill(null)],drives:[]} : null,
    fillSurveyPaths=(()=>{
      const points=(n.osm?.walkEvidence||[]).map(p=>l.toLocal(p));
      if(!xe||a.throughLanes)return;
      let estimated=0;
      for(let j=0;j<h.samples.length;j++){
        const sample=h.samples[j], [x,y]=sample.pos;
        if(protectedRoad[j]||sample.structure||sample.width>14)continue;
        for(const side of [0,1]){
          const sidewalk=matches.tags[j]?.sides[side];
          if(sidewalk===false || (!sidewalk&&!points.some(([u,v])=>Math.hypot(x-u,y-v)<13)))continue;
          if(!me[side][j]||mappedWalk[side].has(j)||xe.paths[side][j])continue;
          const ok=[.55,.55+region.walk/2,.55+region.walk].every(dist=>{
            const off=(sample.width/2+dist)*(side?-1:1),u=x+sample.left[0]*off,v=y+sample.left[1]*off;
            return ee.clearance(u,v)>.5&&!ie.some(b=>cv(u,v,b.ring));
          });
          if(ok){xe.paths[side][j]={d0:.55,d1:.55+region.walk};estimated++}
        }
      }
      if(h.accuracy)h.accuracy.estimatedWalkSamples=estimated;
    })(),
    suppressDuplicatePaths=xe&&mappedWalk.forEach((set,i)=>set.forEach(k=>xe.paths[i][k]=null)),
    Se = kg(h, a, me, ge, K?.noRamp, xe ? sb(de, xe) : void 0),
    Ce = (e, t, n, r, i) =>
      n <= be ? Xm(r, (i * r.width) / 2, a.crown) + gg : E(e, t).h,
    we = xe ? lb(h, xe, Ce) : [],
    Te = new Set(
      a.roadSurface === `photo` && y
        ? V.streets
            .filter(
              (e) =>
                e.traced &&
                e.traced.conf.filter((e) => e > 0.7).length /
                  e.traced.conf.length >
                  0.5,
            )
            .map((e) => ({
              st: e,
              d: Math.min(
                ...e.pts.map((e) => T.nearest(e[0], e[1], 500)?.dist ?? 500),
              ),
            }))
            .sort((e, t) => e.d - t.d)
            .slice(0, 40)
            .map((e) => e.st)
        : [],
    ),
    Ee = Nb(
      V.streets,
      h,
      T,
      a,
      (e, t) => E(e, t).h,
      (e, t) => {
        if (Te.has(e) && e.traced && y) {
          let n = e.traced.plan,
            r = e.traced.conf,
            i = `side_photo_${String(t).padStart(3, `0`)}`,
            a = 64;
          for (; a < n.length / 0.12 && a < 2048;) a *= 2;
          let o = Bg(
            n,
            vb(y),
            0,
            n.samples.length - 1,
            (e) => r[e] > 0.7,
            128,
            a,
          );
          return (
            k.push({ name: `${i}.dds`, data: ht(o.rgba, o.width, o.height) }),
            (j[`${i}.dds`] = o),
            A.push(
              Hb(i, `${i}.dds`, {
                ambient: 0.42,
                diffuse: 0.45,
                specular: 0.06,
                exp: 20,
              }),
            ),
            { material: i, perStreet: !0 }
          );
        }
        let n = e.pts[Math.floor(e.pts.length / 2)];
        return le(t, e.width, { ...h.samples[0], pos: n });
      },
    ),
    De = (e) =>
      h.samples[
        Math.max(0, Math.min(h.samples.length - 1, Math.round(e / a.spacing)))
      ],
    Oe = [],
    ke = (e) => !1;
  if (a.markings && y && b && !a.throughLanes) {
    await i(`Reading line markings from the aerial photos`);
    let e = b,
      t = (t) => e.conf[t] > 0.7;
    Oe = _b(h, gb(h, y, t), t);
    let n = new Uint8Array(h.samples.length),
      r = Math.round(40 / a.spacing);
    for (let e of Oe)
      for (
        let t = Math.max(0, e.i0 - r);
        t <= Math.min(h.samples.length - 1, e.i1 + r);
        t++
      )
        n[t] = 1;
    ke = (e) => t(e) && n[e] === 1;
  }
  let Ae = a.markings
      ? m_(
          h,
          a,
          (e) => {
            let t = De(e).pos;
            return !!Jm(h, t[0], t[1], 1);
          },
          (e, t) => te(e, t) || W(Math.round(t / a.spacing), e),
          { lines: Oe, covered: ke },
          [
            ...(n.seen ?? [])
              .flatMap((e) => {
                let t =
                  /^marking--discrete--(stop-line|give-way|crosswalk-zebra|arrow--([a-z-]+)|text--([a-z0-9-]+)|symbol--(bicycle))/.exec(
                    e.value,
                  );
                if (!t) return [];
                let n = l.toLocal(e.at),
                  r = T.nearest(n[0], n[1], 15);
                if (!r || Math.abs(r.t) > h.samples[r.seg].width / 2 + 1)
                  return [];
                let i = { s: h.samples[r.seg].s + r.frac * a.spacing, t: r.t };
                return t[2]
                  ? [{ ...i, kind: `arrow`, shape: t[2] }]
                  : t[3]
                    ? [{ ...i, kind: `text`, shape: t[3] }]
                    : t[4]
                      ? [{ ...i, kind: `symbol`, shape: t[4] }]
                      : [
                          {
                            ...i,
                            kind:
                              t[1] === `stop-line`
                                ? `stop`
                                : t[1] === `give-way`
                                  ? `giveway`
                                  : `zebra`,
                          },
                        ];
              })
              .filter(
                (e, t, n) =>
                  !n
                    .slice(0, t)
                    .some(
                      (t) =>
                        t.kind === e.kind &&
                        Math.abs(t.s - e.s) < 8 &&
                        (!/^(arrow|text|symbol)$/.test(e.kind) ||
                          (Math.sign(t.t) === Math.sign(e.t) &&
                            Math.abs(t.t - e.t) < 1.6)),
                    ),
              ),
            ...matches.controls.map(q=>({kind:'stop',s:q.s,t:q.side})),
            ...(h.timed
              ? [
                  { s: h.samples[h.timed.start].s, t: 0, kind: `start` },
                  { s: h.samples[h.timed.finish].s, t: 0, kind: `finish` },
                ]
              : []),
          ],
        )
      : [],
    je = [];
  h.roundabouts.forEach((e, t) => {
    let n = h.samples.reduce((t, n) =>
        Math.abs(n.s - e.sIn) < Math.abs(t.s - e.sIn) ? n : t,
      ),
      r = Lm(e, t, a, le(Math.floor(h.samples.indexOf(n) / 120), e.w, n));
    je.push(r.road, r.island, r.verge, ...r.kerb);
    let i = a.markings ? Vm(e, t) : null;
    i && Ae.push(i);
  });
  const groundClassifier95=a.proceduralGround95?groundSurface95.makeClassifier(semanticTiles95,n.osm?.landAreas,l,ie):null;
  let Me = [];
  for (let [e, t] of D.entries()) {
    await i(`Building road and terrain meshes`, e / D.length);
    let n = A_(t, E, a, !groundClassifier95 && B.has(t.key));
    if(n)Me.push(...(groundClassifier95?groundSurface95.splitSurface(n,groundClassifier95):[n]));
  }
  let Ne = [];
  for (let e of O) {
    let t = Sp(e, w, T, a, !groundClassifier95 && B.has(e.key));
    if(t)Ne.push(...(groundClassifier95?groundSurface95.splitSurface(t,groundClassifier95):[t]));
  }
  let Pe = (e, t) => E(e, t).h,
    Fe = pg(h, a, Pe, T, ee);
  await i(`Placing scenery`);
  let Ie = ((e) => e.filter((e) => ee.clearance(e.x, e.y) > 1.5))(
      ((e) => e.filter((e) => !Jm(h, e.x, e.y, a.vergeWidth + 3)))(
        qg(R, T, a, a.maxTrees),
      ),
    ),
    mappedSites=a.trees>0&&n.osm?.trees?.length?geo.trees(Ie,n.osm.trees,l,(x,y)=>{
      const hit=T.nearest(x,y,a.corridor-3);
      return hit&&hit.dist>T.at(hit).width/2+a.vergeWidth+1.5&&ee.clearance(x,y)>1.5&&!Jm(h,x,y,a.vergeWidth+3)&&!ie.some(b=>cv(x,y,b.ring));
    },a.maxTrees,h.accuracy):Ie,
    Le = Qg(Ie=mappedSites.filter(site=>{
      if(ie.some(b=>cv(site.x,site.y,b.ring)))return false;
      if(!h.crossings.length)return true;
      const hit=T.nearest(site.x,site.y,25);
      return !hit||!h.samples[hit.seg].structure||hit.dist>h.samples[hit.seg].width/2+6;
    }), Pe),
    Re = Yg(Ie, Pe),
    ze = Kv(
      (n.osm?.barriers ?? []).map((e) => ({
        ...e,
        pts: e.pts.map((e) => l.toLocal(e)),
      })),
      T,
      a,
      Pe,
      (e, t) => ee.clearance(e, t) > 1.5 && !Jm(h, e, t, a.vergeWidth + 3),
    ),
    Be=[],Ve=[],
    He = h.roundabouts.map((e, t) => Hm(e, t, a, Pe)).filter((e) => !!e),
    q = n_(
      h,
      a,
      Pe,
      a.guardRails
        ? (n.osm?.guardRails ?? []).map((e) => e.map((e) => l.toLocal(e)))
        : [],
      T,
    );
  a.guardRails || q.forEach((e) => e.fill(!1));
  let Ue = h.samples.map((e) => !!e.structure || !!Jm(h, e.pos[0], e.pos[1], 15));
  (q.forEach((e, t) =>
    e.forEach((n, r) => {
      te(t === 0 ? 1 : -1, h.samples[r].s) && (e[r] = !1);
    }),
  ),
    q.forEach((e) =>
      e.forEach((t, n) => {
        Ue[n] && (e[n] = !1);
      }),
    ),
    q.forEach((e, t) =>
      e.forEach((n, r) => {
        W(r, t === 0 ? 1 : -1) && (e[r] = !1);
      }),
    ));
  let We = r_(h, a, q),
    Ge = q.map((e, t) =>
      e.map(
        (e, n) =>
          e ||
          Ue[n] ||
          te(t === 0 ? 1 : -1, h.samples[n].s) ||
          W(n, t === 0 ? 1 : -1),
      ),
    ),
    Ke = a.guidePosts ? i_(h, a, Ge) : [],
    qe = (e, t) =>
      T.nearest(e, t, a.corridor - 1) ? Pe(e, t) : xp(w, T, a, e, t) - 0.6,
    Je = vy((n.seen ?? []).map((e) => ({ ...e, at: l.toLocal(e.at) }))),
    Ye = (e) => (e ?? []).map((e) => l.toLocal(e)),
    streetLamps=[...Ye(n.osm?.lamps),...Je.filter(o=>o.value==="object--street-light").map(o=>o.at)],
    inferredLamps=(()=>{
      const sites=[];
      for(let j=0;j<h.samples.length;j++){
        const sample=h.samples[j],tag=matches.tags[j];
        if(protectedRoad[j]||sample.structure||tag?.lit!=="yes"||sample.s<8||sample.s>h.length-8)continue;
        if([...streetLamps,...sites].some(q=>Math.hypot(q[0]-sample.pos[0],q[1]-sample.pos[1])<region.spacing))continue;
        for(const side of [region.side,-region.side]){
          const q=dy(sample,side*(sample.width/2+region.walk+1));
          if(ee.clearance(...q)<1.2||ie.some(b=>cv(...q,b.ring))||Jm(h,...q,4))continue;
          sites.push(q);break;
        }
      }
      return sites;
    })(),
    Xe = By(
      {
        poles: [
          ...Je.filter((e) =>
            /^object--support--utility-pole/.test(e.value),
          ).map((e) => e.at),
          ...Ye(n.osm?.poles),
        ],
        lamps: [...streetLamps,...inferredLamps],
        lines: (n.osm?.powerLines ?? []).map(Ye),
      },
      h,
      T,
      a,
      (e) => pe[e],
      (e, t) => ee.clearance(e, t) < 1 || ie.some((n) => cv(e, t, n.ring)),
    ),
    Ze = Object.assign(new oy(),{region}),
    Qe = a.raceDress && !h.crossings.length
      ? Ny(
          h,
          a,
          Ze,
          {
            ground: Pe,
            blocked: (e, t) => {
              let n = T.nearest(e, t, 30);
              return (
                (!!n && n.dist < T.at(n).width / 2 + 0.2) ||
                ee.clearance(e, t) < 0.8 ||
                ie.some((n) => cv(e, t, n.ring))
              );
            },
          },
          a.sponsors,
        )
      : null;
  if (Qe) {
    let e = { ambient: 0.45, diffuse: 0.45, specular: 0.05, exp: 10 };
    (M(`race_concrete.png`, Cy(), Hb(`race_concrete`, `race_concrete.png`, e)),
      M(
        `race_tyres.png`,
        Ty(),
        Hb(`race_tyres`, `race_tyres.png`, {
          ambient: 0.4,
          diffuse: 0.4,
          specular: 0.1,
          exp: 15,
        }),
      ),
      M(`marshal.png`, Lp([236, 110, 24]), Hb(`marshal`, `marshal.png`, e)));
    let t = (
      e,
      t,
      n = { ambient: 0.5, diffuse: 0.4, specular: 0.05, exp: 10 },
    ) =>
      M(`${e}.png`, t, {
        ...Hb(e, `${e}.png`, n),
        shader: `ksPerPixelAT`,
        alphaTested: !0,
      });
    (t(`race_fence`, wy(), {
      ambient: 0.45,
      diffuse: 0.45,
      specular: 0.3,
      exp: 30,
    }),
      t(`race_crowd`, Ey(!1)),
      t(`race_spectators`, Ey(!0)));
  }
  const controls=[];
  if(a.streetSigns)for(const ctrl of matches.controls){
    const sample=h.samples[ctrl.index];
    const off=ctrl.side*(sample.width/2+.9),q=dy(sample,off);
    if(ee.clearance(...q)<.55||ie.some(b=>cv(...q,b.ring))||Jm(h,...q,3)||Je.some(v=>/^regulatory--stop/.test(v.value)&&Math.hypot(v.at[0]-q[0],v.at[1]-q[1])<8))continue;
    const z=ly(sample,off,a), normal=cy(sample,ctrl.sign);
    controls.push({kind:'box',at:q,along:sample.tan,length:.065,depth:.065,z0:z-.4,z1:z+2.72,material:'steel'},
       {kind:'face',at:q.map((v,i)=>v+.05*normal[i]),normal,z0:z+2,height:.76,art:Ze.add({key:'stop',kind:'stop'})});
  }
  if(h.accuracy)h.accuracy.region={...region,roads:matches.classes,stopSigns:controls.length/2,lampsEstimated:Xe.lights.filter(light=>inferredLamps.some(q=>Math.hypot(q[0]-light[0],q[1]-light[1])<4)).length};
  let $e = [
      ...controls,
      ...(a.streetSigns ? fy(V, h, a, Ze) : []),
      ...(a.landmarks
        ? hy(
            (n.pois ?? []).map((e) => ({ ...e, at: l.toLocal(e.at) })),
            h,
            T,
            a,
            Ze,
            (e, t) =>
              Math.min(
                ee.clearance(e, t),
                ...ie.map((n) => (Zb(e, t, n.ring) ? -1 : 1 / 0)),
              ),
          )
        : []),
      ...yy(
        (n.seen ?? []).map((e) => ({ ...e, at: l.toLocal(e.at) })).filter(obj=>ee.clearance(...obj.at)>1),
        h,
        T,
        a,
        Ze,
      ),
      ...(Qe ? Qe.pieces : Sy(h, a, Ze)),
      ...Xe.pieces,
      ...(xe ? db(h, xe, Ce) : []),
    ],
    et = null;
  n.renderArt &&
    Ze.list.length &&
    ((et = await n.renderArt(Ze.list)),
    k.push({ name: `signart.png`, data: et.data }),
    A.push({
      ...Hb(`signart`, `signart.png`, {
        ambient: 0.55,
        diffuse: 0.45,
        specular: 0.15,
        exp: 20,
      }),
      shader: `ksPerPixelAT`,
      alphaTested: !0,
    }));
  const mapped=mappedStreet(n.osm,l,h,T,a,ee,ie,Pe);
  const featureClear95=(x,y,minEdge,maxEdge)=>{
    const hit=T.nearest(x,y,Math.min(a.corridor-1,maxEdge+25));
    if(!hit||h.samples[hit.seg]?.structure||a.protectedRoad?.[hit.seg]||cuts.some(b=>Math.hypot(x-b.p[0],y-b.p[1])<15))return null;
    const q=T.at(hit),edge=hit.dist-q.width/2;
    if(edge<minEdge||edge>maxEdge||ee.clearance(x,y)<minEdge||ie.some(b=>cv(x,y,b.ring)))return null;
    const height=Pe(x,y);if(!Number.isFinite(height))return null;
    const a0=h.samples[hit.seg].pos,a1=h.samples[(hit.seg+1)%h.samples.length].pos;
    const rx=a0[0]+(a1[0]-a0[0])*hit.frac,ry=a0[1]+(a1[1]-a0[1])*hit.frac;
    return {height,yaw:Math.atan2(rx-x,-(ry-y))};
  };
  const worldDetails95=await worldgen95.createDetails({
    enabled:a.worldgenProps95,grass:a.proceduralGround95&&a.grassGeometry95,maxBlades:Math.min(24000,Math.max(0,a.grassBudget95||0)),
    terrain:Me,classifier:groundClassifier95,local:p=>l.toLocal(p),props:n.osm?.worldgenProps||[],vehicles:a.vehicleEvidence95,
    allowGrass:(x,y)=>!!featureClear95(x,y,a.vergeWidth+1.6,22),
    propSite:(x,y)=>featureClear95(x,y,.65,40),
    carSite:(x,y,angle)=>{
      const f=featureClear95(x,y,.8,60);if(!f)return null;
      // Conservative rectangular clearance test; do not place a vehicle on the timed carriageway.
      for(const u of [-1.1,1.1])for(const v of [-2.6,2.6]){
        const xx=x+u*Math.cos(angle)+v*Math.sin(angle),yy=y+u*Math.sin(angle)-v*Math.cos(angle);
        const c=featureClear95(xx,yy,.1,65);if(!c||Math.abs(c.height-f.height)>.8)return null;
      }return f;
    }
  });
  if(worldDetails95.nodes.length){
    const atlas=worldgen95.palette();k.push({name:worldgen95.atlasFile,data:Dp(atlas.rgba,atlas.width,atlas.height,{alpha:false})});
    for(const [finish,params] of Object.entries(worldgen95.finishes))A.push(Hb(`worldgen95_${finish}`,worldgen95.atlasFile,params));
  }
  // Bake one bounded canopy occlusion layer after road and building exclusions.
  let shadeTiles=0;
  for(const {canvas,file,chunk:c,size:w,rgba} of z){
    if(a.proceduralGround95||!canvas||!Ie.length)continue;
    const mask=new Uint8Array(w*w), scale=w/(c.maxX-c.minX);
    let used=false;
    for(const tree of Ie){
      const radius=Math.min(6,Math.max(1,Gg[tree.variant]*tree.scale)) * scale;
      const x=(tree.x-c.minX)*scale,y=(c.maxY-tree.y)*scale;
      if(x+radius<0||y+radius<0||x-radius>=w||y-radius>=w)continue;
      for(let j=Math.max(0,Math.floor(y-radius));j<=Math.min(w-1,y+radius);j++)
        for(let i=Math.max(0,Math.floor(x-radius));i<=Math.min(w-1,x+radius);i++){
          const falloff=1-((i+.5-x)**2+(j+.5-y)**2)/(radius*radius);
          if(falloff>0){used=true;const idx=j*w+i;mask[idx]=Math.max(mask[idx],Math.round(48*falloff**2));}
        }
    }
    if(!used)continue;
    for(let j=0;j<mask.length;j++)if(mask[j]){
      const a=1-mask[j]/255;
      for(let ch=0;ch<3;ch++)rgba[4*j+ch]*=a;
    }
    canvas.getContext("2d").putImageData(new ImageData(rgba,w,w),0,0);
    const tex=k.find(v=>v.name===file);
    if(tex)tex.data=ht(rgba,w,w);
    shadeTiles++;
  }
  if(h.accuracy)h.accuracy.canopyShadeTiles=shadeTiles;
  if(h.accuracy)h.accuracy.streetSurvey={...mapped.stats,mappedTrees:Ie.filter(x=>x.mapped).length,canopyEstimates:Ie.filter(x=>!x.mapped).length};
  let tt = xy($e, et),
    inExport = a.horizon > 0
        ? ie
        : ie.filter((e) =>
            e.ring.every(([e, t]) => T.nearest(e, t, a.corridor - 1)),
          ),
    nt = Ov(inExport,qe),
    rt = (e, t) => ({ kind: `node`, name: e, transform: Cf, children: t }),
    it = ch(h, T),
    at = (e) => e.filter((e) => e.kind === `mesh`),
    ot = uh([...Se.gutter, ...Se.kerb, ...Se.strip, ...ye, ...we], it),
    st = uh(at(je), it),
    ct = uh(We.rails, it),
    lt = tm(a.name),
    ut = {
      textures: k,
      materials: A,
      root: rt(lt, [
        ...Vv([
          rt(`ROAD`, he.road),
          rt(`SIDESTREETS`, Ee),
          rt(`FURNITURE`, [...tt,...worldDetails95.nodes.filter(m=>m.name.startsWith("FURNITURE_"))]),
          rt(`PARKED_VEHICLES`,worldDetails95.nodes.filter(m=>m.name.startsWith("PARKED_VEHICLE_"))),
          rt(`GRASS_DETAIL`,worldDetails95.nodes.filter(m=>m.name.startsWith("GRASS_DETAIL_"))),
          rt(`RACE`, Qe?.nodes ?? []),
          rt(`WIRES`, Xe.wires),
          rt(`ROUNDABOUTS`, [...st.nodes, ...Ve, ...He]),
          rt(`MARKINGS`, Ae),
          rt(`VERGE`, he.verge),
          rt(`KERBS`, groundClassifier95?ot.nodes.flatMap(node=>/^1GRASS_STRIP/.test(node.name)?groundSurface95.splitSurface(node,groundClassifier95):[node]):ot.nodes),rt(`STREETDETAIL`,mapped.nodes),
          rt(`TREES`, Le),
          rt(`RAILS`, [...ct.nodes, ...We.posts]),
          rt(`GUIDEPOSTS`, Ke),
          rt(`BUILDINGS`, nt),
          rt(`FENCES`, uh(ze, it).nodes),
        ]),
        rt(`TERRAIN`, Me),
        rt(`WALLS`, [...Fe, ...Re]),
        rt(`HORIZON`, Ne),
        ...Vb(h, a),
      ]),
    };
  if(h.accuracy){h.accuracy.worldgen95=worldDetails95.stats;if(groundClassifier95)h.accuracy.proceduralGround={...groundClassifier95.stats,parkedCars:worldDetails95.stats.cars};}
  await i(`Writing track files`);
  let dt = Af(ut),
    ft = Cp(gp(h)),
    pt = Sm(
      h.samples.map((e) => e.pos),
      0.5,
    ).map(([e, t]) => [e, -t]);
  h.closed && pt.push(pt[0]);
  let mt = om(pt),
    gt = h.samples.reduce((e, t) => e + t.width, 0) / h.samples.length,
    vt = Mv(
      h,
      a,
      (e, t) => E(e, t).h,
      (e, t) => ie.some((n) => cv(e, t, n.ring)),
    ),
    yt = { name: a.name, ...r },
    bt = {
      [`${lt}/${lt}.kn5`]: dt,
      [`${lt}/ai/fast_lane.ai`]: ft,
      [`${lt}/data/surfaces.ini`]: Fb.encode(nm()),
      [`${lt}/data/map.ini`]: Fb.encode(mt.ini),
      [`${lt}/data/cameras_1.ini`]: Fb.encode(Fv(vt)),
      [`${lt}/extension/ext_config.ini`]: Fb.encode(
        Uv(Xe.lights, {
          builtUp: pe.filter((e) => e >= 1).length > pe.length / 2,
          radiusKm:
            Math.max(
              ...pt.map((e) => Math.hypot(e[0] - pt[0][0], e[1] - pt[0][1])),
            ) / 2e3,
        }),
      ),
      [`${lt}/map.png`]: mt.png,
      [`${lt}/ui/ui_track.json`]: Fb.encode(
        im(yt, {
          length: g(),
          width: gt,
          pitboxes: a.pitCount,
          closed: h.closed,
          centre: c,
        }),
      ),
      [`${lt}/ui/outline.png`]: cm(pt),
      [`${lt}/ui/preview.png`]: lm(pt, h.closed),
      [`${lt}/README.txt`]: Fb.encode(
        um(
          yt,
          B.size
            ? ((typeof n.imageryCredit == `function`
                ? n.imageryCredit()
                : n.imageryCredit) ?? `aerial imagery`)
            : null,
        )+(n.osm?.walkEvidence?.length||n.osm?.streetFeatures?.some(v=>v.tags.source)?"\nSanGIS/SANDAG Drain_Structure and Sewer_Manhole_SD. Sidewalk estimates from SanDiegoSidewalks.\n":"")+(h.accuracy?.regionalBuildings?"\nBuilding outlines © SANDAG, EagleView/Pictometry. https://geo.sandag.org/server/rest/services/Hosted/Building_Outlines/FeatureServer/0\n":""),
      ),
    },
    xt = h.samples.map((e) => e.h),
    St = 0;
  for (let e = 1; e < xt.length; e++) St += Math.max(0, xt[e] - xt[e - 1]);
  if(h.accuracy)Object.assign(h.accuracy,{mappedBuildings:inExport.length,regionalBuildings:inExport.filter(b=>b.tags?.regional).length,directFootprints:inExport.filter(b=>b.tags?.directOSM).length});
  if(h.accuracy)h.accuracy.scenery={
    framedWindows:inExport.reduce((n,b)=>n+(b.trimCount||0),0),projectingBays:inExport.filter(b=>b.hasBay).length,compoundRoofs:inExport.filter(b=>b.builtCompound).length,
    entryHoods:inExport.filter(b=>b.hood).length,
    aerialRoofTones:inExport.filter(b=>b.photoTone).length,
    buildingMeshes:nt.length,buildingTriangles:nt.reduce((n,m)=>n+m.indices.length/3,0),
    groundTrianglesSaved:Me.reduce((n,m)=>n+m.originalTriangles-m.indices.length/3,0)};
  let Ct = Yb(ut.root);
  return (
    await i(`Done`, 1),
    {
      crossingIndex:T, crossingGround:Pe, crossingCorridor:a.corridor,
      roofTones:Object.fromEntries(R_.map(t=>["roof_"+t.name,t.rgb])),
      facades:Object.fromEntries(P_.map(f=>["facade_"+f.name,{...f,layout:j_[f.layout]}])),
      aerial: z,
      sites: Ie.filter(q=>!cuts.some(b=>Math.hypot(q.x-b.p[0],q.y-b.p[1])<15)),
      originalCount: R.length,
      legacy: (points) => Qg(points, Pe),
      ground: (x, y) => {
        if(cuts.some(b=>Math.hypot(x-b.p[0],y-b.p[1])<15))return null;
        let near = T.nearest(x, y, a.corridor);
        if (!near || (h.samples[near.seg].structure && near.dist<h.samples[near.seg].width/2+6)) return null;
        let edge = near.dist - T.at(near).width / 2;
        if (
          edge < 1.5 ||
          near.dist > a.corridor - 3 ||
          ee.clearance(x, y) < 1.5 ||
          Jm(h, x, y, a.vergeWidth + 3) ||
          ie.some((b) => cv(x, y, b.ring))
        )
          return null;
        return {
          edge, station:h.samples[near.seg].s,
          height: Pe(x, y),
          slope:
            (Math.atan(
              Math.hypot(
                Pe(x + 1, y) - Pe(x - 1, y),
                Pe(x, y + 1) - Pe(x, y - 1),
              ) / 2,
            ) *
              180) /
            Math.PI,
        };
      },
      slug: lt,
      files: bt,
      model: ut,
      plan: h,
      proj: l,
      previewTextures: j,
      junctions: V.junctions.map((e) => ({ s: e.s, side: e.side })),
      stats: {
        length: h.length,
        timedLength: g(),
        closed: h.closed,
        minElevation: Math.min(...xt),
        maxElevation: Math.max(...xt),
        climb: St,
        meanWidth: gt,
        vertices: Ct.v,
        triangles: Ct.t,
        terrainChunks: Me.length,
        kn5Bytes: dt.length,
        trees: Le.reduce(
          (e, t) => e + (t.kind === `mesh` ? t.positions.length / 3 / 24 : 0),
          0,
        ),
        buildings: inExport.length,
        buildingsDetected: ie.filter((e) => e.source !== `osm`).length,
        traced: b?.coverage ?? 0,
        photoLines: Oe.length,
        photoChunks: A.filter((e) => e.name.startsWith(`road_photo_`)).length,
        sideStreets: V.streets.length,
        sideTraced: H,
        kerbMetres:
          (me[0].reduce((e, t) => e + t, 0) +
            me[1].reduce((e, t) => e + t, 0)) *
          a.spacing,
        poles: Xe.poles,
        footpathMetres: xe
          ? (xe.paths[0].filter(Boolean).length +
              xe.paths[1].filter(Boolean).length) *
            a.spacing
          : 0,
        driveways: xe?.drives.length ?? 0,
        streetLights: Xe.lights.length,
        race: Qe?.stats ?? null,
        streetSigns: $e.filter((e) => e.kind === `blade`).length,
        signs: $e.filter((e) => e.kind === `face`).length,
        railMetres: q.reduce(
          (e, t) => e + t.filter(Boolean).length * a.spacing,
          0,
        ),
      },
    }
  );
}
function Zb(e, t, n) {
  let r = !1;
  for (let i = 0, a = n.length - 1; i < n.length; a = i++) {
    let [o, s] = n[i],
      [c, l] = n[a];
    s > t != l > t && e < ((c - o) * (t - s)) / (l - s) + o && (r = !r);
  }
  return r;
}
var Qb = 2048,
  $b = `"Arial Narrow", "Helvetica Neue", Arial, sans-serif`;
function ex(e, t, n, r, i) {
  let a = r;
  for (e.font = `${n} ${a}px ${$b}`; e.measureText(t).width > i && a > 10;)
    ((a -= 2), (e.font = `${n} ${a}px ${$b}`));
  return a;
}
function tx(e, t, n, r, i, a) {
  (e.beginPath(), e.roundRect(t, n, r, i, a));
}
function nx(e, t) {
  const style=e.region;
  let n = e.text ?? ``;
  switch (e.kind) {
    case `street`: {
      const blade=style?.blade||"#1c3f94";
      t.font = `bold 44px ${$b}`;
      let e = Math.min(
        2040,
        Math.max(220, Math.ceil(t.measureText(n.toUpperCase()).width) + 48),
      );
      return {
        w: e,
        h: 64,
        draw(t, r, i) {
          ((t.fillStyle = blade),
            t.fillRect(r, i, e, 64),
            (t.strokeStyle = `#fff`),
            (t.lineWidth = 4),
            t.strokeRect(r + 5, i + 5, e - 10, 54),
            (t.fillStyle = `#fff`),
            ex(t, n.toUpperCase(), `bold`, 44, e - 40),
            (t.textAlign = `center`),
            (t.textBaseline = `middle`),
            t.fillText(n.toUpperCase(), r + e / 2, i + 32 + 2));
        },
      };
    }
    case `poi`:
    case `tourist`: {
      let t = e.kind === `tourist` ? `#6b3d1f` : (e.colour ?? `#2d3a4a`);
      return {
        w: 384,
        h: 160,
        draw(e, r, i) {
          ((e.fillStyle = t),
            tx(e, r, i, 384, 160, 14),
            e.fill(),
            (e.strokeStyle = `rgba(255,255,255,0.9)`),
            (e.lineWidth = 5),
            tx(e, r + 8, i + 8, 368, 144, 10),
            e.stroke(),
            (e.fillStyle = `#fff`),
            (e.textAlign = `center`),
            (e.textBaseline = `middle`));
          let a = [n];
          if (n.length > 16 && n.includes(` `)) {
            let e = n.length / 2,
              t = -1;
            for (let r = 0; r < n.length; r++)
              n[r] === ` ` &&
                (t < 0 || Math.abs(r - e) < Math.abs(t - e)) &&
                (t = r);
            a = [n.slice(0, t), n.slice(t + 1)];
          }
          let o = Math.min(
            ...a.map((t) => ex(e, t, `bold`, a.length > 1 ? 52 : 64, 336)),
          );
          ((e.font = `bold ${o}px ${$b}`),
            a.forEach((t, n) =>
              e.fillText(
                t,
                r + 192,
                i + 80 + (n - (a.length - 1) / 2) * o * 1.05,
              ),
            ));
        },
      };
    }
    case `speed`:
      return {
        w: 160,
        h: 192,
        draw(e, t, r) {
          ((e.fillStyle = `#fff`),
            tx(e, t + 2, r + 2, 156, 188, 12),
            e.fill(),
            (e.strokeStyle = `#222`),
            (e.lineWidth = 3),
            e.stroke(),
            e.beginPath(),
            e.arc(t + 80, r + 96, 66, 0, Math.PI * 2),
            (e.strokeStyle = `#d0201a`),
            (e.lineWidth = 16),
            e.stroke(),
            (e.fillStyle = `#111`),
            (e.textAlign = `center`),
            (e.textBaseline = `middle`),
            ex(e, n, `bold`, 68, 96),
            e.fillText(n, t + 80, r + 100));
        },
      };
    case `stop`:{
      const label=e.region?.stop||"STOP",japan=e.region?.code==="JP";
      return {
        w: 160,
        h: 160,
        draw(e, t, n) {
          e.beginPath();
          if(japan){e.moveTo(t+3,n+17);e.lineTo(t+157,n+17);e.lineTo(t+80,n+157)}
          else for (let r = 0; r < 8; r++) {
            let i = Math.PI / 8 + (r * Math.PI) / 4;
            e.lineTo(t + 80 + Math.cos(i) * 78, n + 80 + Math.sin(i) * 78);
          }
          (e.closePath(),
            (e.fillStyle = `#c8102e`),
            e.fill(),
            (e.strokeStyle = `#fff`),
            (e.lineWidth = 6),
            e.stroke(),
            (e.fillStyle = `#fff`),
            (e.textAlign = `center`),
            (e.textBaseline = `middle`),
            (e.font = `bold 50px ${$b}`),
            e.fillText(label, t + 80, n + (japan?58:82),japan?88:132));
        },
      };}
    case `giveway`:
      return {
        w: 160,
        h: 140,
        draw(e, t, n) {
          (e.beginPath(),
            e.moveTo(t + 4, n + 4),
            e.lineTo(t + 156, n + 4),
            e.lineTo(t + 80, n + 136),
            e.closePath(),
            (e.fillStyle = `#c8102e`),
            e.fill(),
            e.beginPath(),
            e.moveTo(t + 28, n + 18),
            e.lineTo(t + 132, n + 18),
            e.lineTo(t + 80, n + 108),
            e.closePath(),
            (e.fillStyle = `#fff`),
            e.fill(),
            (e.fillStyle = `#111`),
            (e.textAlign = `center`),
            (e.font = `bold 20px ${$b}`),
            e.fillText(`GIVE`, t + 80, n + 46),
            e.fillText(`WAY`, t + 80, n + 68));
        },
      };
    case `warning`:
      return {
        w: 160,
        h: 160,
        draw(e, t, r) {
          if (
            (e.beginPath(),
            e.moveTo(t + 80, r + 2),
            e.lineTo(t + 158, r + 80),
            e.lineTo(t + 80, r + 158),
            e.lineTo(t + 2, r + 80),
            e.closePath(),
            (e.fillStyle = `#f6c700`),
            e.fill(),
            (e.strokeStyle = `#111`),
            (e.lineWidth = 6),
            e.stroke(),
            (e.strokeStyle = `#111`),
            (e.fillStyle = `#111`),
            (e.lineWidth = 12),
            (e.lineCap = `round`),
            e.beginPath(),
            /curve-left|turn-left|winding/.test(n))
          )
            (e.moveTo(t + 92, r + 118),
              e.quadraticCurveTo(t + 92, r + 66, t + 62, r + 56));
          else if (/curve-right|turn-right/.test(n))
            (e.moveTo(t + 68, r + 118),
              e.quadraticCurveTo(t + 68, r + 66, t + 98, r + 56));
          else if (/crossroads|intersection/.test(n))
            (e.moveTo(t + 80, r + 40),
              e.lineTo(t + 80, r + 120),
              e.moveTo(t + 44, r + 80),
              e.lineTo(t + 116, r + 80));
          else if (/roundabout/.test(n))
            (e.arc(t + 80, r + 84, 24, 0.3, Math.PI * 2 - 0.3),
              e.moveTo(t + 104, r + 70),
              e.lineTo(t + 108, r + 88));
          else if (/traffic-signals/.test(n)) {
            ((e.lineWidth = 4), e.strokeRect(t + 66, r + 42, 28, 76));
            for (let [n, i] of [
              [0, `#d0201a`],
              [1, `#f6a700`],
              [2, `#1b8a3a`],
            ])
              (e.save(),
                e.beginPath(),
                e.arc(t + 80, r + 56 + n * 24, 9, 0, Math.PI * 2),
                (e.fillStyle = i),
                e.fill(),
                e.restore());
            e.beginPath();
          } else
            /pedestrian/.test(n)
              ? (e.arc(t + 80, r + 50, 8, 0, Math.PI * 2),
                e.moveTo(t + 80, r + 62),
                e.lineTo(t + 76, r + 96),
                e.lineTo(t + 64, r + 120),
                e.moveTo(t + 76, r + 96),
                e.lineTo(t + 94, r + 120))
              : (e.moveTo(t + 80, r + 46),
                e.lineTo(t + 80, r + 96),
                e.moveTo(t + 80, r + 116),
                e.lineTo(t + 80, r + 118));
          e.stroke();
        },
      };
    case `chevron`:
      return {
        w: 128,
        h: 160,
        draw(e, t, r) {
          ((e.fillStyle = `#f6c700`),
            e.fillRect(t, r, 128, 160),
            (e.strokeStyle = `#111`),
            (e.lineWidth = 26),
            (e.lineJoin = `miter`),
            e.beginPath());
          let i = n === `left` ? -1 : 1;
          (e.moveTo(t + 64 - i * 30, r + 30),
            e.lineTo(t + 64 + i * 26, r + 80),
            e.lineTo(t + 64 - i * 30, r + 130),
            e.stroke());
        },
      };
    case `noentry`:
      return {
        w: 160,
        h: 160,
        draw(e, t, n) {
          (e.beginPath(),
            e.arc(t + 80, n + 80, 76, 0, Math.PI * 2),
            (e.fillStyle = `#c8102e`),
            e.fill(),
            (e.fillStyle = `#fff`),
            e.fillRect(t + 28, n + 68, 104, 24));
        },
      };
    case `keepleft`:
      return {
        w: 128,
        h: 160,
        draw(e, t, n) {
          ((e.fillStyle = `#fff`),
            tx(e, t + 2, n + 2, 124, 156, 10),
            e.fill(),
            (e.strokeStyle = `#111`),
            (e.lineWidth = 4),
            e.stroke(),
            (e.strokeStyle = `#111`),
            (e.lineWidth = 14),
            e.beginPath(),
            e.moveTo(t + 84, n + 40),
            e.lineTo(t + 44, n + 110),
            e.moveTo(t + 44, n + 110),
            e.lineTo(t + 44, n + 80),
            e.moveTo(t + 44, n + 110),
            e.lineTo(t + 72, n + 106),
            e.stroke());
        },
      };
    case `bus`:
      return {
        w: 128,
        h: 160,
        draw(e, t, n) {
          ((e.fillStyle = `#fff`),
            e.fillRect(t, n, 128, 160),
            (e.fillStyle = `#1c3f94`),
            e.fillRect(t + 6, n + 6, 116, 148),
            (e.fillStyle = `#fff`),
            (e.textAlign = `center`),
            (e.textBaseline = `middle`),
            (e.font = `bold 40px ${$b}`),
            e.fillText(`BUS`, t + 64, n + 56),
            (e.font = `bold 30px ${$b}`),
            e.fillText(`STOP`, t + 64, n + 104));
        },
      };
    case `info`:
      return {
        w: 160,
        h: 160,
        draw(e, t, r) {
          ((e.fillStyle = `#1c3f94`),
            tx(e, t + 2, r + 2, 156, 156, 12),
            e.fill(),
            (e.fillStyle = `#fff`),
            (e.textAlign = `center`),
            (e.textBaseline = `middle`),
            ex(e, n || `i`, `bold`, 60, 140),
            e.fillText(n || `i`, t + 80, r + 82));
        },
      };
    case `gate`: {
      let e = n === `FINISH`;
      return {
        w: 480,
        h: 150,
        draw(t, r, i) {
          if (
            ((t.fillStyle = e ? `#111` : `#1d7a3a`),
            t.fillRect(r, i, 480, 150),
            e)
          )
            for (let e = 0; e < 24; e++)
              for (let n = 0; n < 2; n++)
                ((t.fillStyle = (e + n) % 2 ? `#111` : `#f4f4f4`),
                  t.fillRect(r + e * 20, i + n * 20, 20, 20),
                  t.fillRect(r + e * 20, i + 110 + n * 20, 20, 20));
          ((t.strokeStyle = `#f4f4f4`),
            (t.lineWidth = 6),
            t.strokeRect(r + 3, i + 3, 474, 144),
            (t.fillStyle = `#f4f4f4`),
            (t.textAlign = `center`),
            (t.textBaseline = `middle`),
            ex(t, n, `bold`, e ? 60 : 90, 420),
            t.fillText(n, r + 240, i + 77));
        },
      };
    }
    case `banner`:
      return {
        w: 768,
        h: 128,
        draw(t, r, i) {
          ((t.fillStyle = e.colour ?? `#c8102e`),
            t.fillRect(r, i, 768, 128),
            (t.fillStyle = e.ink ?? `#fff`),
            t.fillRect(r, i + 128 - 10, 768, 4),
            t.fillRect(r, i + 6, 768, 4),
            (t.textAlign = `center`),
            (t.textBaseline = `middle`));
          let a = n.toUpperCase();
          ((t.font = `italic bold ${ex(t, a, `italic bold`, 88, 708)}px ${$b}`),
            t.fillText(a, r + 384, i + 64 + 3));
        },
      };
    case `feather`:
      return {
        w: 128,
        h: 448,
        draw(t, r, i) {
          (t.beginPath(),
            t.moveTo(r + 6, i + 448),
            t.lineTo(r + 6, i + 70),
            t.quadraticCurveTo(r + 10, i + 4, r + 128 - 4, i + 10),
            t.lineTo(r + 128 - 18, i + 448 - 30),
            t.closePath(),
            (t.fillStyle = e.colour ?? `#c8102e`),
            t.fill(),
            t.save(),
            t.translate(r + 64 - 2, i + 224 + 20),
            t.rotate(-Math.PI / 2),
            (t.fillStyle = e.ink ?? `#fff`),
            (t.textAlign = `center`),
            (t.textBaseline = `middle`));
          let a = n.toUpperCase();
          ((t.font = `italic bold ${ex(t, a, `italic bold`, 56, 328)}px ${$b}`),
            t.fillText(a, 0, 0),
            t.restore());
        },
      };
    case `lights`:
      return {
        w: 320,
        h: 128,
        draw(e, t, n) {
          ((e.fillStyle = `#111`), tx(e, t, n, 320, 128, 10), e.fill());
          for (let r = 0; r < 2; r++)
            for (let i = 0; i < 5; i++)
              (e.beginPath(),
                e.arc(t + 40 + i * 60, n + 36 + r * 56, 22, 0, Math.PI * 2),
                (e.fillStyle = r === 0 ? `#e0261b` : `#3a0d0b`),
                e.fill());
        },
      };
    case `flag`: {
      let e = { yellow: `#f4d000`, green: `#1f9a3a`, blue: `#1f4fbf` };
      return {
        w: 160,
        h: 112,
        draw(t, r, i) {
          if (n === `chequered`)
            for (let e = 0; e < 8; e++)
              for (let n = 0; n < 6; n++)
                ((t.fillStyle = (e + n) % 2 ? `#111` : `#f4f4f4`),
                  t.fillRect(r + e * 20, i + n * 18.67, 20, 18.67));
          else
            ((t.fillStyle = e[n] ?? `#f4d000`),
              t.fillRect(r, i, 160, 112),
              n === `blue` &&
                ((t.fillStyle = `#f4d000`),
                t.beginPath(),
                t.moveTo(r, i + 112 * 0.7),
                t.lineTo(r + 160, i + 112 * 0.2),
                t.lineTo(r + 160, i + 112 * 0.4),
                t.lineTo(r, i + 100.8),
                t.fill()));
        },
      };
    }
    case `back`:
      return {
        w: 32,
        h: 32,
        draw(e, t, n) {
          ((e.fillStyle = `#9a9ea3`), e.fillRect(t, n, 32, 32));
        },
      };
  }
}
async function rx(e) {
  let t = new OffscreenCanvas(8, 8).getContext(`2d`),
    n = e.map((e) => ({ r: e, b: nx(e, t) }));
  n.sort((e, t) => t.b.h - e.b.h);
  let r = [],
    i = 4,
    a = 4,
    o = 0;
  for (let e of n)
    (i + e.b.w + 4 > Qb && ((i = 4), (a += o + 6), (o = 0)),
      r.push({ ...e, x: i, y: a }),
      (i += e.b.w + 6),
      (o = Math.max(o, e.b.h)));
  let s = 64;
  for (; s < a + o + 4;) s *= 2;
  let c = new OffscreenCanvas(Qb, s),
    l = c.getContext(`2d`),
    u = {};
  for (let e of r)
    (l.save(),
      e.b.draw(l, e.x, e.y),
      l.restore(),
      (u[e.r.key] = {
        u0: (e.x + 0.5) / Qb,
        u1: (e.x + e.b.w - 0.5) / Qb,
        v0: (e.y + 0.5) / s,
        v1: (e.y + e.b.h - 0.5) / s,
        aspect: e.b.w / e.b.h,
      }));
  let d = await c.convertToBlob({ type: `image/png` });
  return { data: new Uint8Array(await d.arrayBuffer()), cells: u, canvas: c };
}
async function ix(e, t, n, r, i = 20, a) {
  let o = Math.min(i, Tt[r[0]].maxZoom),
    s = e.metresPerPixel(o),
    c = new Set(),
    l = n / s;
  for (let n = 0; n < t.length; n++) {
    let r = t[n],
      i = t[Math.min(t.length - 1, n + 1)],
      a = Math.max(1, Math.ceil(Math.hypot(i[0] - r[0], i[1] - r[1]) / 5));
    for (let t = 0; t < a; t++) {
      let n = [r[0] + ((i[0] - r[0]) * t) / a, r[1] + ((i[1] - r[1]) * t) / a],
        [s, u] = e.localToPixel(n, o);
      for (
        let e = Math.floor((s - l) / 256);
        e <= Math.floor((s + l) / 256);
        e++
      )
        for (
          let t = Math.floor((u - l) / 256);
          t <= Math.floor((u + l) / 256);
          t++
        )
          c.add(e + `,` + t);
    }
  }
  if (c.size > 4e3) return null;
  let u = new Map(),
    d = new Map(),
    f = new OffscreenCanvas(256, 256).getContext(`2d`, {
      willReadFrequently: !0,
    }),
    p = 0;
  if (
    (await Promise.all(
      [...c].map(async (e) => {
        let [t, n] = e.split(`,`).map(Number);
        for (let i of r) {
          let r = Math.min(o, Tt[i].maxZoom),
            a = o - r,
            s = await aerialTile(Ot(i, r, t >> a, n >> a));
          if (!s) continue;
          let c = 256 >> a,
            l = (t - ((t >> a) << a)) * c,
            p = (n - ((n >> a) << a)) * c;
          (f.clearRect(0, 0, 256, 256),
            f.drawImage(s, l, p, c, c, 0, 0, 256, 256));
          let m = f.getImageData(0, 0, 256, 256).data,
            h = Math.min(r, 18),
            g = await jt(i, h, t >> (o - h), n >> (o - h));
          (g && d.set(e, g), u.set(e, m));
          break;
        }
        a?.(++p, c.size);
      }),
    ),
    !u.size)
  )
    return null;
  let m = h(e.origin, o),
    g = (e) => (t, n) => {
      let r = Math.floor(t / 256),
        i = Math.floor(n / 256),
        a = u.get(r + `,` + i);
      if (!a) return null;
      let o = ((Math.floor(n) - i * 256) * 256 + (Math.floor(t) - r * 256)) * 4,
        s = e ? d.get(r + `,` + i) : void 0;
      return s
        ? [0, 1, 2].map((e) =>
            Math.max(0, Math.min(255, a[o + e] * s.gain[e] + s.offset[e])),
          )
        : [a[o], a[o + 1], a[o + 2]];
    },
    _ = (e) => {
      let t = g(e);
      return (e, n) => {
        let r = m[0] + e / s - 0.5,
          i = m[1] - n / s - 0.5,
          a = Math.floor(r),
          o = Math.floor(i),
          c = r - a,
          l = i - o,
          u = t(a, o),
          d = t(a + 1, o),
          f = t(a, o + 1),
          p = t(a + 1, o + 1);
        if (!u || !d || !f || !p) return null;
        let h = [0, 0, 0];
        for (let e = 0; e < 3; e++)
          h[e] =
            ((u[e] * (1 - c) + d[e] * c) * (1 - l) +
              (f[e] * (1 - c) + p[e] * c) * l) /
            255;
        return h;
      };
    },
    v = _(!1);
  return d.size ? Object.assign(v, { display: _(!0) }) : v;
}
var ax = `https://tiles.openfreemap.org/planet`,
  ox = 14,
  sx = null;
function cx() {
  return (
    (sx ??= studio
      .request(ax)
      .then((e) => e.json())
      .then((e) => e.tiles[0])
      .catch((e) => {
        throw ((sx = null), e);
      })),
    sx
  );
}
function lx(e, t) {
  let n = e,
    r = [
      [
        (e) => e.x >= 0,
        (e, t) => ({ x: 0, y: e.y + ((t.y - e.y) * (0 - e.x)) / (t.x - e.x) }),
      ],
      [
        (e) => e.x <= t,
        (e, n) => ({ x: t, y: e.y + ((n.y - e.y) * (t - e.x)) / (n.x - e.x) }),
      ],
      [
        (e) => e.y >= 0,
        (e, t) => ({ x: e.x + ((t.x - e.x) * (0 - e.y)) / (t.y - e.y), y: 0 }),
      ],
      [
        (e) => e.y <= t,
        (e, n) => ({ x: e.x + ((n.x - e.x) * (t - e.y)) / (n.y - e.y), y: t }),
      ],
    ];
  for (let [e, t] of r) {
    let r = n;
    n = [];
    for (let i = 0; i < r.length; i++) {
      let a = r[(i + r.length - 1) % r.length],
        o = r[i];
      e(o) ? (e(a) || n.push(t(a, o)), n.push(o)) : e(a) && n.push(t(a, o));
    }
    if (!n.length) break;
  }
  return n;
}
function ux(e) {
  let t = 0;
  for (let n = 0; n < e.length; n++) {
    let r = e[n],
      i = e[(n + 1) % e.length];
    t += r.x * i.y - i.x * r.y;
  }
  return t / 2;
}
async function dx(e) {
  let t = await cx(),
    [n, r, i, a] = e,
    o = h([n, a], ox),
    s = h([i, r], ox),
    c = Math.floor(o[0] / 256),
    l = Math.floor(s[0] / 256),
    u = Math.floor(o[1] / 256),
    d = Math.floor(s[1] / 256);
  if ((l - c + 1) * (d - u + 1) > 400)
    throw Error(`Area too large for building tiles`);
  let f = [],
    p = [],
    m = [],
    _ = [],
    v = [];
  for (let e = u; e <= d; e++)
    for (let n = c; n <= l; n++)
      v.push(
        (async () => {
          let r = await studio.request(
            t
              .replace(`{z}`, String(ox))
              .replace(`{x}`, String(n))
              .replace(`{y}`, String(e)),
          );
          if (!r.ok) return;
          let i = new Hf(new Xf(new Uint8Array(await r.arrayBuffer()))),
            a = (t, r) => g([(n + t.x / r) * 256, (e + t.y / r) * 256], ox),
            o = i.layers.building;
          for (let e = 0; o && e < o.length; e++) {
            let t = o.feature(e),
              n = {};
            for (let [e, r] of Object.entries(t.properties)) n[e] = String(r);
            for (let e of t.loadGeometry()) {
              if (ux(e) <= 0) continue;
              let t = lx(e.slice(0, -1), o.extent);
              t.length >= 3 &&
                f.push({ ring: t.map((e) => a(e, o.extent)), tags: n });
            }
          }
          let s = i.layers.transportation;
          for (let e = 0; s && e < s.length; e++) {
            let t = s.feature(e);
            if (t.type !== 2) continue;
            let n = String(t.properties.class ?? ``),
              r =
                t.properties.surface === void 0
                  ? void 0
                  : String(t.properties.surface),
              i =
                t.properties.brunnel === void 0
                  ? void 0
                  : String(t.properties.brunnel);
            for (let e of t.loadGeometry())
              p.push({
                pts: e.map((e) => a(e, s.extent)),
                cls: n,
                surface: r,
                brunnel: i,
              });
          }
          let c = i.layers.transportation_name;
          for (let e = 0; c && e < c.length; e++) {
            let t = c.feature(e),
              n = t.properties.name;
            if (t.type === 2 && n)
              for (let e of t.loadGeometry())
                m.push({
                  pts: e.map((e) => a(e, c.extent)),
                  name: String(n),
                  cls: String(t.properties.class ?? ``),
                });
          }
          let l = i.layers.poi;
          for (let e = 0; l && e < l.length; e++) {
            let t = l.feature(e);
            if (t.type !== 1) continue;
            let n = t.properties,
              [r] = t.loadGeometry()[0];
            r.x < 0 ||
              r.y < 0 ||
              r.x >= l.extent ||
              r.y >= l.extent ||
              _.push({
                at: a(r, l.extent),
                cls: String(n.class ?? ``),
                subclass: String(n.subclass ?? ``),
                name: n.name === void 0 ? void 0 : String(n.name),
                rank: typeof n.rank == `number` ? n.rank : void 0,
              });
          }
        })().catch(() => void 0),
      );
  return (await Promise.all(v), { buildings: f, roads: p, names: m, pois: _ });
}
var fx = {
  motorway: 7.5,
  trunk: 7.5,
  primary: 7.5,
  secondary: 7,
  tertiary: 6.5,
  minor: 6,
  service: 4,
  track: 3.5,
  raceway: 10,
};
function px(e) {
  return e
    .filter((e) => fx[e.cls] !== void 0)
    .map((e) => ({ width: fx[e.cls], pts: e.pts }));
}
function mx(e, t) {
  let n = Math.cos((t * Math.PI) / 180) * 111320,
    r = 111320,
    i = e.filter((e) => fx[e.cls] !== void 0);
  return (e) => {
    let t,
      a = 144;
    for (let o of i)
      for (let i = 1; i < o.pts.length; i++) {
        let s = (o.pts[i - 1][0] - e[0]) * n,
          c = (o.pts[i - 1][1] - e[1]) * r,
          l = (o.pts[i][0] - e[0]) * n,
          u = (o.pts[i][1] - e[1]) * r,
          d = l - s,
          f = u - c,
          p = d * d + f * f || 1e-9,
          m = Math.max(0, Math.min(1, -(s * d + c * f) / p)),
          h = (s + d * m) ** 2 + (c + f * m) ** 2;
        h < a && ((a = h), (t = o.cls));
      }
    return t;
  };
}
async function hx(e, t, n) {
  const imageReport={rejected:0,lowerZoomChunks:0,deepestFallback:0};
  let { coords: r, opts: i, token: a } = e,
    o = new Map(),
    s = new Set(),
    c = new Set(),
    l = Mt(r[Math.floor(r.length / 2)], e.imagerySource);
  if(e.imported)i={...i,source:e.source,lineSmoothing:0,traceRoads:false,runUp:0,runOff:0};
  await t(`Fetching OpenStreetMap data`);
  let u = ``,
    [d, f, p, regional, survey] = await Promise.all([
      tt(r),
      dx(gx(r, (i.buildingRadius ?? 250) + 50)).catch(() => null),
      a
        ? op(gx(r, (i.corridor ?? 90) + 20), a).catch(
            (e) => ((u = e.message), []),
          )
        : Promise.resolve([]),
      i.buildings&&r[0][0]>-117.65&&r[0][0]<-116&&r[0][1]>32.5&&r[0][1]<33.55?
        fetch("/outlines",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(gx(r,250)),signal:AbortSignal.timeout(17000)}).then(res=>res.ok?res.json():[]).catch(()=>[]):[]
      ,r[0][0]>-117.65&&r[0][0]<-116&&r[0][1]>32.5&&r[0][1]<33.55?
       fetch("/streetdata",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(gx(r,80)),signal:AbortSignal.timeout(11000)}).then(res=>res.ok?res.json():[]).catch(()=>[]):[]
    ]);
  d.features.walkEvidence=survey.filter(v=>v.kind==="walkEvidence").map(v=>v.pts[0]);
  for(const v of survey)if(v.kind!=="walkEvidence"&&!d.features.streetFeatures.some(b=>b.kind===v.kind&&Math.hypot((b.pts[0][0]-v.pts[0][0])*93600,(b.pts[0][1]-v.pts[0][1])*111000)<1))d.features.streetFeatures.push(v);
  // Small local fallback from OpenFreeMap, © OpenStreetMap contributors, ODbL.
  const bundled=r.some(([x,y])=>x>=-117.1096&&x<=-117.108&&y>=32.747&&y<=32.7556);
  if(bundled)d.features.structures.push(...[{"pts": [[-117.10843741893768, 32.75312430988788], [-117.10842669010162, 32.75335890896174]], "cls": "motorway", "surface": "paved", "brunnel": "tunnel"}, {"pts": [[-117.10914015769958, 32.751518191939645], [-117.10916697978973, 32.7514099132831]], "cls": "motorway", "surface": null, "brunnel": "tunnel"}, {"pts": [[-117.10915625095367, 32.75336342047633], [-117.10914015769958, 32.751518191939645]], "cls": "motorway", "surface": null, "brunnel": "tunnel"}, {"pts": [[-117.10842669010162, 32.7514099132831], [-117.10843741893768, 32.75312430988788]], "cls": "motorway", "surface": "paved", "brunnel": "tunnel"}, {"pts": [[-117.10899531841278, 32.755321396238564], [-117.10904896259308, 32.75487025356605]], "cls": "motorway", "surface": null, "brunnel": "tunnel"}, {"pts": [[-117.10843741893768, 32.75312430988788], [-117.10849642753601, 32.75335890896174]], "cls": "motorway", "surface": "paved", "brunnel": "tunnel"}, {"pts": [[-117.10914015769958, 32.751518191939645], [-117.10914015769958, 32.7514099132831]], "cls": "motorway", "surface": null, "brunnel": "tunnel"}, {"pts": [[-117.10896849632263, 32.75336342047633], [-117.10900068283081, 32.7514099132831]], "cls": "motorway", "surface": "paved", "brunnel": "tunnel"}, {"pts": [[-117.1086198091507, 32.75140540166956], [-117.10863590240479, 32.75336342047633]], "cls": "motorway", "surface": "paved", "brunnel": "tunnel"}, {"pts": [[-117.1086198091507, 32.754865742127784], [-117.10863053798676, 32.755497341261396]], "cls": "motorway", "surface": "paved", "brunnel": "tunnel"}, {"pts": [[-117.10899531841278, 32.75550185266768], [-117.10899531841278, 32.755321396238564]], "cls": "motorway", "surface": "paved", "brunnel": "tunnel"}, {"pts": [[-117.10899531841278, 32.755321396238564], [-117.10898458957672, 32.75487025356605]], "cls": "motorway", "surface": "paved", "brunnel": "tunnel"}, {"pts": [[-117.10863053798676, 32.74949696864695], [-117.1085661649704, 32.74996167359806]], "cls": "motorway", "surface": "paved", "brunnel": "tunnel"}, {"pts": [[-117.10863053798676, 32.74949696864695], [-117.10862517356873, 32.74996167359806]], "cls": "motorway", "surface": "paved", "brunnel": "tunnel"}, {"pts": [[-117.10902750492096, 32.74997069697119], [-117.1090167760849, 32.74940222267977]], "cls": "motorway", "surface": "paved", "brunnel": "tunnel"}, {"pts": [[-117.10863053798676, 32.74938868753338], [-117.10863053798676, 32.74949696864695]], "cls": "motorway", "surface": "paved", "brunnel": "tunnel"}, {"pts": [[-117.10925817489624, 32.74781408480013], [-117.10835695266724, 32.74780957300447]], "cls": "secondary", "surface": "paved", "brunnel": "bridge"}]);
  const coverage={overpass:!!d.features.mapped,vectorRoads:f?.roads?.length||0,localI15:bundled};
  coverage.regionalOutlines=regional.length;
  coverage.cachedOutlines=regional.filter(b=>b.tags?.cached).length;
  if(regional.length)d.features.buildings=geo.mergeBuildings(d.features.buildings,regional,cv);
  if(f)d.features.buildings=geo.mergeBuildings(d.features.buildings,f.buildings,cv);
  let m = f ? px(f.roads) : [],
    h = i.widthOverride?void 0:e.lanes?point=>d.taggedWidth?.(point)??e.lanes*3.5:(d.widthAt ?? (m.length ? nt(m, r[0][1]) : void 0));
  if(e.lanes&&!i.widthOverride){
    i={...i,throughLanes:e.lanes};
    coverage.lanes=e.lanes;coverage.widthEstimate="OSRM through lanes × 3.5 m unless mapped width present";
  }
  return {
    result: await Xb(
      r,
      i,
      {
        useGeo:true, acceptUSGS:()=>c.add("usgs"), imageReport, dem: (e, t, n) => nn(e, t, n, void 0, c),
        imagery: i.imageryZoom
          ? (e, t, n, r) => an(e, t, n, r, o, l, s,imageReport)
          : void 0,
        widthAt: h,
        osm: d.features,
        roundabouts: e.roundabouts,
        streets: f ? { lines: f.roads, names: f.names } : void 0,
        coverage,pois:bundled?[...(f?.pois||[]),{"at": [-117.10868418216705, 32.75159940084569], "cls": "park", "subclass": "park", "name": "Teralta Neighborhood Park", "rank": 7}]:f?.pois,
        seen: p,freewayLines:e.freewayLines,
        renderArt: rx,
        raster: (e, t, r) =>
          ix(e, t, r, l, 20, (e, t) =>
            n(
              `Tracing the road in the aerial photos (${Math.round((e / t) * 100)}%)`,
            ),
          ),
        roadClassAt: f ? mx(f.roads, r[0][1]) : void 0,
        imageryCredit: () =>
          [
            ...[...s].map((e) => Tt[e].credit),
            ...[...c].map((e) => Kt[e]),
          ].join(`; `),
      },
      e.placeMeta,
      t,
    ),
    chunkImages: o,
    usedImagery: [...s],
    usedDem: [...c],
    widthFallback: !h && !i.widthOverride,
    seen: p.length,
    seenError: u,
  };
}
function gx(e, t) {
  let n = e.map((e) => e[1]),
    r = e.map((e) => e[0]),
    i = t / 111320,
    a = t / (111320 * Math.cos((n[0] * Math.PI) / 180));
  return [
    Math.min(...r) - a,
    Math.min(...n) - i,
    Math.max(...r) + a,
    Math.max(...n) + i,
  ];
}
var _x = 30,
  $ = (e) => document.getElementById(e),
  vx = l.default
    .map(`map`, { zoomControl: !0, worldCopyJump: !0 })
    .setView([-27.95, 153.2], 11),
  yx = l.default.tileLayer(`https://tile.openstreetmap.org/{z}/{x}/{y}.png`, {
    maxZoom: 19,
    attribution: `&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors`,
  }),
  bx = l.default.tileLayer(Tt.esri.template, {
    maxZoom: 19,
    attribution: `Imagery &copy; Esri, Maxar, Earthstar Geographics`,
  });
yx.addTo(vx);
var xx = l.default.TileLayer.extend({
    getTileUrl(e) {
      return Ot(this._src, e.z, e.x, e.y);
    },
  }),
  Sx = (e) => {
    let t = new xx(``, {
      maxZoom: 21,
      maxNativeZoom: Tt[e].maxZoom,
      attribution: Tt[e].label,
    });
    return ((t._src = e), t);
  };
l.default.control
  .layers(
    {
      Street: yx,
      "Aerial (Esri)": bx,
      "Aerial (Queensland)": Sx(`qld`),
      "Aerial (NSW)": Sx(`nsw`),
      "Aerial (WA)": Sx(`wa`),
    },
    void 0,
    { position: `topright` },
  )
  .addTo(vx);
var Cx = Intl.DateTimeFormat().resolvedOptions().timeZone || ``,
  wx = [
    [/^Australia\//, [-27.95, 153.2], 10],
    [/^Pacific\/Auckland/, [-41.2, 174.8], 8],
    [/^Asia\/Tokyo/, [35.36, 138.73], 9],
    [/^Europe\//, [47, 10], 6],
    [/^America\//, [39, -100], 4],
  ].find(([e]) => e.test(Cx));
wx && vx.setView(wx[1], wx[2]);
let imported9=null,brushes9=[];
$("undo9").onclick=()=>{brushes9.pop()?.marker.remove();$("undo9").textContent="Undo · "+brushes9.length};

var Tx = [],
  Ex = [],
  Dx = null,
  Ox = null,
  kx = 0,
  Ax = !1,
  jx = {};
function Mx(e, t) {
  let n =
    e === `start`
      ? `var(--start)`
      : e === `finish`
        ? `var(--finish)`
        : `var(--via)`;
  return l.default.divIcon({
    className: ``,
    html: `<div class="pin-icon" style="background:${n}">${t}</div>`,
    iconSize: [22, 22],
    iconAnchor: [11, 11],
  });
}
function Nx(e) {
  return e === 0 ? `start` : e === Tx.length - 1 ? `finish` : `via`;
}
function Px() {
  (Ex.forEach((e) => e.remove()),
    (Ex = Tx.map((e, t) => {
      let n = Nx(t),
        r = l.default
          .marker([e[1], e[0]], {
            draggable: !imported9,
            icon: Mx(n, n === `start` ? `A` : n === `finish` ? `B` : String(t)),
            keyboard: !0,
            title:
              n === `via` ? `Via ${t}` : n === `start` ? `Start` : `Finish`,
          })
          .addTo(vx);
      return (
        r.on(`dragend`, () => {
          let e = r.getLatLng();
          ((Tx[t] = [e.lng, e.lat]), Hx());
        }),
        r.on(`contextmenu`, () => Fx(t)),
        r
      );
    })));
  let e = $(`pins`);
  ((e.innerHTML = ``),
    Tx.forEach((t, n) => {
      let r = Nx(n),
        i = document.createElement(`li`),
        a = r === `start` ? `Start` : r === `finish` ? `Finish` : `Via ${n}`;
      i.innerHTML = `<span class="dot" style="background:var(--${r})"></span><span>${a}</span><span class="coord">${t[1].toFixed(5)}, ${t[0].toFixed(5)}</span>`;
      let o = document.createElement(`button`);
      ((o.type = `button`),
        (o.textContent = `×`),
        o.setAttribute(`aria-label`, `Remove ${a}`),
        (o.onclick = () => Fx(n)),
        i.append(o),
        e.append(i));
    }),
    ($(`reverse`).disabled = Tx.length < 2),
    ($(`clear`).disabled = Tx.length === 0),
    vS(),
    ($(`pin-hint`).textContent =
      Tx.length === 0
        ? `Click the map where the road starts, then where it finishes. More clicks extend the route through those points.`
        : Tx.length === 1
          ? `Now click where the road finishes.`
          : `Drag pins to adjust. Click to extend the route; right-click a pin to remove it.`));
}
function Fx(e) { if(imported9)return;
  (Tx.splice(e, 1), Px(), Hx());
}
var Ix = 60,
  Lx = !1,
  Rx = [];
function zx() {
  let e = $(`zones-hint`);
  ((e.hidden = !Rx.length && !Lx),
    (e.textContent = Lx
      ? `Click the map to place it.`
      : `${Rx.length} no-trace ${Rx.length === 1 ? `zone` : `zones`}: click one to remove it.`),
    $(`add-zone`).setAttribute(`aria-pressed`, String(Lx)),
    vS());
}
function Bx(e) {
  let t = l.default
      .circle([e[1], e[0]], {
        radius: Ix,
        color: `#e0457b`,
        weight: 2,
        fillOpacity: 0.12,
      })
      .addTo(vx),
    n = { at: e, circle: t };
  (t.on(`click`, (e) => {
    (l.default.DomEvent.stopPropagation(e),
      t.remove(),
      (Rx = Rx.filter((e) => e !== n)),
      zx());
  }),
    Rx.push(n),
    zx());
}
(($(`add-zone`).onclick = () => {
  ((Lx = !Lx), zx());
}),
  vx.on(`click`, (e) => {
    if(!Lx&&$("brush9").value){
      const mode=$("brush9").value,at=[e.latlng.lng,e.latlng.lat];
      const marker=l.default.circle(e.latlng,{radius:15,interactive:false,color:mode==="clear"?"#fff":mode==="up"?"#90cc52":"#488fe8"}).addTo(vx);
      brushes9.push({mode,at,marker});$("undo9").textContent="Undo · "+brushes9.length;return;
    }
    if(imported9&&!Lx)return;
    Lx
      ? ((Lx = !1), Bx([e.latlng.lng, e.latlng.lat]))
      : (Tx.push([e.latlng.lng, e.latlng.lat]), Px(), Hx());
  }),
  ($(`reverse`).onclick = () => {
    if(imported9){
    imported9.coords.reverse();
    const src=imported9.source;if(src)src.points=src.points.reverse().map(([s,h])=>[src.length-s,h]);
    }
    (Tx.reverse(), Px(), Hx());
  }),
  ($(`clear`).onclick = () => {
    while(brushes9.length)$("undo9").click();$("brush9").value="";imported9=null;$("share").disabled=false;$("loop").disabled=false;$("note9").textContent="";$("paths9").hidden=true;
    ((Tx = []),
      Rx.forEach((e) => e.circle.remove()),
      (Rx = []),
      zx(),
      Px(),
      Hx());
  }),
  ($(`loop`).onchange = () => Hx()));
touring.imports(route=>{
 imported9=route;$("share").disabled=true;Tx=[route.coords[0],route.coords.at(-1)];
 $("loop").checked=m(...Tx)<1;$("loop").disabled=true;
 history.replaceState(null,"",location.pathname+location.search);
 vx.fitBounds(l.default.latLngBounds(route.coords.map(([x,y])=>[y,x])).pad(.15));Px();Hx()
});
var Vx;
function Hx() {
  (clearTimeout(Vx), (Vx = window.setTimeout(Ux, 250)));
}
async function Ux() {
  let e = ++kx,
    t = $(`route-error`);
  if (
    ((t.hidden = !0),
    (Dx = null),
    Gx(),
    ($(`route-note`).hidden = !0),
    Tx.length < 2)
  ) {
    (Ox?.remove(), (Ox = null), ($(`route-stats`).hidden = !0));
    return;
  }
  let n = $(`loop`).checked,
    r = n ? [...Tx, Tx[0]] : Tx;
  try {
    let i = imported9??await Je(r);
    if (e !== kx) return;
    ((Dx = i),
      Ox?.remove(),
      (Ox = l.default
        .polyline(
          i.coords.map(([e, t]) => [t, e]),
          { color: `#f5c442`, weight: 5, opacity: 0.95 },
        )
        .addTo(vx)));
    let a = i.distance / 1e3;
    (($(`route-length`).textContent =
      a >= 1 ? `${a.toFixed(2)} km` : `${Math.round(i.distance)} m`),
      ($(`route-kind`).textContent = n ? `Circuit` : `A to B`),
      ($(`route-stats`).hidden = !1),
      a > _x
        ? ((t.textContent = `That's ${a.toFixed(1)} km. Browser builds are limited to ${_x} km: move the pins closer.`),
          (t.hidden = !1))
        : i.distance < 300 &&
          ((t.textContent = `Make the road at least 300 m long.`),
          (t.hidden = !1)));
    let o = $(`route-note`);
    if (
      ((o.hidden = !i.trimmed.length),
      (o.textContent = i.trimmed.length
        ? `Cut ${i.trimmed.length === 1 ? `a U-turn` : `${i.trimmed.length} U-turns`} out of the route (a pin on the far side of the road). Drag the pin onto the near side to keep it exact.`
        : ``),
      i.uturns.length && t.hidden)
    ) {
      let [e, n] = i.uturns[0];
      ((t.textContent = `The route turns back on itself near ${n.toFixed(5)}, ${e.toFixed(5)}, which builds a hairpin spike. Move or remove the pin there.`),
        (t.hidden = !1));
    }
    (Gx(), Wx(i));
  } catch (n) {
    if (e !== kx) return;
    ((t.textContent = `Couldn't route between those pins: ${n.message}`),
      (t.hidden = !1));
  }
}
async function Wx(e) {
  let t = e.coords[Math.floor(e.coords.length / 2)];
  try {
    let n = await Ze(t);
    if (((jx = { country: n.country, city: n.town }), Ax || Dx !== e)) return;
    let r = [n.road, n.town].filter(Boolean).join(`, `);
    r && ($(`name`).value = r.slice(0, 60));
  } catch {}
}
$(`name`).addEventListener(`input`, () => {
  ((Ax = !0), vS());
});
function Gx() {
 studio.estimate(Dx);
  let e = !!Dx && Dx.distance >= 300 && Dx.distance <= _x * 1e3 && !tS;
  $(`build`).disabled = !e;
}
var Kx = $(`search`),
  qx = $(`search-results`),
  Jx = [],
  Yx = -1,
  Xx = null,
  Zx;
function Qx() {
  ((qx.innerHTML = ``),
    Jx.forEach((e, t) => {
      let n = document.createElement(`li`);
      (n.setAttribute(`role`, `option`),
        n.setAttribute(`aria-selected`, String(t === Yx)),
        (n.innerHTML = `${eS(e.label)}<small>${eS(e.detail)}</small>`),
        (n.onmousedown = (t) => {
          (t.preventDefault(), $x(e));
        }),
        qx.append(n));
    }),
    (qx.hidden = Jx.length === 0));
}
function $x(e) {
  if (((qx.hidden = !0), (Kx.value = e.label), e.extent)) {
    let [t, n, r, i] = e.extent;
    vx.fitBounds(
      [
        [i, t],
        [n, r],
      ],
      { maxZoom: 16 },
    );
  } else vx.setView([e.lngLat[1], e.lngLat[0]], 15);
}
(Kx.addEventListener(`input`, () => {
  clearTimeout(Zx);
  let e = Kx.value.trim();
  e.length < 3
    ? ((Jx = []), Qx())
    : (Zx = window.setTimeout(async () => {
        (Xx?.abort(), (Xx = new AbortController()));
        let t = vx.getCenter();
        try {
          ((Jx = await Ye(e, [t.lng, t.lat], Xx.signal)),
            (Yx = Jx.length ? 0 : -1),
            Qx());
        } catch {}
      }, 250));
}),
  Kx.addEventListener(`keydown`, (e) => {
    if (e.key === `ArrowDown` || e.key === `ArrowUp`) {
      if ((e.preventDefault(), !Jx.length)) return;
      ((Yx = (Yx + (e.key === `ArrowDown` ? 1 : -1) + Jx.length) % Jx.length),
        Qx());
    } else
      e.key === `Enter` && Jx[Yx]
        ? $x(Jx[Yx])
        : e.key === `Escape` && (qx.hidden = !0);
  }),
  Kx.addEventListener(`blur`, () => setTimeout(() => (qx.hidden = !0), 150)));
function eS(e) {
  return e.replace(
    /[&<>"']/g,
    (e) =>
      ({ "&": `&amp;`, "<": `&lt;`, ">": `&gt;`, '"': `&quot;`, "'": `&#39;` })[
        e
      ],
  );
}
var tS = !1,
  nS = null,
  rS = null,
  iS = null;
function aS() {
  let e = (e) => Number($(e).value),
    t = $(`imagery`).value;
  return {
    brushes:brushes9.map(({mode,at})=>({mode,at})),name: $(`name`).value.trim() || `Real road`,
    widthOverride: e(`width`),
    corridor: e(`corridor`),
    wallOffset: e(`walls`),
    horizon: e(`horizon`),
    lineSmoothing: e(`lineSmoothing`),
    elevationSmoothing: e(`elevationSmoothing`),
    roadGrade: e(`roadGrade`),
    pitCount: Math.max(1, Math.min(24, Math.round(e(`pitCount`)))),
    vergeWidth: e(`vergeWidth`),
    banking:false, crown:0, terrainBank: $("terrainBank").checked,
    imageryZoom: t === `off` ? 0 : t === `ultra` ? 20 : t === `high` ? 19 : 18,
    textureSize: t === `ultra` ? 2048 : t === `high` ? 1024 : 512,
    trees: 1,
    guardRails: $(`guardRails`).checked,
    guidePosts: $(`guidePosts`).checked,
    buildings: $(`buildings`).value !== `off`,
    detectBuildings: $(`buildings`).value === `all`,
    roadSurface: $(`surface`).value,
    markings: $(`markings`).checked,
    sideStreets: $(`sideStreets`).checked,
    streetSigns: $(`streetSigns`).checked,
    landmarks: $(`landmarks`).checked,
    traceRoads: $(`traceRoads`).checked,
    kerbs: $(`kerbs`).checked,
    proceduralGround95: $("proceduralGround95").checked,
    worldgenProps95: $("worldgenProps95").checked,
    grassGeometry95: $("grassGeometry95").checked,
    grassBudget95: Number($("grassBudget95").value),
    vehicleEvidence95: [],
    detailShaders: $(`detailShaders`).checked,
    raceDress: $(`raceDress`).checked,
    sponsors: $(`sponsors`).value,
    noTrace: Rx.map((e) => ({ at: e.at, radius: Ix })),
  };
}
var oS = () => new Promise((e) => requestAnimationFrame(() => e()));
function sS(e, t) {
  (($(`progress-text`).textContent = e),
    t !== void 0 &&
      ($(`progress-bar`).style.width = `${Math.round(t * 100)}%`));
}
var cS = {
    "Fetching OpenStreetMap data": [0, 0.05],
    "Laying out the road": [0.05, 0.08],
    "Tracing the road in the aerial photos": [0.06, 0.08],
    "Fetching elevation": [0.08, 0.2],
    "Fetching aerial imagery": [0.2, 0.75],
    "Building road and terrain meshes": [0.75, 0.88],
    "Reading line markings from the aerial photos": [0.75, 0.8],
    "Placing scenery": [0.88, 0.9],
    "Writing track files": [0.9, 0.95],
    "Rendering preview": [0.95, 0.98],
    Done: [1, 1],
  },
  lS = Error(`Build worker unavailable`);
async function uS(e, t) {
  return hx(e, t, (s) => sS(s));
}

$(`build`).onclick = async () => {
  if (!Dx || tS) return;
  ((tS = !0), Gx());
  let e = $(`build-error`);
  let lastBuildStage = "Initializing build";
  ((e.hidden = !0),
    ($(`result`).hidden = !0),
    ($(`progress`).hidden = !1),
    rS?.dispose(),
    (rS = null));
  nS = null;
  $("coverage81").hidden=true;
  let t = aS(),
    n = async (e, t = 0) => {
      lastBuildStage = e;
      studio.check();
      let [n, r] = cS[e] ?? [0, 1];
      (sS(
        e === `Fetching aerial imagery` ? `${e} (${Math.round(t * 100)}%)` : e,
        n + (r - n) * t,
      ),
        await oS());
    };
  try {
    Lt.clear();
    const evidenceFile95=$("vehicleEvidence95").files[0];
    if(evidenceFile95){if(evidenceFile95.size>2000000)throw Error("Vehicle evidence exceeds 2 MB");t.vehicleEvidence95=worldgen95.readVehicleEvidence(JSON.parse(await evidenceFile95.text()));}
    let settings = await studio.begin();
    let e = $(`mapillaryToken`).value.trim();
    ap(e);
    let {
      result: r,
      chunkImages: i,
      usedImagery: a,
      usedDem: o,
      widthFallback: s,
      seen: c,
      seenError: l,
    } = await uS(
      {
        freewayLines:Dx.freewayLines,source:Dx.source,imported:!!imported9,lanes:Dx.lanes,coords: Dx.coords,
        roundabouts: Dx.roundabouts,
        opts: t,
        token: e,
        imagerySource: $(`imagerySource`).value,
        placeMeta: jx,
      },
      n,
    );
    (await n(`Rendering preview`),
      (rS = await Pf(
        $(`preview-canvas`),
        r.model,
        r.plan,
        i,
        r.previewTextures,
      )));
    await studio.prepare(
      rS,
      r,
      settings,
      { imagery: a, dem: o, options: t },
      n,
    );
    try {
      let e = await rS.snapshot(1024, 576);
      r.files[`${r.slug}/ui/preview.png`] = e;
    } catch {}
    if(e && r.plan.accuracy) r.plan.accuracy.mapillary={status:l?'unavailable':'queried',detections:c};
    await studio.save(rS, r, settings, Fe, n);
    const meshes=rS.records.filter(m=>m.userData.kind==="STRUCTURE").length;
    $("coverage81").textContent="V9.5 Regional · "+(settings.format===1?"AC output excludes crossing meshes":meshes+" structure meshes in GLB")+" · "+describe81(r.plan,r.plan.accuracy?.coverage);
    const details=r.plan.accuracy;
    const reg=details?.region;
    if(reg)$("coverage81").textContent+=" · "+reg.code+" / "+reg.name+" · "+reg.stopSigns+" OSM stop signs · "+reg.lampsEstimated+" estimated lamps";
    const st=details?.streetSurvey;
    if(st)$("coverage81").textContent+=" · "+st.mappedTrees+" mapped trees + "+st.canopyEstimates+" canopy estimates · Directly mapped features: "+st.sidewalkM+" m sidewalk, "+st.kerbM+" m curb, "+st.grassM2+" m² grass, "+st.manholes+" covers, "+st.drains+" drains. Missing data may leave gaps. Street fixture dimensions and gutter profiles are estimated.";
    if(details&&settings.format!==1)$("coverage81").textContent+=" · "+details.mappedBuildings+" mapped buildings"+(details.regionalBuildings?" ("+details.regionalBuildings+" SANDAG, EagleView/Pictometry)":"")+(details.terrainCorridor>details.requestedCorridor?" · terrain extended to "+details.terrainCorridor+" m":"");
    if(settings.buildings && !details?.mappedBuildings)$("coverage81").textContent+=" · No mapped buildings exported. Check coverage.";
    if(details?.estimatedWalkSamples)$("coverage81").textContent+=" · "+details.estimatedWalkSamples+" estimated sidewalk samples (sides and widths inferred).";
    const lr=r.plan.accuracy?.lidar;if(lr)$("coverage81").textContent+=" · LiDAR "+(lr.survey||lr.status)+" · "+lr.heights+" heights, "+lr.banks+" bank estimates";
    touring.chart(r.plan,rS);
    const jump=$("jump81");
    jump.hidden=!meshes;
    jump.onclick=()=>{
      const span=r.plan.crossings.find(c=>c.park)||r.plan.crossings[0],q=r.plan.samples;
      const eye=(idx,h)=>[q[idx].pos[0],q[idx].h+h,-q[idx].pos[1]];
      $("preview").hidden=false;rS.open();
      rS.view(eye(Math.max(0,span.a-12),1.5),eye(Math.min(q.length-1,span.a+8),2.3));
    };
    ((nS = r),
      fS(r, s, a, o),
      e &&
        $(`result-stats`).insertAdjacentHTML(
          `beforeend`,
          `<div><dt>Mapillary</dt><dd>${l ? eS(l) : `${c} objects`}</dd></div>`,
        ),
      await n(`Done`, 1),
      ($(`result`).hidden = !1));
  } catch (t) {
    (console.error("Map Maker 9.5 failed during", lastBuildStage, t),
      (e.textContent = `Build failed during ${lastBuildStage}: ${t?.message ?? String(t)}${t?.stack ? "\n" + t.stack : ""}`),
      (e.style.whiteSpace = "pre-wrap"),
      (e.style.overflowWrap = "anywhere"),
      (e.hidden = !1));
  } finally {
    studio.finish();
    ((tS = !1), ($(`progress`).hidden = !0), Gx());
  }
};
function fS(e, t, n, r) {
  let i = e.stats,
    a = [
      [
        `Length`,
        i.closed
          ? `${(i.length / 1e3).toFixed(2)} km`
          : `${(i.timedLength / 1e3).toFixed(2)} km timed, ${(i.length / 1e3).toFixed(2)} km with run-up and run-off`,
      ],
      [`Layout`, i.closed ? `Circuit` : `A to B`],
      [
        `Elevation`,
        `${Math.round(i.minElevation)}–${Math.round(i.maxElevation)} m${r.length ? ` (${[...r].map((e) => qt[e]).join(` + `)} bare-earth model)` : ``}`,
      ],
      [`Climb`, `${Math.round(i.climb)} m`],
      [`Avg width`, `${i.meanWidth.toFixed(1)} m${t ? ` (default)` : ``}`],
      [`Base tree sites`, i.trees.toLocaleString()],
      [
        `Buildings`,
        `${i.buildings.toLocaleString()}${i.buildingsDetected ? ` (${i.buildingsDetected} from imagery)` : ``}`,
      ],
      [
        `Imagery`,
        [...n].map((e) => Tt[e].label.replace(` Government`, ``)).join(` + `) ||
          `none`,
      ],
      [
        `Traced from photos`,
        `${Math.round(i.traced * 100)}% of the road, ${i.photoLines} lines${i.photoChunks ? `, ${i.photoChunks} photo-surfaced stretches` : ``}`,
      ],
      [
        `Side streets`,
        `${i.sideStreets.toLocaleString()} (${i.sideTraced} traced)`,
      ],
      [`Kerb & gutter`, `${(i.kerbMetres / 1e3).toFixed(2)} km`],
      [
        `Footpaths`,
        `${(i.footpathMetres / 1e3).toFixed(2)} km, ${i.driveways} driveways`,
      ],
      [`Signs`, `${i.streetSigns} street, ${i.signs} other`],
      [
        `Poles & lights`,
        `${i.poles} power poles, ${i.streetLights} street lights`,
      ],
      [`Guard rail`, `${Math.round(i.railMetres)} m`],
      ...(i.race
        ? [
            [
              `Race day`,
              `${i.race.barrierMetres.toLocaleString()} m of barriers${i.race.grandstand ? `, a grandstand` : ``}, ${i.race.spectators.toLocaleString()} spectators`,
            ],
          ]
        : []),
      ...(e.plan.accuracy?.proceduralGround ? [[`Ground surfaces`, `Procedural · ${Object.keys(e.plan.accuracy.proceduralGround.triangles).join(", ")}`],[`Ground evidence`, `${e.plan.accuracy.proceduralGround.mapped.toLocaleString()} mapped / ${e.plan.accuracy.proceduralGround.imagery.toLocaleString()} image-inferred / ${e.plan.accuracy.proceduralGround.fallback.toLocaleString()} fallback triangle samples`],[`Parked cars`, `${e.plan.accuracy.proceduralGround.parkedCars} placed from supplied evidence`]] : []),
      ...(e.plan.accuracy?.worldgen95 ? [[`Worldgen source`,eS(e.plan.accuracy.worldgen95.library)],[`Mapped worldgen props`,String(e.plan.accuracy.worldgen95.props)],[`Grass blades`,String(e.plan.accuracy.worldgen95.grassBlades)],[`Vehicle evidence`,`${e.plan.accuracy.worldgen95.carEvidence} accepted input / ${e.plan.accuracy.worldgen95.cars} placed / ${e.plan.accuracy.worldgen95.rejectedCars} clearance rejected / ${e.plan.accuracy.worldgen95.carBudgetRejected} triangle budget rejected`]]:[]),
      [`Triangles`, i.triangles.toLocaleString()],
    ];
  $(`result-stats`).innerHTML = a
    .map(([e, t]) => `<div><dt>${e}</dt><dd>${t}</dd></div>`)
    .join(``);
}
(($(`open-preview`).onclick = () => {
  rS && nS && (($(`preview`).hidden = !1), rS.open());
}),
  ($(`preview-close`).onclick = () => {
    (($(`preview`).hidden = !0), rS?.close());
  }),
  ($(`preview-drive`).onclick = () => rS?.toggleDrive()),
  document.addEventListener(`keydown`, (e) => {
    e.key === `Escape` && !$(`preview`).hidden && $(`preview-close`).click();
  }));
var pS = new Set(["brush9","paths9",`search`, `loop`, `name`, `mapillaryToken`]),
  mS = () =>
    [...document.querySelectorAll(`input[id], select[id]`)].filter(
      (e) => !pS.has(e.id) && e.type !== `password` && e.type !== "file",
    ),
  hS = (e) =>
    e instanceof HTMLInputElement && e.type === `checkbox`
      ? e.checked
        ? `1`
        : `0`
      : e.value,
  gS = new Map(mS().map((e) => [e.id, hS(e)])),
  _S = !0;
function vS() { if(imported9)return;
  if (_S) return;
  let e = {};
  for (let t of mS()) hS(t) !== gS.get(t.id) && (e[t.id] = hS(t));
  let t = lp({
    pins: Tx,
    loop: $(`loop`).checked,
    zones: Rx.map((e) => e.at),
    name: Ax ? $(`name`).value.trim() : ``,
    options: e,
  });
  history.replaceState(
    null,
    ``,
    t ? `#${t}` : location.pathname + location.search,
  );
  try {
    if(Tx.length)localStorage.setItem("mm81:last",t);
  } catch {}
}
function describe81(plan,coverage){
  const spans=plan.crossings||[];
  const unavailable=!coverage?.overpass&&!coverage?.vectorRoads&&!coverage?.localI15;
  return (unavailable?"Crossing data unavailable. Bridges and tunnels may be missing.":spans.length?spans.map(c=>(c.park||c.kind)+" · "+Math.round(c.length)+" m").join(" / "):"No mapped crossings detected.")+(coverage?.localI15?" · I-15 map included":"");
}
function yS() {
  let e = location.hash.length > 1 ? location.hash : ``;
  if (!e)
    try {
      const saved=localStorage.getItem("mm81:last")||localStorage.getItem("act:session")||"";
      if(up(saved).pins.length){
        const restore=$("restore81"); restore.hidden=false;
        restore.onclick=()=>{location.hash=saved;location.reload()};
      }
    } catch {
      e = ``;
    }
  let t = up(e);
  for (let e of mS()) {
    let n = t.options[e.id];
    n !== void 0 &&
      (e instanceof HTMLInputElement && e.type === `checkbox`
        ? (e.checked = n === `1`)
        : (e.value = n));
  }
  (($(`loop`).checked = t.loop),
    t.name && (($(`name`).value = t.name), (Ax = !0)),
    t.zones.forEach(Bx),
    (Tx = t.pins),
    Tx.length &&
      vx.fitBounds(
        l.default.latLngBounds(Tx.map(([e, t]) => [t, e])).pad(0.3),
      ));
}
(document.addEventListener(`change`, (e) => {
  e.target?.matches?.(`input[id], select[id]`) && vS();
}),
  ($(`share`).onclick = async () => {
    let e = $(`share`);
    try {
      (await navigator.clipboard.writeText(location.href),
        (e.textContent = `Link copied`));
    } catch {
      e.textContent = `Copy the address bar`;
    }
    setTimeout(() => (e.textContent = `Copy link`), 2e3);
  }),
  ($("test81").onclick=()=>{location.hash="r=-117.10859,32.74889;-117.10861,32.75401&n=test&o=surface:photo,imagery:ultra,corridor:50,sponsors:Sideways,lineSmoothing:2,elevationSmoothing:8";location.reload()}),
  yS(),
  (_S = !1),
  Px(),
  zx(),
  Tx.length >= 2 && Hx(),
  ($(`mapillaryToken`).value = ip()));
export { o as n, c as r, Ct as t };
