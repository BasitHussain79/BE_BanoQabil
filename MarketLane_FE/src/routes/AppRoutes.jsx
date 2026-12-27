import {Routes,Route,Link} from "react-router-dom";
import MainLayout from "../layouts/MainLayout";
import ProtectedRoute from "../components/auth/ProtectedRoute";
import Home from "../pages/Home";
import Ads from "../pages/Ads";
import AdDetails from "../pages/AdDetails";
import Login from "../pages/Login";
import ResetPassword from "../pages/ResetPassword";
import Sell from "../pages/Sell";
import MyAds from "../pages/MyAds";
import Profile from "../pages/Profile";
import Messages from "../pages/Messages";
import Admin from "../pages/Admin";
export default function AppRoutes(){return <Routes><Route element={<MainLayout/>}><Route index element={<Home/>}/><Route path="ads" element={<Ads/>}/><Route path="ads/:id" element={<AdDetails/>}/><Route path="login" element={<Login/>}/><Route path="reset-password" element={<ResetPassword/>}/><Route path="signup" element={<Login initial="signup"/>}/><Route element={<ProtectedRoute/>}><Route path="sell" element={<Sell key="new"/>}/><Route path="my-ads" element={<MyAds/>}/><Route path="my-ads/:id/edit" element={<Sell key="edit"/>}/><Route path="favorites" element={<MyAds saved/>}/><Route path="profile" element={<Profile/>}/><Route path="messages" element={<Messages/>}/><Route path="messages/:id" element={<Messages/>}/></Route><Route element={<ProtectedRoute roles={["admin","moderator"]}/> }><Route path="admin" element={<Admin/>}/></Route><Route path="*" element={<div className="panel"><h1 className="heading">Page not found</h1><Link to="/" className="cta mt-4 inline-block">Back home</Link></div>}/></Route></Routes>}
