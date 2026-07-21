import { io } from "socket.io-client";
import axios from "axios";
import prisma from "./src/config/db.js";
import dotenv from "dotenv";
dotenv.config();

const API_URL = "http://localhost:5000/api";

const generateString = (length) => Math.random().toString(36).substring(2, length + 2);

// Mock Users
const users = Array.from({ length: 5 }).map((_, i) => ({
  email: `testuser_${i}_${generateString(5)}@example.com`,
  password: "Password123!",
  name: `Test User ${i}`,
  location: "New York",
  latitude: 40.7128 + i * 0.01,
  longitude: -74.0060 + i * 0.01,
}));

let createdUsers = [];
let matchId = null;

async function runTests() {
  console.log("Starting E2E API Verification Suite...");

  const api = axios.create({
    baseURL: API_URL,
    withCredentials: true,
  });

  try {
    // 1. Auth & Registration
    console.log("\n--- Testing Auth & Profiles ---");
    for (const u of users) {
      const regRes = await api.post("/auth/register", {
        email: u.email,
        password: u.password,
        name: u.name,
      });
      console.log(`Registered user: ${u.email} - Status: ${regRes.status}`);

      // We need isolated clients to store separate cookies
      const userClient = axios.create({ baseURL: API_URL, withCredentials: true });
      const loginRes = await userClient.post("/auth/login", { email: u.email, password: u.password });
      
      const tokenCookie = loginRes.headers["set-cookie"]?.find(c => c.includes("token="));
      if(tokenCookie) {
         userClient.defaults.headers.Cookie = tokenCookie;
         u.cookie = tokenCookie;
      }
      u.client = userClient;
      u.id = loginRes.data.data.user.id;
      createdUsers.push(u);

      // Setup profile location
      await u.client.put("/profiles/me", {
        location: u.location,
        latitude: u.latitude,
        longitude: u.longitude
      });
    }

    // 2. Race Conditions: Concurrent Match Joining
    console.log("\n--- Testing Match Creation & Concurrency ---");
    const organizer = createdUsers[0];
    
    // Organizer adds a sport
    const sport = await prisma.sport.findFirst();
    await organizer.client.post("/sports/me", {
      sports: [{ sportId: sport.id, skillLevel: "INTERMEDIATE" }]
    });

    const matchRes = await organizer.client.post("/matches", {
      title: "Stress Test Match",
      sportId: sport.id,
      dateTime: new Date(Date.now() + 86400000).toISOString(),
      maxPlayers: 2, // Only 1 spot left (organizer counts as 1)
      requiredSkillLevel: "BEGINNER",
      visibility: "PUBLIC",
      location: "Central Park",
      latitude: 40.7829,
      longitude: -73.9654
    });
    matchId = matchRes.data.data.match.id;
    console.log(`Match created: ${matchId}`);

    // Try to join with 4 users concurrently when only 1 spot is left
    console.log("Simulating 4 concurrent join requests for 1 spot...");
    const joinPromises = createdUsers.slice(1, 5).map(u => 
      u.client.post(`/matches/${matchId}/join`).catch(err => err.response)
    );
    const joinResults = await Promise.all(joinPromises);
    
    let successCount = 0;
    let failCount = 0;
    joinResults.forEach((res, i) => {
      if(res.status === 200 || res.status === 201) successCount++;
      else failCount++;
    });
    console.log(`Concurrent Join Results: ${successCount} Success, ${failCount} Rejected/Failed`);

    // 3. Socket.IO Load Testing
    console.log("\n--- Testing Socket.IO Chat Concurrency ---");
    const sockets = await Promise.all(createdUsers.map(u => {
      return new Promise((resolve) => {
        const socket = io("http://localhost:5000", {
          extraHeaders: { Cookie: u.cookie },
          withCredentials: true,
        });
        socket.on("connect", () => resolve({ socket, user: u }));
      });
    }));
    
    // Join room
    await Promise.all(sockets.map(s => new Promise(res => {
      s.socket.emit("join_match_room", { matchId }, () => res());
    })));

    console.log(`${sockets.length} Sockets Connected and Joined Room.`);
    
    // Broadcast concurrently
    console.log("Broadcasting concurrent messages...");
    sockets.forEach((s, i) => {
      s.socket.emit("send_message", { matchId, content: `Hello from ${s.user.name} - Message ${i}` });
    });
    
    await new Promise(r => setTimeout(r, 2000)); // wait for messages to settle
    
    // Check DB for messages
    const msgCount = await prisma.message.count({ where: { matchId } });
    console.log(`Database recorded ${msgCount} messages. Expected: ${sockets.length}`);
    
    // Disconnect sockets
    sockets.forEach(s => s.socket.disconnect());

    console.log("\n✅ E2E API Verification Suite Completed Successfully.");

  } catch (error) {
    console.error("\n❌ E2E API Verification Suite FAILED.");
    console.error(error.response?.data || error.message);
  } finally {
    await prisma.$disconnect();
  }
}

runTests();
