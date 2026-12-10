// Copie unique luxvisual-nc-print -> luxvisual-nc (miroir). À SUPPRIMER avant la bascule de l'appli.
// Dépôt public : n'afficher que des compteurs, jamais le contenu.
const base=p=>`https://firestore.googleapis.com/v1/projects/${p}/databases/(default)/documents`;
const SRC=base('luxvisual-nc-print'), DST=base('luxvisual-nc');
async function list(root,col){
  const out=new Map();let tok='';
  do{
    const r=await fetch(`${root}/${col}?pageSize=300${tok?'&pageToken='+encodeURIComponent(tok):''}`);
    if(!r.ok)throw new Error(`lecture ${col} ${r.status}`);
    const j=await r.json();
    for(const d of j.documents||[])out.set(d.name.split('/').pop(),d.fields||{});
    tok=j.nextPageToken||'';
  }while(tok);
  return out;
}
const canon=v=>Array.isArray(v)?v.map(canon):v&&typeof v==='object'?Object.fromEntries(Object.keys(v).sort().map(k=>[k,canon(v[k])])):v;
const same=(a,b)=>JSON.stringify(canon(a))===JSON.stringify(canon(b));
for(const col of ['nc_print','nc_print_cmd']){
  const src=await list(SRC,col);
  if(!src.size)throw new Error(`${col} : source vide, arrêt`);
  const before=await list(DST,col);
  for(const [id,fields] of src){
    const r=await fetch(`${DST}/${col}/${encodeURIComponent(id)}`,{method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify({fields})});
    if(!r.ok)throw new Error(`écriture ${col} ${r.status}`);
  }
  for(const id of before.keys())if(!src.has(id)){
    const r=await fetch(`${DST}/${col}/${encodeURIComponent(id)}`,{method:'DELETE'});
    if(!r.ok)throw new Error(`suppression ${col} ${r.status}`);
  }
  const after=await list(DST,col);
  const diff=[...src].filter(([id,f])=>!after.has(id)||!same(f,after.get(id))).length;
  console.log(`${col} : source ${src.size}, destination ${after.size}, écarts ${diff}`);
  if(diff||after.size!==src.size)process.exit(1);
}
// recopie avant bascule 2026-12-10 18h
