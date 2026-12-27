import {useEffect,useState} from "react";
import {useForm} from "react-hook-form";
import {useNavigate,useParams} from "react-router-dom";
import {useResource} from "../hooks/useResource";
import {useAuth} from "../hooks/useAuth";
import {request,errorMessage} from "../services/api";
import {Field,required} from "../components/common/Fields";
import {Notice,Status} from "../components/common/Feedback";
import {Button} from "../components/ui/button";
export default function Sell(){
 const {id}=useParams(),{user}=useAuth(),navigate=useNavigate();
 const categories=useResource(()=>request("get","/category"),"categories");
 const [draftId,setDraftId]=useState(id),[images,setImages]=useState([]),[files,setFiles]=useState([]),[error,setError]=useState(""),[success,setSuccess]=useState(""),[busy,setBusy]=useState(false);
 const existing=useResource(()=>id?request("get","/ads/mine/"+id):Promise.resolve(null),id||"new");
 const form=useForm({defaultValues:{title:"",description:"",price:"",city:user.city||"",category:"",condition:"used"}});
 useEffect(()=>{if(existing.data){const a=existing.data;form.reset({title:a.title,description:a.description,price:a.price,city:a.city,category:a.category?._id||a.category||"",condition:a.condition});setImages(a.images||[]);}},[existing.data,form.reset]);
 const submit=publish=>form.handleSubmit(async data=>{
   setBusy(true);setError("");setSuccess("");
   try{
     let ad=draftId?await request("patch","/ads/"+draftId,data):await request("post","/ads",data);
     const current=ad._id;setDraftId(current);
     if(files.length){const payload=new FormData();files.forEach(f=>payload.append("images",f));ad=await request("post","/ads/"+current+"/images",payload);setFiles([]);}
     setImages(ad.images||[]);
     if(publish&&ad.status==="draft") await request("post","/ads/"+current+"/publish");
     navigate("/my-ads",{replace:true});
   }catch(e){setError(errorMessage(e));}finally{setBusy(false);}
 });
 const remove=async image=>{setBusy(true);try{const ad=await request("delete","/ads/"+draftId+"/images",{publicId:image.publicId});setImages(ad.images);}catch(e){setError(errorMessage(e));}finally{setBusy(false);}};
 return <Status resource={existing}><section className="panel max-w-2xl mx-auto space-y-6"><h1 className="heading">{id?"Edit listing":"Post a listing"}</h1><form className="space-y-4" onSubmit={submit(false)}><Field name="title" label="Ad title" form={form} rules={{...required,minLength:{value:5,message:"At least 5 characters"},maxLength:100}}/><Field name="description" label="Description" form={form} multiline rules={{...required,minLength:{value:20,message:"At least 20 characters"},maxLength:3000}}/><Field name="category" label="Category" form={form} rules={required} options={[{value:"",label:"Choose category"},...(categories.data||[]).map(c=>({value:c._id,label:c.name}))]}/><Field name="condition" label="Condition" form={form} options={[{value:"used",label:"Used"},{value:"new",label:"New"}]}/><Field name="price" label="Price (PKR)" type="number" min="1" max="1000000000" step="0.01" form={form} rules={required}/><Field name="city" label="City" form={form} rules={required}/><div className="space-y-2"><label htmlFor="images" className="font-medium text-sm">Photos (JPEG, PNG, WebP; 5 MB each; max 8 total)</label><input id="images" className="field" type="file" accept="image/jpeg,image/png,image/webp" multiple onChange={e=>{const list=Array.from(e.target.files);if(list.length>5||images.length+list.length>8||list.some(f=>f.size>5*1024*1024||!["image/jpeg","image/png","image/webp"].includes(f.type))){setError("Select at most 5 valid photos per upload, 8 in total.");e.target.value="";setFiles([]);return;}setError("");setFiles(list);}}/><p className="text-sm text-slate-500">{files.length} selected</p><div className="flex flex-wrap gap-3">{images.map(img=><div key={img.publicId} className="space-y-1"><img src={img.url} alt="Listing photo" className="h-24 w-24 object-cover rounded-lg"/><Button type="button" variant="outline" disabled={busy} onClick={()=>remove(img)}>Remove</Button></div>)}</div></div><Notice error={error||categories.error} success={success}/><div className="flex flex-wrap gap-3"><Button disabled={busy} type="submit" variant="outline">Save listing</Button><Button disabled={busy||categories.loading} type="button" onClick={submit(true)}>Submit for review</Button></div><p className="text-xs text-slate-500">Ads become public after moderator approval. A photo is required to submit.</p></form></section></Status>;
}
