import { api } from "../lib/api";
export async function uploadPhoto(file:File){const form=new FormData();form.append("photo",file);return api.profile.uploadPhoto(form)}
