import { useState } from "react";
import { useForm } from "react-hook-form";
import { useSearchParams, Link } from "react-router-dom";
import { useResource } from "../hooks/useResource";
import { query,request } from "../services/api";
import { Field } from "../components/common/Fields";
import { Status,Empty,Pager } from "../components/common/Feedback";
import { Button } from "../components/ui/button";
import AdCard from "../components/ads/AdCard";
export default function Ads({home=false}){
  const [params,setParams]=useSearchParams();const [page,setPage]=useState(1);
  const filters=Object.fromEntries(params);
  const form=useForm({values:{q:filters.q||"",city:filters.city||"",category:filters.category||"",condition:filters.condition||"",minPrice:filters.minPrice||"",maxPrice:filters.maxPrice||"",sort:filters.sort||"newest"}});
  const categories=useResource(()=>request("get","/category"),"categories");
  const ads=useResource(()=>query("/ads",{...filters,page,limit:12}),params.toString()+":"+page);
  const update=data=>{setPage(1);setParams(Object.fromEntries(Object.entries(data).filter(([,v])=>v!=="")));};
  return <div className="space-y-7">{home&&<section className="rounded-3xl bg-indigo-950 text-white p-8 md:p-12 flex flex-wrap justify-between gap-8 items-center"><div><p className="text-indigo-200 text-sm font-semibold">YOUR LOCAL MARKETPLACE</p><h1 className="text-4xl md:text-6xl font-black tracking-tight mt-3">Find your next<br/>great deal.</h1><p className="text-indigo-200 mt-4">Discover second-hand finds and new essentials near you.</p></div><Link className="cta bg-white! text-indigo-950!" to="/sell">Start selling</Link></section>}<h1 className="heading">{home?"Explore listings":"Browse classifieds"}</h1><div className="grid lg:grid-cols-[250px_1fr] gap-6"><form className="panel space-y-4 self-start" onSubmit={form.handleSubmit(update)}><h2 className="font-bold">Filters</h2><Field name="q" label="Search" form={form} placeholder="e.g. laptop"/><Field name="city" label="City" form={form} placeholder="Karachi"/><Field name="category" label="Category" form={form} options={[{value:"",label:"All categories"},...(categories.data||[]).map(c=>({value:c._id,label:c.name}))]}/><Field name="condition" label="Condition" form={form} options={[{value:"",label:"Any"},{value:"new",label:"New"},{value:"used",label:"Used"}]}/><Field name="minPrice" label="Min price" type="number" min="0" form={form}/><Field name="maxPrice" label="Max price" type="number" min="0" form={form}/><Field name="sort" label="Sort by" form={form} options={[{value:"newest",label:"Newest"},{value:"price-asc",label:"Price: low to high"},{value:"price-desc",label:"Price: high to low"}]}/><Button type="submit" className="w-full">Search</Button><Button variant="outline" type="button" className="w-full" onClick={()=>update({})}>Clear filters</Button>{categories.error&&<p className="text-red-700 text-sm">{categories.error}</p>}</form><section><Status resource={ads}>{ads.data?.length?<div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-4">{ads.data.map(ad=><AdCard key={ad._id} ad={ad}/>)}</div>:<Empty>No listings match your search.</Empty>}<Pager page={page} setPage={setPage} hasNext={ads.data?.length===12}/></Status></section></div></div>;
}
