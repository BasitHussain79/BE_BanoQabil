import { useState } from "react";
import { useForm } from "react-hook-form";
import { Link,useLocation,useNavigate } from "react-router-dom";
import { Button } from "../components/ui/button";
import { Field, required,passwordRules } from "../components/common/Fields";
import { Notice } from "../components/common/Feedback";
import { authService } from "../services/authService";
import { errorMessage } from "../services/api";
import { useAuth } from "../hooks/useAuth";
export default function Login({initial="login"}){
  const [mode,setMode]=useState(initial),[error,setError]=useState(""),[success,setSuccess]=useState("");
  const form=useForm({shouldUnregister:true,defaultValues:{email:"",password:"",name:"",code:""}});
  const {login}=useAuth();const navigate=useNavigate();const location=useLocation();
  const change=mode=>{setMode(mode);setError("");setSuccess("");};
  const submit=async data=>{
    setError("");setSuccess("");
    try{
      if(mode==="signup"){await authService.signup({name:data.name,email:data.email,password:data.password});change("verify");setSuccess("Verification code sent. Check your email.");}
      else if(mode==="verify"){await authService.verify({email:data.email,code:data.code});change("login");setSuccess("Account verified. Sign in now.");}
      else {await login({email:data.email,password:data.password});navigate(location.state?.from||"/",{replace:true});}
    }catch(e){setError(errorMessage(e));}
  };
  const resend=async()=>{try{setError("");await authService.resend({email:form.getValues("email")});setSuccess("Code sent.");}catch(e){setError(errorMessage(e));}};
  return <section className="panel max-w-md mx-auto mt-8 space-y-5"><h1 className="heading">{mode==="signup"?"Create an account":mode==="verify"?"Verify email":"Welcome back"}</h1><form onSubmit={form.handleSubmit(submit)} className="space-y-4">{mode==="signup"&&<Field name="name" label="Full name" form={form} rules={required}/>}<Field name="email" label="Email" type="email" form={form} rules={required}/>{mode==="verify"?<Field name="code" label="Six-digit verification code" form={form} rules={{required:"Required",pattern:{value:/^\d{6}$/,message:"Enter six digits"}}}/>:<Field name="password" label="Password" type="password" form={form} rules={passwordRules}/>}<Notice error={error} success={success}/><Button type="submit" size="lg" className="w-full h-11" disabled={form.formState.isSubmitting}>{mode==="signup"?"Register":mode==="verify"?"Verify":"Sign in"}</Button></form><div className="flex flex-wrap gap-4 text-sm text-indigo-700">{mode==="verify"&&<button onClick={resend}>Resend code</button>}{mode!=="login"&&<button onClick={()=>change("login")}>Sign in</button>}{mode!=="signup"&&<button onClick={()=>change("signup")}>Create account</button>}{mode!=="verify"&&<button onClick={()=>change("verify")}>Verify email</button>}</div><Link to="/reset-password" className="block text-sm text-indigo-700">Forgot password?</Link><Link to="/ads" className="text-sm text-slate-500">Continue browsing</Link></section>;
}
