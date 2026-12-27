import { useState } from "react";
import { useParams,useNavigate,Link } from "react-router-dom";
import { useForm } from "react-hook-form";
import { useResource } from "../hooks/useResource";
import { useAuth } from "../hooks/useAuth";
import { request,errorMessage } from "../services/api";
import { Button } from "../components/ui/button";
import { Status,Notice } from "../components/common/Feedback";
import { Field,required } from "../components/common/Fields";
import { money } from "../components/ads/AdCard";
export default function AdDetails(){
 const {id}=useParams(),{user}=useAuth(),navigate=useNavigate(),[photo,setPhoto]=useState(0),[busy,setBusy]=useState(false),[error,setError]=useState(""),[success,setSuccess]=useState("");
 const ad=useResource(()=>request("get","/ads/"+id),id);const form=useForm();
 const action=async fn=>{if(!user){navigate("/login",{state:{from:"/ads/"+id}});return;}setBusy(true);setError("");setSuccess("");try{await fn();}catch(e){setError(errorMessage(e));}finally{setBusy(false);}};
 const a=ad.data;
 return <Status resource={ad}>{a&&<><Link to="/ads" className="text-indigo-700 text-sm">← All listings</Link><div className="grid lg:grid-cols-[1.4fr_1fr] gap-6 mt-4"><section className="space-y-4"><div className="panel p-0 overflow-hidden">{a.images?.length?<img src={(a.images[photo]||a.images[0]).url} alt={a.title} className="w-full h-[420px] object-contain bg-slate-100"/>:<p className="p-20 text-center">No photo</p>}</div><div className="flex gap-2 overflow-auto">{a.images?.map((img,i)=><button key={img.publicId} onClick={()=>setPhoto(i)} aria-label={"Photo "+(i+1)} className={"border rounded-lg overflow-hidden "+(i===photo?"ring-2 ring-indigo-600":"")}><img src={img.url} alt="" className="w-20 h-16 object-cover"/></button>)}</div><article className="panel"><h2 className="font-bold mb-3">Description</h2><p className="whitespace-pre-wrap break-words">{a.description}</p></article></section><aside className="panel space-y-5 self-start"><div className="text-sm text-indigo-600 font-semibold">{a.category?.name} · {a.condition}</div><h1 className="heading">{a.title}</h1><p className="text-4xl font-black">{money(a.price)}</p><p className="text-slate-500">{a.city}</p><hr/><p>Listed by <strong>{a.owner?.name||"Seller"}</strong></p>{user?.id!==a.owner?._id&&<Button disabled={busy} className="w-full h-11" onClick={()=>action(async()=>{const c=await request("post","/market/conversations/"+id);navigate("/messages/"+c._id);})}>Message seller</Button>}<Button variant="outline" disabled={busy} className="w-full" onClick={()=>action(async()=>{await request("put","/market/favorites/"+id);setSuccess("Saved to favorites.");})}>Save listing</Button><Notice error={error} success={success}/><form className="space-y-3" onSubmit={form.handleSubmit(data=>action(async()=>{await request("post","/market/reports/"+id,data);form.reset();setSuccess("Report submitted.");}))}><Field name="reason" label="Report a concern" form={form} multiline rules={{...required,minLength:{value:5,message:"Add more detail"}}}/><Button variant="outline" disabled={busy} type="submit">Submit report</Button></form></aside></div></>}</Status>;
}
