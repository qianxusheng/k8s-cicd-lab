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

## Repository

Both apps live in this one repository, so they are easier to manage.

```text
k8s-gitops-lab/
├── app1/
│   ├── frontend/
│   └── backend/
├── app2/
│   ├── frontend/
│   └── backend/
├── k8s/        # Kubernetes config
└── README.md
```