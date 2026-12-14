import { buildApps } from "./projects.mjs";
const [action, only] = process.argv.slice(2);
await buildApps({ only, force: true, install: action === "install" });
