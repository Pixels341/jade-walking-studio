// The programs of the realistic picture (see photo.js). All of them draw one large triangle over the whole picture.

export const VERTEX = `precision highp float; in vec3 position; out vec2 uv; void main() { uv = position.xy * .5 + .5; gl_Position = vec4( position.xy, 0., 1. ); }`;

const HEAD = `precision highp float; precision highp int; precision highp sampler2D; in vec2 uv;
#define PI 3.14159265359
float grid(vec2 p) { return fract( 52.9829189 * fract( dot( p, vec2( .06711056, .00583715 ) ) ) ); }
#define look(a, b) textureLod( a, b, 0. )
float light(vec3 c) { return dot( c, vec3( .2126, .7152, .0722 ) ); }
`;

/** Where a point of the picture is, seen from the camera. eye: 1 / P00, 1 / P11, P02, P12. z: how far away along the view. */
const PLACE = `uniform vec4 eye; vec3 place(vec2 q, float z) { return vec3( ( q * 2. - 1. + eye.zw ) * eye.xy, -1. ) * z; }
vec2 onto(vec3 p) { return ( p.xy / eye.xy / -p.z - eye.zw ) * .5 + .5; }
`;

/** The game draws finished colors: made to fit the screen by "neutral" tone mapping. This gives back how bright things really were. The same sums are in photo.js for the tests. */
const BACK = `uniform float gain;
vec3 linear(vec3 c) { return mix( c / 12.92, pow( ( c + .055 ) / 1.055, vec3( 2.4 ) ), step( .04045, c ) ); }
vec3 back(vec3 s) {
  vec3 c = linear( s ); float top = max( c.r, max( c.g, c.b ) );
  if ( top > .76 ) { float n = min( top, .98715 ), peak = .0576 / ( 1. - n ) + .52, g = 1. - 1. / ( .15 * ( peak - n ) + 1. ); c = max( ( min( c, vec3( n ) ) - n * g ) / ( 1. - g ), 0. ) * peak / n; }
  float low = min( c.r, min( c.g, c.b ) ); return ( c + ( low < .04 ? sqrt( max( low, 0. ) / 6.25 ) - low : .04 ) ) / gain;
}
`;

/** Half the size (or a quarter): how far away everything is. */
export const DEPTH = `${HEAD} uniform sampler2D depth; uniform vec2 range; uniform float every; out float o;
void main() { ivec2 p = ivec2( gl_FragCoord.xy ) * int( every ); float d = texelFetch( depth, p, 0 ).r; o = d >= 1. ? 1e5 : range.x * range.y / ( range.y - d * ( range.y - range.x ) ); }`;

/**
 * How much of the sky a place can see (r), and whether something small stands between it and the sun (g); b: how far away it is.
 * After "Practical Realtime Strategies for Accurate Indirect Occlusion" (Jimenez and others, 2016): the horizon in a few directions.
 */
