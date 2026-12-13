from pathlib import Path
import json,subprocess,shutil,zipfile,tempfile,re,os
from html import escape as esc
root=Path(__file__).resolve().parent
os.chdir(root.parent)
d=Path('dist')
def save(name,txt):(d/name).write_text(txt)
def read(name):return (root/name).read_text()
def js(x):return json.dumps(x,ensure_ascii=False,indent=2)
labs=json.loads(subprocess.check_output(['node','-p','''JSON.stringify(require('./src/labs.cjs').map(p=>({...p,compute:p.compute.toString()})))''']))
for p in labs:
 k=p['key']
 incident=dict(zip(p['inputs'],p['incident']))
 recovery=dict(zip(p['inputs'],p['recovery']))
 model=read('runtime.js')+'\nconst controls='+js(p['inputs'])+',incident='+js(incident)+',recovery='+js(recovery)+';\n'+p['compute']+'\n'
 save('labs/'+k+'.js',model)
 cli=model+'''module.exports={run,controls,incident,recovery};
if(require.main===module){
 try{
  const path=process.argv[2];
  const inputs=path?JSON.parse(require('node:fs').readFileSync(path,'utf8')):incident;
  console.log(JSON.stringify(run(inputs),null,2));
 }catch(e){console.error(e.message);process.exitCode=1}
}'''
 tests='''const {run,controls,incident,recovery}=require('./run.cjs');
const assert=require('node:assert/strict');
assert.equal(run(incident).ok,false);
assert.equal(run(recovery).ok,true);
assert.throws(()=>run({}));
assert.throws(()=>run({...incident,unknown:1}));
for(const [name,[,lo,hi,step]] of Object.entries(controls)){
 for(const n of [lo,hi]){
   const v=run({...incident,[name]:n});
   assert.equal(typeof v.ok,'boolean');
   assert(!/NaN|Infinity/.test(JSON.stringify(v)));
   assert(v.bars.every(([,x,y])=>Number.isFinite(x)&&x>=0&&y>0));
 }
 assert.throws(()=>run({...incident,[name]:hi+step}));
}
console.log('All checks passed.');
'''
 readme='\n\n'.join(['# '+p['title'],p['task'],'## Run offline','Use Node.js 18 or later. No packages, API keys or cloud accounts are required.','    node run.cjs incident.json\n    node run.cjs recovery.json\n    node test.cjs','Edit a copy of a JSON file and pass it to run.cjs to compare results. Each decision represents simulated input.','## Inputs','\n'.join(f'- {a} — {name}, {lo} to {hi}, step {step}' for a,(name,lo,hi,step) in p['inputs'].items()),'## Assumptions',p['note'],f'[{p["ref"][0]}]({p["ref"][1]})','Satya Narayan Maheshwari · https://github.com/Shard2003'])
 archive=d/('labs/'+k+'.zip')
 with zipfile.ZipFile(archive,'w',zipfile.ZIP_DEFLATED) as z:
  for f,content in [('run.cjs',cli),('test.cjs',tests),('README.md',readme),('incident.json',js(incident)),('recovery.json',js(recovery))]:
   z.writestr(zipfile.ZipInfo(k+'/'+f),content,compress_type=zipfile.ZIP_DEFLATED)
 with tempfile.TemporaryDirectory() as td:
  with zipfile.ZipFile(archive) as z:z.extractall(td)
  folder=Path(td)/k
  subprocess.check_output(['node','test.cjs'],cwd=folder)
  for fixture in ['incident','recovery']:
   report=json.loads(subprocess.check_output(['node','run.cjs',fixture+'.json'],cwd=folder))
   assert report['ok']==(fixture=='recovery')
print(f'{len(labs)} extracted labs passed the fixture, range and validation tests.')

