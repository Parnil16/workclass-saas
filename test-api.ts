import axios from "axios";

async function run() {
  try {
    const http = axios.create({ baseURL: "http://localhost:3000" });
    
    const randomEmail = `test_${Date.now()}@example.com`;
    console.log("Signing up...");
    const signupRes = await http.post("/auth/signup", {
      email: randomEmail,
      password: "password123",
    });
    const token = signupRes.data.accessToken;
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
