import { Outlet } from "react-router-dom";
import Navbar from "../components/common/Navbar";
export default function MainLayout(){return <><Navbar/><main className="max-w-7xl mx-auto p-4 md:p-8 min-h-[75vh]"><Outlet/></main><footer className="border-t bg-white p-6 text-center text-sm text-slate-500">MarketLane · Buy and sell locally. Meet safely in public places.</footer></>}
