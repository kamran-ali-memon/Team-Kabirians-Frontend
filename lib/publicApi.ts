import { API_URL } from './siteConfig';
import axios from 'axios';

// Public requests are deliberately unauthenticated and do not share the portal
// API's local-storage token interceptor or its private-data cache.
const publicApi = axios.create({
  baseURL: API_URL,
  headers: { 'Content-Type': 'application/json' },
  timeout: 35000,
});

export default publicApi;
