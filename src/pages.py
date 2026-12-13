from build import labs,d,root,save,read,esc
from toolbook import book,aliases,groups
from stories import stories
from experience import focus
import json
refs=json.loads(read('docs.json'))
extra=[
 dict(key='podquiz',title='PodQuiz',group='Learning',icons='kubernetes nginx docker',kind='Interactive demo',summary='Roll out a new quiz version, see healthy Pods replace old ones and try the bonus question in Hinglish.'),
 dict(key='aws-modules',title='Reusable AWS environments',group='Platforms',icons='terraform aws githubactions',kind='Case study',summary='How I separated networking, compute and IAM into modules and brought Terraform plan checks into pull requests.'),
 dict(key='jenkins-java',title='Java delivery pipeline',group='Delivery',icons='jenkins maven git',kind='Code sample',summary='Follow a Java build through packaging, JUnit test reports and delivery in an example Jenkins pipeline.'),
 dict(key='azure-build',title='.NET build on Azure Pipelines',group='Delivery',icons='azuredevops git github',kind='Code sample',summary='Trace an ASP.NET build from package restore on a Windows agent to a packaged ZIP artifact.')]
items=[p for pair in zip(labs[10:],labs[:10]) for p in pair]+extra
byid={p['key']:p for p in items}
labids={p['key'] for p in labs}
fresh={p['key'] for p in labs[10:]}
assert len(items)==len(stories)==len(byid) and set(byid)==set(stories)
names=dict(aws='AWS',docker='Docker',kubernetes='Kubernetes',openshift='OpenShift',argocd='Argo CD',terraform='Terraform',githubactions='GitHub Actions',jenkins='Jenkins',azuredevops='Azure DevOps',nginx='NGINX',ansible='Ansible',git='Git',helm='Helm',podman='Podman',prometheus='Prometheus',linux='Linux',redhat='RHEL',postgresql='PostgreSQL',apachekafka='Kafka',python='Python',grafana='Grafana',maven='Maven',bash='Bash',github='GitHub',linkedin='LinkedIn')
assert set(book)==set(names)==set(refs)
gh='https://github.com/Shard2003'
li='https://www.linkedin.com/in/satyanarayan-maheshwari/'
safe='target="_blank" rel="noopener noreferrer"'
def part(n):return read('parts/'+n+'.html')
def ui(k):return f'<svg class="ui" aria-hidden="true"><use href="icons/ui.svg#{k}"></use></svg>'
def logo(k,alt=False):return f'<img src="tech/{k}.webp" width="130" height="130" alt="{names[k] if alt else ""}">'
def title(s):return f'<h1 class="page-title">{esc(s)}<span>.</span></h1>'
def label(s,i='Layers'):return f'<div class="eyebrow">{ui(i)} {esc(s)}</div>'
def btn(h,s,i='Layers',style='primary',opt=''):return f'<a class="btn {style}" href="{h}" {opt}>{ui(i)} {esc(s)}</a>'
def iconlink(k,style='',text=False):
 title=names[k]
 caption=f'<span>{esc(title)}</span>' if text else ''
 return f'<a class="tool-link {style}" href="tool-{k}.html" title="{esc(title)} guide" aria-label="Learn about {esc(title)}" data-label="{esc(title)}">{logo(k)}{caption}</a>'
def tools(keys):
 return '<ul class="toolset">'+''.join('<li>'+iconlink(k,'tool-name',True)+'</li>' for k in keys.split())+'</ul>'
def chips(keys):
 return '<div class="chips">'+''.join(iconlink(x,'chip',True) for x in keys.split())+'</div>'
def art(keys):
 return '<div class="constellation"><div class="orbit"></div>'+''.join(iconlink(k,'node n'+str(i)) for i,k in enumerate(keys.split()))+'</div>'
def projectlink(key,style=''):
 return f'<a class="study-link {style}" href="{key}.html">{ui("Play" if key in labids or key=="podquiz" else "BookOpen")} {byid[key]["title"]}</a>'
def snippet(heading,text):
 return f'''<div class="sample-box"><div class="sample-top"><span>{ui("Terminal")} {esc(heading)}</span><button type="button" class="copy-code" aria-label="Copy example">{ui("Copy")} <span>Copy</span></button></div><pre><code>{esc(text)}</code></pre><span class="copy-feedback" role="status"></span></div>'''
