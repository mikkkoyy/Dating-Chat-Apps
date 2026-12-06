import { useMemo, useState } from "react";
import { Heart, MessageCircle, Radio, Compass, UserRound, Search, Bell, SlidersHorizontal, Sparkles, Mic2, Headphones, Plus, Coins, Crown, Send, Video, Flame, ShieldCheck, ChevronRight, X, Check } from "lucide-react";
import styles from "./_index.module.css";

const people = [
  { name: "Alyssa", age: 24, city: "Quezon City", about: "Coffee dates, sunset drives & spontaneous trips.", image: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=900&auto=format&fit=crop&q=85", tags: ["Music", "Travel", "Coffee"], verified: true },
  { name: "Mika", age: 26, city: "Makati", about: "Soft-hearted foodie. Let's find the best ramen.", image: "https://images.unsplash.com/photo-1524504388940-b1c1722653e1?w=900&auto=format&fit=crop&q=85", tags: ["Foodie", "K-pop", "Movies"], verified: true },
  { name: "Jasmine", age: 23, city: "Pasig", about: "Artist by day, karaoke champion by night.", image: "https://images.unsplash.com/photo-1529139574466-a303027c1d8b?w=900&auto=format&fit=crop&q=85", tags: ["Art", "Singing", "Cats"], verified: false },
];
