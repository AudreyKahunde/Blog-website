import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import path from "path";
import { searchForWorkspaceRoot } from "vite";

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
  server: {
    fs: {
      allow: [
        // Search the workspace root
        searchForWorkspaceRoot(process.cwd()),
        // Explicitly allow the node_modules folder
        path.resolve(__dirname, "node_modules"),
      ],
    },
  },
});