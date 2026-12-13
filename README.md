# Satya Narayan Maheshwari · DevOps Portfolio

Kubernetes, OpenShift aur AWS portfolio. 57 pages, 25 English tool guides, 24 projects, 20 interactive DevOps labs, downloadable practice code, Training aur Connect. Connect par sirf LinkedIn aur GitHub links hain. Lab simulations browser mein chalti hain.

## What changed in v3

- Select any tool icon to read what the tool does, why it matters and how to interpret a practical example.
- On the Projects page, choose **10 new labs** to try the latest exercises. Select a project title to open its walkthrough. The Incident and Recovery controls let you compare sample inputs.
- The Experience page groups work by the tools used and links each area to two practical projects.
- The simulations use sample data. They can run offline after extraction. The values shown are practice results.

## Killercoda par abhi chalao

[Free Kubernetes Playground](https://killercoda.com/playgrounds/scenario/kubernetes) kholo. Jab `controlplane` ka terminal ready ho, neeche se **ek** tarika choose karo.

### 1. Seedha YAML se deploy

ZIP extract karo. Uske andar `satya-portfolio/portfolio.yaml` milegi. Sirf isi file ko lab ke **Editor / IDE** mein Explorer ke folder par right-click karke **Upload Files** se upload karo. File ko terminal mein paste karne ki zaroorat nahi hai.

Usi folder mein terminal kholo. Agar terminal mein file nahi dikhe to Explorer mein file par right-click karke **Copy Path** lo aur command mein uska full path do.

```sh
ls -lh portfolio.yaml
kubectl apply -f portfolio.yaml
kubectl -n satya-portfolio rollout status deployment/portfolio --timeout=180s
kubectl -n satya-portfolio get pods,svc
sed 's/PORT/30081/g' /etc/killercoda/host
```

- `apply` namespace, Service, ConfigMaps aur Deployment banata ya update karta hai.
- `-n` se portfolio ka namespace select hota hai. `rollout status` dono replicas ready hone ka wait karta hai.
- `get pods,svc` mein dono Pods ka READY `1/1` aur Service ka port `80:30081/TCP` check karo.
- Last command ka link kholo. Ya terminal ke top-right mein **Traffic / Ports** se controlplane port **30081** open karo.

### 2. ZIP se deploy

Browser lab mein ZIP upload karne ke baad usi folder ke terminal mein ye commands chalao. Agar unzip available nahi hai, upar wale YAML steps use karo.

```sh
unzip Satya-Portfolio-Kubernetes-v3.zip
cd satya-portfolio
sh deploy.sh
```

Script YAML apply karti hai, rollout check karti hai aur Killercoda mein link print karti hai. Agar pehle se v2 deployed hai, usi cluster mein v3 ko apply karne se naya rollout hoga. Namespace aur NodePort same hain.

**Time limit** — Killercoda ka free session maximum 1 hour hai. Session delete hone par URL aur cluster dono chale jaate hain. Saved ZIP se next session mein phir deploy kar sakte ho. 24×7 Kubernetes hosting ke liye running cluster aur public access chahiye. Secret, passwords ya kubeconfig ko public repo mein kabhi mat daalna.

## Website kaise chalti hai

- Browser ka request NodePort `30081` se Service port `80` par aur phir NGINX port `8080` par jaata hai.
- `portfolio.yaml` mein saari site files compressed hain. ConfigMaps ko chhote parts mein baanta hai taaki normal `kubectl apply` kaam kare.
- Har Pod ka init container SHA-256 verify karke files extract karta hai. NGINX read-only directory se serve karta hai. Do replicas aur readiness probes traffic handle karte hain.
- Cluster ko public `nginx:stable-alpine` image pull karni hogi. Docker build, registry account, Node.js aur Python ki deployment ke time zaroorat nahi hai.
- `dist/assets/podquiz.yaml` ek alag quiz demo hai. Is portfolio ke liye sirf root wali `portfolio.yaml` apply karo.

## Test aur troubleshooting

**Kya website HTTP 200 de rahi hai?**

```sh
kubectl -n satya-portfolio get endpointslices
IP=$(kubectl get nodes -o jsonpath='{.items[0].status.addresses[?(@.type=="InternalIP")].address}')
curl -I "http://$IP:30081/"
```

**Pod Ready nahi hai?**

```sh
kubectl -n satya-portfolio get pods -o wide
kubectl -n satya-portfolio describe pods
kubectl -n satya-portfolio get events --sort-by=.lastTimestamp
kubectl -n satya-portfolio logs deployment/portfolio -c unpack
kubectl -n satya-portfolio logs deployment/portfolio -c web
```

| Problem | Kya karo |
| --- | --- |
| YAML parse error | Downloaded file dobara upload karo. GitHub ke web page ka HTML ya partial text apply mat karo. |
| ImagePullBackOff | Events mein registry access ya rate limit dekho. Cluster ko NGINX image pull karni hai. |
| Port already allocated | File mein `nodePort: 30081` ko kisi free NodePort jaise `30082` se replace karo. Phir apply karke wahi naya port kholo. |
| File not found | `pwd` aur `ls -lh` se folder dekho. `kubectl apply -f /full/path/portfolio.yaml` mein actual path do. |
| URL expire ho gaya | Fresh playground start karke phir deploy karo. |

**Apne laptop ke cluster par** agar local kubectl configured hai, usi terminal mein ye chalao aur [localhost](http://127.0.0.1:8080) kholo. Terminal open rakho. Browser lab mein Traffic / Ports use karo.

```sh
kubectl -n satya-portfolio port-forward svc/portfolio 8080:80
```

## Code map

| File | What to edit |
| --- | --- |
| `src/toolbook.py` | English tool descriptions, examples and links between guides |
| `src/docs.json` | External documentation links |
| `src/experience.py` | Work areas, tools and project recommendations |
| `src/stories.py` | Project walkthroughs and verification steps |
| `src/labs.cjs` and `src/advanced.cjs` | Interactive lab models and test presets |
| `src/pages.py` and `src/parts/` | HTML generator and page templates |
| `dist/guides.css` | Guide layouts and clickable icons |
| `k8s/` | Service, namespace, NGINX configuration and Deployment template |

## Edit aur rebuild

`dist/` mein ready HTML, CSS, JavaScript, fonts, icons aur labs hain. `src/` mein page generator, templates aur lab logic hain. `k8s/` mein generator ke inputs hain. Website ka preview aur YAML rebuild Python 3.9+ se ho jaayega.

```sh
python3 -m http.server 8000 --directory dist --bind 127.0.0.1
```

[Local preview](http://127.0.0.1:8000) dekho, phir Ctrl+C. `dist/` mein direct edits kiye hain to ye chalao.

```sh
python3 build-manifest.py
kubectl apply -f portfolio.yaml
kubectl -n satya-portfolio rollout status deployment/portfolio --timeout=180s
```

`src/` ya lab content change karne ke baad generated files dobara banane ke liye pehle ye do commands chalao. Inse generated HTML aur lab files overwrite hoti hain. Node.js 18+ aur Python 3 chahiye. Uske baad upar wale rebuild aur apply steps repeat karo.

```sh
python3 -B src/pages.py
python3 -B src/check.py
```

Optional local container preview ke liye Dockerfile bhi included hai.

```sh
docker build -t satya-portfolio:local .
docker run --rm -p 127.0.0.1:8080:8080 satya-portfolio:local
```

## Rollback aur cleanup

Agar previous deployment revision available hai to rollback kar sakte ho. Purane ConfigMaps rollback ke liye rehne do.

```sh
kubectl -n satya-portfolio rollout history deployment/portfolio
kubectl -n satya-portfolio rollout undo deployment/portfolio
```

Sirf jab lab se project hatana ho aur namespace mein koi doosra kaam na ho tab neeche wali command chalao. Isse poora `satya-portfolio` namespace delete ho jaayega.

```sh
kubectl delete namespace satya-portfolio
```

[Killercoda FAQ](https://killercoda.com/faq/) · [Traffic / Ports](https://killercoda.com/creators) · [Kubernetes Service](https://kubernetes.io/docs/concepts/services-networking/service/) · [ConfigMaps](https://kubernetes.io/docs/concepts/configuration/configmap/) · [Init containers](https://kubernetes.io/docs/concepts/workloads/pods/init-containers/)
