import "dotenv/config";
import bcrypt from "bcryptjs";
import { db,pool } from "./client";
import { users,userProfiles,userAvailability,userLocations,venues } from "./schema";
async function seed() {
  await pool.query(`CREATE EXTENSION IF NOT EXISTS postgis; CREATE EXTENSION IF NOT EXISTS pgcrypto`);
  const password = await bcrypt.hash("AdminPassw0rd!", 12);
  const [admin] = await db.insert(users).values({
    email:"admin@drunky.dev",passwordHash:password,fullName:"Drunky Super Admin",
    dateOfBirth:"1990-01-01",countryCode:"KE",role:"super_admin",status:"active",
    emailVerified:true,ageVerified:true
  }).onConflictDoNothing().returning();
  if (admin) {
    await db.insert(userProfiles).values({
      userId:admin.id,displayName:"Drunky Admin",bio:"Platform administrator",gender:"other"
    }).onConflictDoNothing();
  }
  const demoPassword = await bcrypt.hash("DemoPassw0rd!", 12);
  const demoUsers = [
    ["amina@demo.dev","Amina","woman",-1.2921,36.8219],
    ["james@demo.dev","James","man",-1.2864,36.8172]
  ] as const;
  for (const [email,name,gender,lat,lng] of demoUsers) {
    const [u] = await db.insert(users).values({
      email,passwordHash:demoPassword,fullName:name,dateOfBirth:"1996-05-12",
      countryCode:"KE",role:"user",status:"active",emailVerified:true,ageVerified:true
    }).onConflictDoNothing().returning();
    if (u) {
      await db.insert(userProfiles).values({
        userId:u.id,displayName:name,bio:"Demo Drunky user",gender,
        interests:["Music","Travel"],favoriteDrinks:["Cocktails"],languages:["English","Swahili"]
      }).onConflictDoNothing();
      await db.insert(userAvailability).values({userId:u.id,status:"available",radiusKm:10}).onConflictDoNothing();
      await db.insert(userLocations).values({userId:u.id,latitude:lat,longitude:lng,accuracyM:20}).onConflictDoNothing();
    }
  }
  await db.insert(venues).values([
    {name:"The Alchemist Bar",address:"Parklands, Nairobi",category:"Cocktail Bar",latitude:-1.2637,longitude:36.8031,rating:"4.5",sponsored:true},
    {name:"K1 Klub House",address:"Parklands, Nairobi",category:"Lounge",latitude:-1.2641,longitude:36.8054,rating:"4.3",sponsored:false},
    {name:"Brew Bistro",address:"Westlands, Nairobi",category:"Brewery",latitude:-1.2605,longitude:36.8018,rating:"4.6",sponsored:true}
  ]).onConflictDoNothing();
  console.log("Seed complete");
  await pool.end();
}
seed().catch(e=>{console.error(e);process.exit(1)});
