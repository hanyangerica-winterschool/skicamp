import { copyFile, mkdir } from "node:fs/promises";

// GitHub Pages serves this directory on direct visits and refreshes of /secret/.
// BrowserRouter handles the route; both pages use Vite's absolute asset base.
await mkdir("dist/secret", { recursive: true });
await copyFile("dist/index.html", "dist/secret/index.html");
console.log("Generated /secret/ entry for GitHub Pages.");
