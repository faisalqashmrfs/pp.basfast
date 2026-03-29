import axios from "axios";

export const api = axios.create({
  baseURL: "https://jsonplaceholder.typicode.com", // API وهمي مؤقت
  headers: {
    "Content-Type": "application/json",
  },
});
