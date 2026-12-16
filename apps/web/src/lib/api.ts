import { ApiClient,createDrunkyApi } from "@drunky/api-client";
const client=new ApiClient({baseUrl:import.meta.env.VITE_API_URL||"http://localhost:4000",socketUrl:import.meta.env.VITE_SOCKET_URL||"http://localhost:4000",credentials:"include"});
export const api=createDrunkyApi(client);
