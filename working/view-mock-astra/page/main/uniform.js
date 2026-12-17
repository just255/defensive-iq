function uniform(parent,batter=false) {
  const body=group(parent);
  const {cloth,navy,ivory,gold}=kit, piping=batter?navy:kit.trim, shirt=batter?kit.oxblood:cloth;
  const jersey=group(body);
  form(jersey,shirt,[[.125,.15,.118],[.24,.173,.124],
    [.29,.159,.124],[.53,.187,.139],[.82,.219,.148],[.985,.229,.12],[1.08,.145,.10],[1.11,.06,.068]]);
  form(jersey,piping,[[.106,.166,.14],[.19,.164,.13]]);
  form(jersey,cloth,[[-.136,.10,.079],[-.07,.155,.112],[.025,.177,.138],[.11,.166,.139]]);
  block(jersey,gold,.061,.052,.014,0,.15,.137);
  form(jersey,piping,[[1.025,.116,.115],[1.108,.086,.092]]);
  oval(jersey,kit.skin,.085,.18,.087,0,1.135,.003);
  cord(jersey,batter?ivory:kit.green,.008,[0,.19,.135],[0,.68,.146],[0,.98,.126],[-.09,1.068,.089]);
  oval(jersey,gold,.038,.073,.009,.108,.744,.13);
  const head=face(body,batter);
  const limbs=[-1,1].map(s=>{
    const thigh=group(body), shin=group(body), shoe=group(body);
    const upper=group(body), fore=group(body);
    // Rounded caps overlap the adjacent garment even at full flexion.
    form(thigh,cloth,[[-.205,0],[-.185,.048,.052],[-.12,.08,.098],[0,.106,.126],
      [.17,.112,.12],[.44,.099,.11],[.87,.077,.083],[1,.076,.078],[1.09,.058]]);
    cord(thigh,batter?kit.oxblood:piping,.009,[s*.105,.09,0],[s*.109,.25,0],[s*.078,.91,0]);
    form(shin,cloth,[[-.212,0],[-.195,.034],[-.155,.059],[-.105,.076],[-.04,.083],
      [.02,.084],[.087,.081],[.19,.088],[.23,.08],[.26,.09],[.32,.083],[.34,.068]]);
    form(shin,piping,[[0,.068],[.38,.077],[.78,.049],[batter?1.07:1.23,.045]]);
    form(shin,batter?kit.red:gold,[[.42,.075],[.475,.072]]);
    if (batter) cleat(shoe);
    else {
      oval(shoe,piping,.05,.084,.05,0,.066,0);
      oval(shoe,kit.shoe,.078,.07,.148,0,-.012,.045);
      form(shoe,piping,[[-.082,0,0,.042],[-.081,.065,.136,.042],
        [-.07,.078,.151,.042],[-.05,.081,.154,.042],[-.036,.069,.136,.042]]);
      oval(shoe,ivory,.082,.012,.146,0,-.04,.041);
    }
    if (batter) {
      oval(upper,shirt,.091,.253,.101,0,.03,0);
      form(upper,piping,[[.32,.08],[.66,.076],[1.06,.062]]);
      form(upper,shirt,[[-.1,.088],[.28,.11],[.63,.093],[.72,.093]]);
      oval(fore,piping,.062,.161,.063,0,.002,0);
    } else {
      form(upper,shirt,[[-.38,0],[-.35,.042],[-.27,.072],[-.16,.092],[0,.103],
        [.28,.11],[.63,.093],[.72,.093],[.735,.069]]);
      form(upper,piping,[[.32,.08],[.66,.076],[1.03,.061]]);
      form(fore,piping,[[-.235,0],[-.215,.027],[-.165,.048],[-.09,.061],
        [0,.066],[.082,.066],[.09,.058]]);
    }
    form(upper,batter?ivory:piping,[[.58,.098],[.673,.097]]);
    form(upper,gold,[[.524,.099],[.559,.099]]);
    form(fore,batter?navy:kit.skin,[[0,.061],[.23,.062],[.72,.043],[1,.034]]);
    form(fore,batter?kit.red:piping,[[.74,.048],[.93,.044]]);
    const hand = batter ? battingGlove(body,s) : s===1 ? mitt(body) : group(body);
    if(!batter && s===-1) {
      oval(hand,kit.skin,.043,.077,.033,0,.064,.004);
      oval(hand,kit.skin,.036,.04,.035,0,.002,0);
      oval(hand,kit.skin,.031,.022,.026,0,.116,0);
    }
    return {thigh,shin,shoe,upper,fore,hand};
  });
  return {body,jersey,head,limbs};
}
