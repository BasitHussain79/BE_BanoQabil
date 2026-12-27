import {useState} from "react";
import {useForm} from "react-hook-form";
import {useNavigate} from "react-router-dom";
import {useAuth} from "../hooks/useAuth";
import {request,errorMessage} from "../services/api";
import {Field,required,passwordRules} from "../components/common/Fields";
import {Notice} from "../components/common/Feedback";
import {Button} from "../components/ui/button";
export default function Profile(){
 const {user,setUser,logout}=useAuth(),navigate=useNavigate(),[error,setError]=useState(""),[success,setSuccess]=useState("");
 const details=useForm({defaultValues:{name:user.name,city:user.city,phone:user.phone||""}}),password=useForm();
 const run=async(fn,message)=>{setError("");setSuccess("");try{await fn();setSuccess(message);}catch(e){setError(errorMessage(e));}};
 return <div className="max-w-xl mx-auto space-y-5"><h1 className="heading">My account</h1><Notice error={error} success={success}/><form className="panel space-y-4" onSubmit={details.handleSubmit(data=>run(async()=>setUser(await request("patch","/users/me",data)),"Profile updated."))}><p className="text-sm text-slate-500">{user.email} · {user.role}</p><Field name="name" label="Name" form={details} rules={required}/><Field name="city" label="City" form={details}/><Field name="phone" label="Phone" form={details}/><Button type="submit" disabled={details.formState.isSubmitting}>Save profile</Button></form><form className="panel space-y-4" onSubmit={password.handleSubmit(data=>run(async()=>{await request("patch","/users/me/password",data);password.reset();logout();navigate("/login");},"Password changed."))}><h2 className="font-bold">Change password</h2><Field name="oldPassword" type="password" label="Current password" form={password} rules={required}/><Field name="password" type="password" label="New password" form={password} rules={passwordRules}/><Button type="submit" disabled={password.formState.isSubmitting}>Update password</Button></form><div className="panel"><Button variant="destructive" onClick={()=>{if(confirm("Deactivate your account?"))run(async()=>{await request("delete","/users/me");logout();navigate("/");},"Account deactivated");}}>Deactivate account</Button></div></div>;
}
