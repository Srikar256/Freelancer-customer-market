// frontend/utils/aptosClient.ts
import { AptosClient, FaucetClient, Types } from "aptos";

const NODE_URL = "https://fullnode.devnet.aptoslabs.com/v1";
const FAUCET_URL = "https://faucet.devnet.aptoslabs.com";

export const aptosClient = new AptosClient(NODE_URL);  // <-- changed here
export const faucetClient = new FaucetClient(NODE_URL, FAUCET_URL);

export const submitTransaction = async (account: any, payload: Types.EntryFunctionPayload) => {
  if (!account) throw new Error("Wallet not connected");

  const txnRequest = await aptosClient.generateTransaction(account.address, payload); // updated
  const signedTxn = await account.signTransaction(txnRequest);
  const txResponse = await aptosClient.submitTransaction(signedTxn); // updated

  await aptosClient.waitForTransaction(txResponse.hash); // updated
  return txResponse;
};

export const fundAccount = async (address: string) => {
  return await faucetClient.fundAccount(address, 100_000_000);
};

export const getAccountBalance = async (address: string) => {
  const resources = await aptosClient.getAccountResources(address); // updated
  const coinResource = resources.find(
    (r) => r.type === "0x1::aptos_coin::CoinStore<0x1::aptos_coin::AptosCoin>"
  );
  if (!coinResource) return 0;
  // Defensive: check for both 'coin' and direct 'value' property
  const data = coinResource.data as any;
  if (data["coin"] && data["coin"]["value"]) {
    return parseInt(data["coin"]["value"]);
  } else if (data["value"]) {
    return parseInt(data["value"]);
  }
  return 0;
};
