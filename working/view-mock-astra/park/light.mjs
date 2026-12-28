import{LIGHT_TEXT,SKIN_FRAGMENT,SKIN_VERTEX,builtMaterial,holdValues,lightBuiltIn,makeParkLight,paintAhead,skinOf,skinPicture,skinUniforms}from"./shared-JX45MZL5.mjs";import"./shared-7YWIDVSG.mjs";var GLOWS=-1,skinNumber=name=>name?skinOf(name).id:0,FACES=`
attribute float made;
varying vec3 parkAt;
void takeBox() {
	mat4 whole = modelMatrix * instanceMatrix;
	vec3 size = vec3(length(whole[0].xyz), length(whole[1].xyz), length(whole[2].xyz)), from = position * size;
	vec3 right = whole[0].xyz / size.x, up = whole[1].xyz / size.y, back = whole[2].xyz / size.z, way, over;
	vec2 off, half2;
	parkAt = (whole * vec4(position, 1.0)).xyz;
	if (abs(normal.y) > 0.5) { way = right; over = back; off = from.xz; half2 = size.xz * 0.5; }
	else if (abs(normal.z) > 0.5) { way = right; over = up; off = from.xy; half2 = size.xy * 0.5; }
	else { way = back; over = up; off = from.zy; half2 = size.zy * 0.5; }
	// a post, a rail or a brace has its grain the long way
	if (half2.y > half2.x * 3.0) { vec3 was = way; way = over; over = was; off = off.yx; half2 = half2.yx; }
	vec3 facing = normalize(cross(way, over));
	vec3 out3 = (whole * vec4(normal, 0.0)).xyz;
	if (dot(facing, out3) < 0.0) { facing = -facing; way = -way; off.x = -off.x; }
	skinSpot = vec2(dot(parkAt, way), dot(parkAt, over));
	skinOff = off;
	skinHalf = half2;
	skinAlong = vec4(way * 127.0, made);
	skinFacing = vec4(facing, fract(dot(whole[3].xyz, vec3(3.71, 7.13, 5.37))));
	skinAt = parkAt;
}
`,once=(text,mark,to)=>{if(text.split(mark).length!==2)throw new Error(`the program of a box must have ${mark} once`);return text.replace(mark,()=>to)};function skinBoxes(shader,uniforms,names){Object.assign(shader.uniforms,skinUniforms(names),uniforms);let start="void main() {",project="#include <project_vertex>",last="#include <colorspace_fragment>",vertex=SKIN_VERTEX.replace(/attribute [^\n]*\n/g,"").replace(/void takeSkin[\s\S]*$/,"");shader.vertexShader=once(once(shader.vertexShader,start,`${vertex}${FACES}${start}`),project,`${project}
	takeBox();`),shader.fragmentShader=once(once(shader.fragmentShader,start,`${SKIN_FRAGMENT}${LIGHT_TEXT}varying vec3 parkAt;
${start}`),last,`if (skinAlong.w > 0.5) gl_FragColor.rgb = skinned(gl_FragColor.rgb);
	if (skinAlong.w > -0.5) gl_FragColor.rgb = builtLit(gl_FragColor.rgb, parkAt);
	${last}`)}export{GLOWS,LIGHT_TEXT,builtMaterial,holdValues,lightBuiltIn,makeParkLight,paintAhead,skinBoxes,skinNumber,skinPicture};