def storyblock(key):
 reason,worked,verify,code=stories[key]
 sample='Compare the presets' if key in labids else 'Follow the example'
 title='PromQL example' if key in ['retry-load','metrics-cardinality','slo-burn'] else 'SQL example' if code.startswith('SELECT') else 'Example command' if '\n' not in code else 'Example commands'
 return f'''<section class="walkthrough" id="walkthrough"><div class="section-heading"><h2>Project walkthrough<span>.</span></h2></div>
 <div class="case-layout"><div class="case-notes"><h3>Why it matters</h3><p>{esc(reason)}</p>
 <h3>{sample}</h3><p>{esc(worked)}</p><h3>What to verify</h3><p>{esc(verify)}</p></div>
 <aside class="case-sample">{snippet(title,code)}<p class="fine">Illustrative example. Use the paths, resource names and context from your own test environment.</p>
 <h3>Explore the tools</h3>{chips(byid[key]['icons'])}</aside></div></section>'''
def homepage():
 html=part('home')
 for label_,k in [('AWS','aws'),('Kubernetes','kubernetes'),('Red Hat OpenShift','openshift')]:
  html=html.replace(f'<strong>{label_}</strong>',f'<a href="tool-{k}.html" class="inline-guide"><strong>{label_}</strong></a>')
 html=html.replace('<img src="assets/cloud.svg"', '<div class="cloud-image"><img src="assets/cloud.svg"')
 spots=[('docker',130,151,161,131),('aws',519,115,170,128),('kubernetes',349,242,249,156),('openshift',583,423,157,124),('terraform',170,463,152,119)]
 hotspots=''.join(f'<a class="cloud-link" href="tool-{k}.html" title="{names[k]} guide" aria-label="Learn about {names[k]}" style="left:{100*(x-w/2)/710:.3f}%;top:{100*(y-h/2)/610:.3f}%;width:{100*w/710:.3f}%;height:{100*h/610:.3f}%"><span>{names[k]}</span></a>' for k,x,y,w,h in spots)
 return html.replace('fetchpriority="high">','fetchpriority="high">'+hotspots+'</div>')
def experiences():
 intro=part('experience').replace('{{core}}',chips('kubernetes openshift aws'))
 nav=''.join(f'<a href="#area-{p}" data-area="area-{p}">{h}</a>' for h,keys,copy,test,p,q in focus)
 parts=[]
 for h,keys,copy,test,p,q in focus:
  parts.append(f'''<article class="work-area" id="area-{p}"><h2>{h}</h2><p>{esc(copy)}</p>{chips(keys)}
   <div class="work-exercise"><h3>{ui("FolderCode")} Related projects</h3><p>{esc(test)}</p>
   <div class="study-links">{projectlink(p)}{projectlink(q)}</div></div></article>''')
 return intro+f'''<section class="focus-section"><div class="wrap focus-layout"><aside><h2>Areas of work</h2><nav aria-label="Areas of work" class="focus-nav">{nav}</nav></aside>
 <div class="focus-main">{''.join(parts)}</div></div></section>'''
def certs():
 html=part('certifications')
 for k in ('aws','redhat'):
  html=html.replace(f'<img src="tech/{k}.webp" alt="">',iconlink(k,'cert-tool'))
 return html
def quizintro():
 html=part('podquiz').replace('<img src="tech/kubernetes.webp" alt="">',iconlink('kubernetes','sim-tool'))
 return html.replace('Kubernetes <b>·</b> NGINX <b>·</b> ConfigMap','<a class="inline-guide" href="tool-kubernetes.html">Kubernetes</a> <b>·</b> <a class="inline-guide" href="tool-nginx.html">NGINX</a> <b>·</b> ConfigMap')
def cta(h='Let’s connect',s='Have a DevOps role in mind or a workshop to plan?',b='Contact me',link='connect.html'):
 return f'<section class="contact"><div class="wrap contact-inner"><div><h2>{h}<span>.</span></h2><p>{s}</p></div>{btn(link,b,"MessageSquare","white")}</div></section>'
