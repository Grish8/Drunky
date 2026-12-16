import dotenv from "dotenv";
import path from "node:path";
dotenv.config({ path: path.resolve(process.cwd(), ".env") });
dotenv.config({ path: path.resolve(process.cwd(), "../.env") });
import fs from "node:fs/promises";
import { pool } from "./client";
import { execFileSync } from "node:child_process";
async function migrate(){
  if (!process.env.DATABASE_URL) {
    throw new Error("DATABASE_URL is required. Copy .env.example to .env and set a Neon or PostgreSQL connection URL.");
  }
  await pool.query(`CREATE TABLE IF NOT EXISTS _drunky_migrations (name text primary key, applied_at timestamptz not null default now())`);
  const dir=path.resolve(process.cwd(),"../database/migrations");let files:string[]=[];try{files=(await fs.readdir(dir)).filter(f=>f.endsWith(".sql")).sort()}catch{}
  for(const file of files){const exists=await pool.query("select 1 from _drunky_migrations where name=$1",[file]);if(exists.rowCount)continue;const sql=await fs.readFile(path.join(dir,file),"utf8");await pool.query("BEGIN");try{await pool.query(sql);await pool.query("insert into _drunky_migrations(name) values($1)",[file]);await pool.query("COMMIT")}catch(e){await pool.query("ROLLBACK");throw e}}
  execFileSync(process.platform==="win32"?"npx.cmd":"npx",["drizzle-kit","push","--force"],{cwd:process.cwd(),stdio:"inherit"});
  await pool.end();
}
migrate().catch(e=>{console.error(e);process.exit(1)});
