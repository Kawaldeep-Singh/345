import { getDatabase } from "@/lib/mongodb";
import { DEFAULT_STORE_CONFIG, STORE_CONFIG_ID, type StoreConfig } from "@/lib/store";

export async function getStoreSettings(): Promise<StoreConfig> {
  const db = await getDatabase();
  const settings = await db.collection<StoreConfig>("settings")
    .findOne({ _id: STORE_CONFIG_ID }, { timeoutMS: 5000 });

  return settings ?? DEFAULT_STORE_CONFIG;
}
