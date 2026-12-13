all('dialog').forEach(dialog=>{
  select('.close',dialog).addEventListener('click',()=>dialog.close());
  dialog.addEventListener('click',e=>{
    if (e.target!==dialog) return;
    const r=dialog.getBoundingClientRect();
    if(e.clientX<r.left || e.clientX>r.right || e.clientY<r.top || e.clientY>r.bottom) dialog.close();
  });
});
// Each row represents a snapshot of a rolling deployment with two replicas.
// A replacement becomes ready before an old replica is removed.
const roll = select('#rollout');
const launcher = select('#try-quiz');
const container = select('#pods');
const state = select('#ready');
const wait = ms => new Promise(resolve=>setTimeout(resolve,ms));
let current=1;
function drawPods(releases,starting=false) {
  select('.stage').classList.toggle('surge',releases.length>2);
  container.replaceChildren(...releases.map((version,index)=>{
    const pending = starting && index===releases.length-1;
    const pod=document.createElement('div');
    pod.className='pod'+(version===2?' new':'')+(pending?' pending':'');
    pod.innerHTML='<svg class="ui" aria-hidden="true"><use href="icons/ui.svg#Box"></use></svg>'+
      '<span>Pod v'+version+'</span><small>'+(pending?'Starting':'Ready')+'</small>';
    return pod;
  }));
  const ready=releases.length-Number(starting);
  const stable=releases.length===2 && releases[0]===releases[1];
  state.textContent=stable ? ready+' ready · '+(releases[0]===2?'11':'10')+' questions' :
    ready+' ready'+(starting?' · 1 starting':' · updating');
}
drawPods([1,1]);
roll.addEventListener('click',async()=>{
  if (roll.disabled) return;
  const from=current;
  const to=from===1?2:1;
  roll.disabled=true;
  launcher.disabled=true;
  select('span',roll).textContent='Updating';
  for (const [versions,starting] of [
    [[from,from,to],true], [[from,from,to],false], [[from,to],false],
    [[from,to,to],true], [[from,to,to],false]
  ]) {
    drawPods(versions,starting);
    await wait(starting?1150:730);
  }
  current=to;
  drawPods([current,current]);
  roll.disabled=false;
  launcher.disabled=false;
  select('span',roll).textContent=to===2?'Roll back to v1':'Roll out v2';
  select('use',roll).setAttribute('href',to===2?'icons/ui.svg#RotateCcw':'icons/ui.svg#RefreshCw');
});
const bank=[["Workloads","Kubernetes mein app chalane ki sabse chhoti deployable unit kya hai?",["Node","Pod","Service","Deployment"],1,"Pod ke andar ek ya zyada containers chal sakte hain. Ek hi Pod ke containers network share karte hain."],["Scheduling","Naye Pod ke liye suitable node kaun chunta hai?",["kubelet","etcd","kube-scheduler","CoreDNS"],2,"Scheduler resources aur placement rules dekhta hai. Node chunne ke baad kubelet containers start karwata hai."],["Deployment","Deployment ki managed copies mein se ek Pod delete ho gaya. Kaun uski jagah naya Pod banwata hai?",["ReplicaSet controller","Service","ConfigMap","Ingress controller"],0,"ReplicaSet actual aur desired replicas compare karta hai. Ek copy kam ho to replacement Pod banwata hai."],["Networking","Service ka port 80 hai aur targetPort 8080 hai. Pod ke andar app kis port par sunegi?",["443","80","30080","8080"],3,"Client Service ke port 80 ko call karta hai. Service request ko backend ke targetPort 8080 par bhejti hai."],["Configuration","Website ka public title image rebuild kiye bina store karna hai. Kya use karoge?",["PersistentVolume","ConfigMap","RoleBinding","Namespace"],1,"ConfigMap normal settings aur chhoti files ke liye hai. Is lab ka HTML bhi ConfigMap mein hai."],["Troubleshooting","Pod Running hai lekin READY 0/1 hai. Sabse pehle kis command se events dekhoge?",["kubectl get ns","kubectl top nodes","kubectl describe pod NAME","kubectl get storageclass"],2,"Actual Pod ka naam lagao. Events mein readiness probe, port aur doosre errors ka reason mil sakta hai."],["Storage","Container restart hua, lekin Pod wahi hai. Uske emptyDir ka kya hoga?",["Files rahengi","Files turant delete hongi","Volume PVC ban jaayega","Data etcd mein chala jaayega"],0,"emptyDir ka lifetime Pod se juda hai. Pod hatne par uska data chala jaata hai."],["Availability","Har eligible node par ek log collector chahiye. Kya banaoge?",["Service","Deployment","Job","DaemonSet"],3,"DaemonSet har eligible node par Pod ki ek copy manage karta hai. Naya eligible node aane par wahan bhi Pod aata hai."],["Permissions","Sirf ek namespace mein Role ko ServiceAccount se kaun jodta hai?",["ClusterRole","RoleBinding","Secret","ResourceQuota"],1,"Role mein rules hote hain. RoleBinding un rules ko us namespace mein identity ke saath jodta hai."],["Rollout","Naya release galat hai. Pichhle saved Pod template par lautne ke liye kya chalaoge?",["kubectl rollout restart deploy/web","kubectl get rs","kubectl rollout undo deploy/web","kubectl scale deploy/web --replicas=2"],2,"Undo pichhla saved Pod template laata hai. Phir rollout status se verify karo. Database ka data isse restore nahi hota."],["Bonus · v2","Kaunsa change Deployment ki nayi revision banata hai?",["Pod template mein env badalna","Sirf replicas badhana","Service ka port badalna","Sirf logs padhna"],0,"Pod template badalne par rollout hota hai. Is lab mein RELEASE=v2 se yahi hua."]];
const quiz = select('#quiz');
const body = select('#quiz-body');
let question=0,score=0,total=10,choice=-1,checked=false;
function newQuiz(){
  question=score=0;
  total=current===1?10:11;
  select('#quiz-title').textContent='PodQuiz · v'+current+' · Hinglish';
  showQuestion();
}
launcher.addEventListener('click',()=>{
  quiz.showModal();
  newQuiz();
});
function focusQuestion(){
  quiz.scrollTop=0;
  select('h2',body).focus({preventScroll:true});
}
function showQuestion(){
  if (question>=total) {
    body.innerHTML='<h2 tabindex="-1">Quiz complete</h2><p class="result">'+score+' / '+total+
    '</p><p>'+ (score===total?'Sabhi answers sahi hain!':'Ek aur round mein apna score improve karein.')+
    '</p><div class="quiz-controls"><button class="text-link" type="button">Close quiz</button><button type="button" class="btn primary">Try again</button></div>';
    select('.text-link',body).onclick=()=>quiz.close();
    select('.btn',body).onclick=newQuiz;
    focusQuestion();
    return;
  }
  choice=-1;
  checked=false;
  const [topic,prompt,answers,right,reason]=bank[question];
  body.innerHTML='<div class="quiz-meta"><span>'+topic+'</span><span>Question '+(question+1)+' of '+total+
    '</span></div><div class="quiz-progress"><div style="width:'+((question+1)/total*100)+'%"></div></div>'+
    '<h2 tabindex="-1"></h2><div class="choices"></div><div role="status" class="feedback" hidden></div>'+
    '<div class="quiz-controls"><span>Score '+score+' / '+total+'</span><button class="btn primary" disabled type="button">Check answer</button></div>';
  select('h2',body).textContent=prompt;
  const action=select('.quiz-controls button',body);
  const choices=select('.choices',body);
  for(const [i,answer] of answers.entries()){
    const b=document.createElement('button');
    b.className='answer';
    b.type='button';
    b.setAttribute('aria-pressed','false');
    const letter=document.createElement('span');
    letter.textContent='ABCD'[i];
    b.append(letter,answer);
    choices.append(b);
    b.addEventListener('click',()=>{
      if (checked) return;
      choice=i;
      all('button',choices).forEach((v,j)=>v.setAttribute('aria-pressed',String(i===j)));
      action.disabled=false;
    });
  }
  action.onclick=()=>{
    if (checked) {question++;showQuestion();return}
    if (choice<0) return;
    checked=true;
    if(choice===right)score++;
    all('button',choices).forEach((b,i)=>{
      b.disabled=true;
      if(i===right)b.classList.add('correct');
      else if(i===choice)b.classList.add('wrong');
    });
    const fb=select('.feedback',body);
    const result=document.createElement('strong');
    result.textContent=choice===right?'Bilkul sahi!':'Sahi answer · '+answers[right];
    fb.hidden=false;
    fb.append(result,reason);
    select('.quiz-controls span',body).textContent='Score '+score+' / '+total;
    action.textContent=question+1===total?'See results':'Next question';
    action.scrollIntoView({block:'nearest'});
  };
  focusQuestion();
}
