// ---- The light the park lies in ----
// Each park says itself where its lamps are and what throws shade. While none is on, the ground lies in the plain dusk of the empty light map.
// `fieldLight.uniforms` are the values of whichever park is on.
const fieldLight = (() => {
  const own = makeParkLight(), {mood} = own.uniforms;
  const uniforms = {lightMap:{value:own.uniforms.lightMap.value}, lightArea:{value:own.uniforms.lightArea.value}, mood};
  return {
    uniforms, mood,
    // The light of the park that is on, its `groundLight`; with none, the empty one.
    use(park) {
      uniforms.lightMap.value = (park ?? own.uniforms).lightMap.value;
    },
    // Everything solid under `root` that three draws with a program of its own lies in this light too. Steelwork sees to itself.
    layOn(root) {
      root.traverse(({material}) => {
        if (!material || material.transparent || material.isShaderMaterial || material.side===THREE.BackSide || material.userData.isLit) return;
        material.userData.isLit = true;
        material.onBeforeCompile = shader => lightBuiltIn(shader,uniforms);
        material.customProgramCacheKey = () => 'lit';
      });
    }
  };
})();
