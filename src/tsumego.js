// Life-and-death solver with Benson pruning. Kill problems: Black to move, capture the white target group.
const E=require('./engine.js');const N=9,B=1,W=2;
const NB=[];for(let i=0;i<81;i++){const x=i%N,y=(i/N)|0,r=[];if(x>0)r.push(i-1);if(x<8)r.push(i+1);if(y>0)r.push(i-9);if(y<8)r.push(i+9);NB.push(r);}
// Benson: true if some white chain is unconditionally alive
function whiteAlive(b,tg){
  const chain=new Int16Array(81).fill(-1);const chains=[];
  for(let i=0;i<81;i++)if(b[i]===W&&chain[i]<0){const id=chains.length;const st=[i];chain[i]=id;for(let k=0;k<st.length;k++)for(const n of NB[st[k]])if(b[n]===W&&chain[n]<0){chain[n]=id;st.push(n);}chains.push(st);}
  if(!chains.length)return false;
  const reg=new Int16Array(81).fill(-1);const regs=[];
  for(let i=0;i<81;i++)if(b[i]!==W&&reg[i]<0){const id=regs.length;const st=[i];reg[i]=id;for(let k=0;k<st.length;k++)for(const n of NB[st[k]])if(b[n]!==W&&reg[n]<0){reg[n]=id;st.push(n);}regs.push(st);}
  // adjacency and vitality
  const adj=regs.map(r=>{const s=new Set();r.forEach(p=>NB[p].forEach(n=>{if(b[n]===W)s.add(chain[n]);}));return s;});
  const vital=regs.map((r,ri)=>{const v=new Set();adj[ri].forEach(c=>{let ok=true;for(const p of r){if(b[p]===0){let a=false;for(const n of NB[p])if(b[n]===W&&chain[n]===c){a=true;break;}if(!a){ok=false;break;}}}if(ok)v.add(c);});return v;});
  const aliveC=new Set(chains.map((_,i)=>i)),aliveR=new Set(regs.map((_,i)=>i));
  let ch=true;
  while(ch){ch=false;
    for(const c of [...aliveC]){let n=0;aliveR.forEach(r=>{if(vital[r].has(c))n++;});if(n<2){aliveC.delete(c);ch=true;}}
    for(const r of [...aliveR]){for(const c of adj[r])if(!aliveC.has(c)){aliveR.delete(r);ch=true;break;}}
  }
  if(!tg)return aliveC.size>0;
  return tg.every(t=>b[t]===W&&aliveC.has(chain[t]));
}
function makeKill({rows,cells,target,limitMs}){
  const st=E.parse(rows);const tg=target.map(t=>t[1]*N+t[0]);
  const cellSet=new Set(cells);const deadline=limitMs?Date.now()+limitMs:0;let nodes=0;
  const captured=b=>tg.some(t=>b[t]!==W);
  const key=(s,d,t)=>t+d+':'+s.ko+':'+Buffer.from(s.b).toString('latin1');
  const memoB=new Map(),memoW=new Map();
  function tlibs(b){let m=0;tg.forEach(t=>{if(b[t]===W){const l=E.group(b,t).libs;if(l>m)m=l;}});return m;}
  function dist(c){let m=99;tg.forEach(t=>{const d=Math.max(Math.abs(t%N-c%N),Math.abs(((t/N)|0)-((c/N)|0)));if(d<m)m=d;});return m;}
  function blackWin(s,d){ // black to move
    if(captured(s.b))return true;if(d<=0)return false;
    if(deadline&&++nodes%2000===0&&Date.now()>deadline)throw new Error('timeout');
    if(whiteAlive(s.b,tg))return false;
    const k=key(s,d,'b');if(memoB.has(k))return memoB.get(k);
    let res=false;const ms=bMoves(s);
    for(const m of ms){const s2=E.play(s,m,B);if(!s2)continue;if(captured(s2.b)){res=true;break;}if(d>1&&whiteLoses(s2,d-1)){res=true;break;}}
    memoB.set(k,res);return res;}
  function whiteLoses(s,d){ // white to move; true if black still wins
    const k=key(s,d,'w');if(memoW.has(k))return memoW.get(k);
    if(whiteAlive(s.b,tg)){memoW.set(k,false);return false;}
    let res=true;const ms=wMoves(s);
    for(const m of ms){const s2=m<0?{b:s.b,ko:-1}:E.play(s,m,W);if(!s2)continue;if(!blackWin(s2,d)){res=false;break;}}
    memoW.set(k,res);return res;}
  function bMoves(s){const o=[];cells.forEach(c=>{if(!s.b[c])o.push(c);});o.sort((a,b)=>dist(a)-dist(b));return o;}
  function wMoves(s){const sc=[];cells.forEach(c=>{if(s.b[c])return;const s2=E.play(s,c,W);if(!s2)return;sc.push([c,-tlibs(s2.b)*10+dist(c)]);});sc.sort((a,b)=>a[1]-b[1]);const o=sc.map(x=>x[0]);o.push(-1);return o;}
  function minDepth(s,max){for(let d=1;d<=max;d++)if(blackWin(s,d))return d;return 0;}
  function winningMoves(s,d){const w=[];for(const m of bMoves(s)){const s2=E.play(s,m,B);if(!s2)continue;if(captured(s2.b)||(d>1&&whiteLoses(s2,d-1)))w.push(m);}return w;}
  return {start:st,minDepth,winningMoves,blackWin,captured,whiteLoses};
}
module.exports={makeKill,whiteAlive};
if(require.main===module){
  const P=require('./puzzles_all.json');let bad=0;const t0=Date.now();
  for(const p of P){const k=makeKill({rows:p.rows,cells:p.cells,target:p.target,limitMs:20000});let d,w;const t=Date.now();try{d=k.minDepth(k.start,p.d);w=k.winningMoves(k.start,d);}catch(e){console.log(p.id,'timeout');bad++;continue;}
    const E2=require('./engine.js');const s=E2.makeSolver({rows:p.rows,cells:p.cells,target:p.target});const d0=s.minDepth(s.start,p.d);const w0=s.winningMoves(s.start,d0);
    const ok=d===d0&&w.length===w0.length&&w.every(x=>w0.includes(x));if(!ok){bad++;console.log(p.id,p.kind,'MISMATCH new',d,w,'old',d0,w0);}
    else if(Date.now()-t>1500)console.log(p.id,'slow',Date.now()-t);}
  console.log('mismatches',bad,'of',P.length,Date.now()-t0,'ms');}
