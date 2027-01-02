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

### Networking: Node, Pod and Service IPs

Nodes, Pods and Services each have their own IP. They are usually all private, but they come from **different IP ranges** (CIDR blocks).

| | Example | What it is |
|---|---|---|
| Node | `172.18.0.3` | The machine's IP |
| Pod | `10.244.1.5` | One IP per Pod. Changes when the Pod is recreated |
| Service | `10.96.0.20` | A stable virtual IP in front of a set of Pods |

- Pods on different nodes can talk to each other directly. The network plugin (kindnet in my lab) sets up the routes.
- Containers in the same Pod share its IP and use different ports.

### Service

A Service gives a set of Pods a **stable name and IP**, and load-balances traffic across them.

Pod IPs are not stable, so nginx forwards to the Service name (`http://app1-backend:8080`), and the Service picks a Pod.

### L4 vs. L7 load balancing

- **Routing:** which *service* should get this request?
- **Load balancing:** which *Pod* of that service should get it?

**L4 only does load balancing. L7 does both.**

| | L4 | L7 |
|---|---|---|
| Sees | IP and port | The full HTTP request (host, path, headers) |
| Routing | **No.** It cannot see the host or path | **Yes,** by host or path |
| Load balancing | Yes, per connection | Yes, per request |
| Speed | Faster | Slower, because it parses HTTP |
| In Kubernetes | `Service` (built in) | `Gateway` + `HTTPRoute` (needs a controller such as Traefik) |

**The same traffic, seen by each layer:**

```text
L4 sees packets. The content is just bytes:
10.244.1.5:51234 → 10.96.0.20:8080 | (bytes)
10.244.1.5:51234 → 10.96.0.20:8080 | (bytes)
10.244.1.5:51234 → 10.96.0.20:8080 | (bytes)

L7 reads the content and sees HTTP requests:
GET  /api/hello    Host: app1-dev.localhost
GET  /index.html   Host: app1-dev.localhost
POST /api/tasks    Host: app1-dev.localhost
```

To L4 these are all one connection. To L7 they are three different requests.

**Why it matters:** one TCP connection can carry many requests (keep-alive). With 100 requests on one connection and 3 Pods:

- L4 picks a Pod once, so all 100 requests go to the same Pod.
- L7 picks a Pod for each request, so the load is spread evenly.

**Where each one is typically used:**

| Path | Use | Why |
|---|---|---|
| Outside → Gateway → frontend / backend | L7 | Balances per request. Also routes by host or path |
| Backend → backend | L4 (Service) | The target is already known, so just pick a Pod |
| Backend → database | L4 | Not HTTP |

### Gateway vs. nginx

One frontend and one backend: nginx is enough.

```text
/     → frontend
/api  → backend
```

Microservices: use a Gateway.

```text
/api/orders    → order service
/api/users     → user service
/api/payments  → payment service
/              → frontend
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

### Three ways to serve a frontend

| | Who serves the page | Who forwards `/api` | Good for |
|---|---|---|---|
| **1. nginx only** | nginx | nginx | One small app |
| **2. Gateway** | nginx, behind the Gateway | Gateway | Many apps in one cluster |
| **3. CDN + object storage (S3)** | CDN | Gateway or cloud load balancer | Users in many regions |

```text
1. browser → nginx ─┬─ files
                    └─ /api → backend

2. browser → Gateway ─┬─ /    → nginx (files)
                      └─ /api → backend

3. browser ─┬─ page → CDN → S3
            └─ /api → Gateway → backend
```

S3 stores the original files. The CDN caches copies close to users.

---

## nginx

nginx is a web server. Write a conf file, start it, and it works. Four common uses:

**1. Serve static files:** find the file that matches the request path and return it.

```nginx
server {
    listen 80;
    root /usr/share/nginx/html;

    location / {
        # If no file matches, return index.html (needed for a SPA)
        try_files $uri /index.html;
    }
}
```

**2. Reverse proxy:** forward requests to another server.

```nginx
location /api/ {
    proxy_pass http://app1-backend:8080;
}
```

**3. Load balancing:** pick one server from a list. The default is round robin.

L7, for HTTP. Picks a server **per request**:

```nginx
upstream backend {
    # least_conn;    # optional: pick the least busy server
    server 192.168.1.11:8080;
    server 192.168.1.12:8080;
}

server {
    listen 80;

    location /api/ {
        proxy_pass http://backend;
    }
}
```

L4, for any TCP traffic such as a database. Picks a server **per connection**. There is no `location`, because it cannot see the path:

```nginx
# Goes in the main nginx.conf, outside http { }
stream {
    upstream db {
        server 192.168.1.21:5432;
        server 192.168.1.22:5432;
    }

    server {
        listen 5432;
        proxy_pass db;
    }
}
```

The IPs are fixed here, and Pod IPs change, so in Kubernetes I leave this to the Service or Gateway.

**4. HTTPS:** handle TLS in nginx, so the backend can use plain HTTP.

```nginx
server {
    listen 80;
    server_name example.com;
    return 301 https://$host$request_uri;
}

server {
    listen 443 ssl;
    server_name example.com;

    ssl_certificate     /etc/nginx/certs/tls.crt;
    ssl_certificate_key /etc/nginx/certs/tls.key;

    location / {
        proxy_pass http://app1-backend:8080;
    }
}
```

**Experiment:** add a file inside the running container.

```bash
docker exec -it app1-frontend sh
cd /usr/share/nginx/html
echo "hi from nginx" > test.txt
```

Opening `http://localhost:3000/test.txt` shows `hi from nginx`.

**Takeaway:** nginx works like a file system over HTTP. The URL path is the file path.

---

## CI/CD

```text
push code → CI: test → build → push image to GHCR → commit the new tag to Git
                                                              ↑
                                  Argo CD (in the cluster) watches Git → deploys
```

- **CI:** check that the code works and build the image. Runs on GitHub's machine.
- **CD:** get the new image running in the cluster. Done by Argo CD.

### Image registry

A registry stores images. An image built in CI disappears with the CI machine, so it must be pushed to a registry before the cluster can use it.

| | Docker Hub | GHCR (GitHub Container Registry) |
|---|---|---|
| Image name | `user/app1-backend` | `ghcr.io/user/app1-backend` |
| Login from GitHub Actions | A token I create and store | The built-in `GITHUB_TOKEN` |

### What is Argo CD?

Argo CD is a **program running in the cluster** (a few normal Pods). It keeps the cluster the same as the YAML in Git. This way of working is called **GitOps**.

It repeats one loop, about every 3 minutes:

```text
read the YAML in Git → compare it with the cluster → different? → apply the YAML
```

An `Application` tells it what to compare:

| Field | Meaning | Mine |
|---|---|---|
| `repoURL`, `targetRevision`, `path` | Which repo, branch and folder to read | this repo, `main`, `k8s/app1/overlays/prod` |
| `destination` | Where to deploy | the `prod` namespace |