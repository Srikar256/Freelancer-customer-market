import { useEffect, useState } from "react";
import { useWallet } from "@aptos-labs/wallet-adapter-react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useWalletClient } from "@thalalabs/surf/hooks";

// Internal components
import { toast } from "@/components/ui/use-toast";
import { aptosClient, getAccountBalance } from "@/utils/aptosClient";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { COIN_ABI } from "@/utils/coin_abi";

export function TransferAPT() {
  const { account } = useWallet();
  const { client: surfClient } = useWalletClient();

  const queryClient = useQueryClient();

  const [aptBalance, setAptBalance] = useState<number>(0);
  const [recipient, setRecipient] = useState<string>("");
  const [transferAmount, setTransferAmount] = useState<number>(0);

  const { data } = useQuery({
    queryKey: ["apt-balance", account?.address],
    refetchInterval: 10_000,
    queryFn: async () => {
      if (!account) return { balance: 0 };
      try {
        const balance = await getAccountBalance(account.address.toString());
        return { balance };
      } catch (error: any) {
        toast({
          variant: "destructive",
          title: "Error fetching balance",
          description: error.message || "Unknown error",
        });
        return { balance: 0 };
      }
    },
  });

  useEffect(() => {
    if (data) setAptBalance(data.balance);
  }, [data]);

  const onClickButton = async () => {
    if (!surfClient || !recipient || !transferAmount) return;

    try {
      // Use Surf client to transfer coins via COIN_ABI
      const committedTransaction = await surfClient.useABI(COIN_ABI).transfer({
        type_arguments: ["0x1::aptos_coin::AptosCoin"],
        arguments: [recipient as `0x${string}`, BigInt(transferAmount * 10 ** 8)],
      });

      // Wait for transaction confirmation
  const executedTransaction = await aptosClient.waitForTransaction(committedTransaction.hash);

      // Refresh balance
      queryClient.invalidateQueries({
        queryKey: ["apt-balance", account?.address],
      });

      toast({
        title: "Success",
        description: `Transaction succeeded, hash: ${committedTransaction.hash}`,
      });
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Transaction failed",
        description: error.message || "Unknown error",
      });
      console.error(error);
    }
  };

  return (
    <div className="flex flex-col gap-6">
      <h4 className="text-lg font-medium">APT balance: {aptBalance / 10 ** 8}</h4>

      <label>Recipient</label>
      <Input
        disabled={!account}
        placeholder="0x..."
        value={recipient}
        onChange={(e) => setRecipient(e.target.value)}
      />

      <label>Amount</label>
      <Input
        disabled={!account}
        placeholder="100"
        value={transferAmount}
        type="number"
        onChange={(e) => setTransferAmount(parseFloat(e.target.value))}
      />

      <Button
        disabled={
          !account ||
          !recipient ||
          !transferAmount ||
          transferAmount <= 0 ||
          transferAmount > aptBalance / 10 ** 8
        }
        onClick={onClickButton}
      >
        Transfer
      </Button>
    </div>
  );
}
