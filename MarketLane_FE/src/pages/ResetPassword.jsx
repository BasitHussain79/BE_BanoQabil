import {useState} from "react";
import {useForm} from "react-hook-form";
import {Link,useNavigate} from "react-router-dom";
import {request,errorMessage} from "../services/api";
import {Field,required,passwordRules} from "../components/common/Fields";
import {Notice} from "../components/common/Feedback";
import {Button} from "../components/ui/button";
export default function ResetPassword(){
 const [sent,setSent]=useState(false),[error,setError]=useState(""),[success,setSuccess]=useState("");
 const form=useForm(),navigate=useNavigate();
 const submit=async data=>{setError("");try{if(!sent){await request("post","/auth/forgot",{email:data.email});setSent(true);setSuccess("If your account is eligible, a code will be sent.");}else{await request("post","/auth/reset",data);navigate("/login",{replace:true});}}catch(e){setError(errorMessage(e));}};
 return <form className="panel max-w-md mx-auto space-y-4" onSubmit={form.handleSubmit(submit)}><h1 className="heading">Reset password</h1><Field name="email" label="Email" type="email" form={form} rules={required}/>{sent&&<><Field name="code" label="Verification code" form={form} rules={{required:"Required",pattern:{value:/^\d{6}$/,message:"Enter six digits"}}}/><Field name="password" label="New password" type="password" form={form} rules={passwordRules}/></>}<Notice error={error} success={success}/><Button type="submit" disabled={form.formState.isSubmitting}>{sent?"Reset password":"Send code"}</Button>{sent&&<Button type="button" variant="outline" onClick={()=>setSent(false)}>Request another code</Button>}<Link to="/login" className="block text-indigo-700 text-sm">Back to sign in</Link></form>;
}
