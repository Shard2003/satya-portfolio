"""Worked examples for the portfolio. All numbers here refer to preset inputs."""
stories = {}
def story(key, reason, worked, verify, snippet):
    stories[key] = (reason, worked, verify, snippet)

story('openshift-canary',
 'An unreliable checkout can lose orders even when every Pod is ready. A limited traffic share lets the team observe real request failures before exposing everyone to the release.',
 'The stable version fails 0.1% of requests and the candidate fails 4%. Sending 20% to the candidate yields 88 errors per 10,000 requests. At a 10% share the estimate falls to 49, just inside the budget of 50.',
 'Compare request counts and failures per version over the same time window. Reduce the weight if errors climb. Fix the candidate before promoting it to all customers.',
 'oc get route checkout -n shop -o yaml')
story('eks-zone-loss',
 'A healthy three-zone cluster can still be too small to survive an outage. The replacement Pods compete for both CPU and memory on the surviving nodes.',
 'Each node fits seven of these Pods. Losing one zone leaves six nodes and 42 slots for 48 replicas. Four nodes per zone leave eight surviving nodes and 56 slots.',
 'Inspect topology labels, allocatable resources and requested capacity. Check storage placement and anti-affinity as well. A volume tied to a failed zone can keep a Pod pending even when CPU is available.',
 'kubectl get nodes -L topology.kubernetes.io/zone')
story('gitops-fleet',
 'A configuration error that reaches every cluster at once can turn a local bug into a fleet-wide outage. A promotion gate limits the impact to one group at a time.',
 'Four clusters pass the first wave. When the second wave fails, four are under review and sixteen have not started. After the issue is fixed, six healthy waves of five minutes finish in thirty minutes.',
 'Compare the Git revision and health checks for each cluster in the held group. Resume only after a review of the failed resources. The fleet gate here is a custom rollout policy.',
 'argocd app get checkout')
story('aws-recovery',
 'A shop needs an explicit limit on both downtime and potential lost orders. A quick switch to a stale database can meet the time target while losing too much recent data.',
 'Detection, the slower parallel recovery task and verification add up to 20 minutes. The replica is 90 seconds behind. The recovery preset reduces those figures to 12 minutes and 30 seconds.',
 'Confirm that the old writer is isolated. Check the timestamp of a known transaction in the new region and measure elapsed time until a test order succeeds. Review both targets independently.',
 'SELECT pg_last_xact_replay_timestamp();')
story('slo-burn',
 'One slow minute and a sustained failure require different responses. A longer window catches cumulative damage, while a short window tells the on-call engineer whether the problem is still happening.',
 'A 99.9% success objective leaves 0.1% for errors. A 3.1% error rate burns that budget 31 times as fast. In recovery the five-minute value falls to 0.8 times normal even though the one-hour window still reflects the incident.',
 'Compare the same service, routes and time range in Prometheus and Grafana. Check the request count behind each percentage to rule out a misleading low-volume spike.',
 'sum(rate(http_requests_total{status=~"5.."}[5m]))\n/ sum(rate(http_requests_total[5m]))')
story('kafka-scaling',
 'The consumer pool must process incoming orders and drain older work at the same time. Extra workers have no useful partition to read once a standard consumer group fills all partitions.',
 'Eight workers process 800 events per second while 900 arrive. To clear 120,000 events in ten minutes, the pool needs another 200 events per second above the incoming rate. Eleven workers can do this when enough partitions exist.',
 'Compare lag per partition before and after scaling. If only one partition falls behind, investigate the partition key and processing time for that workload.',
 'kafka-consumer-groups.sh --bootstrap-server localhost:9092 \\\n  --describe --group orders')
story('node-maintenance',
 'A planned node drain can interrupt a service that already has unhealthy copies. A PodDisruptionBudget limits voluntary disruptions while the team moves workloads.',
 'Out of ten replicas, two are unready. The eight healthy copies are all needed, so the first eviction waits. Restore both copies to allow two moves at a time. Four moves then take two 45-second waves.',
 'Inspect the allowed disruptions and verify replacements become ready on other nodes. Resolve capacity or readiness problems before trying the drain again.',
 'kubectl get pdb -n shop\nkubectl get pods -n shop -o wide')
