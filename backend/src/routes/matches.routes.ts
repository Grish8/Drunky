import { Router } from "express";
import { requireAuth } from "../middleware/auth";
import { listMatches,unmatch } from "../services/match.service";
const router=Router();
router.get("/",requireAuth,async(req:any,res,next)=>{try{res.json(await listMatches(req.auth.id))}catch(e){next(e)}});
router.delete("/:id",requireAuth,async(req:any,res,next)=>{try{await unmatch(req.auth.id,req.params.id);res.status(204).send()}catch(e){next(e)}});
export default router;
