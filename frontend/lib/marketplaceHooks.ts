import { useState } from "react";
import * as Marketplace from "../utils/marketplace_abi";

export function useCreateProject(account: any) {
  const [txHash, setTxHash] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const createProject = async (title: string, arbiter: string, milestones: number[], wallet: any) => {
    setLoading(true);
    try {
      const payload = Marketplace.createProject(account, title, arbiter, milestones);
      const response = await wallet.signAndSubmitTransaction(payload);
      setTxHash(response.hash);
    } finally {
      setLoading(false);
    }
  };

  return { txHash, loading, createProject };
}