export const SHADE = `${HEAD}${PLACE} uniform sampler2D far; uniform vec2 px; uniform vec3 sun; uniform float reach, scale, touch, turns; out vec4 o;
vec3 at(vec2 q) { return place( q, look( far, q ).r ); }
void main() {
  float z = look( far, uv ).r; if ( z > 900. ) { o = vec4( 1., 0., z, 1. ); return; }
  vec3 p = place( uv, z ), l = at( uv - vec2( px.x, 0. ) ), r = at( uv + vec2( px.x, 0. ) ), d = at( uv - vec2( 0., px.y ) ), u = at( uv + vec2( 0., px.y ) );
  vec3 dx = abs( r.z - p.z ) < abs( p.z - l.z ) ? r - p : p - l, dy = abs( u.z - p.z ) < abs( p.z - d.z ) ? u - p : p - d;
  vec3 n = normalize( cross( dx, dy ) ), v = normalize( -p ); p += n * z * .0012; float a = grid( gl_FragCoord.xy ), b = grid( gl_FragCoord.yx + 37.3 );
  // near things: about the size of a hand up to an arm; far away more, because small gaps cannot be seen there
  float R = reach * ( 1. + z * .02 ), wide = min( R * scale / z, 96. ), seen = 0.;
  if ( wide < 1.2 ) seen = 1.; else {
    for ( float s = 0.; s < turns; s ++ ) {
      float phi = ( s + a ) / turns * PI; vec2 w = vec2( cos( phi ), sin( phi ) ); vec3 q = vec3( w, 0. ), side = q - dot( q, v ) * v, axis = normalize( cross( side, v ) ), m = n - axis * dot( n, axis );
      float len = length( m ), c = clamp( dot( m, v ) / max( len, 1e-4 ), 0., 1. ), k = sign( dot( side, m ) ) * acos( c ), l0 = cos( k + PI * .5 ), l1 = cos( k - PI * .5 ), h0 = l0, h1 = l1;
      for ( float j = 0.; j < 4.; j ++ ) {
        float t = ( j + b ) / 4.; vec2 off = w * ( t * t * wide + 1. ) * px; vec3 e0 = at( uv + off ) - p, e1 = at( uv - off ) - p; float d0 = length( e0 ), d1 = length( e1 );
        h0 = max( h0, mix( l0, dot( e0, v ) / d0, clamp( 1.6 - 1.6 * d0 / R, 0., 1. ) ) ); h1 = max( h1, mix( l1, dot( e1, v ) / d1, clamp( 1.6 - 1.6 * d1 / R, 0., 1. ) ) );
      }
      float a0 = -acos( clamp( h1, -1., 1. ) ), a1 = acos( clamp( h0, -1., 1. ) ), sn = sin( k ); a0 = k + clamp( a0 - k, -PI * .5, PI * .5 ); a1 = k + clamp( a1 - k, -PI * .5, PI * .5 );
      seen += len * ( c + 2. * a0 * sn - cos( 2. * a0 - k ) + c + 2. * a1 * sn - cos( 2. * a1 - k ) ) * .25;
    }
    seen = clamp( seen / turns, .02, 1. );
  }
  float hid = 0., toward = dot( n, sun );
  if ( touch > 0. && toward > .04 && z < 160. ) {
    float len = min( .16 + z * .022, 1.7 ), thick = .10 + z * .012; vec3 step = sun * len / 9.;
    for ( float j = 0.; j < 9.; j ++ ) { vec3 q = p + step * ( j + .25 + a * .75 ); if ( q.z > -.05 ) break; vec2 at = onto( q ); if ( at.x < 0. || at.y < 0. || at.x > 1. || at.y > 1. ) break; float gap = -q.z - look( far, at ).r; if ( gap > .004 + z * .0022 && gap < thick ) { hid = 1. - j / 11.; break; } }
    hid *= smoothstep( .04, .22, toward ) * ( 1. - smoothstep( 90., 160., z ) );
  }
  o = vec4( seen, hid, z, 1. );
}`;

/** Smooths the grain out of that, but not across edges. */
export const SMOOTH = `${HEAD} uniform sampler2D map; uniform vec2 way; out vec4 o;
void main() { vec4 c = look( map, uv ); float sum = 1.; vec2 s = c.rg; for ( float i = -4.; i < 4.5; i ++ ) { if ( i == 0. ) continue; vec4 q = look( map, uv + way * i ); float w = exp( -i * i * .09 ) * max( 0., 1. - abs( q.b - c.b ) / ( c.b * .022 + .006 ) ); s += q.rg * w; sum += w; } o = vec4( s / sum, c.b, 1. ); }`;

/** The bright picture, a half as large each time. first: the very bright points count less, or they would flicker. */
export const DOWN = `${HEAD}${BACK} uniform sampler2D map; uniform vec2 px; uniform float first; out vec4 o;
vec3 g(float x, float y) { vec3 c = look( map, uv + px * vec2( x, y ) ).rgb; return first > .5 ? back( c ) : c; }
vec3 four(vec3 a, vec3 b, vec3 c, vec3 d) { if ( first < .5 ) return ( a + b + c + d ) * .25; vec4 w = 1. / ( 1. + vec4( light( a ), light( b ), light( c ), light( d ) ) ); return ( a * w.x + b * w.y + c * w.z + d * w.w ) / dot( w, vec4( 1. ) ); }
void main() {
  vec3 a = g( -2., 2. ), b = g( 0., 2. ), c = g( 2., 2. ), d = g( -2., 0. ), e = g( 0., 0. ), f = g( 2., 0. ), h = g( -2., -2. ), i = g( 0., -2. ), j = g( 2., -2. ), k = g( -1., 1. ), l = g( 1., 1. ), m = g( -1., -1. ), n = g( 1., -1. );
  o = vec4( max( four( k, l, m, n ) * .5 + ( four( a, b, d, e ) + four( b, c, e, f ) + four( d, e, h, i ) + four( e, f, i, j ) ) * .125, 0. ), 1. );
}`;

