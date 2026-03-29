import { api } from "./axiosClient";

export async function sendTransfer(data) {
  try {
    const response = await api.post("/posts", data); 
    return response.data;
  } catch (error) {
    console.error("Transfer request failed:", error);
    throw error;
  }
}