def page(key,current,h,desc,body,scripts=(),after=''):
 nav=''.join(f'<a href="{a.lower()}.html"'+(' aria-current="page"' if current==a else '')+f'>{a}</a>' for a in ['Home','Projects','Tools','Experience','Training','Certifications'])
 brand='<a class="brand" href="./" aria-label="Satya, portfolio"><img src="icons/satya.svg" width="35" height="37" alt="">Satya<span>.</span></a>'
 script=''.join(f'<script src="{f}.js" defer></script>\n' for f in ('portfolio',*scripts))
 contact=btn('connect.html','Let’s connect','MessageSquare','dark connect','aria-current="page"' if current=='Connect' else '')
 foot='<a href="connect.html">Let’s connect</a>' if current!='Connect' else '<a href="home.html">Home</a>'
 save(key+'.html',f'''<!doctype html>
<html lang="en"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>{esc(h)} | Satya Narayan Maheshwari</title>
<meta name="description" content="{esc(desc,quote=True)}"><meta name="theme-color" content="#ffffff">
<link rel="icon" href="icons/satya.svg" type="image/svg+xml">
<link rel="preload" as="font" type="font/woff" href="fonts/display.woff" crossorigin>
<link rel="preload" as="font" type="font/woff" href="fonts/body.woff" crossorigin>
<link rel="stylesheet" href="portfolio.css"><link rel="stylesheet" href="pages.css"><link rel="stylesheet" href="guides.css">
{script}</head>
<body class="page-{key}"><a class="skip" href="#main">Skip to content</a>
<header class="mast"><div class="wrap nav-wrap">{brand}
<nav class="navigation" aria-label="Main" id="navigation">{nav}</nav>
<div class="nav-actions">{contact}<button class="menu iconbutton" type="button" aria-label="Open navigation" aria-controls="navigation" aria-expanded="false">{ui('Menu')}{ui('X')}</button></div></div></header>
<main id="main">{body}</main>
<footer class="wrap footer">{brand}<p>© <span id="year">2026</span> Satya Narayan Maheshwari</p>{foot}</footer>
{after}</body></html>''')
def card(p):
 kind=p.get('kind','Interactive lab')
 tag='Open lab' if 'inputs' in p else {'Interactive demo':'Try demo','Code sample':'Read walkthrough','Case study':'Read case study'}[kind]
 key=p['key']
 label_='New lab' if key in fresh else kind
 a,b,c=p['icons'].split()
 return f'''<article class="work-card" data-group="{p['group']}" data-kind="{'lab' if 'inputs' in p else 'work'}" data-new="{int(key in fresh)}" data-tools="{names[a]} {names[b]} {names[c]} {aliases.get(a,'')} {aliases.get(b,'')} {aliases.get(c,'')}">
 <div class="project-art">{iconlink(b,'art-tool')}{iconlink(a,'art-tool')}{iconlink(c,'art-tool')}</div>
 <div class="work-info"><div class="card-index">{label_} · {p['group']}</div><h3><a href="{key}.html">{p['title']}</a></h3>
 <p>{p['summary']}</p><div class="open-card">{ui("Play" if "inputs" in p or key=="podquiz" else "BookOpen")} {tag}</div></div></article>'''
def grid(ps):return '<div class="project-grid">'+''.join(card(p) for p in ps)+'</div>'
def more(p):
 n=items[(items.index(p)+1)%len(items)]
 return storyblock(p["key"])+f'<div class="under-links">{btn("projects.html","All projects","Layers","light")}<a class="next-project" href="{n["key"]}.html"><span>Next project</span><strong>{n["title"]}</strong></a></div>'
def banner(tag,icon,h,copy,keys,actions=''):
 return f'<section class="page-banner"><div class="wrap banner-inner"><div>{label(tag,icon)}{title(h)}<p class="deck">{copy}</p>{actions}</div>{art(keys)}</div></section>'
def area(h,link=''):
 a=f'<a class="text-link" href="projects.html">{ui("Layers")} {link}</a>' if link else ''
 return f'<div class="section-heading"><h2>{h}<span>.</span></h2>{a}</div>'
