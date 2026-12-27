import {useEffect,useState} from "react";
import {Link,useParams} from "react-router-dom";
import {useForm} from "react-hook-form";
import {useAuth} from "../hooks/useAuth";
import {useResource} from "../hooks/useResource";
import {request,query,errorMessage} from "../services/api";
import {Status,Notice,Empty,Pager} from "../components/common/Feedback";
import {Field,required} from "../components/common/Fields";
import {Button} from "../components/ui/button";
export default function Messages(){
 const {id}=useParams(),{user}=useAuth(),[error,setError]=useState(""),[page,setPage]=useState(1),[messagePage,setMessagePage]=useState(1);
 const form=useForm({defaultValues:{text:""}});
 const conversations=useResource(()=>query("/market/conversations",{page,limit:20}),page);
 const messages=useResource(()=>id?query("/market/conversations/"+id+"/messages",{page:messagePage,limit:50}):Promise.resolve([]),id+":"+messagePage);
 useEffect(()=>{setMessagePage(1);},[id]);
 const submit=async data=>{setError("");try{await request("post","/market/conversations/"+id+"/messages",data);form.reset();setMessagePage(1);messages.reload();conversations.reload();}catch(e){setError(errorMessage(e));}};
 return <div className="space-y-5"><h1 className="heading">Messages</h1><div className="grid md:grid-cols-[300px_1fr] gap-4"><section className="panel space-y-2"><Status resource={conversations}>{conversations.data?.length?conversations.data.map(c=><Link key={c._id} className={"block p-3 rounded-lg border "+(id===c._id?"bg-indigo-50":"")} to={"/messages/"+c._id}><strong>{c.listing?.title||"Listing"}</strong><p className="text-xs text-slate-500">{c.buyer?._id===user.id?c.seller?.name:c.buyer?.name}</p></Link>):<Empty>No conversations.</Empty>}<Pager page={page} setPage={setPage} hasNext={conversations.data?.length===20}/></Status></section><section className="panel space-y-4">{id?<><div className="flex justify-between"><h2 className="font-bold">Conversation</h2><Button variant="outline" onClick={messages.reload}>Refresh</Button></div><Status resource={messages}><div className="min-h-56 max-h-[480px] overflow-auto space-y-3">{[...(messages.data||[])].reverse().map(m=><div key={m._id} className={"flex "+(m.sender===user.id?"justify-end":"justify-start")}><div className={"rounded-xl p-3 max-w-[80%] break-words "+(m.sender===user.id?"bg-indigo-700 text-white":"bg-slate-100")}><p className="whitespace-pre-wrap">{m.text}</p><p className="text-[10px] opacity-70">{new Date(m.createdAt).toLocaleString()}</p></div></div>)}</div><Pager page={messagePage} setPage={setMessagePage} hasNext={messages.data?.length===50}/></Status><Notice error={error}/><form onSubmit={form.handleSubmit(submit)} className="space-y-2"><Field name="text" label="Message" form={form} rules={{...required,maxLength:2000}}/><Button type="submit" disabled={form.formState.isSubmitting}>Send message</Button></form></>:<Empty>Select a conversation to begin.</Empty>}</section></div></div>;
}
