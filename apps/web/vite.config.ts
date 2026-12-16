import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import path from "node:path";
import { VitePWA } from "vite-plugin-pwa";
export default defineConfig({plugins:[react(),VitePWA({registerType:"autoUpdate",manifest:{name:"Drunky",short_name:"Drunky",theme_color:"#1a0b2e",background_color:"#0f0f13",display:"standalone",icons:[{src:"/icon-192.svg",sizes:"192x192",type:"image/svg+xml"}]}})],resolve:{alias:{ "@":"/src"}},server:{port:5173}});