def searchbar(text):
 return f'''<label class="search-box"><svg class="ui" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="10" cy="10" r="7"/><path d="M15.5 15.5L21 21"/></svg><input type="search" id="search" placeholder="{text}" aria-label="{text}"></label>'''
def filters_for(items):
 return ''.join(f'<button type="button" class="filter" data-value="{v}" aria-pressed="{str(i==0).lower()}">{a}</button>' for i,(v,a) in enumerate(items))
filters=filters_for([('all','All tools')]+[(str(i),g) for i,g in enumerate(groups)])
tiles=[]
for i,(g,keys) in enumerate(groups.items()):
 for k in keys.split():
  entry=book[k]
  tiles.append(f'''<a class="guide-tile work-card" data-group="{i}" data-kind="guide" data-tools="{esc(g)} {aliases.get(k,'')}" href="tool-{k}.html">
  {logo(k)}<div><h2>{names[k]}</h2><p>{esc(entry["short"])}</p></div></a>''')
directory=f'''<section class="wrap catalogue"><div class="projects-intro"><div>{label("Field guides","BookOpen")}{title("Tools")}<p class="deck">Pick a tool to see what it does, why it matters and how it fits into a working project.</p></div>
{searchbar("Search tools or topics")}</div>
<div class="filter-wrap"><div class="filters" aria-label="Tool categories">{filters}</div><p id="count" role="status">{len(book)} tools</p></div>
<div class="guide-grid">{''.join(tiles)}</div>
<div class="empty" hidden><h3>No tools found</h3><p>Try Kubernetes, Git or Linux.</p><button class="btn light" id="reset-search">Show all tools</button></div></section>'''
page('tools','Tools','Tools','Explore 25 guides with practical examples for DevOps tools, platforms and collaboration.',directory+cta('Ready to practice?','Try a release, a recovery drill or a monitoring problem.','All projects','projects.html'),('projects',))
for k,info in book.items():
 display=names[k]
 name='Red Hat Enterprise Linux' if k=='redhat' else 'Apache Kafka' if k=='apachekafka' else display
 apply=info["project"]
 nodes=''.join(f'<span>{esc(step)}</span>' for step in info['flow'])
 related=[p['key'] for p in items if k in p["icons"].split() and p['key']!=apply][:2]
 practice=projectlink(apply)+''.join(projectlink(x) for x in related)
 direct=btn(byid[apply]['key']+'.html','Try the lab' if apply in labids else 'View project','Play') if k not in ['linkedin','github'] else btn(li if k=='linkedin' else gh,'View profile','ExternalLink','primary',safe)
 docsname='LinkedIn Help' if k=='linkedin' else 'Official docs'
 guide=f'''<section class="guide-head"><div class="wrap guide-head-grid">
 <div><div class="crumb"><a href="tools.html">{ui('BookOpen')} All tools</a><span>/</span>{info["group"]}</div>
 {title(name)}<p class="deck">{esc(info['short'])}</p>
 <div class="inline-actions">{direct}{btn(refs[k],docsname,"BookOpen","light",safe)}</div></div>
 <div class="guide-graphic"><a class="icon-stage" href="#example" aria-label="See the {esc(display)} example">{logo(k,True)}</a><div class="mini-flow">{nodes}</div></div>
 </div></section>
 <section class="wrap guide-read"><div class="where">
 <article><h2>What it does<span>.</span></h2><p>{esc(info['what'])}</p></article>
 <article><h2>Why it matters<span>.</span></h2><p>{esc(info['why'])}</p></article></div>
 <div class="case-layout example-layout" id="example"><div class="case-notes">{label("Practical example","Terminal")}<h2>{esc(info['example'])}</h2><p>{esc(info['situation'])}</p></div>
 <div class="guide-snippet">{snippet(info['kind'],info['sample'])}</div>
 <div class="check-note"><h3>{ui("CircleCheck")} What to look for</h3><p>{esc(info['look'])}</p></div></div>
 <div class="guide-next"><div><h2>Related projects<span>.</span></h2><div class="study-links">{practice}</div></div>
 <div><h2>Related tools<span>.</span></h2>{chips(' '.join(info['peers']))}</div></div>
 <div class="under-links">{btn("tools.html","All tools","Layers","light")}{btn("projects.html","All projects","FolderCode","light")}</div></section>'''
 page("tool-"+k,"Tools",name+" guide",info["short"],guide)