/** And back up again: every size adds its own soft ring. */
export const UP = `${HEAD} uniform sampler2D map, fine; uniform vec2 px; uniform float part; out vec4 o;
vec3 g(float x, float y) { return look( map, uv + px * vec2( x, y ) ).rgb; }
void main() { vec3 s = g( 0., 0. ) * 4. + ( g( -1., 0. ) + g( 1., 0. ) + g( 0., -1. ) + g( 0., 1. ) ) * 2. + g( -1., -1. ) + g( 1., -1. ) + g( -1., 1. ) + g( 1., 1. ); o = vec4( mix( look( fine, uv ).rgb, s / 16., part ), 1. ); }`;

/** How the eye gets used to the light: one single point that follows the brightness of the picture, the middle more than the rim. */
export const EYE = `${HEAD} uniform sampler2D map, was; uniform float k; out vec4 o;
void main() { float s = 0., n = 0.; for ( float y = .5; y < 9.; y ++ ) for ( float x = .5; x < 16.; x ++ ) { vec2 q = vec2( x / 16., y / 9. ); float w = exp( -dot( q - .5, q - .5 ) * 5. ); s += log( light( look( map, q ).rgb ) + .004 ) * w; n += w; } float now = exp( s / n ), old = look( was, vec2( .5 ) ).r; o = vec4( old > 0. ? mix( old, now, k ) : now, 0., 0., 1. ); }`;

/** Rays: the light of the sky around the sun, drawn out away from it wherever nothing stands in between. */
export const RAYS = `${HEAD} uniform sampler2D far, map; uniform vec2 at; uniform float shape, first; out vec4 o;
float sky(vec2 q) { vec2 d = ( q - at ) * vec2( shape, 1. ); return look( far, q ).r > 900. ? exp( -dot( d, d ) * 14. ) : 0.; }
void main() { vec2 way = at - uv; way *= min( 1., .8 / length( way * vec2( shape, 1. ) ) ); float s = 0., n = 0., k = 1.; for ( float i = 0.; i < 12.; i ++ ) { vec2 q = clamp( uv + way * i / ( first > .5 ? 144. : 12. ), .002, .998 ); s += ( first > .5 ? sky( q ) : look( map, q ).r ) * k; n += k; if ( first < .5 ) k *= .93; } o = vec4( s / n, 0., 0., 1. ); }`;

/** Out of focus: how far each point is from being sharp (a), and the picture spread over that much. */
export const BLUR = `${HEAD}${BACK} uniform sampler2D map, far; uniform vec2 px; uniform float focus, open, most, sharp; out vec4 o;
float size(float z) { float d = z - focus; return clamp( sign( d ) * max( abs( d ) - sharp, 0. ) / z * open, -most, most ); }
void main() {
  float z = look( far, uv ).r, r = size( z ), n = 1.; vec3 s = back( look( map, uv ).rgb );
  // the golden angle: every point of the disc once
  for ( float i = 1.; i < 44.; i ++ ) { float t = sqrt( i / 44. ) * most, w = i * 2.39996; vec2 q = uv + vec2( cos( w ), sin( w ) ) * t * px; float y = size( look( far, q ).r ), k = smoothstep( t - 1., t + 1., abs( y ) ); if ( y > r ) k = min( k, smoothstep( t - 1., t + 1., abs( r ) * 1.6 ) ); s += back( look( map, q ).rgb ) * k; n += k; }
  o = vec4( s / n, smoothstep( .5, 2., max( abs( r ), 0. ) ) );
}`;

