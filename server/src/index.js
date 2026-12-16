import 'dotenv/config'
import express from 'express'
import cors from 'cors'
import mongoose from 'mongoose'
import jwt from 'jsonwebtoken'
import bcrypt from 'bcryptjs'
import { createServer } from 'node:http'
import { Server } from 'socket.io'

const app=express(), http=createServer(app)
const allowed=(process.env.CLIENT_URL||'http://localhost:5173').split(',').map(x=>x.trim())
app.use(cors({origin:allowed,credentials:true}))
app.use(express.json({limit:'1mb'}))
const io=new Server(http,{cors:{origin:allowed,credentials:true}})
const stateSchema=new mongoose.Schema({key:{type:String,unique:true},data:mongoose.Schema.Types.Mixed},{timestamps:true})
const State=mongoose.model('TournamentState',stateSchema)
const adminSchema=new mongoose.Schema({username:{type:String,default:'admin',unique:true},pinHash:String})
const Admin=mongoose.model('Admin',adminSchema)
let dbReady=false

app.get('/api/health',(_,res)=>res.json({ok:true,database:dbReady?'connected':'demo-mode'}))
app.post('/api/auth/login',async(req,res)=>{
  if(!dbReady)return res.status(503).json({error:'Database not configured; use demo admin in the browser.'})
  const {pin}=req.body||{}
  const admin=await Admin.findOne({username:'admin'})
  if(!admin || !(await bcrypt.compare(String(pin||''),admin.pinHash)))return res.status(401).json({error:'Invalid PIN'})
  const token=jwt.sign({role:'admin'},process.env.JWT_SECRET,{expiresIn:'4h'})
  res.json({token})
})
function auth(req,res,next){
  const token=(req.headers.authorization||'').replace(/^Bearer /,'')
  try{const decoded=jwt.verify(token,process.env.JWT_SECRET);if(decoded.role!=='admin')throw Error();req.admin=decoded;next()}
  catch{return res.status(401).json({error:'Admin authentication required'})}
}
app.get('/api/state',async(_,res)=>{
  if(!dbReady)return res.status(503).json({error:'MongoDB is not configured'})
  const doc=await State.findOne({key:'main'});res.json(doc?.data||null)
})
app.put('/api/state',auth,async(req,res)=>{
  if(!dbReady)return res.status(503).json({error:'MongoDB is not configured'})
  const doc=await State.findOneAndUpdate({key:'main'},{$set:{data:req.body}},{upsert:true,new:true})
  io.emit('tournament:updated',doc.data);res.json({ok:true,data:doc.data})
})
io.on('connection',socket=>{socket.emit('server:ready',{ok:true});socket.on('disconnect',()=>{})})
const port=process.env.PORT||4000
try{
  if(process.env.MONGODB_URI){
    await mongoose.connect(process.env.MONGODB_URI);dbReady=true
    if(process.env.ADMIN_PIN && !(await Admin.findOne({username:'admin'}))){
      const pinHash=await bcrypt.hash(process.env.ADMIN_PIN,12);await Admin.create({username:'admin',pinHash})
    }
    console.log('MongoDB connected')
  }else console.warn('MONGODB_URI missing: API running in demo mode')
}catch(err){console.error('MongoDB connection failed:',err.message)}
http.listen(port,()=>console.log(`MBDPL API listening on ${port}`))