page('index','Home','DevOps Engineer','Satya Narayan Maheshwari, DevOps engineer based in Jaipur. Explore Kubernetes, OpenShift, AWS, engineering labs and training.',homepage()+
 f'''<section class="stack-band"><div class="wrap">{tools("kubernetes openshift aws docker terraform jenkins ansible argocd")}<div class="browse-tools"><a href="tools.html" class="text-link">{ui("BookOpen")} Explore all 25 tools</a></div></div></section>
 <section class="block wrap">{area('Selected projects','All 24 projects')}{grid([labs[10],labs[1],labs[13]])}</section>
 <section class="teaching"><div class="wrap banner-inner">{art("linux kubernetes docker terraform ansible")}<div>{label("Hands-on training","GraduationCap")}
 <h2>Learn by troubleshooting<span>.</span></h2><p class="deck">My workshops start with a failed deployment or a broken service. Inspect the clues, test a fix and explain what changed.</p>
 {btn("training.html","Explore training","BookOpen")}</div></div></section>'''+cta())
profile=banner('DevOps engineer · Jaipur, India','CodeXml','Hi, I’m Satya','I’m Satya Narayan Maheshwari. I work on AWS infrastructure, Kubernetes and OpenShift releases. In the classroom, I turn operational challenges into hands-on labs.','kubernetes openshift aws ansible argocd','<div class="inline-actions">'+btn('experience.html','My experience','BriefcaseBusiness')+btn('training.html','Training','GraduationCap','light')+'</div>')
rows=[('Cloud & containers','I package workloads, manage releases and troubleshoot the Linux hosts underneath them.','aws kubernetes openshift helm docker podman linux redhat'),('Delivery & automation','I move builds from source control into repeatable pipelines and keep configuration in code.','git github githubactions jenkins maven azuredevops argocd terraform ansible'),('Operations & lab tools','I work with dashboards, logs and scripts. My labs also explore queues, replication and scaling.','prometheus grafana python bash nginx postgresql apachekafka')]
profile+='<section class="wrap block toolkit">'+'<div class="section-heading"><h2>Tools &amp; platforms<span>.</span></h2><a href="tools.html" class="text-link">Browse all guides</a></div>'
for h,b,icons in rows:profile+=f'<div class="tool-row"><div><h3>{h}</h3><p>{b}</p></div>{tools(icons)}</div>'
page('home','Home','Profile & tools','Meet Satya and explore his engineering tools.',profile+'</section>'+cta('Explore my work','Run a scenario, read a case study or inspect a pipeline.','View projects','projects.html'))
page('experience','Experience','Experience','Cloud engineering, DevOps tools, technical training and project walkthroughs.',experiences()+cta('Explore the projects','Try a complete scenario or inspect a delivery pipeline.','All 24 projects','projects.html'))
page('certifications','Certifications','Certifications & education','AWS and Red Hat certifications, education and hands-on training.',certs()+cta('From theory to practice','Explore workshops in Red Hat Linux, containers, Kubernetes and cloud infrastructure.','View training','training.html'))
filters=''.join(f'<button type="button" class="filter" data-value="{v}" aria-pressed="{str(i==0).lower()}">{a}</button>' for i,(v,a) in enumerate([('all','All projects'),('new','10 new labs'),('lab','20 labs'),('work','Other work'),('Delivery','Delivery'),('Resilience','Resilience'),('Platforms','Platforms'),('Observability','Observability')]))
project=f'''<section class="wrap catalogue"><div class="projects-intro"><div>{label("Engineering portfolio","FolderCode")}{title("Projects")}<p class="deck">Explore 20 interactive labs, a quiz, two pipeline walkthroughs and an AWS case study. Select a title for the project or an icon for its tool guide.</p></div>
 <label class="search-box"><svg class="ui" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="10" cy="10" r="7"/><path d="M15.5 15.5L21 21"/></svg><input type="search" id="search" placeholder="Search projects or tools" aria-label="Search projects or tools"></label></div>
 <div class="filter-wrap"><div class="filters" aria-label="Project filters">{filters}</div><p id="count" role="status">24 projects</p></div>
 {grid(items)}
 <div class="empty" hidden><h3>No projects found</h3><p>Try searching for AWS or clear the filters.</p><button class="btn light" id="reset-search">Show all projects</button></div>
 <div class="repo-more">{iconlink("github","repo-icon")}<a href="{gh}?tab=repositories" {safe}>All GitHub repositories</a></div></section>'''
