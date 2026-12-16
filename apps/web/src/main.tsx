import React from "react";
import ReactDOM from "react-dom/client";
import { QueryClient,QueryClientProvider } from "@tanstack/react-query";
import RoutesIndex from "./routes";
import { AuthProvider } from "./contexts/AuthContext";
import "./index.css";
const queryClient=new QueryClient({defaultOptions:{queries:{retry:false,refetchOnWindowFocus:false}}});
ReactDOM.createRoot(document.getElementById("root")!).render(<React.StrictMode><QueryClientProvider client={queryClient}><AuthProvider><RoutesIndex/></AuthProvider></QueryClientProvider></React.StrictMode>);
