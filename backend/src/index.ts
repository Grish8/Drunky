import "dotenv/config";
import express from "express";
import cors from "cors";
import helmet from "helmet";
import cookieParser from "cookie-parser";
import { createServer } from "node:http";
import path from "node:path";
import fs from "node:fs";
import { generalLimiter } from "./middleware/rateLimit";
import { errorHandler } from "./middleware/error";
import authRoutes from "./routes/auth.routes";
import profileRoutes from "./routes/profile.routes";
import discoveryRoutes from "./routes/discovery.routes";
import matchesRoutes from "./routes/matches.routes";
import chatRoutes from "./routes/chat.routes";
import venuesRoutes from "./routes/venues.routes";
import meetupRoutes from "./routes/meetups.routes";
import safetyRoutes from "./routes/safety.routes";
import notificationRoutes from "./routes/notifications.routes";
import billingRoutes from "./routes/billing.routes";
import adminRoutes from "./routes/admin.routes";
import { createSocketServer } from "./sockets/index";
import { repairSchema } from "./database/repair";
import { pool } from "./database/client";
const app=express();
const origins=(process.env.CLIENT_ORIGIN||"http://localhost:5173").split(",").map(s=>s.trim());
app.use(helmet({crossOriginResourcePolicy:{policy:"cross-origin"}}));
app.use(cors({origin:(origin,cb)=>!origin||origins.includes(origin)?cb(null,true):cb(new Error("Origin not allowed")),credentials:true}));
app.use(express.json({limit:"2mb"}));
app.use(cookieParser());
app.use(generalLimiter);
fs.mkdirSync(path.resolve("storage/uploads"),{recursive:true});
app.use("/storage/uploads",express.static(path.resolve("storage/uploads")));
app.get("/health",(_req,res)=>res.json({status:"ok"}));
app.use("/api/auth",authRoutes);
app.use("/api/profile",profileRoutes);
app.use("/api/discovery",discoveryRoutes);
app.use("/api/matches",matchesRoutes);
app.use("/api/chat",chatRoutes);
app.use("/api/venues",venuesRoutes);
app.use("/api/meetups",meetupRoutes);
app.use("/api/safety",safetyRoutes);
app.use("/api/notifications",notificationRoutes);
app.use("/api/billing",billingRoutes);
app.use("/api/admin",adminRoutes);
app.use(errorHandler);
const httpServer=createServer(app);
createSocketServer(httpServer);
const port=Number(process.env.PORT||4000);
async function startServer(){
  if(process.env.AUTO_REPAIR_SCHEMA!=="false") await repairSchema();
  httpServer.listen(port,()=>console.log(`Drunky API listening on http://localhost:${port}`));
}
startServer().catch(async error=>{
  console.error("❌ Backend startup failed:",error);
  try{
    await pool.end();
  }catch(closeError){
    console.error("❌ Failed to close database pool:",closeError);
  }
  process.exitCode=1;
});
