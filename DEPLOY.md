# SAPPHIRE site — Free deploy guide (GitHub Pages + Wix domain sapphireforme.com)

## 1. GitHub repo banao
1. github.com → New repository → naam `sapphire-site`, **Public**.
2. Is folder ki saari files upload karo (ya terminal se):
```bash
cd sapphire-site
git init && git add . && git commit -m "SAPPHIRE site"
git branch -M main
git remote add origin https://github.com/<USERNAME>/sapphire-site.git
git push -u origin main
```
3. Repo → Settings → Pages → Source: **Deploy from a branch** → `main` / `/ (root)` → Save.
4. Same page pe **Custom domain** = `sapphireforme.com` → Save (CNAME file already included). Pehle yeh karo, phir DNS.

## 2. Wix DNS (domain Wix pe hi rahega)
Wix → Domains → `sapphireforme.com` → ⋯ → **Manage DNS Records**
- Purane A / CNAME(www) records delete karo (conflict na ho).
- 4 **A records**, Host `@`:
  `185.199.108.153`, `185.199.109.153`, `185.199.110.153`, `185.199.111.153`
- 1 **CNAME**, Host `www` → `<USERNAME>.github.io`
- Propagation 48 ghante tak lag sakta hai. Phir GitHub Pages me **Enforce HTTPS** tick karo.

## 3. Admin panel
`https://sapphireforme.com/admin/`
1. GitHub → Settings → Developer settings → Fine-grained token → sirf `sapphire-site` repo → **Contents: Read and write**.
2. Admin me username, repo, token paste karo → Connect.
3. Photo upload / text edit karo → **Save & Publish** → 1–2 min me site pe live.
(Token sirf us browser me save hota hai. Token kisi ko mat do.)

## 4. Appointment form email (optional, free)
web3forms.com pe salon email se free key lo → Admin → Settings → "Web3Forms access key" me paste → Save.
Key na ho to form WhatsApp khol deta hai (details pre-filled).

## Files
- `index.html`, `style.css`, `app.js` — website
- `content.json` — saara content (admin isko edit karta hai)
- `admin/index.html` — admin panel
- `img/` — compressed photos (WebP), `img/uploads/` — admin uploads
