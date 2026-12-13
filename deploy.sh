#!/bin/sh
# Run from a checkout or extracted ZIP with sh deploy.sh
set -eu
cd "$(dirname "$0")"
ns=satya-portfolio
command -v kubectl >/dev/null || { echo 'kubectl is required. Use a Kubernetes playground terminal.' >&2; exit 1; }
test -s portfolio.yaml || { echo 'Missing portfolio.yaml.' >&2; exit 1; }
printf 'Kubernetes context: '
kubectl config current-context
kubectl apply -f portfolio.yaml
if ! kubectl -n "$ns" rollout status deployment/portfolio --timeout=180s; then
    kubectl -n "$ns" get pods -o wide
    kubectl -n "$ns" get events --sort-by=.lastTimestamp | tail -n 12
    exit 1
fi
kubectl -n "$ns" get pods,svc -o wide
port=$(kubectl -n "$ns" get svc portfolio -o jsonpath='{.spec.ports[0].nodePort}')
if command -v curl >/dev/null 2>&1; then
    ip=$(kubectl get nodes -o jsonpath='{.items[0].status.addresses[?(@.type=="InternalIP")].address}' 2>/dev/null || true)
    if [ -n "$ip" ] && curl -fsS --retry 4 --retry-connrefused --connect-timeout 3 --max-time 6 "http://$ip:$port/index.html" | grep -q 'Satya Narayan Maheshwari'; then
        echo "Portfolio homepage verified on NodePort $port."
    else
        echo "NodePort test unavailable from this shell. Check Traffic / Ports or use port-forward."
    fi
fi
if [ -s /etc/killercoda/host ]; then
    printf '\nKillercoda URL\n'
    sed "s/PORT/$port/g" /etc/killercoda/host
    printf '\n'
fi
echo "Killercoda > Traffic / Ports > $port"
echo "For local access with kubectl use: kubectl -n $ns port-forward svc/portfolio 8080:80"
