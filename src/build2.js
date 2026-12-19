const fs=require('fs');
let t=fs.readFileSync('app2.template.html','utf8');
const eng=fs.readFileSync('engine.js','utf8');
const pz=JSON.parse(fs.readFileSync('puzzles_all.json','utf8')).map(p=>({id:p.id,level:p.level,kind:p.kind,sec:p.sec,title:p.title,tip:p.tip,rows:p.rows,target:p.target,cells:p.cells,d:p.d})).concat(JSON.parse(fs.readFileSync('puzzles_choice.json','utf8'))).concat(JSON.parse(fs.readFileSync('puzzles_choice2.json','utf8'))).concat(JSON.parse(fs.readFileSync('puzzles_choice3.json','utf8')));
const ls=JSON.parse(fs.readFileSync('lessons.json','utf8'));
const bot=fs.readFileSync('bot.js','utf8');t=t.replace('/*BOT*/',()=>bot);t=t.replace('/*MCTS*/',()=>fs.readFileSync('mcts.js','utf8'));t=t.replace('/*ENGINE*/',()=>eng).replace('/*PUZZLES*/',()=>JSON.stringify(pz)).replace('/*LESSONS*/',()=>JSON.stringify(ls));
fs.mkdirSync('dist',{recursive:true});fs.writeFileSync('dist/index2.html',t);console.log('built',t.length,'bytes');
