# k8s-cicd-lab

A project for learning CI/CD and Kubernetes. It will run two simple web apps on a Kubernetes cluster on my own machine, to simulate one Kubernetes infrastructure serving many applications.

## Apps

The features are kept simple. Each app has a frontend, a backend and a database.

| App | Frontend | Backend | Database |
|---|---|---|---|
| App 1 | React | Spring Boot | Yes |
| App 2 (planned) | React | Python (FastAPI or Flask) | Yes |

## Cluster

Everything runs on one Windows machine. [kind](https://kind.sigs.k8s.io/) creates the cluster inside Docker, and each node is a container: one control plane and two workers.

```mermaid
flowchart TB
    browser(["Browser<br/>app1-dev.localhost"])

    subgraph windows["My Windows machine"]
        subgraph docker["WSL + Docker"]
            subgraph cluster["kind cluster: lab (1 control plane + 2 workers)"]
                cp["<b>Control plane node</b><br/>API server, scheduler, etcd<br/>host port 80 → NodePort 30080"]
                subgraph workers["2 worker nodes (Pods can run on either one)"]
                    subgraph nsTraefik["namespace: traefik"]
                        traefik["Traefik<br/>(gateway)"]
                    end
                    subgraph nsArgo["namespace: argocd"]
                        argo["Argo CD"]
                    end
                    subgraph nsDev["namespace: dev"]
                        fe["frontend<br/>nginx + React"]
                        be["backend<br/>Spring Boot"]
                        db[("PostgreSQL<br/>+ 1Gi volume")]
                    end
                end
            end
        end
    end

    browser --> cp --> traefik --> fe -- "/api" --> be
    be -. "not connected yet" .-> db
    argo -. "deploys" .-> fe & be
```

| Installed in the cluster | Namespace | Purpose |
|---|---|---|
| Traefik | `traefik` | Gateway. Routes requests to an app by hostname |
| Argo CD | `argocd` | Watches this repo and deploys App 1 when the YAML changes |
| App 1 | `dev` | Frontend, backend and database |

## CI/CD

```mermaid
flowchart LR
    push(["Push to main"]) --> test["Test"] --> build["Build images"] --> ghcr[("GHCR")]
    build --> tag["Commit new<br/>image tag"] --> git[("This repo")]

    subgraph gh["GitHub Actions"]
        test
        build
        tag
    end
    subgraph lab["Cluster on my machine"]
        argo["Argo CD"] --> pods["App 1 Pods"]
    end

    argo -. "watches" .-> git
    pods -. "pull images" .-> ghcr
```

GitHub cannot reach a cluster on my machine, so nothing is pushed to it. Argo CD connects out and checks this repo instead. More details are in [NOTES.md](NOTES.md).

## Set up the cluster

Needs Docker, kind, kubectl and Helm. Run from the root of this repo.

```bash
# 1. Cluster and namespace
kind create cluster --name lab --config k8s/kind-cluster.yaml
kubectl apply -f k8s/namespaces.yaml

# 2. Traefik
helm repo add traefik https://traefik.github.io/charts
helm install traefik traefik/traefik -n traefik --create-namespace -f k8s/gateway/values.yaml

# 3. Secrets (never committed)
kubectl create secret generic db-secret -n dev \
  --from-literal=POSTGRES_USER=app1 \
  --from-literal=POSTGRES_PASSWORD=<password>
kubectl create secret docker-registry ghcr-secret -n dev \
  --docker-server=ghcr.io \
  --docker-username=<github-user> \
  --docker-password=<token with read:packages>

# 4. Database
kubectl apply -k k8s/db/overlays/dev

# 5. Argo CD, which then deploys App 1
kubectl create namespace argocd
kubectl apply -n argocd --server-side \
  -f https://raw.githubusercontent.com/argoproj/argo-cd/stable/manifests/install.yaml
kubectl apply -f k8s/argocd/app1-dev.yaml
```

Then open http://app1-dev.localhost.

## Setup plan

Start with one branch (`main`) and one environment (`dev`).

- [x] **1. Kubernetes:** run a local cluster
- [x] **2. App 1 skeleton:** bare React page that calls a bare Spring Boot `hello` endpoint
- [x] **3. Manual deploy:** write the Dockerfiles and YAML, then deploy with `kubectl`
- [ ] **4. Database:** add PostgreSQL for App 1 and connect Spring Boot to it
- [ ] **5. CI/CD:** push to `main`, and App 1 is tested, built and deployed automatically
- [ ] **6. App 1:** build the real features
- [ ] **7. More environments:** add `staging` and `prod`, each in its own namespace
- [ ] **8. App 2:** add React, Python and its own database, with its own pipeline

After step 7, changes move through the branches `dev` → `staging` → `main` (prod).

## Repository

```text
k8s-cicd-lab/
├── .github/workflows/     # One pipeline per app
├── app1/
│   ├── frontend/          # React
│   └── backend/           # Spring Boot
├── k8s/
│   ├── kind-cluster.yaml  # Nodes and port mapping
│   ├── namespaces.yaml
│   ├── gateway/           # Traefik settings
│   ├── argocd/            # What Argo CD watches
│   ├── app1/
│   │   ├── base/          # Shared by all environments
│   │   └── overlays/dev/  # Only what is different in dev
│   └── db/                # PostgreSQL, also base + overlays
├── NOTES.md               # What I learned
└── README.md
```
