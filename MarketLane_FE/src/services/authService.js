import { request } from "./api";
export const authService = {
  signup: data => request("post","/auth/signup",data),
  login: data => request("post","/auth/login",data),
  verify: data => request("post","/auth/verify",data),
  resend: data => request("post","/auth/resend",data),
  me: () => request("get","/users/me")
};