story('terraform-policy',
 'A replacement can remove an existing resource even if the total resource count stays the same. Reviewers need to understand which objects might lose data or interrupt service.',
 'Three replacements and one deletion produce four destructive actions, including a protected one. The recovery plan has one replacement and no protected destroys. That smaller proposal passes the example review rule.',
 'Inspect each replacement and confirm the requested environment and resource address. A passing policy check still needs an informed reviewer and a recovery plan for stateful resources.',
 'terraform show tfplan')
story('jenkins-parallel',
 'When a build takes too long, developers discover failures after they have switched tasks. Adding workers helps until a slow suite or agent startup dominates elapsed time.',
 'Two agents take 29 minutes for the incident workload. The recovery preset uses five agents and shorter setup time, finishing in 12.3 minutes. Change only one input to see which adjustment helped more.',
 'Compare the last finishing agent with the others. Check for shared test data, locks or a slow dependency before paying for more parallel capacity.',
 'mvn -B test')
story('postgres-backfill',
 'A migration that rewrites a large table can generate log records faster than a replica can replay them. Reads from that replica may then return old values.',
 'At 10,000 rows per batch the work takes ten minutes and produces about 5.58 GiB of queued writes. Halving the batch size doubles elapsed time but eliminates new backlog in this model.',
 'Watch the distance between the primary and each replay position. Pause the migration if lag continues to grow and verify a sample of updated rows before resuming.',
 'SELECT application_name, pg_wal_lsn_diff(pg_current_wal_lsn(), replay_lsn)\nFROM pg_stat_replication;')
story('openshift-cutover',
 'A blue-green release keeps the existing version available while a second version starts. Both versions consume project quota during that overlap, even if only one receives public requests.',
 'Eight new replicas need 4,000 mCPU and 6,144 MiB. The first configuration admits only six new Pods. With 4,500 mCPU and 7,168 MiB available, all eight fit.',
 'Check the project quota and then the replacement Service endpoints. Send a test request to the new version and keep the previous Service intact while reviewing error rates.',
 'oc describe quota -n shop\noc get endpointslices -n shop')
story('hpa-spike',
 'After a traffic surge, a service can be at its maximum replica count and still be overloaded. The autoscaler needs room below its configured cap as well as room on the nodes.',
 'Eight Pods at 135% of their CPU requests need 18 replicas to reach a 60% target. A cap of twelve leaves average CPU at 90%. Raising the limit to twenty permits the desired eighteen.',
 'Check the autoscaler conditions, current metrics and Pod requests. If replicas are created but stay Pending, look at scheduling capacity before adjusting the CPU target again.',
 'kubectl describe hpa checkout -n shop\nkubectl top pods -n shop')
story('edge-cache',
 'A sale creates a burst of catalogue requests alongside customer-specific shopping carts. A shared cache can absorb public reads while cart responses must stay private.',
 'Of 5,000 requests per second, 1,000 always bypass the cache. A 60% hit rate on eligible reads sends 2,600 requests per second to the origin. An 85% hit rate reduces that to 1,600.',
 'Compare the number of origin requests with the proxy logs. Test a public item twice and verify that a private response is never reused for a different customer.',
 'curl -I https://shop.example.com/catalog/item-42')
story('metrics-cardinality',
 'A metric label containing the full request path creates a separate series for every distinct product ID. A new label can overwhelm a small monitoring system within minutes.',
 'Twenty-five targets, 1,000 paths and four status values produce 100,000 series. Grouping the paths into 40 templates reduces this to 4,000 at the same scrape interval.',
 'Check the number of series for that metric and make sure a dashboard can still isolate a failing endpoint. Keep individual request IDs in logs for investigation.',
 'count by (job) (http_requests_total)')
story('ansible-waves',
 'A web fleet has two competing needs. Large patch batches finish quickly but may take too many servers out of rotation. Small batches preserve capacity but can exceed the maintenance window.',
 'Taking ten of forty hosts offline leaves thirty healthy, below the minimum of thirty-two. Eight hosts per batch leave exactly thirty-two available and finish in five nine-minute batches.',
 'Verify load balancer health after each batch and stop if any patched host fails to return. The next batch depends on the previous one being fully restored.',
 'ansible-playbook -i inventory.ini patch.yml --list-hosts')

