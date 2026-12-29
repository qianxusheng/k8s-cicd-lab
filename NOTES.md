# Learning Notes

## Kubernetes

### What is kind?

kind stands for **Kubernetes in Docker**. It creates and deletes a local Kubernetes cluster.

Kubernetes needs Linux machines as nodes. kind uses a Docker container to stand in for a machine. This is only for local use. In a company, nodes are real servers.

```bash
kind create cluster --name lab
```

```text
Docker
└── lab-control-plane (container = node)
    └── containerd
        └── Pod
            └── container
```

The container runtime inside the node is **containerd**, not Docker. Docker only runs the outer layer, the node itself.

### What is kubectl?

kubectl is the command-line tool for **talking to a cluster**. It is just an API client: it sends HTTPS requests to the cluster's API server.

```bash
kubectl get nodes               # list the machines in the cluster
kubectl get pods -A             # list all Pods
kubectl create namespace dev    # create a namespace
```

---

## Docker

### Multi-stage build → small image

Build in one stage, run in another. Only the last stage becomes the image.

```dockerfile
FROM maven:3-eclipse-temurin-21 AS build
# ... compile the jar ...

FROM eclipse-temurin:21-jre
COPY --from=build /app/target/*.jar app.jar
```

| | Build stage | Final image |
|---|---|---|
| Backend | Maven + JDK | JRE + jar |
| Frontend | Node | nginx + `dist/` |

### Layer caching → fast build

When a layer changes, every layer after it is rebuilt. So copy the dependency list first and the source code last.

| | Before | After |
|---|---|---|
| Backend | `COPY . .`<br>`RUN mvn package` | `COPY pom.xml .`<br>`RUN mvn dependency:go-offline`<br>`COPY src ./src`<br>`RUN mvn package` |
| Frontend | `COPY . .`<br>`RUN npm ci && npm run build` | `COPY package*.json ./`<br>`RUN npm ci`<br>`COPY . .`<br>`RUN npm run build` |
| After a code change | Downloads all dependencies again | Reuses the cached dependencies |

### .dockerignore → clean build

Keeps local files (`node_modules`, `dist`, `target`) out of `COPY . .`. Otherwise my local `node_modules` would overwrite the one installed in the container.

---

## Frontend

**The frontend build produces static files** in `dist/`: a nearly empty `index.html`, plus JS and CSS. The page content lives in the JS, and the browser draws it. This is called a single-page application (SPA).

```text
index.html → main.js → check the route → load that page's JS → render → call the API → render again with data
```

---

## nginx

nginx is a web server. It does two things:

- **Serves the frontend build:** it takes the request path, finds the matching file on its local disk, and returns it.
- **Reverse proxy:** it forwards `/api` requests to the backend.