page('projects','Projects','Projects','24 projects including 20 interactive DevOps labs with downloadable source code and tests.',project+cta(),('projects',))
def crumb(kind):return f'<div class="crumb"><a href="projects.html">{ui("Layers")} Projects</a><span>/</span>{kind}</div>'
def header(p,kind):
 return f'''{crumb(kind)}<div class="detail-title"><div>{title(p["title"])}<p class="deck">{p.get("task",p["summary"])}</p></div><div class="flow-logos">{tools(p["icons"])}</div></div>'''
for p in labs:
 form=[]
 for i,(k,(lab,low,high,step)) in enumerate(p['inputs'].items()):
  default=p['incident'][i]
  form.append(f'''<div class="control"><div class="slider-row"><label for="slide-{k}">{lab}</label>
  <input id="value-{k}" type="number" required min="{low}" max="{high}" step="{step}" value="{default}" aria-label="{lab} exact value"></div>
  <input type="range" min="{low}" max="{high}" step="{step}" value="{default}" id="slide-{k}" data-name="{k}"></div>''')
 key=p['key']
 detail=f'''<section class="wrap project-detail">{header(p,"Interactive lab")}
 <div class="workbench"><section class="parameters"><div class="control-head"><h2>Scenario inputs</h2><button id="reset-model" aria-label="Reset inputs" title="Reset inputs" class="iconbutton">{ui("RotateCcw")}</button></div>
 <div class="presets"><button aria-pressed="true" id="incident">Incident</button><button aria-pressed="false" id="recovery">Recovery</button></div>
 {''.join(form)}<p id="input-error" role="alert" hidden></p></section>
 <section class="dashboard" aria-label="Simulation output"><div class="flow-labels">{' · '.join(p['flow'])}</div>
 <div id="diagnosis" aria-live="polite" aria-atomic="true"></div><div id="metrics"></div><div id="charts"></div>
 <button class="text-link" id="save-report">{ui("FileText")} Export result (JSON)</button></section></div>
 <div class="model-info"><div><h2>How it works</h2><ol id="reasoning"></ol><p>{p['note']}</p>
 <a class="text-link" href="{p['ref'][1]}" {safe}>{ui("BookOpen")} {p['ref'][0]}</a></div>
 <aside class="source"><h3>{ui('Terminal')} Run locally</h3>
 <p>Unzip the project and open its folder. Use Node.js 18 or later to run the sample and its tests.</p>
 <pre><code>node run.cjs incident.json
node test.cjs</code></pre>
 <a class="btn primary" href="labs/{key}.zip" download>{ui("FolderCode")} Download code (.zip)</a>
 <p class="fine">Offline simulation with sample data. No cloud credentials required.</p></aside></div>{more(p)}</section>'''
 page(key,'Projects',p['title'],p['summary'],detail,(f'labs/{key}','simulator'))
p=extra[0]
page('podquiz','Projects','PodQuiz','A Hinglish Kubernetes quiz and simulated rolling update.',f'<section class="wrap project-detail">{crumb("Interactive demo")}{quizintro()}{more(p)}</section>',('podquiz',),part("quiz"))
p=extra[1]
page('aws-modules','Projects',p['title'],p['summary'],f'<section class="wrap project-detail">{header(p,"Case study")}<article class="reading">{part("case")}</article>{more(p)}</section>')
notes=[
 ('Simple_maven_app/blob/main/jenkins/Jenkinsfile','View Jenkinsfile',[
  ('Package the application','The Build stage packages the Java application with Maven in batch mode. It skips tests so that the next stage has its own output.','mvn -B -DskipTests clean package'),
  ('Keep test evidence','The Test stage runs Maven tests. Its post step always attempts to collect the Surefire XML reports, so a failed run can still explain which tests failed.','mvn test'),
  ('Gate delivery','An unstable result skips later stages. When the prior stages succeed, Jenkins delegates delivery to a shell script. The script runs the application as a lab exercise.','./jenkins/scripts/deliver.sh')]),
 ('my_pipeline/blob/master/azure-pipelines.yml','View Azure YAML',[
  ('Restore packages','The pipeline targets the master branch and a Windows agent. The first .NET task restores dependencies before the build.','vmImage: windows-latest'),
  ('Review the build inputs','The YAML declares RestoreBuildProjects, but the Build task references Parameters.RestoreBuildProjects. I would check the pipeline variables and resolve the mismatch before relying on the build.',"projects: '$(Parameters.RestoreBuildProjects)'"),
  ('Publish an artifact','The publish step stages a ZIP. The final task can run after a failure, so the presence of an artifact alone cannot establish a successful build.','condition: succeededOrFailed()')])]
