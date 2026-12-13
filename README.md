# Destawell website

Static site (plain HTML, CSS and vanilla JavaScript, no build step needed to host it).

## Deploy to GitHub Pages
1. Create a repository and upload everything in this folder to its root.
2. Repository Settings -> Pages -> Source: "Deploy from a branch", branch `main`, folder `/ (root)`.
3. The `CNAME` file points the site at `destawell.xyz`. In your DNS, add the GitHub Pages
   records for that domain (delete `CNAME` if you want to use the default github.io address).

## Structure
- `index.html`, `team.html`, `research.html`, `recognition.html`, `tools.html`, `contact.html`, `404.html`
- `assets/css/style.css` — all styling
- `assets/js/main.js` — all interactivity
