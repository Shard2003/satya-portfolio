'use strict';
// Each model is also shipped as a dependency-free, offline Node CLI.
module.exports=[
{
 key:'openshift-canary',title:'OpenShift canary releases',group:'Delivery',
 icons:'openshift prometheus argocd',flow:['Route weights','Error budget','Release decision'],
 summary:'Split traffic between two services and find the highest canary share within an error budget.',
 task:'A checkout release fails more often than the stable version. Shift as much traffic as possible without crossing 0.5% combined errors.',
 note:'The request mix follows relative route weights with fixed error rates. Retries, sticky sessions and small samples can change observed results.',
 ref:['Red Hat · Deployment traffic','https://docs.redhat.com/en/documentation/openshift_container_platform/4.2/html/applications/deployments'],
 inputs:{stable:['Stable weight',0,256,1],canary:['Canary weight',0,256,1],baseline:['Stable error %',0,5,.05],candidate:['Canary error %',0,10,.05]},
 incident:[80,20,.1,4],recovery:[90,10,.1,4],
 compute:function evaluate({stable,canary,baseline,candidate}){
  const total=stable+canary;
  if(!total)return result(false,'No traffic assigned','Give at least one backend a nonzero weight.',[['Stable','0'],['Canary','0'],['Decision','Hold']],[],['No traffic destination is active.']);
  const share=canary/total,errors=baseline*(1-share)+candidate*share,ok=errors<=.50000001;
  const limit=candidate<=.5?100:baseline<=.5?100*(.5-baseline)/(candidate-baseline):null;
  return result(ok,ok?'Within the error budget':'Hold the release',ok?'Verify the observed request mix before increasing traffic.':'Move weight toward the healthier version or reduce the error rate.',
    [['Canary share',fmt(share*100)+'%'],['Error estimate',fmt(errors,3)+'%'],['Errors per 10k',fmt(errors*100,1)]],
    [['Stable share',(1-share)*100,100,'%'],['Canary share',share*100,100,'%'],['Error rate vs target',errors,.5,'%']],
    ['Canary share is '+canary+' divided by '+total+' total weight.','Multiply each error rate by its share of requests, then add both results.',limit===null?'Neither backend meets the target.':'Maximum modeled canary share is '+fmt(limit)+'%.']);
 }
},
{
 key:'eks-zone-loss',title:'EKS zone failure planner',group:'Resilience',
 icons:'aws kubernetes terraform',flow:['Node capacity','Zone loss','Rescheduling'],
 summary:'Test whether a three-zone cluster can reschedule its workloads after losing an availability zone.',
 task:'Keep every requested replica running after one zone fails. Find the smallest equal node count per zone that covers both CPU and memory requests.',
 note:'Each node has 3,500 mCPU and 13,312 MiB available after overhead. Pods are identical and zones have equal node counts. Storage and affinity constraints are excluded.',
 ref:['Kubernetes · Resource requests','https://kubernetes.io/docs/concepts/configuration/manage-resources-containers/'],
 inputs:{nodes:['Nodes per zone',1,12,1],pods:['Required replicas',5,200,1],cpu:['CPU per Pod · mCPU',100,2500,50],memory:['RAM per Pod · MiB',256,8192,256]},
 incident:[3,48,500,1536],recovery:[4,48,500,1536],
 compute:function evaluate({nodes,pods,cpu,memory}){
  const c=Math.floor(3500/cpu),m=Math.floor(13312/memory),slots=Math.min(c,m);
  const capacity=slots*nodes*2,required=Math.ceil(pods/(slots*2)),ok=capacity>=pods;
  return result(ok,ok?'Capacity survives zone loss':'Insufficient failover capacity',
    ok?(capacity-pods)+' replica slots remain available.':(pods-capacity)+' replicas would be pending. This setup needs '+required+' nodes per zone.',
    [['Pods per node',slots],['After failure',capacity+' slots'],['Min. nodes / zone',required]],
    [['Normal capacity',slots*nodes*3,pods,''],['Failover capacity',capacity,pods,'']],
    ['CPU fits '+c+' Pods per node. Memory fits '+m+'.','The tighter resource limits each node to '+slots+' Pods.','One zone is offline, leaving '+2*nodes+' nodes. Additional scheduling rules may further reduce capacity.']);
 }
},
{
 key:'gitops-fleet',title:'Multi-cluster GitOps waves',group:'Delivery',
 icons:'argocd helm kubernetes',flow:['Git revision','Cluster waves','Health gate'],
 summary:'Sequence a fleet rollout and pause promotion if a health check fails or the change window closes.',
 task:'Release one Git revision across a fleet in 45 minutes. Limit concurrency and isolate an unhealthy wave from later clusters.',
 note:'This custom policy takes inspiration from Argo CD sync waves. Each wave has a fixed reconciliation and health-check interval. Failures are detected at its end.',
 ref:['Argo CD · Sync waves','https://argo-cd.readthedocs.io/en/stable/user-guide/sync-waves/'],
 inputs:{clusters:['Fleet size',2,48,1],parallel:['Clusters per wave',1,12,1],duration:['Minutes per wave',1,15,1],failure:['First failing wave · 0 for none',0,12,1]},
 incident:[24,4,5,2],recovery:[24,4,5,0],
 compute:function evaluate({clusters,parallel,duration,failure}){
  const waves=Math.ceil(clusters/parallel),allowed=Math.floor(45/duration);
  const blocked=failure>0&&failure<=Math.min(waves,allowed),done=blocked?failure-1:Math.min(allowed,waves);
  const healthy=Math.min(done*parallel,clusters),held=blocked?Math.min(parallel,clusters-healthy):0,ok=healthy===clusters;
  return result(ok,ok?'Fleet release complete':blocked?'Health gate stopped promotion':'Change window exhausted',
    ok?'All modeled waves passed their health checks.':blocked?'Investigate the failed wave before retrying.':'Another complete wave will not fit. Adjust the batch size or schedule another window.',
    [['Verified clusters',healthy],['Held for review',held],['Elapsed',(done+Number(blocked))*duration+' min']],
    [['Verified',healthy,clusters,''],['Held wave',held,clusters,''],['Untouched',clusters-healthy-held,clusters,'']],
    ['This plan needs '+waves+' waves and '+waves*duration+' minutes if healthy.',done+' waves passed. '+(clusters-healthy-held)+' clusters have not started.',failure>waves?'The failure is outside the plan.':blocked?'Wave '+failure+' needs investigation.':'Start only the waves that can finish in the window.']);
 }
},
{
 key:'aws-recovery',title:'Multi-region recovery drill',group:'Resilience',
 icons:'aws postgresql terraform',flow:['Replica age','Recovery path','Verification'],
 summary:'Rehearse a regional outage against independent targets for downtime and potential data loss.',
 task:'The primary database is offline. Meet a 15-minute recovery time objective and a 60-second recovery point objective.',
 note:'Application recovery and database promotion start in parallel after fencing the old writer. Replica age approximates data loss in time. It cannot estimate lost transactions.',
 ref:['AWS · Disaster recovery objectives','https://docs.aws.amazon.com/wellarchitected/latest/reliability-pillar/disaster-recovery-dr-objectives.html'],
 inputs:{age:['Replica age · seconds',0,300,5],detect:['Detection and fencing · min',1,10,1],promote:['Database promotion · min',1,20,1],apps:['Application recovery · min',1,20,1],verify:['Routing and checks · min',1,10,1]},
 incident:[90,3,8,14,3],recovery:[30,2,6,8,2],
 compute:function evaluate({age,detect,promote,apps,verify}){
  const time=detect+Math.max(promote,apps)+verify,ok=age<=60&&time<=15;
  return result(ok,ok?'Both recovery targets met':'Recovery plan needs work',
    ok?'Confirm the modeled timings in a controlled rehearsal.':(time>15?'Reduce the critical path by '+(time-15)+' minutes. ':'')+(age>60?'The replica is '+(age-60)+' seconds too old.':''),
    [['Recovery time',time+' min'],['Data at risk',age+' sec'],['Objectives met',(Number(time<=15)+Number(age<=60))+' / 2']],
    [['Time vs RTO',time,15,' min'],['Replica age vs RPO',age,60,' sec']],
    ['Detection and fencing take '+detect+' minutes.','The two parallel steps take '+Math.max(promote,apps)+' minutes together.','Routing and checks add '+verify+' minutes. Faster cutover cannot compensate for a stale replica.']);
 }
},
{
 key:'slo-burn',title:'SLO burn-rate alerting',group:'Observability',
 icons:'prometheus grafana kubernetes',flow:['Error windows','Burn rate','Alert decision'],
 summary:'Replay an incident across four windows to distinguish a short spike from sustained budget burn.',
 task:'For a 99.9% success target, compare two paired alerts. Find when a five-minute spike or a sustained degradation should page the on-call engineer.',
 note:'This model uses a 30-day objective. Both windows in a pair must exceed their threshold. Aggregate rates are supplied separately without request counts or alert silences.',
 ref:['Google SRE · Alerting on SLOs','https://sre.google/workbook/alerting-on-slos/'],
 inputs:{m5:['5-minute error %',0,5,.01],m30:['30-minute error %',0,5,.01],h1:['1-hour error %',0,5,.01],h6:['6-hour error %',0,5,.01]},
 incident:[3.1,2.1,1.8,.42],recovery:[.08,.32,1.8,.42],
 compute:function evaluate({m5,m30,h1,h6}){
  const fast=m5>1.44&&h1>1.44,slow=m30>.6&&h6>.6,page=fast||slow;
  return result(!page,page?'Page the on-call engineer':'No paired alert firing',
    fast&&slow?'Both burn rules are active.':fast?'Both five-minute and one-hour rates exceed 14.4 times the budget rate.':slow?'Both 30-minute and six-hour rates exceed six times the budget rate.':'At least one rate in each pair is within its threshold. Investigate elevated long-window rates separately.',
    [['5 min burn',fmt(m5*10)+'×'],['1 hour burn',fmt(h1*10)+'×'],['6 hour burn',fmt(h6*10)+'×']],
    [['Fast pair minimum',Math.min(m5,h1)*10,14.4,'×'],['Slow pair minimum',Math.min(m30,h6)*10,6,'×']],
    ['A 99.9% target leaves 0.1% of requests in the error budget.','Divide each error percentage by 0.1 to get its burn rate.','Compare the lower rate in each pair with its threshold. Page if either pair qualifies.']);
 }
},
{
 key:'kafka-scaling',title:'Kafka backlog autoscaling',group:'Platforms',
 icons:'apachekafka kubernetes prometheus',flow:['Consumer lag','Partition limit','Catch-up time'],
 summary:'Size a consumer pool against incoming events, processing speed and Kafka partition limits.',
 task:'Drain a backlog within 10 minutes while producers keep sending messages. Identify the point at which adding workers no longer improves throughput.',
 note:'One or more partitions per active consumer, balanced load and a fixed processing speed per worker. This capacity estimate excludes rebalance time and HPA cooldown.',
 ref:['KEDA · Apache Kafka scaler','https://keda.sh/docs/latest/scalers/apache-kafka/'],
 inputs:{lag:['Queued messages',1000,600000,1000],incoming:['Incoming messages / sec',0,5000,50],speed:['Messages / sec per worker',25,500,25],partitions:['Topic partitions',1,48,1],limit:['Worker ceiling',1,48,1]},
 incident:[120000,900,100,8,24],recovery:[120000,900,100,12,24],
 compute:function evaluate({lag,incoming,speed,partitions,limit}){
  const target=Math.ceil((incoming+lag/600)/speed),workers=Math.min(target,partitions,limit);
  const free=workers*speed-incoming,seconds=free>0?Math.ceil(lag/free):null,ok=seconds!==null&&seconds<=600;
  return result(ok,ok?'Backlog clears in time':free<=0?'Backlog cannot drain':'Catch-up target missed',
    ok?'The pool can absorb incoming events and drain the queue within the target.':(partitions<=limit?'Partitions cap parallelism.':'The worker ceiling caps parallelism.')+' This workload needs '+target+' workers at the chosen speed.',
    [['Workers needed',target],['Workers used',workers],['Catch-up',seconds===null?'No drain':fmt(seconds/60)+' min']],
    [['Available workers',workers,target,''],['Processing vs demand',workers*speed,incoming+lag/600,' /s']],
    ['Add '+fmt(lag/600)+' queued messages per second to incoming traffic.','Workers cannot exceed '+partitions+' partitions or the configured limit of '+limit+'.','Spare processing capacity is '+free+' messages per second.']);
 }
},
{
 key:'node-maintenance',title:'Kubernetes drain planner',group:'Resilience',
 icons:'kubernetes ansible openshift',flow:['Pod health','Disruption limit','Drain waves'],
 summary:'Test a node drain against the minimum available replica count and estimate how many recovery waves it takes.',
 task:'Evaluate a voluntary eviction against a PodDisruptionBudget. Keep a workload healthy while moving all its Pods off one node.',
 note:'One workload, an integer minAvailable budget, no pending disruptions or concurrent rollouts. The target node hosts healthy Pods. Readiness and placement constraints may change during the drain.',
 ref:['Kubernetes · Disruption budgets','https://kubernetes.io/docs/tasks/run-application/configure-pdb/'],
 inputs:{replicas:['Desired replicas',2,30,1],unready:['Unready elsewhere',0,8,1],minimum:['Minimum available',1,30,1],move:['Healthy Pods to move',1,10,1],wait:['Replacement time · sec',10,180,5]},
 incident:[10,2,8,4,45],recovery:[10,0,8,4,45],
 compute:function evaluate({replicas,unready,minimum,move,wait}){
  const healthy=replicas-unready;
  if(healthy<move||minimum>replicas)return result(false,'Check the workload counts','The Pods to move must fit within the healthy count. The minimum must fit within the total.',[['Replicas',replicas],['Unready',unready],['To move',move]],[],['Adjust the inputs to describe an attainable state.']);
  const wave=Math.min(Math.max(0,healthy-minimum),move),cycles=wave?Math.ceil(move/wave):0;
  return result(wave>0,wave?'Evictions can proceed in waves':'Maintenance is blocked',
    wave?'Wait for replacement readiness between waves and recheck the actual disruption allowance.':'Restore unhealthy replicas or add ready capacity before moving a healthy Pod.',
    [['Healthy now',healthy],['First wave',wave],['Time to recover',wave?wait*cycles+' sec':'Blocked']],
    [['Healthy replicas',healthy,replicas,''],['Allowed first wave',wave,move,'']],
    ['Subtract '+unready+' unready replicas from '+replicas+' desired replicas.','The budget allows '+Math.max(0,healthy-minimum)+' simultaneous voluntary disruptions.',wave?'The model needs '+cycles+' recovery wave(s).':'Wait until a voluntary disruption is allowed.']);
 }
},
{
 key:'terraform-policy',title:'Terraform plan review',group:'Delivery',
 icons:'terraform githubactions aws',flow:['Plan actions','Replacement impact','Review policy'],
 summary:'Classify a change set by destructive actions, protected resources and review scope before merging.',
 task:'Account for a replacement as one create and one destroy without double-counting the resource. Determine if the pull request needs additional review.',
 note:'An example review policy using non-overlapping resource counts. Protected changes are a subset of resources facing destruction. This simulation cannot approve a real apply.',
 ref:['HashiCorp · Terraform JSON','https://developer.hashicorp.com/terraform/internals/json-format'],
 inputs:{create:['New resources',0,80,1],update:['In-place updates',0,80,1],replace:['Replacements',0,25,1],remove:['Deletes only',0,25,1],protectedCount:['Protected destroys',0,25,1]},
 incident:[5,9,3,1,1],recovery:[5,9,1,0,0],
 compute:function evaluate({create,update,replace,remove,protectedCount}){
  const changed=create+update+replace+remove,destroy=remove+replace,add=create+replace;
  if(protectedCount>destroy)return result(false,'Invalid action counts','Protected destroys cannot exceed all destroys.',[['Creates',add],['Updates',update],['Destroys',destroy]],[],['Include a protected replacement once in the protected subset.']);
  const reasons=[];
  if(protectedCount)reasons.push('A protected resource would be destroyed.');
  if(destroy>2)reasons.push('The plan exceeds two destroys.');
  if(changed>25)reasons.push('More than 25 resources would change.');
  const ok=!reasons.length;
  return result(ok,ok?'Eligible for standard review':'Escalate the plan',ok?'Review the full diff before approval.':reasons.join(' '),
    [['Create actions',add],['Update actions',update],['Destroy actions',destroy]],[['Changed resources',changed,25,''],['Destroy actions',destroy,2,'']],
    ['The set has '+changed+' distinct resources and '+(changed+replace)+' operations.','Replacements add '+replace+' destroys and the same number of creates.','Escalate for any protected destroy, over two destroys or over 25 affected resources.']);
 }
},
{
  key:'jenkins-parallel',title:'Jenkins test scheduling',group:'Delivery',
  icons:'jenkins maven docker',flow:['Suite timings','Agent allocation','Critical path'],
  summary:'Balance uneven test suites across build agents and measure the trade-off between faster feedback and idle time.',
  task:'Finish a Java test run inside a 15-minute feedback window. Try different executor counts and compare the longest stage with a serial run.',
  note:'The scheduler uses longest-processing-time first. The 12 fixture durations are in seconds. Each agent starts once, agents start concurrently, and every suite can run independently. This heuristic does not guarantee an optimal schedule.',
  ref:['Jenkins · Parallel pipeline stages','https://www.jenkins.io/doc/book/pipeline/syntax/'],
  inputs:{agents:['Parallel agents',1,8,1],startup:['Agent setup · sec',0,300,5],runs:['Suite repetitions',1,6,1],factor:['Duration multiplier',.5,2,.1]},
  incident:[2,90,2,1],recovery:[5,60,2,1],
  compute:function evaluate({agents,startup,runs,factor}){
    const suites=[305,260,220,180,140,130,110,90,80,60,45,30];
    const jobs=Array.from({length:runs},()=>suites).flat().map(n=>Math.round(n*factor)).sort((a,b)=>b-a);
    const loads=Array(agents).fill(startup);
    for (const job of jobs) loads[loads.indexOf(Math.min(...loads))]+=job;
    const finish=Math.max(...loads),serial=startup+jobs.reduce((a,b)=>a+b,0);
    const pass=finish<=900;
    return result(pass,pass?'Feedback window met':'Build exceeds 15 minutes',
      pass?'Look for an agent count that still meets the window with less idle time.':'Add an executor or reduce setup overhead, then compare the longest lane again.',
      [['Serial time',fmt(serial/60,1)+' min'],['Parallel time',fmt(finish/60,1)+' min'],['Speedup',fmt(serial/finish,2)+'×']],
      loads.map((v,i)=>['Agent '+(i+1),v,900,' sec']),
      ['Order '+jobs.length+' independent suites from longest to shortest.',
       'Give the next suite to the agent that will be free first.',
       'The busiest lane finishes at '+finish+' seconds. Across all lanes, '+(finish*agents-loads.reduce((a,b)=>a+b,0))+' agent-seconds are idle before that point.']);
  }
},
{
  key:'postgres-backfill',title:'PostgreSQL migration planner',group:'Platforms',
  icons:'postgresql grafana aws',flow:['Row batches','Replica replay','Cutover window'],
  summary:'Find a backfill rate that respects a migration window and keeps the replica’s write-ahead log queue bounded.',
  task:'Backfill a new column within 30 minutes. Keep the estimated replica backlog under 1,024 MiB while the application still writes to the database.',
  note:'The exercise assumes a steady rate, 1 KiB of WAL per row, no initial backlog and simultaneous app writes of 4 MiB/s. Use measured WAL and replay rates for real systems. The model excludes locks, verification and application cutover.',
  ref:['PostgreSQL · Monitoring database activity','https://www.postgresql.org/docs/current/monitoring-stats.html'],
  inputs:{millions:['Rows · millions',1,100,1],batch:['Rows per batch',500,20000,500],interval:['Seconds per batch',.1,3,.1],replay:['Replica replay · MiB/s',5,80,1]},
  incident:[12,10000,.5,14],recovery:[12,5000,.5,14],
  compute:function evaluate({millions,batch,interval,replay}){
    const rows=millions*1000000, cycles=Math.ceil(rows/batch);
    const seconds=cycles*interval, excess=Math.max(0,rows/1024+(4-replay)*seconds);
    const pass=excess<=1024 && seconds<=1800;
    return result(pass,pass?'Backfill fits both limits':'Revise the batch rate',
      pass?'The fixture stays within the time and replica bounds. Validate row counts before a cutover.':excess>1024?'WAL production outruns replica replay. Reduce the batch size or add a longer interval.':'Backfill is too slow. Increase throughput while checking replica pressure.',
      [['Batches',cycles],['Duration',fmt(seconds/60,1)+' min'],['Queued WAL',fmt(excess/1024,2)+' GiB']],
      [['Backfill time',seconds/60,30,' min'],['WAL backlog',excess/1024,1,' GiB']],
      ['Round the row count up to '+cycles+' batches.',
       'The backfill generates '+fmt(rows/(1024*seconds))+' MiB/s on average, alongside 4 MiB/s of application writes.',
       'Subtract replay capacity, then accumulate positive excess over the run.']);
  }
}
];

module.exports.push(...require('./advanced.cjs'));