/** Everything together, and then film: soft shoulders for bright things, a little contrast, a trace of grain. */
export const FILM = `${HEAD}${PLACE}${BACK}
uniform sampler2D map, depth, shade, glow, adapt, rays, soft; uniform vec2 px, half2, range; uniform mat3 turn; uniform vec3 sun, sunlight, air; uniform vec4 fog; // density of the haze, height of the camera, how much of it, its share near the ground
uniform float dark, touch, shaded, bloom, bright, ray, blurred, crisp, grain, rim, time, warmth, film, large; uniform vec4 tone; out vec4 o; // tone: contrast, color, how much the eye adapts, sun in the haze
// AgX by Troy Sobotka, in the short form of Benjamin Wrensch: like film, very bright colors go towards white
vec3 agx(vec3 c) {
  c = mat3( .842479062253094, .0423282422610123, .0423756549057051, .0784335999999992, .878468636469772, .0784336, .0792237451477643, .0791661274605434, .879142973793104 ) * c;
  c = clamp( ( log2( max( c, 1e-10 ) ) + 12.47393 ) / 16.5, 0., 1. ); vec3 a = c * c, b = a * a;
  c = 15.5 * b * a - 40.14 * b * c + 31.96 * b - 6.868 * a * c + .4298 * a + .1191 * c - .00232;
  float l; c = pow( max( c, 0. ), vec3( tone.x ) ); l = light( c ); c = max( ( l + ( c - l ) * tone.y - .010 ) / .990, 0. );
  return clamp( mat3( 1.19687900512017, -.0528968517574562, -.0529716355144438, -.0980208811401368, 1.15190312990417, -.0980434501171241, -.0990297440797205, -.0989611768448433, 1.15107367264116 ) * c * 1.075, 0., 1. ); // white lamps are to be white
}
// the way the game shows its colors without film
vec3 neutral(vec3 c) { float x = min( c.r, min( c.g, c.b ) ); c -= x < .08 ? x - 6.25 * x * x : .04; float t = max( c.r, max( c.g, c.b ) ); if ( t > .76 ) { float n = 1. - .0576 / ( t - .52 ); c = mix( c * n / t, vec3( n ), 1. - 1. / ( .15 * ( t - n ) + 1. ) ); } return mix( c * 12.92, 1.055 * pow( max( c, 0. ), vec3( 1. / 2.4 ) ) - .055, step( .0031308, c ) ); }
// A picture drawn with fewer dots, enlarged: a soft curve through four points each way (Catmull-Rom), so that edges stay crisp. Five looks are enough, the corners hardly count.
vec3 bigger(vec2 q, vec2 n) {
  vec2 a = q * n, i = floor( a - .5 ) + .5, f = a - i, w0 = f * ( -.5 + f * ( 1. - .5 * f ) ), w1 = 1. + f * f * ( -2.5 + 1.5 * f ), w2 = f * ( .5 + f * ( 2. - 1.5 * f ) ), w3 = f * f * ( -.5 + .5 * f ), m = w1 + w2, x0 = ( i - 1. ) / n, x1 = ( i + w2 / m ) / n, x2 = ( i + 2. ) / n;
  float k0 = m.x * w0.y, k1 = w0.x * m.y, k2 = m.x * m.y, k3 = w3.x * m.y, k4 = m.x * w3.y;
  return ( look( map, vec2( x1.x, x0.y ) ).rgb * k0 + look( map, vec2( x0.x, x1.y ) ).rgb * k1 + look( map, x1 ).rgb * k2 + look( map, vec2( x2.x, x1.y ) ).rgb * k3 + look( map, vec2( x1.x, x2.y ) ).rgb * k4 ) / ( k0 + k1 + k2 + k3 + k4 );
}
void main() {
  ivec2 last = textureSize( map, 0 ) - 1, p = large > .5 ? min( ivec2( uv * vec2( last + 1 ) ), last ) : ivec2( gl_FragCoord.xy ); vec3 c = large > .5 ? clamp( bigger( uv, vec2( last + 1 ) ), 0., 1. ) : texelFetch( map, p, 0 ).rgb;
  // a little sharper, but never beyond the brightest and darkest neighbour
  if ( crisp > 0. ) { vec3 a = texelFetch( map, clamp( p + ivec2( 0, 1 ), ivec2( 0 ), last ), 0 ).rgb, b = texelFetch( map, clamp( p - ivec2( 0, 1 ), ivec2( 0 ), last ), 0 ).rgb, d = texelFetch( map, clamp( p + ivec2( 1, 0 ), ivec2( 0 ), last ), 0 ).rgb, e = texelFetch( map, clamp( p - ivec2( 1, 0 ), ivec2( 0 ), last ), 0 ).rgb;
    vec3 lo = min( c, min( min( a, b ), min( d, e ) ) ), hi = max( c, max( max( a, b ), max( d, e ) ) ), k = sqrt( clamp( min( lo, 1. - hi ) / max( hi, 1e-3 ), 0., 1. ) ) * -.19 * crisp; c = clamp( ( ( a + b + d + e ) * k + c ) / ( 1. + 4. * k ), lo, hi ); }
  c = back( c ); float d = texelFetch( depth, p, 0 ).r, z = d >= 1. ? 1e5 : range.x * range.y / ( range.y - d * ( range.y - range.x ) );
  vec3 at = place( uv, z ), ahead = turn * normalize( at ); float far = d >= 1. ? 1500. : length( at );
  if ( d < 1. && shaded > 0. ) {
    // the four nearest points of the smaller picture, those at the same distance most
    vec2 q = uv / half2 - .5, f = fract( q ); vec2 b = ( floor( q ) + .5 ) * half2; vec4 w = vec4( ( 1. - f.x ) * ( 1. - f.y ), f.x * ( 1. - f.y ), ( 1. - f.x ) * f.y, f.x * f.y ); vec3 s0 = look( shade, b ).rgb, s1 = look( shade, b + vec2( half2.x, 0. ) ).rgb, s2 = look( shade, b + vec2( 0., half2.y ) ).rgb, s3 = look( shade, b + half2 ).rgb;
    w *= 1. / ( .0008 + abs( vec4( s0.b, s1.b, s2.b, s3.b ) - z ) / z ); vec2 s = ( s0.rg * w.x + s1.rg * w.y + s2.rg * w.z + s3.rg * w.w ) / ( w.x + w.y + w.z + w.w );
    float l = light( c ), away = exp( -far * .0035 ); s.r = mix( 1., pow( s.r, dark ), away * ( 1. - smoothstep( 1.6, 4., l ) ) );
    // light bounces between bright things, so their corners are less dark and keep their color
    vec3 t = clamp( c * .9, 0., .9 ), m = max( vec3( s.r ), ( ( s.r * ( 2.0404 * t - .3324 ) + ( -4.7951 * t + .6417 ) ) * s.r + ( 2.7552 * t + .6903 ) ) * s.r );
    c *= m * ( 1. - s.g * touch * smoothstep( .015, .16, l ) );
  }
  if ( blurred > 0. ) { vec4 b = look( soft, uv ); c = mix( c, b.rgb, b.a * blurred ); }
  // air: it glows towards the sun, and lies thicker in the valleys
  if ( fog.z > 0. ) {
    float to = dot( ahead, sun ), g = .72, hg = ( 1. - g * g ) / pow( 1. + g * g - 2. * g * to, 1.5 ), run = far; float up = ahead.y * run, thin = 1. / 34., low = exp( -max( fog.y, 0. ) * thin ) * ( abs( up * thin ) > .001 ? ( 1. - exp( -max( up * thin, -6. ) ) ) / ( up * thin ) : 1. );
    float a = 1. - exp( -run * fog.x * ( .35 + fog.w * low ) ); a *= d >= 1. ? .10 : 1.; c = mix( c, air + sunlight * ( hg * tone.w ), a * fog.z );
    if ( d >= 1. && to > 0. ) c += sunlight * ( pow( to, 260. ) * .10 + pow( to, 2600. ) * .9 ) * fog.z; // the sun is far brighter than a screen: a veil of light around it
  }
  if ( ray > 0. ) c += sunlight * look( rays, uv ).r * ray;
  c = mix( c, look( glow, uv ).rgb, bloom );
  c *= gain * bright * ( film > .5 ? pow( clamp( .20 / look( adapt, vec2( .5 ) ).r, .25, 6. ), tone.z ) : 1. );
  vec2 e = uv - .5; c *= 1. - rim * smoothstep( .16, .62, dot( e, e ) * 1.25 ); c *= mix( vec3( 1. ), vec3( 1.035, 1., .955 ), warmth );
  c = film > .5 ? agx( c ) : neutral( c ); // both give colors for the screen
  float r = fract( sin( dot( gl_FragCoord.xy + fract( time ) * 61.7, vec2( 12.9898, 78.233 ) ) ) * 43758.5453 ) - .5, l = light( c ); c += r * ( .004 + grain * ( 1. - l ) * sqrt( l + .02 ) );
  o = vec4( clamp( c, 0., 1. ), 1. );
}`;