for p,(url,link,noteset) in zip(extra[2:],notes):
 text=''.join(f'<h3>{h}</h3><p>{copy}</p><pre><code>{code}</code></pre>' for h,copy,code in noteset)
 page(p['key'],'Projects',p['title'],p['summary'],f'''<section class="wrap project-detail">{header(p,"Code walkthrough")}<div class="reading">{text}
 <a href="{gh}/{url}" {safe} class="btn primary">{ui("FolderCode")} {link}</a></div>{more(p)}</section>''')
tracks=[
 ('Linux & Ansible','linux ansible bash','Diagnose a failed Linux service','Identify the first meaningful error, inspect the unit configuration and use automation to reproduce a fix.',
  ['Read the systemd unit state and its recent journal entries.','Compare file permissions and service accounts with a working host.','Run the configuration playbook twice and check that the second run has no changes.'],
  'systemctl status myapp.service\njournalctl -u myapp.service -n 30','The service exits with a configuration error. What would you inspect first?',
  ['The most recent service journal','The CPU core count','The Git branch name'],0,'The journal shows errors from the service process and often identifies the file or line that failed.','node-maintenance','Try the maintenance lab'),
 ('Containers & CI/CD','docker jenkins maven','Separate build and test failures','Follow an application from source code to a tested artifact. Read evidence from a failed CI run.',
  ['Package a Java application with Maven.','Inspect a JUnit report from a failed test run.','Balance test suites across Jenkins executors.'],
  'mvn -B -DskipTests clean package\nmvn test','A build has a JAR, but one test failed. What helps locate that test?',
  ['The Docker image tag','The Surefire XML report','The dependency cache'],1,'The report records the test case, its status and diagnostic details.','jenkins-parallel','Try the Jenkins lab'),
 ('Kubernetes','kubernetes helm nginx','Troubleshoot a rollout','Trace a request from a Service to a healthy Pod and identify what prevents an application from becoming ready.',
  ['Match Service selectors to Pod labels.','Check readiness probes and EndpointSlices.','Observe a simulated rollout, roll back and compare releases.'],
  'kubectl get pods -n pq-lab -o wide\nkubectl get endpointslices -n pq-lab','A Pod shows Running and READY 0/1. Which signal would you inspect before sending traffic?',
  ['The image size','The cluster creation date','The readiness probe result'],2,'Running describes the Pod phase. Readiness indicates whether the workload can accept normal Service traffic.','podquiz','Try PodQuiz in Hinglish'),
 ('OpenShift & GitOps','openshift argocd git','Release a canary through an OpenShift Route','Plan a gradual release by comparing traffic, errors and application health before promotion.',
  ['Trace a Route to its primary and alternate Services.','Compare weighted traffic against an error budget.','Model a failed wave and decide when to pause promotion.'],
  'oc get routes -n demo\noc get services -n demo','A new service has weight 10 and the stable one has weight 90. What share goes to the new one in the ideal model?',
  ['About 10%','About 50%','About 90%'],0,'Divide the new weight by the total. Real traffic may differ because of session affinity or small samples.','openshift-canary','Try the canary lab'),
 ('AWS & Terraform','aws terraform githubactions','Review an infrastructure change','Read a Terraform plan, identify replacements and account for failure across availability zones.',
  ['Group proposed changes by creation, update and deletion.','Identify replacements and protected resources.','Test the planned node count during a zone outage.'],
  'terraform show -json tfplan','An existing resource will be replaced. How should the review count its impact?',
  ['Only a new resource','One create and one destroy','Only an in-place update'],1,'Replacement removes the old object and creates a new one. Check dependencies, ordering and data retention before approving.','terraform-policy','Try the Terraform lab')]
