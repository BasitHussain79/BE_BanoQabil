import {useState} from "react";
import {Link} from "react-router-dom";
import {useResource} from "../hooks/useResource";
import {request,query,errorMessage} from "../services/api";
import {Status,Notice,Empty,Pager} from "../components/common/Feedback";
import {Button} from "../components/ui/button";
import AdCard from "../components/ads/AdCard";
export default function MyAds({saved=false}){
 const [page,setPage]=useState(1),[error,setError]=useState(""),[busy,setBusy]=useState(false);
 const resource=useResource(()=>query(saved?"/market/favorites":"/ads/mine",{page,limit:12}),saved+":"+page);
 const action=async(method,url)=>{setBusy(true);setError("");try{await request(method,url);resource.reload();}catch(e){setError(errorMessage(e));}finally{setBusy(false);}};
 return <div className="space-y-5"><div className="flex justify-between items-center"><h1 className="heading">{saved?"Saved listings":"My listings"}</h1>{!saved&&<Link to="/sell" className="cta">+ New ad</Link>}</div><Notice error={error}/><Status resource={resource}>{resource.data?.length?<div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">{resource.data.map(row=>{const a=saved?row.listing:row;return <AdCard key={a._id} ad={a}>{saved?<Button variant="outline" disabled={busy} onClick={()=>action("delete","/market/favorites/"+a._id)}>Remove saved</Button>:<>{["draft","pending","published","rejected"].includes(a.status)&&<Link className="cta" to={"/my-ads/"+a._id+"/edit"}>Edit</Link>}{a.status==="draft"&&<Button disabled={busy} onClick={()=>action("post","/ads/"+a._id+"/publish")}>Submit</Button>}{a.status==="published"&&<Button disabled={busy} onClick={()=>action("post","/ads/"+a._id+"/sold")}>Mark sold</Button>}<Button variant="destructive" disabled={busy} onClick={()=>{if(confirm("Delete this listing?"))action("post","/ads/"+a._id+"/delete");}}>Delete</Button></>}</AdCard>})}</div>:<Empty>No listings yet.</Empty>}<Pager page={page} setPage={setPage} hasNext={resource.data?.length===12}/></Status></div>;
}
