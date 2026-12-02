const fs=require('fs');
let s=fs.readFileSync('output/bf-mobile/check-layout.cli.js','utf8');
s=s.replace("['before','event']","['before']").split('\n').filter(l=>!l.includes('context.route(')).join('\n').replaceAll('local-','production-');
s=s.replace('const first=await tab.evaluate(measure);',"const reject=tab.getByRole('button',{name:'RECHAZAR',exact:true});if(await reject.isVisible())await reject.click();const first=await tab.evaluate(measure);");
fs.writeFileSync('output/bf-mobile/check-production.cli.js',s);
fs.writeFileSync('output/bf-mobile/runtime-inventory.cjs',fs.readFileSync('output/public-access-fix/runtime-inventory.cjs','utf8').replaceAll('output/public-access-fix/','output/bf-mobile/'));
