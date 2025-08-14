// frontend/utils/marketplace_abi.ts
import { MODULE_ADDRESS, MARKETPLACE_MODULE } from "../constants";
import { Types } from "aptos";
import { submitTransaction } from "./aptosClient";

export const createProjectPayload = (
  title: string,
  arbiter: string,
  milestoneAmounts: number[]
): Types.EntryFunctionPayload => {
  return {
    function: `${MODULE_ADDRESS}::marketplace::create_project`,
    type_arguments: [],
    arguments: [title, arbiter, milestoneAmounts],
  };
};

export const fundCurrentMilestonePayload = (): Types.EntryFunctionPayload => ({
  function: `${MODULE_ADDRESS}::marketplace::fund_current_milestone`,
  type_arguments: [],
  arguments: [],
});


export const submitWorkPayload = (clientAddr: string, uri: string): Types.EntryFunctionPayload => ({
  function: `${MODULE_ADDRESS}::marketplace::submit_work`,
  type_arguments: [],
  arguments: [clientAddr, uri],
});


export const approveMilestonePayload = (): Types.EntryFunctionPayload => ({
  function: `${MODULE_ADDRESS}::marketplace::approve_milestone`,
  type_arguments: [],
  arguments: [],
});


export const resolveDisputePayload = (clientAddr: string, toFreelancer: number): Types.EntryFunctionPayload => ({
  function: `${MODULE_ADDRESS}::marketplace::resolve_dispute`,
  type_arguments: [],
  arguments: [clientAddr, toFreelancer],
});

// Helper functions to submit transactions
export const createProject = async (account: any, title: string, arbiter: string, milestoneAmounts: number[]) => {
  const payload = createProjectPayload(title, arbiter, milestoneAmounts);
  return await submitTransaction(account, payload);
};

export const fundCurrentMilestone = async (account: any) => {
  const payload = fundCurrentMilestonePayload();
  return await submitTransaction(account, payload);
};

export const submitWork = async (account: any, clientAddr: string, uri: string) => {
  const payload = submitWorkPayload(clientAddr, uri);
  return await submitTransaction(account, payload);
};

export const approveMilestone = async (account: any) => {
  const payload = approveMilestonePayload();
  return await submitTransaction(account, payload);
};

export const resolveDispute = async (account: any, clientAddr: string, toFreelancer: number) => {
  const payload = resolveDisputePayload(clientAddr, toFreelancer);
  return await submitTransaction(account, payload);
};