links=[]
content=[]
for i,(name,icons,goal,lead,steps,cmd,question,choices,correct,why,target,action) in enumerate(tracks):
 k=icons.split()[0]
 links.append(f'<div class="track-pair">{iconlink(k,"track-icon")}<a class="track-link" href="training.html?track={k}" data-track="{k}" aria-controls="lesson-{k}"'+(' aria-current="true"' if not i else '')+f'>{name}</a></div>')
 buttons=''.join(f'<button class="choice" data-right="{int(j==correct)}"><span>{chr(65+j)}</span>{q}</button>' for j,q in enumerate(choices))
 content.append(f'''<article class="lesson" id="lesson-{k}" {'' if not i else 'hidden'}>
 <div class="lesson-heading"><div>{label("Workshop outline","BookOpen")}<h3>{goal}</h3></div><div class="triad">{''.join(iconlink(x,'triad-icon') for x in icons.split())}</div></div>
 <p>{lead}</p><ol class="lesson-list">{''.join(f"<li>{ui('CircleCheck')} {step}</li>" for step in steps)}</ol>
 <div class="terminal"><div>{ui("Terminal")} Example commands</div><pre><code>{esc(cmd)}</code></pre></div>
 <section class="practice"><h4>Quick check</h4><p>{question}</p>{buttons}<div role="status" class="feedback" hidden><strong></strong><p>{why}</p></div></section>
 <div class="inline-actions">{btn(target+".html",action,"Play")}{btn("connect.html?topic=training","Discuss a workshop","MessageSquare","light")}</div></article>''')
train=banner("Technical training","GraduationCap","Hands-on DevOps","I teach engineering students and working professionals through practical workshops. Pick a topic, work through a troubleshooting question and test your answer.","kubernetes linux docker aws openshift")
train+=f'''<section class="wrap block workshop">{area("Training tracks")}<div class="track-layout"><nav class="track-nav" aria-label="Training tracks">{''.join(links)}</nav><div class="lessons">{''.join(content)}</div></div></section>'''
page('training','Training','Hands-on training','Explore five practical workshop tracks with command examples, quizzes and labs.',train,('training',))
contacts=f'''<section class="wrap block connect-page"><div class="contact-lead">
 {label("Jaipur, India","MapPin")}{title("Let’s connect")}<p class="deck">For DevOps roles, technical workshops or a project discussion, send me a message on LinkedIn. You can also explore my work on GitHub.</p></div>
 <div class="channels">
 <div class="channel">{iconlink("linkedin","channel-icon")}<div><h2><a href="{li}" {safe}>LinkedIn</a></h2><p>Satya Narayan Maheshwari</p></div><span><a href="{li}" {safe}>View profile</a></span></div>
 <div class="channel">{iconlink("github","channel-icon")}<div><h2><a href="{gh}" {safe}>GitHub</a></h2><p>@Shard2003</p></div><span><a href="{gh}" {safe}>View repositories</a></span></div></div>
 <section class="composer"><div><h2>Start a conversation<span>.</span></h2><p>Choose a topic, edit the message and copy it into LinkedIn.</p>
 <div class="topics"><button class="filter" aria-pressed="true" data-topic="role">Hiring</button><button class="filter" aria-pressed="false" data-topic="training">Training</button><button class="filter" aria-pressed="false" data-topic="project">Project</button></div></div>
 <div><label for="draft">Message preview</label>
 <textarea id="draft" rows="5">Hi Satya, I’d like to discuss a DevOps opportunity with you. Could we set up a short call this week?</textarea>
 <div class="inline-actions"><button id="copy" class="btn primary">{ui("Copy")} Copy message</button><a class="text-link" href="{li}" {safe}>Open LinkedIn</a></div>
 <p id="copy-status" role="status"></p></div></section></section>'''
page('connect','Connect','Connect','Reach Satya on LinkedIn or view his GitHub profile.',contacts,('connect',))
