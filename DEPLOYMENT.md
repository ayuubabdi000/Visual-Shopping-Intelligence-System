# Deployment guide

How to run the backend with Docker on your computer, and then on a Hostinger VPS with Dokploy. Written for someone new to Docker.

**Status on 2026-12-18:** everything in part 1 was tested. The server setup was tested in a local simulation, but not yet on a real VPS. Steps marked **(check)** may look slightly different on your screen.

## How it fits together

```text
Visitor's browser
   |-- website ------> Next.js frontend, hosted separately (e.g. Vercel)
   |-- API calls ----> https://api.yourdomain.com
                          VPS: Dokploy's proxy (HTTPS) --> backend container, port 8000
```

| Word | Meaning |
|---|---|
| Image | A packaged copy of the app with everything it needs |
| Container | A running image |
| Compose file | The settings for running a container |
| VPS | A rented server |
| Dokploy | A control panel that builds and runs containers on your VPS |

| File | Purpose |
|---|---|
| `Dockerfile` | How the image is built |
| `.dockerignore` | Which files Docker may see |
| `compose.yaml` | Runs the backend on your computer |
| `compose.dokploy.yaml` | Runs the backend on the VPS |
| `.env.example` | The available settings |
| `scripts/pack_product_images.py` | Packs the product photos for the VPS |

## 1. Run it on your computer

Open Docker Desktop and wait until the engine is running. Then, in PowerShell, from the project folder:

```powershell
docker compose up -d --build    # build and start; the first build can take 10 minutes
docker compose ps               # wait until it says "healthy"
docker compose logs -f          # watch the logs; Ctrl+C stops watching
docker compose down             # stop
```

Test it while it is running:

```powershell
curl.exe http://localhost:8000/api/health
curl.exe -F "file=@frontend/public/samples/16957.jpg" -F "top_k=3" http://localhost:8000/api/search
curl.exe -o photo.jpg http://localhost:8000/api/products/1550/image
```

The first should answer `{"status":"ok","catalog_size":4830}`. You can also try a search in the browser at http://localhost:8000/docs.

The photos must be in `dataset/images/`. They are not in Git.

## 2. Settings

On your computer, copy `.env.example` to `.env` and edit the copy. On the VPS, type them into Dokploy's Environment tab.

| Setting | Default | Meaning |
|---|---|---|
| `ALLOWED_ORIGINS` | `http://localhost:3000` locally; **required** on the VPS | Website addresses allowed to call the API. Comma-separated |
| `MAX_UPLOAD_MB` | 10 | Largest photo file. The website also has its own 10 MB message |
| `MAX_IMAGE_MEGAPIXELS` | 25 | Largest photo dimensions. Higher needs more memory |
| `MAX_TOP_K` | 10 | Most results per search |
| `MAX_CONCURRENT_SEARCHES` | 2 | Searches at the same time; others wait up to 20 seconds |
| `OMP_NUM_THREADS` | 2 | CPU threads for the AI model. Match the VPS cores |
| `LOG_LEVEL` | INFO | How much is logged |
| `IMAGES_DIR` | `./dataset/images` | Photo folder. Local use only |

## 3. The AI model and memory

- **Weights:** the ResNet50 weights (103 MB) are downloaded while the image is **built**, and their checksum is verified. Starting the backend needs no internet.
- **CPU only:** the CPU version of PyTorch is installed. No GPU is used.
- **Startup:** about 5 seconds in our test; allow up to a minute on a small VPS. `/api/health` answers 503 if the model or search index failed to load.

Memory measured in Docker, with 10 searches arriving at once:

| Situation | Memory |
|---|---|
| Idle | about 580 MB |
| 12 MP phone photos | up to 773 MB |
| 24 MP phone photos | up to 1,077 MB |
| 24 MP transparent PNGs (worst case) | up to 1,500 MB, the local limit |

The VPS limit is 2 GB. Run only one copy of the backend: each copy loads its own model.

## 4. Before you start on the VPS

- [ ] **Photo rights.** Confirm that you may publish the Kaggle images and the club and brand photos. This has not been verified.
- [ ] **Domain.** Choose an address for the backend, such as `api.yourdomain.com`.
- [ ] **Code on GitHub.** Dokploy builds from GitHub, so the deployment files must be committed and pushed.
- [ ] **Render.** `render.yaml` is set to deploy on every commit. If that Render service still exists, pause it or turn off auto-deploy before pushing.
- [ ] **VPS.** Recommended: Hostinger KVM 2 (2 cores, 8 GB). On 2026-12-18 it cost $8.99 a month, paid as $215.76 for 24 months, renewing at $14.99 a month. Check the price and refund terms yourself.

## 5. Set up the VPS

1. In Hostinger's setup, open **OS with Panel** and choose **Ubuntu 24.04 with Dokploy**. Set a strong root password or an SSH key.
2. Note the VPS's IP address. Below it is written as `YOUR_IP`.
3. Open `http://YOUR_IP:3000` right away and create the Dokploy admin account. Until you do, anyone who finds the page could create it.
4. At your domain provider, add an **A record**: name `api`, value `YOUR_IP`. Do this before adding the domain in Dokploy, or the HTTPS certificate may fail.

