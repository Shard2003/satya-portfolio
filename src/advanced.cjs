'use strict';
// The same pure functions power the pages and the standalone training kits.
module.exports=[
{
 key:'openshift-cutover',title:'OpenShift blue-green cutover',group:'Delivery',
 icons:'openshift kubernetes helm',flow:['Live release','Quota check','Route switch'],
 summary:'Check whether two releases can run together before moving an OpenShift Route to the new version.',
 task:'Keep the current release online while a complete replacement starts. Find how many new Pods fit in the project’s remaining CPU and memory quota.',
 note:'Headroom is measured after existing workloads. Every new Pod requests 500 mCPU and 768 MiB. Actual placement, extra quotas and readiness must be checked separately.',
 ref:['Kubernetes · Resource quotas','https://kubernetes.io/docs/concepts/policy/resource-quotas/'],
 inputs:{desired:['Target replicas',1,40,1],cpu:['Free CPU · mCPU',250,20000,250],ram:['Free memory · MiB',512,32768,256]},
 incident:[8,3000,5120],recovery:[8,4500,7168],
 compute:function evaluate({desired,cpu,ram}){
  const c=Math.floor(cpu/500),m=Math.floor(ram/768),fit=Math.min(c,m),ok=fit>=desired;
  return result(ok,ok?'Quota covers both releases':'Keep the current Route',
    ok?'Start the replacement, check readiness and test the new Service before switching the Route.':'The replacement is short by '+(desired-fit)+' Pods. Increase headroom before promotion.',
    [['CPU slots',c],['Memory slots',m],['New Pods that fit',Math.min(desired,fit)]],
    [['CPU required',desired*500,cpu,' mCPU'],['Memory required',desired*768,ram,' MiB']],
    ['Keep the original release running as a rollback option.','The free CPU can serve '+c+' new Pods. Memory can serve '+m+'.','Only '+fit+' complete Pods fit both limits. Route weights do not change quota.']);
 }
},
{
 key:'hpa-spike',title:'Kubernetes autoscaling under load',group:'Platforms',
 icons:'kubernetes prometheus grafana',flow:['CPU signal','Replica target','Scaling limit'],
 summary:'Find out why an application stays overloaded even though its autoscaler is working.',
 task:'A traffic spike pushes average CPU above target. Estimate the desired replica count and check whether the autoscaler can request enough Pods.',
 note:'This is one idealized scaling decision. All Pods are ready with equal CPU requests and valid measurements. The model omits tolerance, stabilization, missing metrics and rate limits. The minimum is one replica.',
 ref:['Kubernetes · Horizontal Pod Autoscaling','https://kubernetes.io/docs/tasks/run-application/horizontal-pod-autoscale/'],
 inputs:{pods:['Current Pods',1,50,1],usage:['Observed CPU · % of request',10,300,5],target:['Target CPU · % of request',20,100,5],limit:['Maximum replicas',1,100,1]},
 incident:[8,135,60,12],recovery:[8,135,60,20],
 compute:function evaluate({pods,usage,target,limit}){
  const desired=Math.ceil(pods*usage/target),granted=Math.min(limit,desired),forecast=pods*usage/granted,ok=desired<=limit;
  return result(ok,ok?'The target fits the cap':'The replica cap is binding',
    ok?'Confirm the cluster has room and that the new Pods become ready.':'Even at the limit, expected CPU is '+fmt(forecast,1)+'% of the request per Pod.',
    [['Desired Pods',desired],['Allowed Pods',granted],['Projected CPU',fmt(forecast,1)+'%']],
    [['Desired vs maximum',desired,limit,''],['After scaling vs target',forecast,target,'%']],
    ['Multiply '+pods+' Pods by the ratio '+usage+' / '+target+'.','Round up to '+desired+' replicas and apply the limit of '+limit+'.','Divide the unchanged total load across '+granted+' ready replicas to estimate average CPU.']);
 }
},
{
 key:'edge-cache',title:'NGINX cache under peak traffic',group:'Resilience',
 icons:'nginx grafana kubernetes',flow:['Public reads','Cache hits','Origin load'],
 summary:'Keep a product catalogue responsive while private requests always bypass the shared cache.',
 task:'A launch sends thousands of requests per second to a small backend. Estimate the cache hit rate needed to keep origin traffic within capacity.',
 note:'Every private request reaches the origin. Only eligible public reads can hit this cache. A hit avoids one origin request. The model excludes revalidation, freshness and concurrent misses.',
 ref:['NGINX · Proxy cache behavior','https://nginx.org/en/docs/http/ngx_http_proxy_module.html'],
 inputs:{rate:['Total requests per second',100,20000,100],bypass:['Private requests · %',0,100,5],hit:['Hit rate on public reads · %',0,100,5],cap:['Origin capacity · requests/s',100,10000,100]},
 incident:[5000,20,60,1800],recovery:[5000,20,85,1800],
 compute:function evaluate({rate,bypass,hit,cap}){
  const privateRate=rate*bypass/100,eligible=rate-privateRate,saved=eligible*hit/100,origin=rate-saved,ok=origin<=cap;
  const need=eligible>0?Math.max(0,(rate-cap)*100/eligible):0;
  return result(ok,ok?'Origin load is within capacity':'Origin requests exceed capacity',
    privateRate>cap?'Private traffic alone exceeds capacity. Add origin capacity or reduce demand.':ok?'Check response freshness and latency during a burst.':'Increase hits on eligible public reads or scale the backend.',
    [['Cache hits/s',fmt(saved)],['Origin req/s',fmt(origin)],['Spare req/s',fmt(cap-origin)]],
    [['Origin vs capacity',origin,cap,'/s'],['Hits vs all requests',saved,rate,'/s']],
    [fmt(privateRate)+' private requests per second bypass the cache.',fmt(eligible)+' public requests per second are eligible. The rest of those requests go to the origin after a miss.',privateRate>cap?'Even a perfect hit rate cannot absorb this load.':'Minimum hit rate on eligible reads is '+fmt(Math.ceil(need*100)/100,2)+'%.']);
 }
},
{
 key:'metrics-cardinality',title:'Prometheus series growth',group:'Observability',
 icons:'prometheus grafana python',flow:['Labels','Active series','Ingestion'],
 summary:'See how an unbounded label can multiply monitoring costs even when request volume stays flat.',
 task:'A new metric is growing rapidly. Keep its active series below a budget of 50,000 and its incoming samples at or below 2,000 per second.',
 note:'The example counts a single gauge. Every combination of label values occurs on every target. Histograms, replicas of the monitoring system and series churn are excluded.',
 ref:['Prometheus · Labels and cardinality','https://prometheus.io/docs/practices/naming/'],
 inputs:{targets:['Scrape targets',1,100,1],routes:['Distinct path values',10,2000,10],states:['Status values',1,10,1],interval:['Scrape interval · seconds',5,120,5]},
 incident:[25,1000,4,15],recovery:[25,40,4,15],
 compute:function evaluate({targets,routes,states,interval}){
  const series=targets*routes*states,samples=series/interval,ok=series<=50000&&samples<=2000;
  return result(ok,ok?'Both budgets are met':'Metric budget exceeded',
    ok?'Confirm the grouped routes still show which endpoint is failing.':series>50000?'Replace individual paths with stable route templates.':'Reduce the number of series or review the scrape interval.',
    [['Active series',fmt(series)],['Samples/s',fmt(samples,1)],['Per target',fmt(routes*states)]],
    [['Series vs budget',series,50000,''],['Ingest vs budget',samples,2000,'/s']],
    ['One time series is created for each distinct label set.','Multiply target count by path count and status count to get '+fmt(series)+' series.','Longer scrape intervals lower samples per second. The number of distinct series stays the same.']);
 }
},
{
 key:'ansible-waves',title:'Rolling Linux updates with Ansible',group:'Resilience',
 icons:'ansible linux redhat',flow:['Host inventory','Serial batches','Health checks'],
 summary:'Choose a maintenance batch size that keeps enough hosts available and finishes before the change window closes.',
 task:'At least 80% of a web fleet must stay online during a 60-minute maintenance window. Choose how many hosts Ansible can update in each batch.',
 note:'The duration includes draining, package updates, reboot and health checks. Batches run in sequence and take the same time. All hosts start healthy and return before the next batch.',
 ref:['Ansible · Serial batches','https://docs.ansible.com/ansible/latest/playbook_guide/playbooks_strategies.html'],
 inputs:{hosts:['Fleet size',5,200,5],batch:['Hosts per batch',1,40,1],minutes:['Minutes per batch',1,30,1]},
 incident:[40,10,9],recovery:[40,8,9],
 compute:function evaluate({hosts,batch,minutes}){
  const count=Math.ceil(hosts/batch),down=Math.min(hosts,batch),min=hosts-down,need=Math.ceil(hosts*.8),time=count*minutes,ok=min>=need&&time<=60;
  const low=Math.ceil(hosts/Math.floor(60/minutes)),high=hosts-need;
  return result(ok,ok?'Batch plan fits':'Adjust the patch plan',
    min<need?'Too many hosts are offline together.':time>60?'The fleet stays available, but the window closes before the last batch.':'Verify each batch returns to service before the next one starts.',
    [['Healthy hosts',min],['Batches',count],['Total time',time+' min']],
    [['Offline vs allowed',down,hosts-need,''],['Duration vs window',time,60,' min']],
    ['At least '+need+' hosts must be healthy.','Round the fleet size divided by batch size up to '+count+' batches.',low<=high?'Feasible batch sizes run from '+low+' to '+high+' hosts.':'No batch size meets both conditions. Shorten each batch or extend the window.']);
 }
},
{
 key:'podman-disk',title:'Rootless Podman disk planning',group:'Platforms',
 icons:'podman redhat bash',flow:['Image layers','Free disk','Rollback space'],
 summary:'Plan a container update on a small host and keep the previous image available for rollback.',
 task:'A rootless container host is nearly full. Estimate the extra space needed for new image layers, temporary files and a 2 GiB reserve.',
 note:'Available disk is measured on the actual container storage filesystem after keeping the old image. Sizes are unpacked. Layers marked shared are already present, and no other process changes disk usage.',
 ref:['Podman · Storage usage','https://docs.podman.io/en/latest/markdown/podman-system-df.1.html'],
 inputs:{free:['Free space · GiB',1,32,0.5],image:['Unpacked image · GiB',1,16,0.5],shared:['Layers already present · %',0,100,5],scratch:['Temporary space · GiB',0,8,0.5]},
 incident:[6,8,40,1],recovery:[9,8,40,1],
 compute:function evaluate({free,image,shared,scratch}){
  const extra=image*(100-shared)/100,peak=extra+scratch,need=peak+2,ok=free>=need;
  return result(ok,ok?'Room for the new image':'Storage reserve at risk',
    ok?'Check the storage path and the filesystem quota for the user that runs the service.':'Find another '+fmt(need-free)+' GiB before starting the pull.',
    [['New layers',fmt(extra)+' GiB'],['Peak use',fmt(peak)+' GiB'],['Required free',fmt(need)+' GiB']],
    [['Space needed vs free',need,free,' GiB'],['New vs full image',extra,image,' GiB']],
    ['Only '+(100-shared)+'% of the unpacked image needs new storage.','Add '+fmt(scratch)+' GiB for temporary files and leave a further 2 GiB free.','Keep the previous image until the updated service passes its checks.']);
 }
},
{
 key:'aws-nat',title:'AWS data transfer cost review',group:'Platforms',
 icons:'aws terraform grafana',flow:['S3 traffic','Gateway endpoint','NAT usage'],
 summary:'Model which S3 traffic can leave a NAT gateway path and estimate the change in processing costs.',
 task:'Estimate the effect of routing eligible same-region S3 traffic through a gateway endpoint. Keep the monthly NAT data processing estimate within a sample $150 budget.',
 note:'The rate is an editable training assumption in US cents per GB. This exercise excludes hourly fees, transfer charges, taxes and other services. Check actual regional prices and eligibility before planning a change.',
 ref:['AWS · Gateway endpoints for S3','https://docs.aws.amazon.com/vpc/latest/privatelink/vpc-endpoints-s3.html'],
 inputs:{gb:['Monthly traffic · GB',500,30000,500],eligible:['Eligible S3 share · %',0,100,5],routed:['Eligible traffic rerouted · %',0,100,5],rate:['Sample rate · cents/GB',1,12,0.5]},
 incident:[8000,75,0,5],recovery:[8000,75,100,5],
 compute:function evaluate({gb,eligible,routed,rate}){
  const avoided=gb*eligible*routed/10000,left=gb-avoided,cost=left*rate/100,ok=cost<=150;
  return result(ok,ok?'Inside the sample budget':'Processing spend exceeds budget',
    ok?'Verify the route tables and compare actual usage after the change.':'Check which subnets still use NAT for eligible requests. Some traffic may need to stay on NAT.',
    [['Still via NAT',fmt(left)+' GB'],['Monthly cost','$'+fmt(cost)],['Avoided cost','$'+fmt(avoided*rate/100)]],
    [['Monthly estimate vs budget',cost,150,' USD'],['Traffic via NAT',left,gb,' GB']],
    ['Start with an estimated $'+fmt(gb*rate/100)+' in processing costs.','Multiply eligible gigabytes by the share that uses the endpoint.','Charge the remaining '+fmt(left)+' GB at the example rate. Fixed NAT fees stay outside this calculation.']);
 }
},
{
 key:'retry-load',title:'Retry storms in a Python service',group:'Resilience',
 icons:'python prometheus nginx',flow:['Original requests','Retry policy','Downstream load'],
 summary:'Balance recovery from temporary errors against the extra requests a struggling service can handle.',
 task:'A read-only API times out during a spike. Allow enough retries to keep final failures at or below 5% without exceeding the downstream request limit.',
 note:'Each attempt fails independently with the same probability. The limit is measured in attempts per second at steady state. Real incidents can cause correlated failures. Backoff timing and concurrent requests are outside this model.',
 ref:['AWS Builders’ Library · Retries and jitter','https://aws.amazon.com/builders-library/timeouts-retries-and-backoff-with-jitter/'],
 inputs:{base:['New requests per second',100,5000,100],failure:['Failure probability · %',0,100,5],retries:['Maximum retries per request',0,6,1],capacity:['Downstream attempts per second',100,10000,50]},
 incident:[1000,40,5,1550],recovery:[1000,35,2,1550],
 compute:function evaluate({base,failure,retries,capacity}){
  const p=failure/100;let calls=0;
  for(let i=0;i<=retries;i++)calls+=base*Math.pow(p,i);
  const remaining=Math.pow(p,retries+1)*100,ok=calls<=capacity+1e-8&&remaining<=5+1e-8;
  return result(ok,ok?'Retries fit both limits':'Retry policy needs review',
    ok?'Check the latency budget and spread retry times with jitter.':calls>capacity?'Retries amplify demand beyond capacity. Reduce new traffic or fix the underlying failure.':'Too many reads still fail. Improve downstream health before adding retries.',
    [['Attempts/s',fmt(calls,1)],['Load factor',fmt(calls/base,3)+'×'],['Final failures',fmt(remaining,3)+'%']],
    [['Attempts vs capacity',calls,capacity,'/s'],['Final failures vs goal',remaining,5,'%']],
    ['Every request makes one initial attempt. Only failed attempts can generate another.','Sum the expected attempts across '+(retries+1)+' possible rounds.','Raise the failure probability to the number of attempts to estimate the share that fails every time.']);
 }
},
{
 key:'postgres-restore',title:'PostgreSQL restore rehearsal',group:'Resilience',
 icons:'postgresql linux aws',flow:['Base backup','WAL replay','Verification'],
 summary:'Work out whether a backup can actually be restored before a one-hour recovery deadline.',
 task:'Restore a base backup, replay archived write-ahead logs and leave ten minutes for validation. Find the slowest part of the recovery.',
 note:'The stages are sequential. Rates include storage and network overhead. All archives are assumed complete and readable. Timing alone cannot verify recoverability or data integrity.',
 ref:['PostgreSQL · Continuous archiving and recovery','https://www.postgresql.org/docs/current/continuous-archiving.html'],
 inputs:{base:['Base backup · GiB',10,1000,10],speed:['Restore rate · MiB/s',10,500,10],wal:['WAL archive · GiB',0,200,5],replay:['Replay rate · MiB/s',5,200,5]},
 incident:[240,80,30,30],recovery:[240,160,30,30],
 compute:function evaluate({base,speed,wal,replay}){
  const copy=base*1024/speed/60,apply=wal*1024/replay/60,total=copy+apply+10,ok=total<=60+1e-9;
  return result(ok,ok?'The rehearsal fits one hour':'Restore misses the deadline',
    ok?'Verify the recovery point and run a read-only application test before reopening traffic.':(copy>=apply?'Base restore':'WAL replay')+' takes the longer share. Recover '+fmt(total-60,1)+' minutes to meet the goal.',
    [['Base copy',fmt(copy,1)+' min'],['Log replay',fmt(apply,1)+' min'],['Total',fmt(total,1)+' min']],
    [['Total vs deadline',total,60,' min'],['Base copy vs work window',copy,50,' min'],['Log replay vs work window',apply,50,' min']],
    ['Convert GiB to MiB by multiplying by 1,024. Divide by throughput to get seconds.','Copy the base backup first. Then replay the logs to the chosen recovery point.','Add the ten-minute validation allowance before comparing with 60 minutes.']);
 }
},
{
 key:'helm-migration',title:'Helm migration window',group:'Delivery',
 icons:'helm postgresql argocd',flow:['Pre-upgrade Job','Rolling update','Smoke tests'],
 summary:'Budget time for a database migration, a staged application release and a rollback reserve.',
 task:'Schedule a pre-upgrade database Job and an application rollout inside a 30-minute change window. Reserve five minutes for verification and rollback.',
 note:'The migration is backward compatible. Deployment batches are sequential in this rehearsal. The full change window is a team policy separate from any Helm timeout. A Helm rollback cannot undo arbitrary database changes.',
 ref:['Helm · Chart hooks','https://helm.sh/docs/topics/charts_hooks/'],
 inputs:{job:['Migration time · minutes',1,25,1],pods:['New replicas',1,60,1],parallel:['Replicas per batch',1,12,1],ready:['Seconds per batch',15,300,15]},
 incident:[12,24,2,90],recovery:[12,24,4,90],
 compute:function evaluate({job,pods,parallel,ready}){
  const waves=Math.ceil(pods/parallel),update=waves*ready/60,total=job+update+5,ok=total<=30;
  return result(ok,ok?'Change fits the window':'Release would run late',
    ok?'Confirm spare capacity and test old and new app versions against the migrated schema.':'Shorten the migration or revise batch size after checking cluster headroom.',
    [['Batches',waves],['Rollout',fmt(update)+' min'],['Total',fmt(total)+' min']],
    [['Total vs window',total,30,' min'],['Migration plus rollout',job+update,25,' min']],
    ['The pre-upgrade Job must complete before the application rollout.','At '+parallel+' replicas per batch, the release needs '+waves+' batches.','Add '+job+' minutes for the Job, '+fmt(update)+' for the rollout and five minutes for checks and recovery.']);
 }
}
];
