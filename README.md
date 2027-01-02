# k8s-cicd-lab

A project for learning CI/CD and Kubernetes. It runs a simple web app on a Kubernetes cluster on my own machine.

## App

The features are kept simple: users can register and log in.

| Frontend | Backend | Database |
|---|---|---|
| React | Spring Boot | PostgreSQL |

## Stage 1: Kubernetes and CI/CD (done)

**Release: [v1.0-k8s-cicd](https://github.com/qianxusheng/k8s-cicd-lab/releases/tag/v1.0-k8s-cicd)**

To see or try the Kubernetes and CI/CD setup, use this release. It has the full version: `dev`, `staging` and `prod`, each with its own branch, namespace and database.

```bash
git clone --branch v1.0-k8s-cicd https://github.com/qianxusheng/k8s-cicd-lab.git
```

## Cluster

My environment is one Windows machine. Docker runs three containers, each container is a node, and the three nodes together form the cluster. It is created with [kind](https://kind.sigs.k8s.io/).

```mermaid
flowchart LR
    subgraph windows["Windows + Docker"]
        subgraph cluster["Kubernetes cluster"]
            cp["Control plane"]
            w1["Worker 1"]
            w2["Worker 2"]
        end
    end
```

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
        argo["Argo CD"] --> pods["App Pods"]
    end

    argo -. "watches" .-> git
    pods -. "pull images" .-> ghcr
```

GitHub cannot reach a cluster on my machine, so nothing is pushed to it. Argo CD connects out and checks this repo instead. More details are in [NOTES.md](NOTES.md).

## Set up the cluster

<details>
<summary>Commands</summary>

Needs Docker, kind, kubectl and Helm. The images are private, so fork this repo, replace `qianxusheng` with your GitHub username in `k8s/`, and let the pipeline build your own images first.

```bash
# 1. Cluster and namespaces
kind create cluster --name lab --config k8s/kind-cluster.yaml
kubectl apply -f k8s/namespaces.yaml

# 2. Traefik, the gateway
helm repo add traefik https://traefik.github.io/charts
helm install traefik traefik/traefik -n traefik --create-namespace -f k8s/gateway/values.yaml

# 3. Secrets (never committed)
kubectl create secret generic db-secret -n prod \
  --from-literal=POSTGRES_USER=app1 \
  --from-literal=POSTGRES_PASSWORD=<password>
kubectl create secret docker-registry ghcr-secret -n prod \
  --docker-server=ghcr.io \
  --docker-username=<github-user> \
  --docker-password=<token with read:packages>

# 4. Database
kubectl apply -k k8s/db/overlays/prod

# 5. Argo CD, which then deploys the app
kubectl create namespace argocd
kubectl apply -n argocd --server-side \
  -f https://raw.githubusercontent.com/argoproj/argo-cd/stable/manifests/install.yaml
kubectl apply -f k8s/argocd/app1-prod.yaml
```


</details>

## Repository

```text
k8s-cicd-lab/
├── .github/workflows/     # CI/CD pipeline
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
│   │   └── overlays/      # One folder each for dev, staging and prod
│   └── db/                # PostgreSQL, also base + overlays
├── NOTES.md               # What I learned
└── README.md
```
