export type OutputType = { configured: boolean; supabaseUrl?: string; supabaseAnonKey?: string };

export const getPublicConfig = async (): Promise<OutputType> => {
  const response = await fetch("/_api/public-config", { method: "GET" });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || "Unable to load app configuration");
  return data as OutputType;
};