story('podman-disk',
 'A large image pull can fill the same filesystem that holds application data. Removing the known working image first can also take away the simplest rollback option.',
 'An 8 GiB image with 40% shared layers needs 4.8 GiB of new storage. Add 1 GiB of temporary files and a 2 GiB reserve. The update needs 7.8 GiB free, so 6 GiB falls short while 9 GiB fits.',
 'Run the checks as the service owner. Locate the image store and check its actual filesystem space. Test the new container before removing the previous image.',
 'podman info --format "{{.Store.GraphRoot}}"\npodman system df -v')
story('aws-nat',
 'A private subnet may send large transfers to S3 through a NAT gateway. A gateway endpoint can provide a different route for eligible traffic in the same AWS Region.',
 'In the sample, 8,000 GB at five cents per GB costs $400 in processing. Moving the eligible 75% leaves 2,000 GB on the NAT path and an estimated $100 processing charge.',
 'Confirm which route tables belong to the private subnets. Check endpoint and bucket access policies, run a test transfer, then compare the same usage period on the billing report.',
 'aws ec2 describe-vpc-endpoints --region us-east-1')
story('retry-load',
 'Retried requests are additional work for the same service that is already struggling. Aggressive retries can keep an incident alive even as the number of original requests stays flat.',
 'With a 40% failure probability and five retries, 1,000 new reads generate about 1,660 attempts per second. Reducing the failure probability to 35% and permitting two retries brings that to 1,472.5 with about 4.29% final failures.',
 'Record first attempts, retries and final failures separately. Check the full time spent waiting for a response. Only retry operations that can safely be repeated.',
 'sum(rate(api_attempts_total[5m]))\n/ sum(rate(api_requests_total[5m]))')
story('postgres-restore',
 'A successful backup job confirms that files were written. A restore rehearsal checks whether those files, archived logs and available throughput can meet a recovery deadline.',
 'The 240 GiB base backup takes 51.2 minutes at 80 MiB/s. Log replay and verification bring the total to about 78.3 minutes. Doubling copy throughput lowers the total to about 52.7 minutes.',
 'Practice on a separate recovery instance. Check the intended recovery point, compare known rows and run an application read. Record actual times for the next rehearsal.',
 'SELECT pg_is_in_recovery(), pg_last_wal_replay_lsn();')
story('helm-migration',
 'A migration hook can consume most of a change window before the first application Pod starts. The team needs a way to estimate both stages together and leave time to recover.',
 'A twelve-minute migration plus twelve 90-second batches and five minutes of reserve needs 35 minutes. Four replicas per batch cut the rollout to six batches and the total to 26 minutes.',
 'Check the hook Job status and rollout history. Verify the previous release still works with the upgraded database. A rollback plan must cover the data as well as the application.',
 'helm get hooks checkout -n shop\nhelm history checkout -n shop')
story('podquiz',
 'A new quiz version should be visible without interrupting people who use the previous release. A rolling update starts a replacement before retiring a healthy copy.',
 'Start the quiz on version one, close it and choose Roll out v2. Watch the ready count as the extra Pod starts. Version two adds an eleventh question. Roll back and check that the extra question disappears.',
 'Download the quiz manifest to inspect a real Deployment and Service. Compare the image, labels and readiness checks with the browser model. The animation itself does not change your cluster.',
 'kubectl get deployment,pods,svc -n pq-lab')
story('aws-modules',
 'Teams often need similar infrastructure for staging and production with different instance sizes. Reusable modules keep those choices separate from the network and access rules.',
 'Consider a request to increase only a staging instance size. Trace the input from the environment to the compute module and check that the proposed plan stays within that scope.',
 'Confirm which workspace and state are in use. Compare the plan with the pull request and investigate unexpected replacements before approving the change.',
 'terraform workspace show\nterraform plan')
story('jenkins-java',
 'A Java delivery job needs separate evidence for packaging, testing and delivery. A package left behind by an early stage can look like a successful release.',
 'Follow a test failure through the linked Jenkinsfile. The build can create a JAR before the test stage runs. The test report is what identifies a failing method and explains why delivery should stop.',
 'In a disposable checkout, compare one successful run with a failing test. Check that reports are visible in both cases and that a failed run cannot continue to delivery.',
 'mvn -B test')
story('azure-build',
 'A Windows build agent needs a consistent project path at every step. A variable mismatch can break compilation even when dependency restore completes.',
 'Trace the variable used for restore into the build step. The two different variable names in this example deserve a check against the values supplied to the pipeline.',
 'Validate the resolved path in a test run. Review the build result, package contents and source revision together before moving an artifact forward.',
 'dotnet --list-sdks')
