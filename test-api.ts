import axios from "axios";

async function run() {
  try {
    const http = axios.create({ baseURL: "http://localhost:3000" });
    
    // 1. Login to get token
    // Using bootstrap admin
    const loginRes = await http.post("/auth/login", {
      email: "admin@workclass.com",
      password: "password123",
    });
    const token = loginRes.data.accessToken;
    console.log("Logged in!");

    // 2. Call create-order
    const res = await http.post(
      "/payments/create-order",
      { teamName: "Test Team", teamDescription: "Test Desc" },
      { headers: { Authorization: `Bearer ${token}` } }
    );
    console.log("Success:", res.data);
  } catch (err: any) {
    if (err.response) {
      console.error("API Error:", err.response.status, err.response.data);
    } else {
      console.error("Unknown Error:", err.message);
    }
  }
}

run();
