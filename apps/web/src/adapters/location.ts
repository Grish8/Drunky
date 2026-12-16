import { api } from "../lib/api";
export function useLocationAdapter(){return {requestAndSend:()=>new Promise<boolean>((resolve)=>{if(!navigator.geolocation)return resolve(false);navigator.geolocation.getCurrentPosition(async p=>{await api.discovery.location({latitude:p.coords.latitude,longitude:p.coords.longitude,accuracyM:p.coords.accuracy});resolve(true)},()=>resolve(false))})}}
