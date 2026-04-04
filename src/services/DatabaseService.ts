import axios from 'axios';

// ⚠️ ACTION REQUIRED: Replace 'YOUR_LAPTOP_IP' with your IPv4 address (e.g., 192.168.1.15)
const BASE_URL = 'https://sheildai-backend.onrender.com'; 

class DatabaseService {
  private static instance: DatabaseService;
  private userPhone: string | null = null;

  private constructor() {}

  public static getInstance(): DatabaseService {
    if (!DatabaseService.instance) {
      DatabaseService.instance = new DatabaseService();
    }
    return DatabaseService.instance;
  }

  public setPhone(phone: string) {
    this.userPhone = phone;
  }

  // 1. Register User in MongoDB
  async registerUser(name: string, phone: string) {
    try {
      this.userPhone = phone;
      const response = await axios.post(`${BASE_URL}/api/register`, { name, phone });
      return response.data;
    } catch (error) {
      console.error('Registration Error:', error);
      return null;
    }
  }

  // 2. Update Location in MongoDB (Heartbeat)
  async updateLocation(latitude: number, longitude: number) {
    if (!this.userPhone) return null;
    try {
      const response = await axios.post(`${BASE_URL}/api/location`, {
        phone: this.userPhone,
        latitude,
        longitude
      });
      return response.data;
    } catch (error) {
      return null;
    }
  }

  // 3. Broadcast SOS to MongoDB (Radius Check)
  async broadcastSOS(latitude: number, longitude: number) {
    if (!this.userPhone) return;
    try {
      const response = await axios.post(`${BASE_URL}/api/sos`, {
        phone: this.userPhone,
        latitude,
        longitude
      });
      return response.data;
    } catch (error) {
      console.error('SOS Broadcast Error:', error);
      return null;
    }
  }

  // 4. Get Live Nearby Sentinel Count
  async getNearbyCount(latitude: number, longitude: number) {
    try {
      const response = await axios.get(`${BASE_URL}/api/nearby-count`, {
        params: { lat: latitude, lon: longitude }
      });
      return response.data.count;
    } catch (error) {
      return 0;
    }
  }
}

export default DatabaseService.getInstance();
