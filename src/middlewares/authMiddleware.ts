import {Request, Response, NextFunction} from 'express';
import jwt from 'jsonwebtoken';

declare global{
  namespace Express{
    interface Request{
      userId?:String
    }
  }
}

export const authMiddleware = (req:Request, res:Response, next:NextFunction)=>{
  const authToken = req.headers["authorization"] ?? "";
  if(!authToken){
    return res.status(401).json({message:"Authorization header missing"});
  }
  const decodedData = jwt.verify(authToken, process.env.JWT_SECRET as string );
  if(decodedData){
    req.userId = (decodedData as {id:String}).id;
    next();
    }
  else{
    res.status(403).json({
      message:"Unable to authenticate user"
    })
  }
  }