## 6. Create the backend in Dokploy

1. In Dokploy, open **Git**, choose **Github**, click **Create Github App**, then **Install & Authorize**. Allow only this repository.
2. Create a project, and in it a service of type **Compose** (not Stack). **(check)**
3. Choose the repository and the branch that holds the deployment files.
4. Set **Compose Path** to `./compose.dokploy.yaml`. **(check)**
5. In the **Environment** tab, add your website's address, without a `/` at the end:

   ```text
   ALLOWED_ORIGINS=https://your-website.vercel.app
   ```

6. Turn off **Auto Deploy** in the General tab until everything works. Otherwise every push deploys.
7. Deploy. **This first deployment should fail**, because the photos are not there yet. It creates the service's folder on the VPS, which you need next.

## 7. Upload the product photos

The photos must be in the service's `files/images` folder. Dokploy clears the `code` folder on each deployment, but keeps `files`.

On your computer:

```powershell
.venv\Scripts\python scripts/pack_product_images.py
scp deploy/product-images.tar root@YOUR_IP:/root/
ssh root@YOUR_IP
```

The first command prints a SHA-256 code. Now on the VPS:

```bash
sha256sum /root/product-images.tar      # must match the code from your computer
ls /etc/dokploy/compose/                # find your service's folder name (check)
```

If that folder does not exist, search for it with `find / -name compose.dokploy.yaml 2>/dev/null`. The service folder is the one that contains `code`. Then, with your own folder name:

```bash
cd /etc/dokploy/compose/YOUR_SERVICE
mkdir -p files
tar xf /root/product-images.tar -C files
ls files/images | wc -l                 # must print 4830
```

Deploy again in Dokploy and wait until the container is healthy.

**Deleting the service in Dokploy also deletes `files`.** Keep `product-images.tar` on your computer.

## 8. Domain and HTTPS

1. In the service's **Domains** tab, click **Add Domain**:
   - Host: `api.yourdomain.com`
   - Path: `/`
   - Container Port: `8000`
   - HTTPS: on
   - Certificate: Let's Encrypt
2. **Deploy again.** Domain changes only take effect after a deployment.
3. Test from your computer:

   ```powershell
   curl.exe https://api.yourdomain.com/api/health
   curl.exe -F "file=@frontend/public/samples/16957.jpg" -F "top_k=3" https://api.yourdomain.com/api/search
   ```

## 9. Connect the website

1. Where the frontend is hosted, use `frontend` as the root directory.
2. Set `NEXT_PUBLIC_API_URL` to `https://api.yourdomain.com`, without a `/` at the end.
3. Rebuild the website. This setting is fixed when the website is built, so changing it alone does nothing.
4. Make sure `ALLOWED_ORIGINS` in Dokploy is exactly the website's address, then search with a photo.

## 10. Secure the server

- Give the Dokploy panel its own domain with HTTPS. Once that works, block port 3000 in Hostinger's firewall.
- Leave only ports 22 (SSH), 80 and 443 open. Use Hostinger's firewall: the one inside Ubuntu (`ufw`) does not protect ports opened by Docker.
- Never commit `.env`.

## 11. Updates and going back

**Update the code:** push to the selected branch and deploy in Dokploy. The site may be unavailable for a few seconds while the container is replaced.

**Update the products:** commit the new files in `artifacts/`, then repeat part 7 and deploy. The index and the photos must match.

**Go back to an older version:** undo the faulty commit, then deploy:

```powershell
git revert COMMIT_ID
git push
```

## 12. Common problems

| What you see | Likely cause and fix |
|---|---|
| Build stops or hangs while downloading PyTorch | Slow connection. Run the build again; finished downloads are reused |
| "Set ALLOWED_ORIGINS to the website address" | Add it in the Environment tab |
| "bind source path does not exist" | The photos are missing. Do part 7 |
| `/api/health` answers 503 | The model or index did not load. Read the logs |
| Search works, pictures do not | Photo folder is empty or in the wrong place. Do part 7, then deploy again |
| Website cannot connect, but `curl` works | `ALLOWED_ORIGINS` does not exactly match the website's address |
| Website calls `localhost:8000` | Set `NEXT_PUBLIC_API_URL` and rebuild the website |
| HTTPS certificate fails | The A record was missing or not active yet. Remove the domain, add it again and deploy |
| "We couldn't use this photo" for a normal photo | It may be over 25 megapixels, as with 48 or 50 MP phone modes |
| Container restarts by itself under load | Out of memory. Lower `MAX_CONCURRENT_SEARCHES` to 1 |
| Docker Desktop: "missing shared directory" | A folder it once shared was deleted. Choose "Remove from configuration" in its message, or recreate the folder |

## 13. Final checklist

- [ ] `https://api.yourdomain.com/api/health` shows 4,830 products
- [ ] A search from the real website works, with pictures
- [ ] A search from a phone works
- [ ] `http://YOUR_IP:8000` does **not** open
- [ ] Port 3000 is closed, and the panel opens through its own domain
- [ ] `product-images.tar` is kept somewhere safe
- [ ] Hostinger backups are turned on
