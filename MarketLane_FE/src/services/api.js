import axios from "axios";
export const api = axios.create({ baseURL: import.meta.env.VITE_API_URL || "/api", timeout: 30000 });
api.interceptors.request.use(config => {
  const token = localStorage.getItem("classifieds.token");
  if (token) config.headers.Authorization = "Bearer " + token;
  return config;
});
export const request = async (method, url, data, config = {}) => (await api.request({method,url,data,...config})).data.data;
export const errorMessage = error => error?.response?.data?.error || error?.message || "Something went wrong";
export const query = (url, params) => request("get",url,undefined,{params});
