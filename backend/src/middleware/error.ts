import type { NextFunction, Request, Response } from "express";
import { ZodError } from "zod";
export class ApiError extends Error{constructor(public status:number,public code:string,message:string,public details?:unknown){super(message);}}
export function errorHandler(err:any,_req:Request,res:Response,_next:NextFunction){if(err instanceof ZodError)return res.status(400).json({code:"VALIDATION_ERROR",message:"Invalid request",details:err.flatten()});if(err instanceof ApiError)return res.status(err.status).json({code:err.code,message:err.message,details:err.details});console.error(err);return res.status(500).json({code:"INTERNAL_ERROR",message:"Internal server error"});}
