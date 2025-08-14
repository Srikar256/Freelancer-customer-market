// frontend/view-functions/getAccountBalance.ts
import { getAccountBalance } from "@/utils/aptosClient";

export const getAccountAPTBalance = async ({
  accountAddress,
}: {
  accountAddress: string;
}) => {
  const balance = await getAccountBalance(accountAddress);
  return balance;
};
