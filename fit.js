/* Find parts by forklift model. Uses DATA, hits, shown, row(), more(), askBtn(), mail() from the page. */
(function(){
let FITS=null;
const $fb=document.getElementById('fb'), $fm=document.getElementById('fm'), $ff=document.getElementById('ff'), $dl=document.getElementById('fmlist');
async function loadFits(){
  if(FITS) return FITS;
  FITS=await fetch('fits.json').then(r=>r.json());
  $fb.innerHTML='<option value="">Choose brand</option>'+Object.keys(FITS).map(b=>`<option>${esc(b)}</option>`).join('');
  return FITS;
}
function sugg(){
  const b=$fb.value; $dl.innerHTML=b&&FITS[b]?FITS[b].s.map(s=>`<option value="${esc(s)}">`).join(''):'';
  $fm.placeholder=({Toyota:'e.g. 8FGU25, 7FBCU15',Komatsu:'e.g. FG25T-16',TCM:'e.g. FD25T6',Mitsubishi:'e.g. FG25N',Nissan:'e.g. engine K21',Hyster:'e.g. H2.5TX',Yale:'e.g. GDP30',Heli:'e.g. CPCD30',Linde:'e.g. H25D 351'})[b]||'Model, e.g. FD25';
}
function qparse(q){
  const s=q.toUpperCase().replace(/\s+/g,'');
  const gm=s.match(/-(\d{1,2})$/), gen=gm?+gm[1]:null;
  const s2=gm?s.slice(0,-gm[0].length):s;
  const m=s2.match(/^(\d?[A-Z]{1,5})(\d+(?:\.\d+)?)?/);
  const series=m?m[1]:'', cap=m&&m[2]?parseFloat(m[2]):null;
  const cands=[series]; let t=series;
  while(t.replace(/^\d/,'').length>2 && /[UCAJKEMTHN]$/.test(t)){t=t.slice(0,-1);cands.push(t)}
  return {full:s.replace(/[^A-Z0-9]/g,''), raw:s2.replace(/[^A-Z0-9]/g,''), cands, cap, gen};
}
function score(e,Q){
  const se=e[1];
  if(se[0]==='='){const c=se.slice(1); if(c===Q.full||c===Q.raw) return 100; if(Q.raw.length>=4&&c.startsWith(Q.raw)) return 55; return 0;}
  const ci=Q.cands.indexOf(se); if(ci<0) return 0;
  let s=90-ci*8; const lo=e[2], hi=e[3], g=e[4];
  if(Q.cap!=null){
    if(lo==null) s-=20;
    else if(Q.cap<lo-0.01||Q.cap>hi+0.01) return 0;
    else if(Q.cap===lo||Q.cap===hi) s+=3;
  } else s-=10;
  if(Q.gen!=null&&g){ if(!g.includes(Q.gen)) return 0; s+=5; }
  return s;
}
async function find(){
  const brand=$fb.value, model=$fm.value.trim();
  if(!brand||model.length<2){ (brand?$fm:$fb).focus(); return; }
  document.getElementById('idle').style.display='none';
  const st=document.getElementById('status'), res=document.getElementById('results');
  res.innerHTML=''; st.innerHTML='<p class="hint">Loading parts…</p>';
  await Promise.all([load(),loadFits()]);
  const Q=qparse(model), best=new Map();
  for(const e of FITS[brand].e){const s=score(e,Q); if(s>(best.get(e[0])||0)) best.set(e[0],s);}
  hits=[...best.entries()].sort((a,b)=>b[1]-a[1]||(DATA[a[0]].k||'').localeCompare(DATA[b[0]].k||'')).map(([i])=>DATA[i]);
  $q.value=''; $b.value='';
  renderFit(brand,model);
  st.scrollIntoView({behavior:'smooth',block:'start'});
}
function renderFit(brand,model){
  const st=document.getElementById('status'), res=document.getElementById('results'), label=`${brand} ${model.toUpperCase()}`;
  shown=0; st.innerHTML='';
  const bar=`<div class="bar"><button class="back" type="button" onclick="reset()">&larr; Back to all parts</button><button class="chip" type="button" onclick="document.getElementById('fm').focus()">${esc(label)} <span>&times;</span></button></div>`;
  const ask=`<div class="ask"><span>Need a part for your <b>${esc(label)}</b> that isn't listed? Send us the serial number and we'll find it.</span>${askBtn(label+' part')}</div>`;
  if(!hits.length){
    st.innerHTML=bar+`<div class="notice" style="margin-top:16px"><h2>We can still get parts for your ${esc(label)}</h2>
    <p>We don't have parts listed online for this model yet, but our online list is only part of what we supply. Send us the model and serial number and we'll quote within 24 hours, or call 239-999-7001.</p>
    <div class="actions">${askBtn(label+' part')}<a class="btn alt" href="${mail(label)}" target="_top">Email us instead</a></div></div>`;
    return;
  }
  res.innerHTML=bar+ask+`<p class="count"><b>${hits.length.toLocaleString()}</b> part${hits.length>1?'s':''} listed for <b>${esc(label)}</b>. Parts can change by serial number, so include yours when you request a quote. Prices on request.</p>
  <table class="res"><thead><tr><th class="c-im"></th><th class="c-pn">Part number</th><th class="c-ds">Description</th><th>Brand / fits</th><th class="c-act"></th></tr></thead><tbody id="g"></tbody></table><div class="more" id="m"></div>`;
  more();
}
document.getElementById('fopen').addEventListener('click',()=>{const p=document.getElementById('fpanel');p.hidden=!p.hidden;if(!p.hidden){loadFits().then(()=>$fb.focus());load().catch(()=>{})}});
$fb.addEventListener('change',()=>{sugg();$fm.focus()});
$ff.addEventListener('submit',e=>{e.preventDefault();find();$fm.blur()});
})();
