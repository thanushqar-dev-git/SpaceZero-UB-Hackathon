// Vercel entry point: the whole Express server runs as one serverless function.
// The website files in public/ are served by Vercel directly; /api/* requests come here.
import app from "../server.js";
export default app;
