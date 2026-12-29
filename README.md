# k8s-cicd-lab

A project for learning CI/CD and Kubernetes. It deploys two simple web apps to a Kubernetes cluster on my own machine, to simulate one Kubernetes infrastructure serving many applications.

## Apps

The features are kept simple. Each app has a frontend, a backend and a database.

| App | Frontend | Backend | Database |
|---|---|---|---|
| App 1 | React | Spring Boot | Yes |
| App 2 | React | Python (FastAPI or Flask) | Yes |

## Overview

```mermaid
flowchart LR
    code(["Push code"]) --> cicd["CI/CD<br/>test, build, deploy"]
    cicd --> k8s

    subgraph k8s["Kubernetes on my machine"]
        subgraph app1["App 1"]
            fe1["React"] --> be1["Spring Boot"] --> db1[("Database")]
        end
        subgraph app2["App 2"]
            fe2["React"] --> be2["Python"] --> db2[("Database")]
        end
    end
```

## Setup plan

Start with one branch (`main`) and one environment (`dev`).

- [ ] **1. Kubernetes:** run a local cluster
- [ ] **2. App 1 skeleton:** bare React page that calls a bare Spring Boot `hello` endpoint
- [ ] **3. Manual deploy:** write the Dockerfiles and YAML, then deploy with `kubectl`
- [ ] **4. Database:** add PostgreSQL for App 1 and connect Spring Boot to it
- [ ] **5. CI/CD:** push to `main`, and App 1 is tested, built and deployed automatically
- [ ] **6. App 1:** build the real features
- [ ] **7. More environments:** add `staging` and `prod`, each in its own namespace
- [ ] **8. App 2:** add React, Python and its own database, with its own pipeline

After step 7, changes move through the branches `dev` → `staging` → `main` (prod).

## Repository

```text
k8s-gitops-lab/
├── .github/workflows/   # One pipeline per app
├── app1/
│   ├── frontend/
│   └── backend/
├── app2/
│   ├── frontend/
│   └── backend/
├── k8s/
│   ├── base/            # Shared by all environments
│   └── overlays/        # One folder per environment, dev first
└── README.md
```